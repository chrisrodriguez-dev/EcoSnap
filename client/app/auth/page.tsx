'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/AuthContext';
import styles from './auth.module.css';
import { proxy } from '../calls-config';

type ActiveForm = 'login' | 'signup' | null;
const FORM_ANIMATION_DURATION = 400;
const API_BASE = proxy;
const USERS_ENDPOINT = `${API_BASE}/api/users`;

export default function AuthLandingPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading, login } = useAuth();
  const [activeForm, setActiveForm] = useState<ActiveForm>(null);
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [loginData, setLoginData] = useState({
    username: '',
    password: '',
  });
  const [signupData, setSignupData] = useState({
    name: '',
    username: '',
    phoneNumber: '',
    university: '',
    password: '',
    confirmPassword: '',
  });
  const [loginError, setLoginError] = useState('');
  const [signupError, setSignupError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [signupLoading, setSignupLoading] = useState(false);

  const closeTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, isLoading, router]);

  const animateFormIn = () => {
    if (typeof window !== 'undefined') {
      requestAnimationFrame(() => setIsFormVisible(true));
    } else {
      setIsFormVisible(true);
    }
  };

  const openForm = (form: ActiveForm) => {
    if (!form) {
      return;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setActiveForm(form);
    setLoginError('');
    setSignupError('');
    animateFormIn();
  };

  const closeForm = () => {
    if (!activeForm) {
      return;
    }
    setIsFormVisible(false);
    setLoginError('');
    setSignupError('');
    closeTimerRef.current = setTimeout(() => {
      setActiveForm(null);
      closeTimerRef.current = null;
    }, FORM_ANIMATION_DURATION);
  };

  const handleLoginChange = (e: ChangeEvent<HTMLInputElement>) => {
    setLoginData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSignupChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSignupData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const response = await fetch(`${USERS_ENDPOINT}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(loginData),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || 'Login failed');
      }

      const data = await response.json();
      login(data.token, data.user._id);
      router.push('/dashboard');
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : 'Unable to log in.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleSignupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSignupError('');

    if (signupData.password !== signupData.confirmPassword) {
      setSignupError('Passwords do not match.');
      return;
    }

    if (signupData.password.length < 8) {
      setSignupError('Password must be at least 8 characters long.');
      return;
    }

    setSignupLoading(true);

    try {
      const response = await fetch(`${USERS_ENDPOINT}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: signupData.name,
          username: signupData.username,
          phoneNumber: signupData.phoneNumber,
          university: signupData.university,
          password: signupData.password,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || 'Signup failed');
      }

      const data = await response.json();
      login(data.token, data.user._id);
      router.push('/dashboard');
    } catch (error) {
      setSignupError(error instanceof Error ? error.message : 'Unable to sign up.');
    } finally {
      setSignupLoading(false);
    }
  };

  if (isLoading) {
    return <div>Checking session…</div>;
  }

  const isSignupForm = activeForm === 'signup';
  const isLoginForm = activeForm === 'login';
  const shouldRenderForm = activeForm !== null;
  const overlayClassName = [
    styles.formOverlay,
    isFormVisible ? styles.formOverlayVisible : '',
  ]
    .filter(Boolean)
    .join(' ');
  const formCardClassName = [
    styles.formCard,
    isFormVisible ? styles.formCardVisible : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={styles.authWrapper}>
      <Image
        src="/env_photo.png"
        alt="Eco-friendly collage"
        fill
        priority
        className={styles.authBackgroundImage}
      />
      <div className={styles.authContainer}>
        <h1 className={styles.authHeader}>Eco Snap</h1>
        <div className={styles.logoWrap}>
          <Image
            src="/icon_big.png"
            alt="EcoSnap logo"
            width={220}
            height={220}
            priority
          />
        </div>

        <div className={styles.authLogo}></div>

        <div className={styles.authButtons}>
          <button className={styles.create} onClick={() => openForm('signup')}>
            CREATE AN ACCOUNT
          </button>
          <button className={styles.signin} onClick={() => openForm('login')}>
            SIGN IN
          </button>
        </div>
      </div>

      {shouldRenderForm && (
        <div className={overlayClassName}>
          <form
            className={formCardClassName}
            onSubmit={isLoginForm ? handleLoginSubmit : handleSignupSubmit}
          >
            <button
              type="button"
              className={styles.formClose}
              onClick={closeForm}
              aria-label="Close form"
            >
              ↓
            </button>
            <h2 className={styles.formTitle}>
              {isLoginForm ? 'Sign in' : 'Create your account'}
            </h2>
            {(loginError && isLoginForm) && <p className={styles.formError}>{loginError}</p>}
            {(signupError && isSignupForm) && <p className={styles.formError}>{signupError}</p>}

            <div className={styles.formFields}>
              {isSignupForm ? (
                <>
                  <label htmlFor="name">Full name</label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={signupData.name}
                    onChange={handleSignupChange}
                  />

                  <label htmlFor="username">Username</label>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    required
                    value={signupData.username}
                    onChange={handleSignupChange}
                  />

                  <label htmlFor="phoneNumber">Phone number</label>
                  <input
                    id="phoneNumber"
                    name="phoneNumber"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={signupData.phoneNumber}
                    onChange={handleSignupChange}
                  />

                  <label htmlFor="university">University</label>
                  <input
                    id="university"
                    name="university"
                    type="text"
                    autoComplete="organization"
                    required
                    value={signupData.university}
                    onChange={handleSignupChange}
                  />

                  <label htmlFor="password">Password</label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={signupData.password}
                    onChange={handleSignupChange}
                  />

                  <label htmlFor="confirmPassword">Confirm password</label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={signupData.confirmPassword}
                    onChange={handleSignupChange}
                  />
                </>
              ) : (
                <>
                  <label htmlFor="loginUsername">Username</label>
                  <input
                    id="loginUsername"
                    name="username"
                    type="text"
                    autoComplete="username"
                    required
                    value={loginData.username}
                    onChange={handleLoginChange}
                  />

                  <label htmlFor="loginPassword">Password</label>
                  <input
                    id="loginPassword"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={loginData.password}
                    onChange={handleLoginChange}
                  />
                </>
              )}
            </div>

            <button
              type="submit"
              className={styles.formSubmit}
              disabled={isLoginForm ? loginLoading : signupLoading}
            >
              {isLoginForm
                ? loginLoading
                  ? 'Signing in...'
                  : 'Sign in'
                : signupLoading
                ? 'Creating account...'
                : 'Sign up'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
