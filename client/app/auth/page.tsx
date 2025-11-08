'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/AuthContext';

import styles from './auth.module.css'

export default function AuthLandingPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return <div>Checking session…</div>;
  }

  return (
    <div className={styles.authWrapper}>
      <img src="/env_photo.png" alt="" />
      <div className={styles.authContainer}>

        <h1 className={styles.authHeader}>Eco Snap</h1>

        <div className={styles.authLogo}></div>

        <div className={styles.authButtons}>
          <button className={styles.create}>CREATE AN ACCOUNT</button>
          <button className={styles.signin}>SIGN IN</button>
        </div>
      </div>

    </div>
  );
}
