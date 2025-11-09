'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import styles from './dashboard.module.css';
import { ProtectedRoute } from '@/lib/auth/ProtectedRoute';
import { useAuth } from '@/lib/auth/AuthContext';
import { getToken, getUserId } from '@/lib/auth/utils';
import { proxy } from '../calls-config';

const API_BASE = proxy;
const USERS_ENDPOINT = `${API_BASE}/api/users`;

type ChallengeInfo = {
  _id: string;
  type: 'universal' | 'fromUser';
  creator?: {
    _id: string;
    name: string;
    username: string;
  } | null;
  recipient?: {
    _id: string;
    name: string;
    username: string;
  } | null;
  expiresAt: string;
};

type UserData = {
  _id: string;
  name: string;
  username: string;
  points: number;
  itemsRecycled: number;
  co2KgReduced: number;
  level: number;
  nextLevelAt: {
    points: number;
    items: number;
    co2Kg: number;
  };
  profilePicture?: string;
  streak?: number;
  streakDates?: string[];
};

export default function DashboardPage() {
  const router = useRouter();
  const { logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const [currentUser, setCurrentUser] = useState<UserData | null>(null);
  const [leaderboard, setLeaderboard] = useState<Array<{
    _id: string;
    name: string;
    username: string;
    points: number;
    profilePicture?: string;
  }>>([]);
  const [schoolLeaderboard, setSchoolLeaderboard] = useState<Array<{
    university: string;
    totalPoints: number;
    totalItems: number;
    totalCO2: number;
    userCount: number;
    avgPoints: number;
    avgLevel: number;
  }>>([]);
  const [leaderboardType, setLeaderboardType] = useState<'users' | 'schools'>('users');
  const [showAllLeaderboard, setShowAllLeaderboard] = useState(false);
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [activeChallenge, setActiveChallenge] = useState<ChallengeInfo | null>(null);
  const [challengeSeconds, setChallengeSeconds] = useState<number | null>(null);
  const [hasCommunityChallenge, setHasCommunityChallenge] = useState<boolean | null>(null);

  const [eventsData, setEventsData] = useState<Array<{
    _id: string;
    name: string;
    endDate: string;
    participants: Array<{ _id: string; name: string; username: string }>;
    host?: { _id: string; name: string; username: string };
  }>>([]);

  const minutes = challengeSeconds !== null ? Math.floor(challengeSeconds / 60) : 0;
  const seconds = challengeSeconds !== null ? challengeSeconds % 60 : 0;
  const minutesDigits = minutes.toString().padStart(2, '0').split('');
  const secondsDigits = seconds.toString().padStart(2, '0').split('');

  const refreshCommunityChallengeStatus = useCallback(async () => {
    try {
      const response = await fetch(`${proxy}/api/challenges/universal/exists`);
      if (!response.ok) {
        throw new Error('Failed to check community challenges');
      }
      const data = await response.json();
      setHasCommunityChallenge(Boolean(data.exists));
    } catch (error) {
      console.error('Community challenge status error:', error);
    }
  }, []);

  useEffect(() => {
    const loadLeaderboards = async () => {
      try {
        // Load user leaderboard (sorted by points)
        const usersResponse = await fetch(`${USERS_ENDPOINT}/leaderboard?limit=100`);
        if (usersResponse.ok) {
          const usersData = await usersResponse.json();
          setLeaderboard(Array.isArray(usersData.users) ? usersData.users : []);
        }

        // Load school leaderboard
        const schoolsResponse = await fetch(`${USERS_ENDPOINT}/leaderboard/schools?sortBy=totalPoints&limit=50`);
        if (schoolsResponse.ok) {
          const schoolsData = await schoolsResponse.json();
          setSchoolLeaderboard(Array.isArray(schoolsData.schools) ? schoolsData.schools : []);
        }
      } catch (error) {
        console.error('Leaderboard fetch error:', error);
      }
    };

    const cleanupExpired = async () => {
      try {
        await fetch(`${proxy}/api/thons/expired`, { method: 'DELETE' });
      } catch (error) {
        console.error('Failed to clean expired thons:', error);
      }
    };

    const loadThons = async () => {
      try {
        const response = await fetch(`${proxy}/api/thons`);
        if (!response.ok) {
          throw new Error('Failed to fetch recyclathons');
        }
        const data = await response.json();
        setEventsData(Array.isArray(data.thons) ? data.thons : []);
      } catch (error) {
        console.error('Recyclathon fetch error:', error);
      }
    };

    cleanupExpired().finally(() => {
      loadLeaderboards();
      loadThons();
    });

    refreshCommunityChallengeStatus();
    const interval = setInterval(refreshCommunityChallengeStatus, 60_000);
    return () => clearInterval(interval);
  }, [refreshCommunityChallengeStatus]);

  useEffect(() => {
    const userId = getUserId();
    if (!userId) {
      setActiveChallenge(null);
      setChallengeSeconds(null);
      return;
    }

    let isMounted = true;

    const fetchChallenge = async () => {
      try {
        const response = await fetch(
          `${proxy}/api/challenges/active?userId=${userId}`
        );
        if (!response.ok) {
          throw new Error('Failed to fetch challenge');
        }
        const data = await response.json();
        if (!isMounted) return;
        if (data.challenge) {
          setActiveChallenge(data.challenge);
          const expiresAt = new Date(data.challenge.expiresAt).getTime();
          setChallengeSeconds(
            Math.max(0, Math.floor((expiresAt - Date.now()) / 1000))
          );
        } else {
          setActiveChallenge(null);
          setChallengeSeconds(null);
        }
      } catch (error) {
        console.error('Challenge fetch error:', error);
      }
    };

    fetchChallenge();

    const countdown = setInterval(() => {
      setChallengeSeconds((prev) => {
        if (prev === null) {
          return null;
        }
        if (prev <= 1) {
          setActiveChallenge(null);
          return null;
        }
        return prev - 1;
      });
    }, 1000);

    const refresher = setInterval(fetchChallenge, 60_000);

    return () => {
      isMounted = false;
      clearInterval(countdown);
      clearInterval(refresher);
    };
  }, []);

  useEffect(() => {
    const userId = getUserId();
    if (!userId) {
      return;
    }

    const loadCurrentUser = async () => {
      try {
        setIsLoadingUser(true);
        const response = await fetch(`${USERS_ENDPOINT}/user?userId=${userId}`);
        if (!response.ok) {
          throw new Error('Failed to fetch current user');
        }
        const data = await response.json();
        const user = data.user;

        // Store user data in state
        setCurrentUser(user);

        // Debug logging for streak
        console.log('User data loaded:', user);
        console.log('Current streak:', user?.streak || 0);
      } catch (error) {
        console.error('Current user fetch error:', error);
      } finally {
        setIsLoadingUser(false);
      }
    };

    loadCurrentUser();
  }, []);

  // Calculate progress percentages
  const pointsProgress = currentUser
    ? Math.min(((currentUser.points / currentUser.nextLevelAt.points) * 100), 100)
    : 0;
  const itemsProgress = currentUser
    ? Math.min(((currentUser.itemsRecycled / currentUser.nextLevelAt.items) * 100), 100)
    : 0;
  const co2Progress = currentUser
    ? Math.min(((currentUser.co2KgReduced / currentUser.nextLevelAt.co2Kg) * 100), 100)
    : 0;

  // Calculate which days of the week are active based on streakDates
  const getWeekDayStatus = () => {
    if (!currentUser?.streakDates || currentUser.streakDates.length === 0) {
      return Array(7).fill(false);
    }

    const today = new Date();
    const currentDay = today.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const weekStatus = Array(7).fill(false);

    // Calculate the start of the current week (Sunday)
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - currentDay);
    startOfWeek.setHours(0, 0, 0, 0);

    // Check each day of the week
    for (let i = 0; i < 7; i++) {
      const dayDate = new Date(startOfWeek);
      dayDate.setDate(startOfWeek.getDate() + i);
      const dayKey = dayDate.toISOString().split('T')[0];
      weekStatus[i] = currentUser.streakDates.includes(dayKey);
    }

    return weekStatus;
  };

  const weekDayStatus = getWeekDayStatus();

  const handleLogout = async () => {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);
    setLogoutError(null);
    const token = getToken();

    try {
      if (token) {
        const response = await fetch(`${USERS_ENDPOINT}/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ token }),
        });

        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          throw new Error(data.message || 'Failed to log out.');
        }
      }
    } catch (error) {
      console.error('Logout error:', error);
      setLogoutError(error instanceof Error ? error.message : 'Failed to log out.');
    } finally {
      logout();
      router.push('/auth');
      setIsLoggingOut(false);
    }
  };

  const handleCreateChallenge = async () => {
    const creator = getUserId();
    try {
      const response = await fetch(`${proxy}/api/challenges/universal`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ creator }),
      });
      if (!response.ok) {
        throw new Error('Failed to create challenge');
      }
      alert('Universal challenge created!');
      setHasCommunityChallenge(true);
      refreshCommunityChallengeStatus();
    } catch (error) {
      console.error('Create challenge error:', error);
      alert('Unable to create challenge right now.');
    }
  };

  return (
    <ProtectedRoute>
      <div className={styles.appWrapper}>
          <div className={styles.topBar}>
            <div className={styles.greeting}>
              <h1 className={styles.dashboardHeader}>
                Hi, {isLoadingUser ? 'Loading...' : (currentUser?.name || 'User')}!
              </h1>
              {logoutError && <p className={styles.logoutError}>{logoutError}</p>}
            </div>
            <div className={styles.topActions}>
              <button
                type="button"
                className={styles.profileButton}
                onClick={() => router.push('/friends')}
                aria-label="Friends"
              >
                <svg
                  width="26"
                  height="21"
                  viewBox="0 0 26 21"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M12.4688 10.7373C10.0459 9.68659 7.27473 9.95593 5.08203 11.4551C2.88822 12.9548 1.56095 15.4908 1.54883 18.2158V18.7588C1.54883 18.9379 1.61735 19.1082 1.7373 19.2324C1.85719 19.3563 2.01844 19.4248 2.18457 19.4248H16.6719C16.8377 19.4248 16.9992 19.3564 17.1191 19.2324C17.2391 19.1082 17.3076 18.9378 17.3076 18.7588L17.2852 18.2588L17.2842 18.248L17.2783 17.9473C17.2234 16.4489 16.771 14.993 15.9678 13.7412C15.1112 12.406 13.8935 11.3622 12.4688 10.7383V10.7373ZM17.9414 8.3916C16.4417 8.3923 14.9919 8.93583 13.8418 9.92383C14.941 10.5474 15.9074 11.394 16.6777 12.418C17.48 13.4844 18.0495 14.7154 18.3545 16.0264H24.0635C24.2911 16.0264 24.489 15.834 24.4912 15.5791L24.4531 15.1348L24.4521 15.123V15.1123L24.4443 14.7793C24.3666 13.1191 23.6959 11.5441 22.5576 10.3633C21.4195 9.18274 19.9013 8.48642 18.3018 8.40039L17.9805 8.3916H17.9414ZM9.42383 1.93164C8.55529 1.9317 7.72028 2.28845 7.10352 2.92578C6.48618 3.56382 6.1377 4.4312 6.1377 5.33691C6.13993 6.24163 6.48899 7.10682 7.10547 7.74414C7.72208 8.38128 8.55582 8.73792 9.42383 8.74023C10.2927 8.74023 11.1282 8.38464 11.7451 7.74707C12.3623 7.1091 12.7099 6.24224 12.71 5.33691C12.71 4.43122 12.3624 3.56382 11.7451 2.92578C11.1283 2.28823 10.2928 1.93164 9.42383 1.93164ZM17.9502 1.58594C17.2522 1.58799 16.5815 1.87539 16.0859 2.38867C15.5899 2.90264 15.3096 3.60091 15.3096 4.33008C15.3096 5.05814 15.5888 5.75491 16.083 6.26855C16.5769 6.78201 17.2456 7.07127 17.9424 7.0752H17.9785C18.6766 7.06923 19.3459 6.77707 19.8389 6.26074C20.332 5.74397 20.6084 5.04464 20.6045 4.31543C20.6007 3.58626 20.3169 2.88983 19.8184 2.37891C19.3202 1.86814 18.6483 1.58416 17.9502 1.58594ZM18.6055 18.7588C18.6055 19.2842 18.4038 19.7901 18.042 20.1641C17.68 20.5381 17.1874 20.75 16.6719 20.75H2.18457C1.66879 20.75 1.17556 20.5383 0.813477 20.1641C0.451682 19.7901 0.25 19.2842 0.25 18.7588V18.2227L0.259766 17.8252C0.346498 15.8443 1.03144 13.9366 2.22559 12.374C3.38537 10.8567 4.96472 9.74586 6.74805 9.18164C5.80272 8.4773 5.14728 7.42352 4.92773 6.23047C4.67356 4.84909 5.02923 3.4205 5.89844 2.33496C6.76816 1.2492 8.06302 0.618279 9.43164 0.618164C10.8006 0.618164 12.0962 1.24907 12.9658 2.33496C13.8353 3.42051 14.1897 4.84904 13.9355 6.23047C13.7159 7.42303 13.0609 8.47538 12.1162 9.17969C12.2657 9.22706 12.4136 9.27969 12.5605 9.33496C13.392 8.5028 14.3928 7.87405 15.4893 7.49609C14.7294 6.86907 14.2161 5.97184 14.0586 4.97168C13.8738 3.79644 14.1969 2.59565 14.9453 1.68652C15.694 0.776779 16.7928 0.25 17.9531 0.25C19.1132 0.250003 20.2124 0.776768 20.9609 1.68652C21.7092 2.59563 22.0325 3.79647 21.8477 4.97168C21.6904 5.9714 21.1772 6.86815 20.418 7.49512C21.4843 7.8581 22.4618 8.45707 23.2822 9.25L23.4688 9.43652L23.708 9.68359L23.7002 9.68652C25.0195 11.1649 25.7542 13.1045 25.75 15.1211V15.583C25.75 16.0516 25.5697 16.5022 25.2471 16.8359C24.924 17.1698 24.484 17.3593 24.0234 17.3594H18.5625C18.5893 17.6431 18.6035 17.9278 18.6055 18.2129V18.7588Z"
                    fill="white"
                    stroke="white"
                    strokeWidth="0.5"
                  />
                </svg>
              </button>
              <button
                type="button"
                className={styles.logoutButton}
                onClick={handleLogout}
                disabled={isLoggingOut}
                aria-label="Logout"
              >
                {isLoggingOut ? '…' : '→'}
              </button>
            </div>
          </div>

          {/* Challenge Card */}
          {activeChallenge && challengeSeconds !== null && challengeSeconds > 0 && (
            <div className={styles.challengeCard}>
              <div className={styles.challengeHeader}>
                <span className={styles.challengeIcon}>
                  <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M16.6079 4.49548C16.8992 4.16287 17.3814 4.07462 17.7719 4.28162C18.1619 4.48873 18.3592 4.93704 18.2475 5.36462L16.4575 12.2123H19.3168C19.6227 12.2123 19.9036 12.3693 20.0659 12.6215L20.1284 12.7357L20.1733 12.8568C20.2564 13.1451 20.1882 13.4598 19.9868 13.6898L11.393 23.5013L11.394 23.5023C11.2154 23.7108 10.9552 23.8312 10.6811 23.8324H10.6791C10.5216 23.8318 10.3667 23.7925 10.228 23.7181V23.7172C9.83412 23.5123 9.63639 23.0608 9.75434 22.6322L11.5424 15.7875H8.68306C8.3335 15.7875 8.01588 15.583 7.87153 15.265C7.72726 14.9468 7.78268 14.5731 8.01313 14.3099L16.6079 4.49548ZM9.24458 14.642H11.8725C12.1485 14.642 12.409 14.7696 12.5776 14.9877C12.7463 15.206 12.8045 15.4903 12.7348 15.7572L11.0668 22.1351L18.7543 13.3588H16.1264C15.8502 13.3587 15.5899 13.2305 15.4213 13.0121V13.0111C15.2531 12.7929 15.1954 12.5092 15.2651 12.2426L16.9321 5.86169L9.24458 14.642Z" fill="black" stroke="black" strokeWidth="0.5"/>
                  </svg>
                </span>
                <div>
                  <p className={styles.challengeTitle}>
                    {activeChallenge.type === 'universal'
                      ? 'Community challenge'
                      : `${activeChallenge.creator?.name || 'Someone'} challenged you.`}
                  </p>
                  <p className={styles.challengeSubtitle}>
                    {activeChallenge.type === 'universal'
                      ? 'Recycle something before time runs out:'
                      : 'You have to recycle something in:'}
                  </p>
                </div>
              </div>
              <div className={styles.challengeTimer}>
                {minutesDigits.map((digit, index) => (
                  <div key={`m-${index}`} className={styles.timerDigit}>
                    {digit}
                  </div>
                ))}
                <div className={styles.timerLabelBlock}>m</div>
                <div className={styles.timerGap} />
                {secondsDigits.map((digit, index) => (
                  <div key={`s-${index}`} className={styles.timerDigit}>
                    {digit}
                  </div>
                ))}
                <div className={styles.timerLabelBlock}>s</div>
              </div>
            </div>
          )}

          {/* Points Card */}
          <div className={styles.pointsCard}>
              <div className={styles.pointsCardLeft}>
                  <p className={styles.levelStatus}>Level {currentUser?.level || 1} Recycler</p>
                  <h1 className={styles.pointsValue}>{currentUser?.points || 0} Points</h1>
              </div>
              <div className={styles.pointsCardRight}>
                  <Image
                    src={currentUser?.profilePicture || "/pfp.jpg"}
                    alt="Profile"
                    width={70}
                    height={70}
                    priority
                  />
              </div>
          </div>

          {/* Streak Card */}
          <div className={styles.streakCard}>
            <div className={styles.streakHeader}>
              <span className={styles.streakIcon}>
                <svg width="29" height="34" viewBox="0 0 29 34" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M23.9373 10.6437C23.9373 11.8775 23.2909 13.1114 22.3857 14.0988C23.2909 10.6437 22.3857 7.43543 19.9289 4.72096C18.636 3.36342 14.2398 0.15584 13.3345 0.0320218C12.8171 -0.0911049 12.3003 0.155149 12.0416 0.525793C11.7829 0.89581 11.7829 1.51271 12.0416 1.88334C13.4642 3.73399 11.1364 9.16358 10.361 10.1506C9.58481 11.0144 8.93835 11.8782 8.42161 12.7419C8.80936 11.1381 9.5855 10.3974 8.68031 9.6574C8.29256 9.28738 7.77513 9.16362 7.25771 9.41052C2.86154 11.2612 0.274966 15.0863 0.0169854 19.7752C-0.241723 24.9578 2.47381 30.0168 6.86998 32.6076C7.25773 32.8545 7.77516 32.8545 8.29258 32.6076C8.68033 32.3607 8.93904 31.8669 8.81002 31.3738C8.55131 30.0163 8.42227 29.0293 8.42227 28.2893C12.4307 31.7444 18.896 28.7831 18.3785 23.7242C20.0592 26.3155 19.6714 29.4 18.1198 32.1144C17.6023 33.1014 18.5075 34.2121 19.5424 33.9651C24.7147 32.6076 28.4645 27.6723 28.8522 21.6259C30.0148 7.80608 23.9373 8.29926 23.9373 10.6437Z" fill="black"/>
                </svg>
              </span>
              <h2 className={styles.streakTitle}>
                {currentUser?.streak || 0} Day Streak
              </h2>
            </div>
            <div className={styles.streakDays}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(
                (day, idx) => (
                  <div
                    key={day}
                    className={`${styles.streakDay} ${
                      weekDayStatus[idx] ? styles.streakDayActive : ''
                    }`}
                  >
                    <span className={styles.streakCheck}>
                      {weekDayStatus[idx] ? '✓' : ''}
                    </span>
                    <span>{day}</span>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Level Progression */}
          <div className={styles.levelProgressionSection}>
              <h2 className={styles.sectionHeader}>Level Progression</h2>
              <div className={styles.progressContainer}>
                  <div className={styles.progressItems}>
                      {/* Points Progress */}
                      <div className={styles.progressItem}>
                          <div className={styles.progressInfo}>
                              <div className={styles.progressLeft}>
                                  <svg width="26" height="26" viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <circle cx="13" cy="13" r="13" fill="#9F0538"/>
                                    <g clipPath="url(#clip0_131_1349)">
                                      <path d="M16.2422 11.6494L14.5823 11.4067V11.4066C14.4135 11.3819 14.2677 11.2755 14.1929 11.1222L13.4506 9.60861H13.4504C13.3955 9.49521 13.2998 9.40671 13.1825 9.36081C13.0652 9.31479 12.9348 9.31479 12.8174 9.36081C12.7001 9.40671 12.6044 9.49521 12.5494 9.60861L11.8071 11.1222C11.7322 11.2755 11.5863 11.3821 11.4173 11.4066L9.75768 11.6493V11.6494C9.66454 11.6622 9.57689 11.7013 9.50511 11.7621C9.43334 11.823 9.38048 11.9029 9.35253 11.9929C9.32176 12.083 9.31737 12.1802 9.33995 12.2727C9.36241 12.3653 9.41088 12.4496 9.4796 12.5155L10.6807 13.694H10.6805C10.8019 13.8133 10.8573 13.9844 10.8291 14.1521L10.5454 15.8156V15.8158C10.5282 15.9095 10.5381 16.0062 10.574 16.0946C10.6097 16.1828 10.67 16.2591 10.7478 16.3143C10.8228 16.3697 10.9119 16.4026 11.0048 16.4091C11.0978 16.4156 11.1907 16.3955 11.2726 16.351L12.7572 15.5656C12.9082 15.4862 13.0887 15.4862 13.2397 15.5656L14.7247 16.3513C14.8067 16.3956 14.8995 16.4156 14.9924 16.4092C15.0853 16.4027 15.1746 16.3698 15.2495 16.3146C15.3272 16.2594 15.3875 16.1831 15.4234 16.0948C15.4592 16.0064 15.4691 15.9098 15.4518 15.816L15.1683 14.1527H15.1685C15.14 13.9849 15.1952 13.8139 15.3164 13.6945L16.5177 12.5158C16.5864 12.4498 16.6349 12.3656 16.6574 12.2729C16.6798 12.1804 16.6754 12.0832 16.6447 11.9931C16.6171 11.9035 16.5646 11.8237 16.4933 11.7628C16.422 11.702 16.335 11.6626 16.2422 11.6494Z" fill="white"/>
                                      <path d="M13 5.65283C11.0514 5.65283 9.1825 6.42689 7.80469 7.8048C6.42675 9.18261 5.65272 11.0514 5.65272 13.0001C5.65272 14.9489 6.42678 16.8176 7.80469 18.1954C9.1825 19.5734 11.0512 20.3474 13 20.3474C14.9487 20.3474 16.8175 19.5733 18.1953 18.1954C19.5732 16.8176 20.3473 14.9489 20.3473 13.0001C20.3451 11.0521 19.5703 9.1848 18.1929 7.8073C16.8156 6.42986 14.9479 5.65508 13.0001 5.65289L13 5.65283ZM13 19.8225C11.1906 19.8225 9.45531 19.1038 8.17562 17.8242C6.89622 16.5448 6.17734 14.8095 6.17734 13.0002C6.17734 11.1907 6.89622 9.45549 8.17562 8.1758C9.45503 6.89611 11.1904 6.17752 13 6.17752C14.8093 6.17752 16.5447 6.89639 17.8241 8.1758C19.1036 9.45521 19.8223 11.1906 19.8223 13.0002C19.8203 14.8089 19.1009 16.543 17.8218 17.8221C16.5428 19.1011 14.8087 19.8205 13 19.8225L13 19.8225Z" fill="white"/>
                                      <path d="M13 6.70255C11.3297 6.70255 9.72781 7.36598 8.54687 8.54701C7.36594 9.72805 6.70241 11.3299 6.70241 13.0001C6.70241 14.6703 7.36584 16.272 8.54687 17.4533C9.72791 18.6343 11.3297 19.2979 13 19.2979C14.6702 19.2979 16.2719 18.6343 17.4531 17.4533C18.6342 16.2722 19.2977 14.6704 19.2977 13.0001C19.2958 11.3305 18.6316 9.72983 17.451 8.5492C16.2704 7.36855 14.6697 6.70436 13.0001 6.70251L13 6.70255ZM7.75187 13C7.75187 13.1449 7.63432 13.2624 7.48942 13.2624C7.34453 13.2624 7.2271 13.1449 7.2271 13C7.2271 12.908 7.22917 12.8165 7.23344 12.7253H7.23332C7.24016 12.5804 7.3632 12.4684 7.5081 12.4751C7.653 12.482 7.76494 12.605 7.7581 12.7499C7.75395 12.8328 7.75187 12.9163 7.75187 13ZM7.90227 11.7505V11.7504C7.87346 11.868 7.76799 11.9506 7.64689 11.9504C7.62565 11.9505 7.60453 11.9479 7.58391 11.9428C7.44328 11.9083 7.3571 11.7663 7.39152 11.6256C7.69731 10.3695 8.41656 9.25262 9.43387 8.45493C10.4511 7.65721 11.7071 7.22471 12.9998 7.22727C13.1447 7.22727 13.2621 7.34471 13.2621 7.4896C13.2621 7.6345 13.1447 7.75205 12.9998 7.75205C11.8247 7.74986 10.6829 8.14305 9.75824 8.86827C8.83356 9.59349 8.17974 10.6087 7.90206 11.7505L7.90227 11.7505ZM16.8876 12.8905L15.6865 14.0687L15.9716 15.729C16.016 15.9826 15.9635 16.2436 15.8247 16.4605C15.6859 16.6774 15.4708 16.8343 15.2219 16.9002C14.973 16.966 14.7085 16.9361 14.4806 16.8163L12.9956 16.0309L11.519 16.8154C11.2912 16.935 11.0268 16.9649 10.7782 16.8991C10.5294 16.8333 10.3143 16.6766 10.1755 16.4599C10.0366 16.2433 9.98398 15.9825 10.0282 15.7289L10.3116 14.0654L9.11215 12.8914H9.11203C8.92819 12.7111 8.81809 12.4688 8.80356 12.2117C8.78903 11.9547 8.87094 11.7014 9.0333 11.5016C9.19577 11.3018 9.42686 11.1697 9.68148 11.1314L11.3416 10.8884L12.0782 9.37882C12.1911 9.14738 12.3869 8.96682 12.6268 8.87307C12.8667 8.77944 13.133 8.77944 13.3729 8.87307C13.6128 8.96682 13.8085 9.14736 13.9214 9.37882L14.6637 10.8924L16.3181 11.1316V11.1318C16.5727 11.17 16.8039 11.302 16.9663 11.5019C17.1286 11.7017 17.2105 11.9549 17.196 12.212C17.1815 12.4691 17.0715 12.7115 16.8875 12.8917L16.8876 12.8905Z" fill="white"/>
                                    </g>
                                    <defs>
                                      <clipPath id="clip0_131_1349">
                                        <rect width="16" height="16" fill="white" transform="translate(5 5)"/>
                                      </clipPath>
                                    </defs>
                                  </svg>
                                  <span className={styles.progressLabel}>Points</span>
                              </div>
                              <span className={styles.progressValue}>
                                {currentUser?.points || 0}/{currentUser?.nextLevelAt.points || 0}
                              </span>
                          </div>
                          <div className={styles.progressBar}>
                              <div className={styles.progressFill} style={{width: `${pointsProgress}%`}}></div>
                          </div>
                      </div>

                      {/* Items Recycled Progress */}
                      <div className={styles.progressItem}>
                          <div className={styles.progressInfo}>
                              <div className={styles.progressLeft}>
                                  <svg width="26" height="26" viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <circle cx="13" cy="13" r="13" fill="#F46A1F"/>
                                    <path fillRule="evenodd" clipRule="evenodd" d="M7.63375 9.33598L10.7542 11.1799L12.6455 7.91767C12.0308 7.11395 11.369 6.45198 10.6125 6.02642C9.57234 5.97918 8.10662 8.48492 7.63387 9.3361L7.63375 9.33598ZM14.2528 10.0452C14.0637 10.1398 13.8273 10.2816 13.6382 10.3761C14.5365 10.3761 15.3876 10.4234 16.2859 10.4707C16.7114 9.61967 17.137 8.76871 17.5624 7.96486C17.3733 8.05947 17.1841 8.20131 16.9478 8.2958C16.5222 7.58658 16.0495 6.59377 15.4348 6.02639H11.2742C12.6926 7.1138 13.5909 8.39039 14.2528 10.0451L14.2528 10.0452ZM15.1984 16.0496V15.3877C14.7256 16.1442 14.3001 16.8534 13.8273 17.6099C14.3473 18.4136 14.8202 19.2174 15.3402 20.0211V19.3119C16.1913 19.2646 17.2787 19.3591 18.0824 19.1228L20.1627 15.4822C18.5079 16.1914 16.9477 16.3332 15.1983 16.0495L15.1984 16.0496ZM19.0753 10.7071L15.9548 12.4564L17.846 15.7661C18.8389 15.6243 19.7373 15.3879 20.4937 14.9624C21.0138 14.0169 19.5954 11.5109 19.0754 10.7074L19.0753 10.7071ZM9.47744 13.8749C9.71389 14.0167 9.90297 14.1113 10.0921 14.2532C9.66653 13.4494 9.241 12.693 8.86281 11.9365C7.91725 11.9365 6.97156 11.9837 6.02603 12.0311C6.21512 12.173 6.40431 12.2676 6.64066 12.4094C6.21512 13.1186 5.6005 14.0642 5.41141 14.8679L7.49172 18.5085C7.77541 16.6646 8.39003 15.2463 9.47744 13.8751V13.8749ZM12.1724 19.9268L12.2196 16.3336H8.43712C8.05883 17.2319 7.82249 18.1775 7.82249 19.0286C8.34252 19.9741 11.2266 19.9741 12.1722 19.9269L12.1724 19.9268Z" fill="white"/>
                                  </svg>
                                  <span className={styles.progressLabel}>Items Recycled</span>
                              </div>
                              <span className={styles.progressValue}>
                                {currentUser?.itemsRecycled || 0}/{currentUser?.nextLevelAt.items || 0}
                              </span>
                          </div>
                          <div className={styles.progressBar}>
                              <div className={styles.progressFill} style={{width: `${itemsProgress}%`}}></div>
                          </div>
                      </div>

                      {/* CO2 Reduced Progress */}
                      <div className={styles.progressItem}>
                          <div className={styles.progressInfo}>
                              <div className={styles.progressLeft}>
                                  <svg width="26" height="26" viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg">
                                    <circle cx="13" cy="13" r="13" fill="#92AF26"/>
                                    <path d="M10.019 14.6638C10.2098 13.8861 7.562 12.3403 5.09059 13.4018C5.30531 14.6638 5.88965 15.7992 6.73415 16.6915C8.13209 15.6826 9.92103 15.4917 10.0188 14.6639L10.019 14.6638Z" fill="white"/>
                                    <path d="M7.40715 11.5581C7.55266 11.5868 7.70293 11.5963 7.85087 11.5868C8.22537 11.563 8.7764 11.4151 8.27543 10.7018C8.27543 10.7018 6.86565 9.29909 8.06071 9.24906L8.35649 9.21085C8.9218 9.13931 9.42277 9.5806 9.42277 10.1531C9.42277 10.4036 9.62553 10.6063 9.87602 10.6063C10.1265 10.6063 10.3293 10.4036 10.3293 10.1531V9.37538C10.3293 9.05335 10.4938 8.75513 10.7658 8.57863C11.3001 8.22791 12.1566 7.45985 12.3068 6.07153C11.9919 6.02381 11.6723 6 11.3431 6C8.57121 6 6.2168 7.77953 5.35305 10.2581C5.84927 10.8736 6.5148 11.3817 7.40702 11.5582L7.40715 11.5581Z" fill="white"/>
                                    <path d="M11.7343 12.6985C11.794 13.0754 12.023 13.3997 12.3093 13.6527C12.5765 13.8912 12.9295 14.4517 12.92 15.7472C13.1132 14.8144 13.6618 13.9796 14.4586 13.4333V10.1746C13.5092 10.4108 11.4839 11.1049 11.7343 12.6984L11.7343 12.6985Z" fill="white"/>
                                    <path d="M18.1728 13.6979V8.2041C18.1728 7.30957 17.4476 6.58679 16.5555 6.58679C15.6609 6.58679 14.9382 7.31201 14.9382 8.2041V13.6979C13.9721 14.2584 13.3208 15.3009 13.3208 16.4959C13.3208 18.2827 14.7688 19.7306 16.5555 19.7306C18.3423 19.7306 19.7902 18.2826 19.7902 16.4959C19.79 15.2984 19.1387 14.2559 18.1726 13.6977L18.1728 13.6979ZM16.5553 18.8075C15.2815 18.8075 14.2438 17.7698 14.2438 16.496C14.2438 15.6754 14.6875 14.9097 15.4008 14.497L15.8612 14.2298V8.20414C15.8612 7.82242 16.1713 7.50992 16.5554 7.50992C16.9395 7.50992 17.2497 7.81998 17.2497 8.20414V14.2298L17.7101 14.497C18.4233 14.9097 18.8671 15.6754 18.8671 16.496C18.8645 17.7698 17.8292 18.8074 16.5553 18.8074L16.5553 18.8075Z" fill="white"/>
                                    <path d="M19.0625 8.80066H19.7877C19.9189 8.80066 20.0262 8.69336 20.0262 8.56213C20.0262 8.43091 19.9189 8.32361 19.7877 8.32361H19.0625C18.9312 8.32361 18.8239 8.43091 18.8239 8.56213C18.8238 8.69336 18.9312 8.80066 19.0625 8.80066Z" fill="white"/>
                                    <path d="M19.79 9.39685H19.0647C18.9335 9.39685 18.8262 9.50415 18.8262 9.63538C18.8262 9.7666 18.9335 9.8739 19.0647 9.8739H19.79C19.9212 9.8739 20.0285 9.7666 20.0285 9.63538C20.0285 9.50427 19.9212 9.39685 19.79 9.39685Z" fill="white"/>
                                    <path d="M19.79 10.4703H19.0647C18.9335 10.4703 18.8262 10.5776 18.8262 10.7089C18.8262 10.8401 18.9335 10.9474 19.0647 10.9474H19.79C19.9212 10.9474 20.0285 10.8401 20.0285 10.7089C20.0285 10.5776 19.9212 10.4703 19.79 10.4703Z" fill="white"/>
                                    <path d="M19.79 11.5437H19.0647C18.9335 11.5437 18.8262 11.651 18.8262 11.7822C18.8262 11.9135 18.9335 12.0208 19.0647 12.0208H19.79C19.9212 12.0208 20.0285 11.9135 20.0285 11.7822C20.0285 11.651 19.9212 11.5437 19.79 11.5437Z" fill="white"/>
                                    <path d="M19.79 12.6172H19.0647C18.9335 12.6172 18.8262 12.7245 18.8262 12.8557C18.8262 12.9869 18.9335 13.0942 19.0647 13.0942H19.79C19.9212 13.0942 20.0285 12.9869 20.0285 12.8557C20.0285 12.7245 19.9212 12.6172 19.79 12.6172Z" fill="white"/>
                                    <path d="M12.7981 17.4359C12.5143 17.1306 12.3878 16.7251 12.4236 16.2312C12.5381 14.6734 12.1588 14.1582 11.9918 14.0104C11.5863 13.6501 11.3334 13.2208 11.2619 12.7723C11.1736 12.2093 11.3001 11.6893 11.6341 11.229C12.3235 10.2843 13.7571 9.84777 14.4584 9.68565V8.2019C14.4584 7.80115 14.5729 7.42896 14.7661 7.10937L14.7232 6.97106C14.1316 6.59887 13.4732 6.31981 12.7719 6.15759C12.5859 7.72962 11.5982 8.59559 11.0234 8.97241C10.8851 9.0631 10.8039 9.21337 10.8039 9.37072V10.1507C10.8039 10.6636 10.3864 11.0811 9.87357 11.0811C9.36072 11.0811 8.94082 10.6636 8.94082 10.1507C8.94082 9.89074 8.73086 9.67847 8.47329 9.67847C8.4518 9.67847 8.43276 9.68091 8.41127 9.68323L8.11074 9.71899C8.2062 9.89551 8.40651 10.1603 8.60927 10.3607L8.63795 10.3917L8.6642 10.4252C8.95522 10.8402 9.02676 11.2124 8.87416 11.5297C8.76686 11.7491 8.50916 12.0211 7.87941 12.0616C7.83168 12.0641 7.78395 12.0664 7.73623 12.0664C7.59548 12.0664 7.45241 12.0521 7.31397 12.0259C6.50051 11.8661 5.78969 11.4509 5.18848 10.7926C5.06445 11.2864 5 11.8041 5 12.3359C5 12.5315 5.01196 12.7247 5.02869 12.9156C5.60841 12.6842 6.22619 12.5626 6.86547 12.5626C8.39453 12.5626 9.7185 13.2306 10.2339 13.8889C10.5106 14.2444 10.5297 14.5449 10.4867 14.7452C10.3842 15.48 9.62074 15.8067 8.73574 16.1812C8.20852 16.4078 7.61221 16.6655 7.08499 17.0305C7.345 17.269 7.62649 17.4861 7.92471 17.677V19.1058C7.92471 19.4064 8.168 19.6498 8.47096 19.6498C8.7715 19.6498 9.0149 19.4065 9.0149 19.1058V18.2351C9.26295 18.3329 9.51587 18.4164 9.77821 18.4832V19.7761C9.77821 20.0767 10.0215 20.3224 10.3221 20.3224C10.6251 20.3224 10.8684 20.0767 10.8684 19.7761V18.6574C11.0259 18.6693 11.1809 18.6764 11.3407 18.6764C11.4385 18.6764 11.5339 18.674 11.6317 18.6692V19.4994C11.6317 19.7999 11.875 20.0433 12.1756 20.0433C12.4786 20.0433 12.7219 19.8 12.7219 19.4994V18.5237C12.9318 18.4759 13.1394 18.4187 13.3421 18.3519C13.2086 18.1253 13.0988 17.8819 13.0177 17.6267C12.9366 17.5694 12.8626 17.5051 12.7982 17.4359L12.7981 17.4359Z" fill="white"/>
                                  </svg>
                                  <span className={styles.progressLabel}>CO2 Reduced</span>
                              </div>
                              <span className={styles.progressValue}>
                                {currentUser?.co2KgReduced.toFixed(2) || '0.00'}/{currentUser?.nextLevelAt.co2Kg.toFixed(2) || '0.00'} kg
                              </span>
                          </div>
                          <div className={styles.progressBar}>
                              <div className={styles.progressFill} style={{width: `${co2Progress}%`}}></div>
                          </div>
                      </div>
                  </div>
              </div>
          </div>

          {/* Leaderboard */}
          <div className={styles.leaderboardSection}>
              <div className={styles.leaderboardHeader}>
                  <h2 className={styles.sectionHeader}>Leaderboard</h2>
                  <span className={styles.sortIndicator}>
                    {leaderboardType === 'users' ? 'Points ↑' : 'Total Points ↑'}
                  </span>
              </div>

              {/* Tabs */}
              <div className={styles.leaderboardTabs}>
                <button
                  type="button"
                  className={`${styles.leaderboardTab} ${leaderboardType === 'users' ? styles.leaderboardTabActive : ''}`}
                  onClick={() => setLeaderboardType('users')}
                >
                  Users
                </button>
                <button
                  type="button"
                  className={`${styles.leaderboardTab} ${leaderboardType === 'schools' ? styles.leaderboardTabActive : ''}`}
                  onClick={() => setLeaderboardType('schools')}
                >
                  Schools
                </button>
              </div>

              {/* User Leaderboard */}
              {leaderboardType === 'users' && (
                <div className={styles.leaderboardList}>
                  {(showAllLeaderboard ? leaderboard : leaderboard.slice(0, 3)).map((user) => (
                    <div key={user._id} className={styles.leaderboardItem}>
                      <Image
                        src={user.profilePicture || '/pfp.jpg'}
                        alt={user.name}
                        width={48}
                        height={48}
                        className={styles.leaderboardAvatar}
                      />
                      <div className={styles.leaderboardText}>
                      <span className={styles.leaderboardName}>{user.name}</span>
                        <span className={styles.leaderboardSub}>{user.username}</span>
                    </div>
                    <span className={styles.leaderboardPoints}>{user.points ?? 0} Points</span>
                    </div>
                  ))}
                  {leaderboard.length === 0 && (
                    <p className={styles.leaderboardEmpty}>No users yet.</p>
                  )}
                </div>
              )}

              {/* School Leaderboard */}
              {leaderboardType === 'schools' && (
                <div className={styles.leaderboardList}>
                  {(showAllLeaderboard ? schoolLeaderboard : schoolLeaderboard.slice(0, 3)).map((school, index) => (
                    <div key={index} className={styles.leaderboardItem}>
                      <div className={styles.schoolRank}>#{index + 1}</div>
                      <div className={styles.schoolInfo}>
                        <span className={styles.schoolName}>{school.university}</span>
                        <span className={styles.schoolMeta}>
                          {school.userCount} {school.userCount === 1 ? 'student' : 'students'} • Avg Level {school.avgLevel}
                        </span>
                      </div>
                      <span className={styles.leaderboardPoints}>{school.totalPoints} Points</span>
                    </div>
                  ))}
                  {schoolLeaderboard.length === 0 && (
                    <p className={styles.leaderboardEmpty}>No schools yet.</p>
                  )}
                </div>
              )}

              {((leaderboardType === 'users' && leaderboard.length > 3) ||
                (leaderboardType === 'schools' && schoolLeaderboard.length > 3)) && (
                <button
                  type="button"
                  className={styles.leaderboardToggle}
                  onClick={() => setShowAllLeaderboard((prev) => !prev)}
                >
                  {showAllLeaderboard ? 'Show Less' : 'View More'}
                </button>
              )}
          </div>

          {/* Recycle-A-Thons */}
          <ThonsSection
            events={eventsData}
            showAll={showAllEvents}
            onToggle={() => setShowAllEvents((prev) => !prev)}
            onRefresh={() => {
              fetch(`${proxy}/api/thons`)
                .then((res) => res.json())
                .then((data) => setEventsData(Array.isArray(data.thons) ? data.thons : []))
                .catch((err) => console.error('Recyclathon refresh error:', err));
            }}
            currentUserId={currentUser?._id || ''}
          />

          {hasCommunityChallenge === false && (
            <button
              type="button"
              className={styles.devChallengeButton}
              onClick={handleCreateChallenge}
            >
              Create Universal Challenge
            </button>
          )}

          {/* Recycle Button */}
          <button
            className={styles.recycleButton}
            onClick={() => {
              if (isTransitioning) return;
              setIsTransitioning(true);
              setTimeout(() => {
                router.push('/recycle');
              }, 400);
            }}
          >
            Recycle
          </button>
          {isTransitioning && <div className={styles.fadeOverlay} />}
      </div>
    </ProtectedRoute>
  );
}

function ThonsSection({
  events,
  showAll,
  onToggle,
  onRefresh,
  currentUserId,
}: {
  events: Array<{
    _id: string;
    name: string;
    endDate: string;
    participants: Array<{ _id: string; name: string; username: string }>;
    host?: { _id: string; name: string; username: string };
  }>;
  showAll: boolean;
  onToggle: () => void;
  onRefresh: () => void;
  currentUserId: string;
}) {
  const [isModalOpen, setModalOpen] = useState(false);
  const [formState, setFormState] = useState({
    name: '',
    endDate: '',
  });
  const [createError, setCreateError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [joining, setJoining] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');

    if (!formState.name || !formState.endDate) {
      setCreateError('Please fill in all fields.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${proxy}/api/thons`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formState.name,
          host: currentUserId || getUserId(),
          endDate: formState.endDate,
        }),
      });
      if (!response.ok) {
        throw new Error('Failed to create recyclathon');
      }
      setFormState({ name: '', endDate: '' });
      setModalOpen(false);
      onRefresh();
    } catch (error) {
      console.error('Create recyclathon error:', error);
      setCreateError('Unable to create recyclathon right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoin = async (thonId: string) => {
    if (!currentUserId) return;
    setJoining(thonId);
    try {
      const response = await fetch(`${proxy}/api/thons/${thonId}/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: currentUserId }),
      });
      if (!response.ok) {
        throw new Error('Failed to join recyclathon');
      }
      onRefresh();
    } catch (error) {
      console.error('Join recyclathon error:', error);
    } finally {
      setJoining(null);
    }
  };

  const visibleEvents = showAll ? events : events.slice(0, 3);

  return (
    <div className={styles.eventsSection}>
      <div className={styles.eventsHeader}>
        <h2 className={styles.sectionHeader}>Recycle-A-Thons</h2>
        <button
          className={styles.addEventButton}
          onClick={() => setModalOpen(true)}
        >
          +
        </button>
      </div>
      <div className={styles.eventsList}>
        {visibleEvents.map((event) => {
          const participantCount = event.participants?.length || 0;
          const isParticipant = event.participants.some(
            (participant) => participant._id === currentUserId
          );
          return (
            <div key={event._id} className={styles.eventItem}>
              <div>
                <p className={styles.eventName}>{event.name}</p>
                <p className={styles.eventMeta}>
                  {participantCount} participants | Ends{' '}
                  {new Date(event.endDate).toLocaleDateString()}
                </p>
              </div>
              <button
                className={styles.joinButton}
                onClick={() => handleJoin(event._id)}
                disabled={isParticipant || joining === event._id}
                style={
                  isParticipant
                    ? { background: '#111', color: '#fff', cursor: 'default' }
                    : undefined
                }
              >
                {isParticipant ? 'Joined' : 'Join'}
              </button>
            </div>
          );
        })}
        {visibleEvents.length === 0 && (
          <p className={styles.leaderboardEmpty}>No active recyclathons.</p>
        )}
      </div>
      {events.length > 3 && (
        <button
          type="button"
          className={styles.leaderboardToggle}
          onClick={onToggle}
        >
          {showAll ? 'Show Less' : 'View More'}
        </button>
      )}

      {isModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCard}>
            <h3>Create Recycle-A-Thon</h3>
            <form onSubmit={handleCreate} className={styles.modalForm}>
              <label>
                Name
                <input
                  type="text"
                  value={formState.name}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, name: e.target.value }))
                  }
                  required
                />
              </label>
              <label>
                End Date
                <input
                  type="datetime-local"
                  value={formState.endDate}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, endDate: e.target.value }))
                  }
                  required
                />
              </label>
              {createError && <p className={styles.modalError}>{createError}</p>}
              <div className={styles.modalActions}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className={styles.modalClose}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={styles.modalSubmit}
                >
                  {isSubmitting ? 'Creating…' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
