'use client';

import { useEffect, useState } from 'react';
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
  }, []);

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

          {/* Challenge Card */}
          {activeChallenge && challengeSeconds !== null && challengeSeconds > 0 && (
            <div className={styles.challengeCard}>
              <div className={styles.challengeHeader}>
                <span className={styles.challengeIcon}>⚡</span>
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
              <span className={styles.streakIcon}>🔥</span>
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
                                  <div className={styles.iconCircle} style={{backgroundColor: '#FF4D67'}}>
                                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                          <circle cx="8" cy="8" r="6" fill="white"/>
                                      </svg>
                                  </div>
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
                                  <div className={styles.iconCircle} style={{backgroundColor: '#FF8C42'}}>
                                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                          <path d="M8 4L6 8h4l-2 4" stroke="white" strokeWidth="2" fill="none"/>
                                      </svg>
                                  </div>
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
                                  <div className={styles.iconCircle} style={{backgroundColor: '#5EF16F'}}>
                                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                          <path d="M8 2C8 2 5 4 5 7c0 1.5 1 3 3 3s3-1.5 3-3c0-3-3-5-3-5z" fill="#09140B"/>
                                      </svg>
                                  </div>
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

          <button
            type="button"
            className={styles.devChallengeButton}
            onClick={handleCreateChallenge}
          >
            Create Universal Challenge
          </button>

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
