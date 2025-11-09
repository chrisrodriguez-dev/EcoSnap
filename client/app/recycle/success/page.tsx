"use client";

import { Suspense, useState, useEffect, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { ProtectedRoute } from '@/lib/auth/ProtectedRoute';
import { proxy } from '@/app/calls-config';

type RecycleData = {
  points: number;
  streak?: number;
  streakIncreased?: boolean;
  levelProgress?: {
    level: number;
    totals: {
      points: number;
      items: number;
      co2Kg: number;
    };
    nextLevelAt: {
      points: number;
      items: number;
      co2Kg: number;
    };
  };
  details?: {
    itemName?: string;
    metrics?: {
      co2GramsReduced?: number;
      co2KgReduced?: number;
    };
  };
};

type LeaderboardUser = {
  _id: string;
  name: string;
  username: string;
  points: number;
  profilePicture?: string;
};

export default function RecycleSuccessPage() {
  return (
    <Suspense fallback={null}>
      <RecycleSuccessContent />
    </Suspense>
  );
}

function RecycleSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState(0); // 0 = Points, 1 = CO2, 2 = Streak (if increased), 3 = Summary & Leaderboard
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);

  const recycleData: RecycleData | null = useMemo(() => {
    const dataParam = searchParams.get('data');
    if (!dataParam) {
      return null;
    }
    try {
      const parsed = JSON.parse(decodeURIComponent(dataParam));
      console.log('Success page - parsed recycle data:', parsed);
      console.log('Success page - streak value:', parsed.streak);
      return parsed;
    } catch (error) {
      console.error('Failed to parse recycle data:', error);
      return null;
    }
  }, [searchParams]);

  // Fetch leaderboard data
  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const response = await fetch(`${proxy}/api/users/leaderboard`);
        if (response.ok) {
          const data = await response.json();
          // Get top 3 users from the users array
          setLeaderboard(data.users?.slice(0, 3) || []);
        }
      } catch (error) {
        console.error('Failed to fetch leaderboard:', error);
      }
    };

    fetchLeaderboard();
  }, []);

  const handleNext = () => {
    const showStreak = recycleData?.streakIncreased === true;
    const totalSteps = showStreak ? 3 : 2; // 4 cards if streak shown, 3 if not (0-indexed so max is 3 or 2)

    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      router.push('/dashboard');
    }
  };

  // Calculate progress values with fallbacks
  const pointsEarned = recycleData?.points || 0;
  const totalPoints = recycleData?.levelProgress?.totals?.points || 0;
  const nextLevelPoints = recycleData?.levelProgress?.nextLevelAt?.points || 1;
  const pointsProgress = totalPoints > 0 ? ((totalPoints / nextLevelPoints) * 100).toFixed(2) : 0;

  const co2GramsReduced = (recycleData?.details?.metrics?.co2GramsReduced || 0) *.001;
  const totalCO2Kg = recycleData?.levelProgress?.totals?.co2Kg || 0;
  const nextLevelCO2Kg = recycleData?.levelProgress?.nextLevelAt?.co2Kg || 1;
  const co2Progress = totalCO2Kg > 0 ? ((totalCO2Kg / nextLevelCO2Kg) * 100).toFixed(2) : 0;

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-black flex items-center justify-center p-4 relative overflow-x-hidden">

        {/* Animated Confetti Background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {/* Stars */}
          <div className="confetti star-1" style={{top: '-5%', left: '10%'}}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8L10 0Z" fill="#9D4EDD"/>
            </svg>
          </div>
          <div className="confetti star-2" style={{top: '-10%', left: '85%'}}>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
              <path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8L10 0Z" fill="#F72585"/>
            </svg>
          </div>
          <div className="confetti star-3" style={{top: '-15%', left: '35%'}}>
            <svg width="14" height="14" viewBox="0 0 20 20" fill="none">
              <path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8L10 0Z" fill="#4361EE"/>
            </svg>
          </div>
          <div className="confetti star-4" style={{top: '-8%', left: '60%'}}>
            <svg width="12" height="12" viewBox="0 0 20 20" fill="none">
              <path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8L10 0Z" fill="#FFD60A"/>
            </svg>
          </div>
          <div className="confetti star-5" style={{top: '-12%', left: '45%'}}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
              <path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8L10 0Z" fill="#06FFA5"/>
            </svg>
          </div>
          <div className="confetti star-6" style={{top: '-20%', left: '20%'}}>
            <svg width="15" height="15" viewBox="0 0 20 20" fill="none">
              <path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8L10 0Z" fill="#FF8C42"/>
            </svg>
          </div>
          <div className="confetti star-7" style={{top: '-18%', left: '75%'}}>
            <svg width="17" height="17" viewBox="0 0 20 20" fill="none">
              <path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8L10 0Z" fill="#B5179E"/>
            </svg>
          </div>
          <div className="confetti star-8" style={{top: '-7%', left: '92%'}}>
            <svg width="13" height="13" viewBox="0 0 20 20" fill="none">
              <path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8L10 0Z" fill="#7209B7"/>
            </svg>
          </div>
          <div className="confetti star-9" style={{top: '-22%', left: '52%'}}>
            <svg width="19" height="19" viewBox="0 0 20 20" fill="none">
              <path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8L10 0Z" fill="#F72585"/>
            </svg>
          </div>
          <div className="confetti star-10" style={{top: '-25%', left: '17%'}}>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
              <path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8L10 0Z" fill="#4CC9F0"/>
            </svg>
          </div>
          <div className="confetti star-11" style={{top: '-19%', left: '67%'}}>
            <svg width="14" height="14" viewBox="0 0 20 20" fill="none">
              <path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8L10 0Z" fill="#06FFA5"/>
            </svg>
          </div>
          <div className="confetti star-12" style={{top: '-28%', left: '42%'}}>
            <svg width="21" height="21" viewBox="0 0 20 20" fill="none">
              <path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8L10 0Z" fill="#FFD60A"/>
            </svg>
          </div>
          <div className="confetti star-13" style={{top: '-16%', left: '88%'}}>
            <svg width="15" height="15" viewBox="0 0 20 20" fill="none">
              <path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8L10 0Z" fill="#9D4EDD"/>
            </svg>
          </div>
          <div className="confetti star-14" style={{top: '-30%', left: '7%'}}>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
              <path d="M10 0L12 8L20 10L12 12L10 20L8 12L0 10L8 8L10 0Z" fill="#FF8C42"/>
            </svg>
          </div>

          {/* Circles */}
          <div className="confetti circle-1" style={{top: '-8%', left: '15%'}}>
            <div className="w-3 h-3 rounded-full bg-[#FF6B6B]"></div>
          </div>
          <div className="confetti circle-2" style={{top: '-12%', left: '50%'}}>
            <div className="w-4 h-4 rounded-full bg-[#4ECDC4]"></div>
          </div>
          <div className="confetti circle-3" style={{top: '-5%', left: '75%'}}>
            <div className="w-3 h-3 rounded-full bg-[#95E1D3]"></div>
          </div>
          <div className="confetti circle-4" style={{top: '-15%', left: '80%'}}>
            <div className="w-4 h-4 rounded-full bg-[#F38181]"></div>
          </div>
          <div className="confetti circle-5" style={{top: '-10%', left: '92%'}}>
            <div className="w-3 h-3 rounded-full bg-[#AA96DA]"></div>
          </div>
          <div className="confetti circle-6" style={{top: '-18%', left: '5%'}}>
            <div className="w-3 h-3 rounded-full bg-[#FCBF49]"></div>
          </div>
          <div className="confetti circle-7" style={{top: '-7%', left: '30%'}}>
            <div className="w-3.5 h-3.5 rounded-full bg-[#FFD166]"></div>
          </div>
          <div className="confetti circle-8" style={{top: '-14%', left: '65%'}}>
            <div className="w-3 h-3 rounded-full bg-[#06D6A0]"></div>
          </div>
          <div className="confetti circle-9" style={{top: '-6%', left: '40%'}}>
            <div className="w-4 h-4 rounded-full bg-[#EF476F]"></div>
          </div>
          <div className="confetti circle-10" style={{top: '-20%', left: '55%'}}>
            <div className="w-3 h-3 rounded-full bg-[#118AB2]"></div>
          </div>
          <div className="confetti circle-11" style={{top: '-9%', left: '88%'}}>
            <div className="w-3.5 h-3.5 rounded-full bg-[#FFB5A7]"></div>
          </div>
          <div className="confetti circle-12" style={{top: '-16%', left: '25%'}}>
            <div className="w-3 h-3 rounded-full bg-[#FCD5CE]"></div>
          </div>
          <div className="confetti circle-13" style={{top: '-22%', left: '37%'}}>
            <div className="w-3.5 h-3.5 rounded-full bg-[#FF6B6B]"></div>
          </div>
          <div className="confetti circle-14" style={{top: '-24%', left: '63%'}}>
            <div className="w-3 h-3 rounded-full bg-[#4ECDC4]"></div>
          </div>
          <div className="confetti circle-15" style={{top: '-17%', left: '11%'}}>
            <div className="w-4 h-4 rounded-full bg-[#95E1D3]"></div>
          </div>
          <div className="confetti circle-16" style={{top: '-27%', left: '77%'}}>
            <div className="w-3 h-3 rounded-full bg-[#F38181]"></div>
          </div>
          <div className="confetti circle-17" style={{top: '-21%', left: '46%'}}>
            <div className="w-3.5 h-3.5 rounded-full bg-[#AA96DA]"></div>
          </div>
          <div className="confetti circle-18" style={{top: '-29%', left: '22%'}}>
            <div className="w-3 h-3 rounded-full bg-[#FCBF49]"></div>
          </div>
          <div className="confetti circle-19" style={{top: '-23%', left: '85%'}}>
            <div className="w-4 h-4 rounded-full bg-[#FFD166]"></div>
          </div>
          <div className="confetti circle-20" style={{top: '-26%', left: '31%'}}>
            <div className="w-3 h-3 rounded-full bg-[#06D6A0]"></div>
          </div>
          <div className="confetti circle-21" style={{top: '-19%', left: '56%'}}>
            <div className="w-3.5 h-3.5 rounded-full bg-[#EF476F]"></div>
          </div>
          <div className="confetti circle-22" style={{top: '-31%', left: '71%'}}>
            <div className="w-3 h-3 rounded-full bg-[#118AB2]"></div>
          </div>
          <div className="confetti circle-23" style={{top: '-18%', left: '93%'}}>
            <div className="w-3.5 h-3.5 rounded-full bg-[#FFB5A7]"></div>
          </div>
          <div className="confetti circle-24" style={{top: '-25%', left: '2%'}}>
            <div className="w-3 h-3 rounded-full bg-[#FCD5CE]"></div>
          </div>

          {/* Rectangles/Squares */}
          <div className="confetti rect-1" style={{top: '-8%', left: '25%'}}>
            <div className="w-3 h-3 bg-[#F77F00]"></div>
          </div>
          <div className="confetti rect-2" style={{top: '-10%', left: '70%'}}>
            <div className="w-4 h-4 bg-[#D62828]"></div>
          </div>
          <div className="confetti rect-3" style={{top: '-15%', left: '90%'}}>
            <div className="w-3 h-3 bg-[#06FFA5]"></div>
          </div>
          <div className="confetti rect-4" style={{top: '-5%', left: '10%'}}>
            <div className="w-2 h-2 bg-[#577590]"></div>
          </div>
          <div className="confetti rect-5" style={{top: '-12%', left: '42%'}}>
            <div className="w-3 h-3 bg-[#FFB703]"></div>
          </div>
          <div className="confetti rect-6" style={{top: '-18%', left: '58%'}}>
            <div className="w-3.5 h-3.5 bg-[#FB5607]"></div>
          </div>
          <div className="confetti rect-7" style={{top: '-7%', left: '78%'}}>
            <div className="w-3 h-3 bg-[#FFBE0B]"></div>
          </div>
          <div className="confetti rect-8" style={{top: '-14%', left: '33%'}}>
            <div className="w-2.5 h-2.5 bg-[#8338EC]"></div>
          </div>
          <div className="confetti rect-9" style={{top: '-20%', left: '12%'}}>
            <div className="w-4 h-4 bg-[#3A86FF]"></div>
          </div>
          <div className="confetti rect-10" style={{top: '-9%', left: '95%'}}>
            <div className="w-3 h-3 bg-[#FF006E]"></div>
          </div>
          <div className="confetti rect-11" style={{top: '-23%', left: '39%'}}>
            <div className="w-3 h-3 bg-[#F77F00]"></div>
          </div>
          <div className="confetti rect-12" style={{top: '-26%', left: '81%'}}>
            <div className="w-4 h-4 bg-[#D62828]"></div>
          </div>
          <div className="confetti rect-13" style={{top: '-21%', left: '49%'}}>
            <div className="w-3 h-3 bg-[#06FFA5]"></div>
          </div>
          <div className="confetti rect-14" style={{top: '-17%', left: '6%'}}>
            <div className="w-2.5 h-2.5 bg-[#577590]"></div>
          </div>
          <div className="confetti rect-15" style={{top: '-28%', left: '64%'}}>
            <div className="w-3.5 h-3.5 bg-[#FFB703]"></div>
          </div>
          <div className="confetti rect-16" style={{top: '-24%', left: '15%'}}>
            <div className="w-3 h-3 bg-[#FB5607]"></div>
          </div>
          <div className="confetti rect-17" style={{top: '-30%', left: '73%'}}>
            <div className="w-4 h-4 bg-[#FFBE0B]"></div>
          </div>
          <div className="confetti rect-18" style={{top: '-19%', left: '27%'}}>
            <div className="w-2.5 h-2.5 bg-[#8338EC]"></div>
          </div>
          <div className="confetti rect-19" style={{top: '-27%', left: '54%'}}>
            <div className="w-3 h-3 bg-[#3A86FF]"></div>
          </div>
          <div className="confetti rect-20" style={{top: '-22%', left: '97%'}}>
            <div className="w-3.5 h-3.5 bg-[#FF006E]"></div>
          </div>

          {/* Pill/Capsule shapes */}
          <div className="confetti pill-1" style={{top: '-10%', left: '88%'}}>
            <div className="w-8 h-3 rounded-full bg-[#EF476F]"></div>
          </div>
          <div className="confetti pill-2" style={{top: '-15%', left: '28%'}}>
            <div className="w-10 h-3 rounded-full bg-[#118AB2]"></div>
          </div>
          <div className="confetti pill-3" style={{top: '-5%', left: '52%'}}>
            <div className="w-7 h-3 rounded-full bg-[#FB5607]"></div>
          </div>
          <div className="confetti pill-4" style={{top: '-18%', left: '68%'}}>
            <div className="w-6 h-3 rounded-full bg-[#FFBE0B]"></div>
          </div>
          <div className="confetti pill-5" style={{top: '-8%', left: '8%'}}>
            <div className="w-9 h-3 rounded-full bg-[#06D6A0]"></div>
          </div>
          <div className="confetti pill-6" style={{top: '-12%', left: '82%'}}>
            <div className="w-7 h-3 rounded-full bg-[#F72585]"></div>
          </div>
          <div className="confetti pill-7" style={{top: '-20%', left: '38%'}}>
            <div className="w-8 h-3 rounded-full bg-[#4CC9F0]"></div>
          </div>
          <div className="confetti pill-8" style={{top: '-25%', left: '13%'}}>
            <div className="w-8 h-3 rounded-full bg-[#EF476F]"></div>
          </div>
          <div className="confetti pill-9" style={{top: '-22%', left: '61%'}}>
            <div className="w-9 h-3 rounded-full bg-[#118AB2]"></div>
          </div>
          <div className="confetti pill-10" style={{top: '-29%', left: '36%'}}>
            <div className="w-7 h-3 rounded-full bg-[#FB5607]"></div>
          </div>
          <div className="confetti pill-11" style={{top: '-26%', left: '89%'}}>
            <div className="w-8 h-3 rounded-full bg-[#FFBE0B]"></div>
          </div>
          <div className="confetti pill-12" style={{top: '-19%', left: '44%'}}>
            <div className="w-10 h-3 rounded-full bg-[#06D6A0]"></div>
          </div>

          {/* Small dots */}
          <div className="confetti dot-1" style={{top: '-6%', left: '35%'}}>
            <div className="w-2 h-2 rounded-full bg-[#B5838D]"></div>
          </div>
          <div className="confetti dot-2" style={{top: '-12%', left: '20%'}}>
            <div className="w-2 h-2 rounded-full bg-[#6D6875]"></div>
          </div>
          <div className="confetti dot-3" style={{top: '-8%', left: '62%'}}>
            <div className="w-2 h-2 rounded-full bg-[#FFD6BA]"></div>
          </div>
          <div className="confetti dot-4" style={{top: '-15%', left: '48%'}}>
            <div className="w-2 h-2 rounded-full bg-[#E5989B]"></div>
          </div>
          <div className="confetti dot-5" style={{top: '-10%', left: '72%'}}>
            <div className="w-2 h-2 rounded-full bg-[#FFCDB2]"></div>
          </div>
          <div className="confetti dot-6" style={{top: '-18%', left: '15%'}}>
            <div className="w-2 h-2 rounded-full bg-[#B8B8FF]"></div>
          </div>
          <div className="confetti dot-7" style={{top: '-5%', left: '95%'}}>
            <div className="w-2 h-2 rounded-full bg-[#A2D2FF]"></div>
          </div>
          <div className="confetti dot-8" style={{top: '-14%', left: '3%'}}>
            <div className="w-2 h-2 rounded-full bg-[#CDB4DB]"></div>
          </div>
          <div className="confetti dot-9" style={{top: '-20%', left: '51%'}}>
            <div className="w-2 h-2 rounded-full bg-[#B5838D]"></div>
          </div>
          <div className="confetti dot-10" style={{top: '-24%', left: '8%'}}>
            <div className="w-2 h-2 rounded-full bg-[#6D6875]"></div>
          </div>
          <div className="confetti dot-11" style={{top: '-27%', left: '79%'}}>
            <div className="w-2 h-2 rounded-full bg-[#FFD6BA]"></div>
          </div>
          <div className="confetti dot-12" style={{top: '-22%', left: '33%'}}>
            <div className="w-2 h-2 rounded-full bg-[#E5989B]"></div>
          </div>
          <div className="confetti dot-13" style={{top: '-28%', left: '86%'}}>
            <div className="w-2 h-2 rounded-full bg-[#FFCDB2]"></div>
          </div>
          <div className="confetti dot-14" style={{top: '-25%', left: '19%'}}>
            <div className="w-2 h-2 rounded-full bg-[#B8B8FF]"></div>
          </div>
          <div className="confetti dot-15" style={{top: '-30%', left: '59%'}}>
            <div className="w-2 h-2 rounded-full bg-[#A2D2FF]"></div>
          </div>
          <div className="confetti dot-16" style={{top: '-23%', left: '98%'}}>
            <div className="w-2 h-2 rounded-full bg-[#CDB4DB]"></div>
          </div>
          <div className="confetti dot-17" style={{top: '-26%', left: '41%'}}>
            <div className="w-2 h-2 rounded-full bg-[#FEC89A]"></div>
          </div>
          <div className="confetti dot-18" style={{top: '-21%', left: '74%'}}>
            <div className="w-2 h-2 rounded-full bg-[#F4ACB7]"></div>
          </div>
        </div>

        {/* Fixed Success Icon and Text */}
        <div className="relative z-10 w-full max-w-md flex flex-col items-center gap-6">
          {/* Success Icon */}
          <div className="relative">
            <div className="w-40 h-40 rounded-full bg-[#5EF16F] flex items-center justify-center shadow-2xl">
              <svg
                width="80"
                height="80"
                viewBox="0 0 24 24"
                fill="none"
                stroke="white"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
          </div>

          {/* Success Text */}
          <h1 className="text-white text-3xl font-bold text-center leading-tight">
            Recycle Successful
          </h1>

          {/* Sliding Cards Container */}
          <div className="w-full overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-in-out"
              style={{ transform: `translateX(-${step * 100}%)` }}
            >
              {/* Card 1: Points */}
              <div className="w-full flex-shrink-0 mb-20">
                <div className="w-full bg-[#1A1A1A] rounded-3xl p-8 shadow-2xl border border-neutral-800">
                {/* Points Earned */}
                <h2 className="text-white text-5xl font-bold text-center mb-6">
                  +{pointsEarned} Points
                </h2>

                {/* Progress Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-[#FF4D67] flex items-center justify-center flex-shrink-0">
                        <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                          <circle cx="8" cy="8" r="4" fill="white"/>
                        </svg>
                      </div>
                      <span className="text-white font-medium">Points</span>
                    </div>
                    <span className="text-emerald-400 font-semibold">{totalPoints}/{nextLevelPoints}</span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-3 bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-500"
                      style={{ width: `${pointsProgress}%` }}
                    ></div>
                  </div>
                </div>
              </div>
              </div>

              {/* Card 2: CO2 Reduced */}
              <div className="w-full flex-shrink-0">
                <div className="w-full bg-[#1A1A1A] rounded-3xl p-8 shadow-2xl border border-neutral-800">
                {/* CO2 Amount */}
                <h2 className="text-white text-5xl font-bold text-center mb-6">
                  {typeof co2GramsReduced === 'number' ? co2GramsReduced.toFixed(2) : co2GramsReduced}kg CO₂ Reduced
                </h2>

                {/* Progress Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-[#5EF16F] flex items-center justify-center flex-shrink-0">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#09140B" strokeWidth="2">
                          <path d="M12 2C12 2 8 5 8 9c0 2 1.5 4 4 4s4-2 4-4c0-4-4-7-4-7z"/>
                        </svg>
                      </div>
                      <span className="text-white font-medium">CO2 Reduced</span>
                    </div>
                    <span className="text-emerald-400 font-semibold">{totalCO2Kg.toFixed(2)}/{nextLevelCO2Kg.toFixed(2)}kg</span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-3 bg-neutral-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full transition-all duration-500"
                      style={{ width: `${co2Progress}%` }}
                    ></div>
                  </div>
                </div>
              </div>
              </div>

              {/* Card 3: Streak - Only show if streak increased */}
              {recycleData?.streakIncreased && (
                <div className="w-full flex-shrink-0">
                  <div className="w-full bg-[#1A1A1A] rounded-3xl p-8 shadow-2xl border border-neutral-800">
                  {/* Streak Heading */}
                  <h2 className="text-white text-5xl font-bold text-center mb-6 leading-tight">
                    Streak Increased
                  </h2>

                  {/* Fire Icon and Days */}
                  <div className="flex items-center justify-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-[#FF8C42] flex items-center justify-center">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                        <path d="M12 2C12 2 7 6 7 12c0 2.76 2.24 5 5 5s5-2.24 5-5c0-6-5-10-5-10z" fill="#FFD60A" stroke="#FF4D00" strokeWidth="1.5"/>
                        <path d="M12 8s-2 2-2 4c0 1.1.9 2 2 2s2-.9 2-2c0-2-2-4-2-4z" fill="#FF6B00"/>
                      </svg>
                    </div>
                    <span className="text-white text-4xl font-bold">
                      {recycleData?.streak || 0} {(recycleData?.streak || 0) === 1 ? 'Day' : 'Days'}
                    </span>
                  </div>
                </div>
                </div>
              )}

              {/* Card 4: Summary & Leaderboard */}
              <div className="w-full flex-shrink-0">
                <div className="w-full bg-[#1A1A1A] rounded-3xl p-8 shadow-2xl border border-neutral-800" style={{marginBottom: '100px'}}>
                  {/* Summary Section */}
                  <h2 className="text-white text-3xl font-bold mb-6">Summary</h2>

                  <div className="space-y-5 mb-8" >
                    {/* Points Summary */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#FF4D67] flex items-center justify-center flex-shrink-0">
                            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                              <circle cx="8" cy="8" r="4" fill="white"/>
                            </svg>
                          </div>
                          <span className="text-white font-medium text-lg">Points</span>
                        </div>
                        <span className="text-emerald-400 font-semibold text-lg">{totalPoints}/{nextLevelPoints}</span>
                      </div>
                      <div className="w-full h-3 bg-neutral-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full"
                          style={{ width: `${pointsProgress}%` }}
                        ></div>
                      </div>
                    </div>

                    {/* CO2 Summary */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#5EF16F] flex items-center justify-center flex-shrink-0">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#09140B" strokeWidth="2">
                              <path d="M12 2C12 2 8 5 8 9c0 2 1.5 4 4 4s4-2 4-4c0-4-4-7-4-7z"/>
                            </svg>
                          </div>
                          <span className="text-white font-medium text-lg">CO2 Reduced</span>
                        </div>
                        <span className="text-emerald-400 font-semibold text-lg">{totalCO2Kg.toFixed(2)}/{nextLevelCO2Kg.toFixed(2)}kg</span>
                      </div>
                      <div className="w-full h-3 bg-neutral-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 rounded-full"
                          style={{ width: `${co2Progress}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  {/* Leaderboard Section */}
                  <h2 className="text-white text-3xl font-bold mb-6">Leaderboard</h2>

                  <div className="space-y-3">
                    {leaderboard.length > 0 ? (
                      leaderboard.map((user) => (
                        <div key={user._id} className="flex items-center gap-3">
                          <Image
                            src={user.profilePicture || "/pfp.jpg"}
                            alt={user.name}
                            width={48}
                            height={48}
                            className="rounded-full object-cover"
                          />
                          <span className="flex-1 text-white font-medium text-base">{user.name}</span>
                          <span className="text-white font-semibold text-base">{user.points} Points</span>
                        </div>
                      ))
                    ) : (
                      <div className="text-gray-400 text-center">Loading leaderboard...</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Next Button - Fixed Position */}
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-20 w-full max-w-md px-4">
          <button
            onClick={handleNext}
            style={{ cursor: 'pointer' }}
            className="w-full bg-[#5EF16F] hover:bg-[#4DE05F] text-black text-lg font-bold py-4 rounded-full transition-colors duration-200 shadow-lg"
          >
            NEXT
          </button>
        </div>

        {/* CSS Animations */}
        <style jsx>{`
          @keyframes fall-1 {
            0% {
              transform: translateY(0) translateX(0) rotate(0deg);
              opacity: 0.9;
            }
            25% {
              transform: translateY(25vh) translateX(10px) rotate(90deg);
            }
            50% {
              transform: translateY(50vh) translateX(-5px) rotate(180deg);
            }
            75% {
              transform: translateY(75vh) translateX(15px) rotate(270deg);
            }
            100% {
              transform: translateY(100vh) translateX(0) rotate(360deg);
              opacity: 0.7;
            }
          }

          @keyframes fall-2 {
            0% {
              transform: translateY(0) translateX(0) rotate(0deg);
              opacity: 0.9;
            }
            25% {
              transform: translateY(25vh) translateX(-12px) rotate(-80deg);
            }
            50% {
              transform: translateY(50vh) translateX(8px) rotate(-160deg);
            }
            75% {
              transform: translateY(75vh) translateX(-10px) rotate(-240deg);
            }
            100% {
              transform: translateY(100vh) translateX(0) rotate(-360deg);
              opacity: 0.7;
            }
          }

          @keyframes fall-3 {
            0% {
              transform: translateY(0) translateX(0) rotate(0deg);
              opacity: 0.85;
            }
            25% {
              transform: translateY(25vh) translateX(8px) rotate(110deg);
            }
            50% {
              transform: translateY(50vh) translateX(-10px) rotate(220deg);
            }
            75% {
              transform: translateY(75vh) translateX(12px) rotate(330deg);
            }
            100% {
              transform: translateY(100vh) translateX(0) rotate(440deg);
              opacity: 0.6;
            }
          }

          @keyframes fall-4 {
            0% {
              transform: translateY(0) translateX(0) rotate(0deg);
              opacity: 0.9;
            }
            25% {
              transform: translateY(25vh) translateX(-15px) rotate(-70deg);
            }
            50% {
              transform: translateY(50vh) translateX(12px) rotate(-140deg);
            }
            75% {
              transform: translateY(75vh) translateX(-8px) rotate(-210deg);
            }
            100% {
              transform: translateY(100vh) translateX(0) rotate(-280deg);
              opacity: 0.7;
            }
          }

          @keyframes fall-5 {
            0% {
              transform: translateY(0) translateX(0) rotate(0deg);
              opacity: 0.85;
            }
            30% {
              transform: translateY(30vh) translateX(18px) rotate(100deg);
            }
            60% {
              transform: translateY(60vh) translateX(-8px) rotate(200deg);
            }
            100% {
              transform: translateY(100vh) translateX(10px) rotate(300deg);
              opacity: 0.65;
            }
          }

          @keyframes fall-6 {
            0% {
              transform: translateY(0) translateX(0) rotate(0deg);
              opacity: 0.8;
            }
            30% {
              transform: translateY(30vh) translateX(-10px) rotate(-95deg);
            }
            60% {
              transform: translateY(60vh) translateX(15px) rotate(-190deg);
            }
            100% {
              transform: translateY(100vh) translateX(-5px) rotate(-285deg);
              opacity: 0.6;
            }
          }

          .confetti {
            position: absolute;
            animation-iteration-count: infinite;
            animation-timing-function: ease-in-out;
          }

          .star-1 { animation: fall-1 8s infinite; }
          .star-2 { animation: fall-2 9s infinite 1s; }
          .star-3 { animation: fall-3 10s infinite 2s; }
          .star-4 { animation: fall-4 7.5s infinite 1.5s; }
          .star-5 { animation: fall-5 8.7s infinite 0.7s; }
          .star-6 { animation: fall-6 9.3s infinite 2.3s; }
          .star-7 { animation: fall-1 7.8s infinite 3.2s; }
          .star-8 { animation: fall-2 8.5s infinite 1.8s; }
          .star-9 { animation: fall-3 9.4s infinite 2.6s; }
          .star-10 { animation: fall-5 8.1s infinite 0.9s; }
          .star-11 { animation: fall-2 10.2s infinite 3.7s; }
          .star-12 { animation: fall-4 7.3s infinite 1.6s; }
          .star-13 { animation: fall-6 9.1s infinite 2.8s; }
          .star-14 { animation: fall-1 8.4s infinite 0.4s; }

          .circle-1 { animation: fall-2 9.5s infinite 0.5s; }
          .circle-2 { animation: fall-1 8.5s infinite 1.2s; }
          .circle-3 { animation: fall-3 7.8s infinite 2.5s; }
          .circle-4 { animation: fall-4 10.2s infinite 0.8s; }
          .circle-5 { animation: fall-5 9.5s infinite 3s; }
          .circle-6 { animation: fall-6 8s infinite 1.8s; }
          .circle-7 { animation: fall-3 8.2s infinite 0.3s; }
          .circle-8 { animation: fall-4 9.8s infinite 2.7s; }
          .circle-9 { animation: fall-1 7.6s infinite 1.4s; }
          .circle-10 { animation: fall-2 10.5s infinite 3.3s; }
          .circle-11 { animation: fall-5 8.9s infinite 0.9s; }
          .circle-12 { animation: fall-6 7.7s infinite 2.1s; }
          .circle-13 { animation: fall-4 9.3s infinite 1.7s; }
          .circle-14 { animation: fall-1 7.7s infinite 3.2s; }
          .circle-15 { animation: fall-5 10.1s infinite 0.6s; }
          .circle-16 { animation: fall-2 8.3s infinite 2.4s; }
          .circle-17 { animation: fall-6 9.6s infinite 1.1s; }
          .circle-18 { animation: fall-3 7.4s infinite 3.5s; }
          .circle-19 { animation: fall-1 8.8s infinite 0.8s; }
          .circle-20 { animation: fall-4 10.4s infinite 2.9s; }
          .circle-21 { animation: fall-5 7.9s infinite 1.5s; }
          .circle-22 { animation: fall-2 9.2s infinite 3.6s; }
          .circle-23 { animation: fall-6 8.5s infinite 0.3s; }
          .circle-24 { animation: fall-3 9.9s infinite 2.1s; }

          .rect-1 { animation: fall-3 8.8s infinite 0.5s; }
          .rect-2 { animation: fall-4 7.5s infinite 3s; }
          .rect-3 { animation: fall-1 9.2s infinite 1.5s; }
          .rect-4 { animation: fall-5 8.5s infinite 2.2s; }
          .rect-5 { animation: fall-2 7.8s infinite 0.8s; }
          .rect-6 { animation: fall-6 9.7s infinite 1.9s; }
          .rect-7 { animation: fall-1 8.1s infinite 3.4s; }
          .rect-8 { animation: fall-3 10.3s infinite 0.6s; }
          .rect-9 { animation: fall-4 7.9s infinite 2.6s; }
          .rect-10 { animation: fall-5 9.1s infinite 1.3s; }
          .rect-11 { animation: fall-5 8.7s infinite 1.8s; }
          .rect-12 { animation: fall-2 9.5s infinite 3.3s; }
          .rect-13 { animation: fall-4 7.6s infinite 0.7s; }
          .rect-14 { animation: fall-1 10.6s infinite 2.6s; }
          .rect-15 { animation: fall-6 8.2s infinite 1.2s; }
          .rect-16 { animation: fall-3 9.8s infinite 3.9s; }
          .rect-17 { animation: fall-5 7.3s infinite 0.5s; }
          .rect-18 { animation: fall-2 8.9s infinite 2.8s; }
          .rect-19 { animation: fall-4 10.2s infinite 1.4s; }
          .rect-20 { animation: fall-1 7.8s infinite 3.7s; }

          .pill-1 { animation: fall-6 10s infinite 2.5s; }
          .pill-2 { animation: fall-1 8.3s infinite 3.5s; }
          .pill-3 { animation: fall-5 7.9s infinite 1.2s; }
          .pill-4 { animation: fall-3 9.5s infinite 2.8s; }
          .pill-5 { animation: fall-2 8.6s infinite 0.4s; }
          .pill-6 { animation: fall-4 9.9s infinite 3.1s; }
          .pill-7 { animation: fall-6 7.7s infinite 1.7s; }
          .pill-8 { animation: fall-3 9.7s infinite 2.3s; }
          .pill-9 { animation: fall-6 8.4s infinite 0.9s; }
          .pill-10 { animation: fall-1 10.5s infinite 3.4s; }
          .pill-11 { animation: fall-4 7.7s infinite 1.6s; }
          .pill-12 { animation: fall-2 9.1s infinite 2.7s; }

          .dot-1 { animation: fall-4 8s infinite 1s; }
          .dot-2 { animation: fall-2 9s infinite 2.2s; }
          .dot-3 { animation: fall-6 8.5s infinite 1.6s; }
          .dot-4 { animation: fall-1 7.4s infinite 0.2s; }
          .dot-5 { animation: fall-3 10.1s infinite 2.9s; }
          .dot-6 { animation: fall-5 8.7s infinite 3.6s; }
          .dot-7 { animation: fall-4 9.3s infinite 1.1s; }
          .dot-8 { animation: fall-2 7.6s infinite 2.4s; }
          .dot-9 { animation: fall-3 8.1s infinite 0.5s; }
          .dot-10 { animation: fall-5 9.4s infinite 3.1s; }
          .dot-11 { animation: fall-1 7.9s infinite 1.9s; }
          .dot-12 { animation: fall-6 10.3s infinite 2.7s; }
          .dot-13 { animation: fall-2 8.6s infinite 0.8s; }
          .dot-14 { animation: fall-4 9.7s infinite 3.4s; }
          .dot-15 { animation: fall-3 7.2s infinite 1.3s; }
          .dot-16 { animation: fall-5 8.9s infinite 2.5s; }
          .dot-17 { animation: fall-1 9.6s infinite 0.7s; }
          .dot-18 { animation: fall-6 7.5s infinite 3.8s; }
        `}</style>
      </div>
    </ProtectedRoute>
  );
}
