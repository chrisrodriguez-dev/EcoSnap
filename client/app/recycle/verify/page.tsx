"use client";

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ProtectedRoute } from '@/lib/auth/ProtectedRoute';
import { proxy } from '@/app/calls-config';
import { getUserId } from '@/lib/auth/utils';
import styles from './verify.module.css';

type VerificationData = {
  itemName?: string;
  recyclable: string;
  preparation?: string;
  location?: string;
  impact?: string;
  points?: number;
  summary?: string;
  details?: Record<string, unknown>;
  imageUrl?: string;
  dropOffLocation?: string;
  materialType?: string;
  quantity?: number;
  notes?: string;
  co2KgDelta?: number;
  preprocessingTip?: string;
};

export default function VerifyPage() {
  return (
    <Suspense fallback={null}>
      <VerifyContent />
    </Suspense>
  );
}

function VerifyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isClosing, setIsClosing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const data: VerificationData | null = useMemo(() => {
    const dataParam = searchParams.get('data');
    if (!dataParam) {
      return null;
    }
    try {
      return JSON.parse(decodeURIComponent(dataParam));
    } catch (error) {
      console.error('Failed to parse verification data:', error);
      return null;
    }
  }, [searchParams]);

  useEffect(() => {
    if (!data) {
      router.push('/recycle');
    }
  }, [data, router]);

  const handleRecycled = async () => {
    if (isClosing || isSubmitting || !data) return;

    const userId = getUserId();
    if (!userId) {
      router.push('/auth');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`${proxy}/api/recycle/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          materialType: data.materialType,
          quantity: data.quantity,
          dropOffLocation: data.dropOffLocation,
          notes: data.notes,
          imageUrl: data.imageUrl,
          points: data.points,
          summary: data.summary || data.impact,
          location: data.location,
          recyclable: data.recyclable,
          details: data.details,
          co2KgDelta: data.co2KgDelta,
          preprocessingTip: data.preprocessingTip,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to confirm recycle');
      }

      setIsClosing(true);
  
    // Retrieve full recycle data from sessionStorage
    const recycleDataStr = sessionStorage.getItem('recycleData');

    setTimeout(() => {
        if (recycleDataStr) {
        // Pass the recycle data to success page via URL
        router.push(`/recycle/success?data=${encodeURIComponent(recycleDataStr)}`);
      } else {
        // Fallback if no data found
        router.push('/recycle/success');
        }
    }, 400);
    } catch (error) {
      console.error('Recycle confirmation failed:', error);
      setIsSubmitting(false);
      setIsClosing(false);
      alert('Unable to confirm recycle. Please try again.');
    }
  };

  const handleClose = () => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(() => {
      router.push('/dashboard');
    }, 400);
  };

  if (!data) {
    return null;
  }

  const isRecyclable = data.recyclable?.toLowerCase() == 'yes';
  console.log(data.recyclable?.toLowerCase())
  return (
    <ProtectedRoute>
      <div className={styles.screen}>
        <div className={`${styles.fadeContainer} ${isClosing ? styles.fadeOut : ''}`}>
          <div className={styles.device}>
            <div className={styles.topBar}>
              <button
                type="button"
                className={styles.backButton}
                onClick={() => {
                  if (isClosing) return;
                  setIsClosing(true);
                  setTimeout(() => {
                    router.push('/recycle');
                  }, 400);
                }}
                aria-label="Back to camera"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 12H5M12 19l-7-7 7-7"/>
                </svg>
              </button>
            </div>

            <div className={styles.content}>
              {isRecyclable ? (
                <>
                  {/* Recyclable Item View */}
                  <h1 className={styles.itemName}>{data.itemName || 'Item'}</h1>

                  <div className={styles.infoCard}>
                    {/* Preparation Section */}
                    <div className={styles.section}>
                      <div className={styles.sectionHeader}>
                        <div className={styles.iconCircle}>
                          <svg width="36" height="32" viewBox="0 0 36 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path fillRule="evenodd" clipRule="evenodd" d="M14.6792 5.17556V4.19169C14.6792 3.4085 15.0291 2.6575 15.6523 2.1045C16.2744 1.55055 17.1189 1.2395 18.0004 1.2395C18.8815 1.2395 19.7261 1.55054 20.3482 2.1045C20.9714 2.65748 21.3213 3.40844 21.3213 4.19169V5.17556H25.7494C26.6305 5.17556 27.4751 5.4866 28.0975 6.04056C28.7207 6.59355 29.0703 7.3445 29.0703 8.12775V27.8078C29.0703 28.5912 28.7207 29.3419 28.0975 29.8949C27.4751 30.4489 26.6305 30.7599 25.7494 30.7599H10.2511C9.37002 30.7599 8.52543 30.4489 7.9033 29.8949C7.27983 29.342 6.93018 28.5913 6.93018 27.8078V8.12775C6.93018 7.34457 7.27982 6.59356 7.9033 6.04056C8.52541 5.48661 9.36995 5.17556 10.2511 5.17556H14.6792ZM16.8932 23.4643L21.6456 19.2399C22.0774 18.8562 22.7791 18.8562 23.2109 19.2399C23.6427 19.6237 23.6427 20.2475 23.2109 20.6313L17.676 25.5513C17.2442 25.936 16.5422 25.936 16.1107 25.5513L12.7895 22.5994C12.3578 22.2156 12.3578 21.5918 12.7895 21.208C13.2213 20.8242 13.923 20.8242 14.3548 21.208L16.8932 23.4643ZM16.8932 16.5762L21.6456 12.3521C22.0774 11.9683 22.7791 11.9683 23.2109 12.3521C23.6427 12.7359 23.6427 13.3596 23.2109 13.7434L17.676 18.6634C17.2442 19.0481 16.5422 19.0481 16.1107 18.6634L12.7895 15.7115C12.3578 15.3277 12.3578 14.7037 12.7895 14.3201C13.2213 13.9363 13.923 13.9363 14.3548 14.3201L16.8932 16.5762ZM22.4284 8.12744H20.2144C19.6033 8.12744 19.1072 7.68652 19.1072 7.14332V4.19144C19.1072 3.9307 18.9911 3.67972 18.7829 3.49563C18.5758 3.31081 18.2937 3.2073 18.0004 3.2073C17.707 3.2073 17.4247 3.31081 17.2176 3.49563C17.0094 3.67971 16.8932 3.93068 16.8932 4.19144V7.14332C16.8932 7.68653 16.3972 8.12744 15.7863 8.12744H13.5723C12.9612 8.12744 12.4652 8.56812 12.4652 9.11132C12.4652 9.65453 12.9612 10.0954 13.5723 10.0954H22.4282C23.039 10.0954 23.5351 9.65452 23.5351 9.11132C23.5351 8.5681 23.039 8.12744 22.4282 8.12744H22.4284Z" fill="black"/>
                          </svg>
                        </div>
                        <h2 className={styles.sectionTitle}>Preparation</h2>
                      </div>
                      <p className={styles.sectionText}>
                        {data.preparation || 'No preparation needed.'}
                      </p>
                    </div>

                    {/* Location Section */}
                    <div className={styles.section}>
                      <div className={styles.sectionHeader}>
                        <div className={styles.iconCircle}>
                          <svg width="35" height="35" viewBox="0 0 35 35" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M27.4081 7.52436C26.4259 5.84258 25.0067 4.42016 23.3319 3.42437C21.6031 2.3987 19.6052 1.85053 17.5939 1.83364C15.5725 1.81682 13.558 2.34153 11.8023 3.34719C10.1107 4.31571 8.67779 5.72158 7.67216 7.38976C6.6294 9.1185 6.06435 11.113 6.03769 13.1309C6.01419 14.826 6.49858 16.4941 7.13061 18.0514C7.88393 19.9112 8.85587 21.6736 9.91865 23.3722C10.9916 25.0876 12.1654 26.7389 13.3929 28.3432C14.4322 29.7053 15.5118 31.0372 16.6285 32.3355C16.8406 32.5809 17.0488 32.8231 17.2641 33.0688C17.3784 33.1967 17.6272 33.1999 17.7383 33.0688C18.5522 32.1203 19.356 31.1617 20.1397 30.1865C21.1386 28.9422 22.1072 27.6775 23.0388 26.3827C24.0209 25.0104 24.9558 23.608 25.8101 22.1516C26.6306 20.7558 27.3773 19.3131 27.9692 17.8027C28.4771 16.5111 28.8708 15.149 28.9546 13.7567C28.9647 13.6087 28.9714 13.464 28.9714 13.3161C28.9714 13.3094 28.9749 13.3027 28.9749 13.2958H28.9754C28.9685 11.2744 28.4272 9.26977 27.4079 7.52421L27.4081 7.52436ZM23.7287 10.447L22.7837 11.392C21.4149 12.7608 20.0426 14.1331 18.6738 15.5018L16.0975 18.0782C15.9696 18.2061 15.7512 18.2061 15.6233 18.0782C15.4449 17.8998 15.2633 17.7182 15.0852 17.5401C14.3015 16.7564 13.5212 15.9761 12.7378 15.1926L11.2747 13.7296C11.1468 13.6017 11.1468 13.3833 11.2747 13.2554C11.8264 12.7037 12.3778 12.1522 12.9327 11.6006C13.0606 11.4727 13.279 11.4727 13.407 11.6006C13.518 11.7117 13.6289 11.8292 13.7434 11.9403C14.4497 12.6465 15.156 13.3395 15.8623 14.0591C16.0305 13.8877 16.1987 13.7261 16.3702 13.5579C17.4431 12.485 18.516 11.4054 19.5889 10.3324C20.2616 9.6598 20.9343 8.98713 21.6069 8.31447C21.6774 8.24398 21.7615 8.21353 21.839 8.217C21.9196 8.21353 22.0072 8.2405 22.0812 8.31447L23.7391 9.97246C23.8566 10.1006 23.8566 10.3194 23.7287 10.447Z" fill="black"/>
                          </svg>
                        </div>
                        <h2 className={styles.sectionTitle}>Where to recycle</h2>
                      </div>
                      <p className={styles.sectionText}>
                        {data.location || 'Check with your local recycling center.'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={styles.recycleButton}
                    onClick={handleRecycled}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Processing…' : 'I RECYCLED IT'}
                  </button>
                </>
              ) : (
                <>
                  {/* Non-Recyclable Item View */}
                  <div className={styles.notRecyclableContainer}>
                    <h1 className={styles.itemName}>{data.itemName || 'Item'}</h1>

                    <div className={styles.notRecyclableIcon}>
                      <div className={styles.redCircle}>
                        <svg width="60" height="60" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M45 15L15 45M15 15L45 45" stroke="black" strokeWidth="6" strokeLinecap="round"/>
                        </svg>
                      </div>
                    </div>

                    <h2 className={styles.notRecyclableText}>Not recyclable</h2>
                  </div>

                  <button
                    type="button"
                    className={styles.closeButton}
                    onClick={handleClose}
                  >
                    CLOSE
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
