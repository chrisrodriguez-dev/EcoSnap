"use client";

import { useRef, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/lib/auth/ProtectedRoute';
import { proxy } from '@/app/calls-config';
import { getUserId } from '@/lib/auth/utils';

import styles from './recycle.module.css'

const API_BASE = proxy;
const RECYCLE_ENDPOINT = `${API_BASE}/api/recycle-check`;

type GeminiJson = {
  recyclable?: string;
  impact?: string;
  [key: string]: unknown;
};

export default function CameraPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isFrontCamera, setIsFrontCamera] = useState(true);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [analysisJson, setAnalysisJson] = useState<GeminiJson | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  // Cleanup stream on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  const startCamera = async () => {
    setError(null);
    setAnalysis(null);
    setAnalysisJson(null);
    setAnalysisError(null);
    try {
      // Stop any existing stream first
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }

      const constraints = {
        video: {
          facingMode: isFrontCamera ? 'user' : 'environment',
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      };

      const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      setError("Unable to access camera. Please ensure you have granted permissions.");
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const switchCamera = () => {
    setIsFrontCamera(!isFrontCamera);
    // The effect of changing isFrontCamera will trigger a re-render, 
    // but we need to manually restart the stream to apply new constraints
    // We'll do this in a useEffect that watches isFrontCamera if stream exists
  };

  // Auto-switch camera when toggle changes if already streaming
  useEffect(() => {
    if (stream) {
      startCamera();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFrontCamera]);

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) {
      return Promise.reject(new Error('Camera not ready.'));
    }

    return new Promise<{ blob: Blob; previewUrl: string }>((resolve, reject) => {
      const width = video.videoWidth;
      const height = video.videoHeight;
      canvas.width = width;
      canvas.height = height;

      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('Unable to access canvas context.'));
        return;
      }

      if (isFrontCamera) {
        context.translate(width, 0);
        context.scale(-1, 1);
      }

      context.drawImage(video, 0, 0, width, height);

      canvas.toBlob((blob) => {
        if (!blob) {
          const err = new Error('Failed to capture photo. Please try again.');
          setError(err.message);
          reject(err);
          return;
        }

        if (image) {
          URL.revokeObjectURL(image);
        }

        const objectUrl = URL.createObjectURL(blob);
        setCapturedBlob(blob);
        setImage(objectUrl);
        setAnalysis(null);
        setAnalysisJson(null);
        setAnalysisError(null);
        stopCamera();
        resolve({ blob, previewUrl: objectUrl });
      }, 'image/png');
    });
  };

  const retakePhoto = () => {
    if (image) {
      URL.revokeObjectURL(image);
    }
    setImage(null);
    setCapturedBlob(null);
    setAnalysis(null);
    setAnalysisJson(null);
    setAnalysisError(null);
    startCamera();
  };

  const analyzePhoto = async (blobOverride?: Blob) => {
    const blobToUse = blobOverride ?? capturedBlob;
    if (!blobToUse) {
      return;
    }

    setAnalysisError(null);
    setIsAnalyzing(true);
    setAnalysis(null);
    setAnalysisJson(null);

    try {
      const userId = getUserId();
      if (!userId) {
        throw new Error('You must be signed in to analyze photos.');
      }

      const formData = new FormData();
      formData.append('photo', blobToUse, 'capture.png');
      formData.append('userId', userId);

      const response = await fetch(RECYCLE_ENDPOINT, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorPayload = await response.json().catch(() => ({}));
        throw new Error(errorPayload.error || 'Classification failed');
      }

      const data = await response.json();
      console.log(data);

      // Store full recycle data in sessionStorage for use in success page
      sessionStorage.setItem('recycleData', JSON.stringify(data));

      // Navigate to verification page with the analysis data
      const verificationData = {
        itemName: data.details?.itemName || 'Unknown Item',
        recyclable: data.recyclable || 'no',
        preparation: data.preprocessingTip || data.details?.preparation,
        location: data.location || data.details?.location,
        impact: data.summary || data.details?.impact,
        points: data.points,
        summary: data.summary,
        details: data.details,
        imageUrl: data.imageUrl,
        dropOffLocation: data.dropOffLocation,
        materialType: data.materialType,
        quantity: data.quantity,
        notes: data.notes,
        co2KgDelta: data.co2KgDelta,
        preprocessingTip: data.preprocessingTip,
      };

      router.push(`/recycle/verify?data=${encodeURIComponent(JSON.stringify(verificationData))}`);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    return () => {
      if (image) {
        URL.revokeObjectURL(image);
      }
    };
  }, [image]);

  const handleScan = async () => {
    if (image) {
      return;
    }

    if (!stream) {
      await startCamera();
      return;
    }

    try {
      const { blob } = await capturePhoto();
      await analyzePhoto(blob);
    } catch (err) {
      console.error(err);
    }
  };

  const formatValue = (value: unknown) =>
    typeof value === 'string' ? value : JSON.stringify(value, null, 2);

  return (
    <ProtectedRoute>
      <div className={styles.screen}>
        <div className={`${styles.fadeContainer} ${isClosing ? styles.fadeOut : ''}`}>
          <div className={styles.device}>
            <div className={styles.topBar}>
            <button
              type="button"
              className={styles.closeButton}
              onClick={() => {
                if (isClosing) return;
                setIsClosing(true);
                setTimeout(() => {
                  router.push('/dashboard');
                }, 400);
              }}
              aria-label="Back to dashboard"
            >
              ✕
            </button>
          </div>

          {analysisError && <p className={styles.errorMessage}>{analysisError}</p>}
          {error && <p className={styles.errorMessage}>{error}</p>}

          <div className={styles.previewFrame}>
            {!image && (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={styles.previewVideo}
                style={{ transform: isFrontCamera ? 'scaleX(-1)' : 'none' }}
              />
            )}

            {image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt="Captured" className={styles.previewImage} />
            )}

            <canvas ref={canvasRef} className={styles.hiddenCanvas} />
          </div>

          {!image ? (
            <div className={styles.controls}>
              {stream && (
                <button
                  type="button"
                  className={styles.switchButton}
                  onClick={switchCamera}
                  aria-label="Switch camera"
                  disabled={isAnalyzing}
                >
                  ↺
                </button>
              )}
              <button
                type="button"
                className={styles.scanButton}
                onClick={handleScan}
                disabled={isAnalyzing}
              >
                {stream ? (isAnalyzing ? 'Scanning…' : 'Scan') : 'Enable Camera'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={styles.retakeButton}
              onClick={retakePhoto}
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <>
                  <span className={styles.spinner} aria-hidden="true" />
                  Processing…
                </>
              ) : (
                'Retake'
              )}
            </button>
          )}

          {analysis && (
            <div className={styles.analysisCard}>
              {analysisJson ? (
                <>
                  {analysisJson.recyclable && (
                    <p>
                      <strong>Recyclable:</strong> {formatValue(analysisJson.recyclable)}
                    </p>
                  )}
                  {analysisJson.impact && (
                    <p>
                      <strong>Impact:</strong> {formatValue(analysisJson.impact)}
                    </p>
                  )}
                  {(!analysisJson.recyclable || !analysisJson.impact) && <pre>{analysis ?? ''}</pre>}
                </>
              ) : (
                <pre>{analysis ?? ''}</pre>
              )}
            </div>
          )}
        </div>
      </div>
      </div>
    </ProtectedRoute>
  );
}
