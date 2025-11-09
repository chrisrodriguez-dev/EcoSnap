'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import styles from './friends.module.css';
import { ProtectedRoute } from '@/lib/auth/ProtectedRoute';
import { proxy } from '../calls-config';
import { getUserId } from '@/lib/auth/utils';

type Friend = {
  _id: string;
  name: string;
  username: string;
  profilePicture?: string | null;
};

export default function FriendsPage() {
  const router = useRouter();
  const currentUserId = getUserId();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [challenging, setChallenging] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    const loadUsers = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`${proxy}/api/users/all`);
        if (!response.ok) {
          throw new Error('Failed to fetch users');
        }
        const data = await response.json();
        if (Array.isArray(data.users)) {
          setFriends(data.users);
        } else {
          setFriends([]);
        }
      } catch (err) {
        console.error('Friends fetch error:', err);
        setError('Unable to load users right now.');
      } finally {
        setLoading(false);
      }
    };

    loadUsers();
  }, [currentUserId]);

  const handleChallenge = async (recipientId: string) => {
    if (!currentUserId || recipientId === currentUserId) {
      return;
    }

    setChallenging(recipientId);
    setStatusMessage(null);
    try {
      const response = await fetch(`${proxy}/api/challenges/direct`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          creator: currentUserId,
          recipient: recipientId,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create challenge');
      }

      setStatusMessage('Challenge sent! One hour on the clock.');
    } catch (err) {
      console.error('Challenge creation error:', err);
      setStatusMessage('Unable to send challenge right now.');
    } finally {
      setChallenging(null);
    }
  };

  return (
    <ProtectedRoute>
      <div className={styles.screen}>
        <div className={styles.device}>
          <div className={styles.topRow}>
            <button
              type="button"
              className={styles.backButton}
              onClick={() => router.back()}
              aria-label='Back to dashboard'
            >
              ←
            </button>
            <h1 className={styles.pageTitle}>People</h1>
          </div>

          <div className={styles.listCard}>
            {loading && <p className={styles.helperText}>Loading friends…</p>}
            {error && <p className={styles.helperText}>{error}</p>}
            {!loading && !error && friends.length === 0 && (
              <p className={styles.helperText}>No other users yet.</p>
            )}

            {friends.map((friend) => {
              const isSelf = friend._id === currentUserId;
              return (
                <div key={friend._id} className={styles.friendItem}>
                  <div className={styles.friendInfo}>
                    <Image
                      src={friend.profilePicture || '/pfp.jpg'}
                      alt={friend.name}
                      width={48}
                      height={48}
                      className={styles.friendAvatar}
                    />
                    <div>
                      <p className={styles.friendName}>{friend.name}</p>
                      <p className={styles.friendUsername}>@{friend.username}</p>
                    </div>
                  </div>
                  <button
                    type='button'
                    className={styles.challengeButton}
                    onClick={() => handleChallenge(friend._id)}
                    disabled={isSelf || challenging === friend._id}
                  >
                    {isSelf ? 'You' : challenging === friend._id ? 'Sending…' : 'Challenge'}
                  </button>
                </div>
              );
            })}
          </div>
          {statusMessage && <p className={styles.statusMessage}>{statusMessage}</p>}
        </div>
      </div>
    </ProtectedRoute>
  );
}
