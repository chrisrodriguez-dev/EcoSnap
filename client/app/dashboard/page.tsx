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

export default function DashboardPage() {
  const router = useRouter();
  const { logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [leaderboard, setLeaderboard] = useState<Array<{
    _id: string;
    name: string;
    username: string;
    points: number;
    profilePicture?: string;
  }>>([]);

  useEffect(() => {
    const loadLeaderboard = async () => {
      try {
        const response = await fetch(`${USERS_ENDPOINT}/leaderboard`);
        if (!response.ok) {
          throw new Error('Failed to fetch leaderboard');
        }
        const data = await response.json();
        setLeaderboard(Array.isArray(data.users) ? data.users : []);
      } catch (error) {
        console.error('Leaderboard fetch error:', error);
      }
    };

    loadLeaderboard();
  }, []);

  useEffect(() => {
    const userId = getUserId();
    if (!userId) {
      return;
    }

    const loadCurrentUser = async () => {
      try {
        const response = await fetch(`${USERS_ENDPOINT}/user?userId=${userId}`);
        if (!response.ok) {
          throw new Error('Failed to fetch current user');
        }
        const data = await response.json();
        const user = data.user;
        const today = new Date();
        const weekdayName = today.toLocaleDateString(undefined, {
          weekday: 'long',
        });
        console.log('Today is', weekdayName);
        const totalStreak = user?.streak || 0;
        console.log('Current streak total:', totalStreak);
        const streakDays: string[] = [];
        for (let i = totalStreak - 1; i >= 0; i--) {
          const day = new Date(today);
          day.setDate(day.getDate() - i);
          streakDays.push(
            day.toLocaleDateString(undefined, { weekday: 'long' })
          );
        }
        if (streakDays.length > 0) {
          console.log('Current streak days this week:', streakDays);
        } else {
          console.log('No active streak days this week.');
        }
      } catch (error) {
        console.error('Current user fetch error:', error);
      }
    };

    loadCurrentUser();
  }, []);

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

  return (
    <ProtectedRoute>
      <div className={styles.appWrapper}>
          <div className={styles.topBar}>
            <div className={styles.greeting}>
              <h1 className={styles.dashboardHeader}>Hi, Jake!</h1>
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

          {/* Points Card */}
          <div className={styles.pointsCard}>
              <div className={styles.pointsCardLeft}>
                  <p className={styles.levelStatus}>Level 5 Recycler</p>
                  <h1 className={styles.pointsValue}>250 Points</h1>
              </div>
              <div className={styles.pointsCardRight}>
                  <Image src="/pfp.jpg" alt="Profile" width={70} height={70} priority />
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
                              <span className={styles.progressValue}>100/100</span>
                          </div>
                          <div className={styles.progressBar}>
                              <div className={styles.progressFill} style={{width: '100%'}}></div>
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
                              <span className={styles.progressValue}>50/100</span>
                          </div>
                          <div className={styles.progressBar}>
                              <div className={styles.progressFill} style={{width: '50%'}}></div>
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
                              <span className={styles.progressValue}>100</span>
                          </div>
                          <div className={styles.progressBar}>
                              <div className={styles.progressFill} style={{width: '100%'}}></div>
                          </div>
                      </div>
                  </div>
              </div>
          </div>

          {/* Leaderboard */}
          <div className={styles.leaderboardSection}>
              <div className={styles.leaderboardHeader}>
                  <h2 className={styles.sectionHeader}>Leaderboard</h2>
                  <span className={styles.sortIndicator}>Points ↑</span>
              </div>
              <div className={styles.leaderboardList}>
                {leaderboard.slice(0, 5).map((user) => (
                  <div key={user._id} className={styles.leaderboardItem}>
                    <Image
                      src={user.profilePicture || '/pfp.jpg'}
                      alt={user.name}
                      width={48}
                      height={48}
                      className={styles.leaderboardAvatar}
                    />
                    <span className={styles.leaderboardName}>{user.name}</span>
                    <span className={styles.leaderboardPoints}>{user.points ?? 0} Points</span>
                  </div>
                ))}
                {leaderboard.length === 0 && (
                  <p className={styles.leaderboardEmpty}>No users yet.</p>
                )}
              </div>
          </div>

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
