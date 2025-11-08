"use client";

import { useRef, useState, useEffect } from 'react';
import { ProtectedRoute } from '@/lib/auth/ProtectedRoute';
import { proxy } from '@/app/calls-config';
import { getUserId } from '@/lib/auth/utils';
import { useRouter } from 'next/navigation';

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

    if (video && canvas) {
      // Set canvas dimensions to match video stream
      const width = video.videoWidth;
      const height = video.videoHeight;
      canvas.width = width;
      canvas.height = height;

      // Draw current video frame to canvas
      const context = canvas.getContext('2d');
      if (!context) return;

      // If using front camera, we might want to mirror the image horizontally
      // to make it feel more natural like a selfie
      if (isFrontCamera) {
        context.translate(width, 0);
        context.scale(-1, 1);
      }

      context.drawImage(video, 0, 0, width, height);

      canvas.toBlob((blob) => {
        if (!blob) {
          setError('Failed to capture photo. Please try again.');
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
      }, 'image/png');
    }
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

  const analyzePhoto = async () => {
    if (!image || !capturedBlob) return;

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
      formData.append('photo', capturedBlob, 'capture.png');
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
      const summary: string = data.summary ?? 'No summary returned.';
      setAnalysis(summary);

      try {
        const parsed = JSON.parse(summary);
        if (parsed && typeof parsed === 'object') {
          setAnalysisJson(parsed as GeminiJson);
        }
      } catch {
        // Gemini sometimes responds with plain text, which is fine.
      }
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

  return (
    <ProtectedRoute>
      <div className={styles.cameraWrapper}>
        <button
          type="button"
          className={styles.backButton}
          onClick={() => router.push('/dashboard')}
          aria-label="Back to dashboard"
        >
          <span className={styles.backIcon}>←</span>
        </button>
        {(error || analysisError) && <p>{error || analysisError}</p>}

        <div style={{ width: '100%', maxWidth: 400 }}>
          {!image && (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                width: '100%',
                height: 'auto',
                transform: isFrontCamera ? 'scaleX(-1)' : 'none',
              }}
            />
          )}

          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="Captured" style={{ width: '100%', height: 'auto' }} />
          )}

          <canvas ref={canvasRef} style={{ display: 'none' }} />
        </div>

        <div>
          {!stream && !image && (
            <button onClick={startCamera}>Start Camera</button>
          )}

          {stream && (
            <>
              <button onClick={switchCamera}>Switch Camera</button>
              <button onClick={capturePhoto}>Take Photo</button>
            </>
          )}

          {image && (
            <>
              <button onClick={retakePhoto}>Retake</button>
              <button onClick={analyzePhoto} disabled={isAnalyzing}>
                {isAnalyzing ? 'Analyzing…' : 'Analyze'}
              </button>
              <a href={image} download="capture.png">
                Download
              </a>
            </>
          )}
        </div>

        {analysis && (
          <div>
            {analysisJson ? (
              <>
                {analysisJson.recyclable && <p>Recyclable: {analysisJson.recyclable}</p>}
                {analysisJson.impact && <p>Impact: {analysisJson.impact}</p>}
                {(!analysisJson.recyclable || !analysisJson.impact) && (
                  <pre>{analysis}</pre>
                )}
              </>
            ) : (
              <pre>{analysis}</pre>
            )}
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
