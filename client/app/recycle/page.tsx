"use client";

import { useRef, useState, useEffect } from 'react';
import { ProtectedRoute } from '@/lib/auth/ProtectedRoute';
import { proxy } from '@/app/calls-config';

const API_BASE = proxy;
const RECYCLE_ENDPOINT = `${API_BASE}/api/recycle-check`;

type GeminiJson = {
  recyclable?: string;
  impact?: string;
  [key: string]: unknown;
};

export default function CameraPage() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [image, setImage] = useState<string | null>(null);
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

      // Convert to data URL (base64 image)
      const dataUrl = canvas.toDataURL('image/png');
      setImage(dataUrl);
      setAnalysis(null);
      setAnalysisJson(null);
      setAnalysisError(null);
      stopCamera();
    }
  };

  const retakePhoto = () => {
    setImage(null);
    setAnalysis(null);
    setAnalysisJson(null);
    setAnalysisError(null);
    startCamera();
  };

  const analyzePhoto = async () => {
    if (!image) return;

    setAnalysisError(null);
    setIsAnalyzing(true);
    setAnalysis(null);
    setAnalysisJson(null);

    try {
      const responseFromDataUrl = await fetch(image);
      const blob = await responseFromDataUrl.blob();

      const formData = new FormData();
      formData.append('photo', blob, 'capture.png');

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

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-neutral-900 flex flex-col items-center justify-center p-4 text-white">
        <div className="w-full max-w-md flex flex-col gap-6">
        
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight flex items-center justify-center gap-2">
            {/* Camera Icon SVG */}
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8 text-emerald-400">
              <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>
            </svg>
            Next.js Camera
          </h1>
          <p className="text-neutral-400 mt-2">Capture images directly from your browser</p>
        </div>

        {/* Error Message */}
        {(error || analysisError) && (
          <div className="bg-red-500/10 border border-red-500/50 p-4 rounded-xl text-red-200 flex items-center gap-3">
            {/* AlertCircle Icon SVG */}
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 flex-shrink-0">
              <circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>
            </svg>
            <p className="text-sm">{error || analysisError}</p>
          </div>
        )}

        {/* Main Viewport area */}
        <div className="relative aspect-[3/4] w-full bg-black rounded-3xl overflow-hidden shadow-2xl border border-neutral-800">
          {!stream && !image && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-neutral-500 gap-4">
              {/* Image Icon SVG */}
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-16 h-16 opacity-50">
                <rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>
              </svg>
              <p>Camera is currently off</p>
            </div>
          )}

          {/* ... existing code ... */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${isFrontCamera ? 'scale-x-[-1]' : ''} ${image ? 'hidden' : 'block'}`}
          />

          {/* Captured Image Preview */}
          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img 
              src={image} 
              alt="Captured" 
              className="w-full h-full object-cover" 
            />
          )}

          {/* Hidden canvas for capture */}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-4">
          {!stream && !image && (
            <button
              onClick={startCamera}
              className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-3 rounded-full font-semibold transition-colors flex items-center gap-2"
            >
              {/* Camera Icon SVG */}
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>
              </svg>
              Start Camera
            </button>
          )}

          {stream && (
            <div className="flex items-center gap-4">
              <button
                onClick={switchCamera}
                className="bg-neutral-800 hover:bg-neutral-700 p-4 rounded-full transition-colors"
                title="Switch Camera"
              >
                {/* RefreshCcw Icon SVG */}
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
                  <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>
                </svg>
              </button>
              <button
                onClick={capturePhoto}
                className="bg-white hover:bg-neutral-200 text-black p-6 rounded-full transition-all transform active:scale-95 ring-4 ring-neutral-900 ring-offset-4 ring-offset-white"
                title="Take Photo"
              >
                {/* Camera Icon SVG */}
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8">
                  <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>
                </svg>
              </button>
              <div className="w-14" /> {/* Spacer to balance the switch button */}
            </div>
          )}

          {image && (
            <div className="flex flex-col gap-4 w-full">
              <div className="flex flex-wrap gap-4 justify-center">
                <button
                  onClick={retakePhoto}
                  className="bg-neutral-800 hover:bg-neutral-700 px-6 py-3 rounded-full font-semibold transition-colors flex items-center gap-2"
                >
                  {/* RefreshCcw Icon SVG */}
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                    <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>
                  </svg>
                  Retake
                </button>
                <button
                  onClick={analyzePhoto}
                  disabled={isAnalyzing}
                  className="bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-500/60 px-6 py-3 rounded-full font-semibold transition-colors flex items-center gap-2"
                >
                  {isAnalyzing ? 'Analyzing…' : 'Analyze with Gemini'}
                </button>
                <a
                  href={image}
                  download="capture.png"
                  className="bg-white hover:bg-neutral-200 text-black px-6 py-3 rounded-full font-semibold transition-colors flex items-center gap-2"
                >
                  Download
                </a>
              </div>

              {analysis && (
                <div className="bg-neutral-800/60 border border-neutral-700 rounded-2xl p-4 space-y-2">
                  <p className="text-sm uppercase tracking-wide text-neutral-400">Gemini classification</p>
                  {analysisJson ? (
                    <div className="space-y-1">
                      {analysisJson.recyclable && (
                        <p className="text-lg">
                          <span className="text-neutral-400">Recyclable?</span> {analysisJson.recyclable}
                        </p>
                      )}
                      {analysisJson.impact && (
                        <p className="text-lg">
                          <span className="text-neutral-400">Impact:</span> {analysisJson.impact}
                        </p>
                      )}
                      {(!analysisJson.recyclable || !analysisJson.impact) && (
                        <pre className="text-sm text-neutral-200 whitespace-pre-wrap">{analysis}</pre>
                      )}
                    </div>
                  ) : (
                    <pre className="text-sm text-neutral-200 whitespace-pre-wrap">{analysis}</pre>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
