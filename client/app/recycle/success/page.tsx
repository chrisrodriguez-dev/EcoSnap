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
                      <svg width="26" height="26" viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="13" cy="13" r="13" fill="#9F0538"/>
                        <g clipPath="url(#clip0_131_1349_card1)">
                          <path d="M16.2422 11.6494L14.5823 11.4067V11.4066C14.4135 11.3819 14.2677 11.2755 14.1929 11.1222L13.4506 9.60861H13.4504C13.3955 9.49521 13.2998 9.40671 13.1825 9.36081C13.0652 9.31479 12.9348 9.31479 12.8174 9.36081C12.7001 9.40671 12.6044 9.49521 12.5494 9.60861L11.8071 11.1222C11.7322 11.2755 11.5863 11.3821 11.4173 11.4066L9.75768 11.6493V11.6494C9.66454 11.6622 9.57689 11.7013 9.50511 11.7621C9.43334 11.823 9.38048 11.9029 9.35253 11.9929C9.32176 12.083 9.31737 12.1802 9.33995 12.2727C9.36241 12.3653 9.41088 12.4496 9.4796 12.5155L10.6807 13.694H10.6805C10.8019 13.8133 10.8573 13.9844 10.8291 14.1521L10.5454 15.8156V15.8158C10.5282 15.9095 10.5381 16.0062 10.574 16.0946C10.6097 16.1828 10.67 16.2591 10.7478 16.3143C10.8228 16.3697 10.9119 16.4026 11.0048 16.4091C11.0978 16.4156 11.1907 16.3955 11.2726 16.351L12.7572 15.5656C12.9082 15.4862 13.0887 15.4862 13.2397 15.5656L14.7247 16.3513C14.8067 16.3956 14.8995 16.4156 14.9924 16.4092C15.0853 16.4027 15.1746 16.3698 15.2495 16.3146C15.3272 16.2594 15.3875 16.1831 15.4234 16.0948C15.4592 16.0064 15.4691 15.9098 15.4518 15.816L15.1683 14.1527H15.1685C15.14 13.9849 15.1952 13.8139 15.3164 13.6945L16.5177 12.5158C16.5864 12.4498 16.6349 12.3656 16.6574 12.2729C16.6798 12.1804 16.6754 12.0832 16.6447 11.9931C16.6171 11.9035 16.5646 11.8237 16.4933 11.7628C16.422 11.702 16.335 11.6626 16.2422 11.6494Z" fill="white"/>
                          <path d="M13 5.65283C11.0514 5.65283 9.1825 6.42689 7.80469 7.8048C6.42675 9.18261 5.65272 11.0514 5.65272 13.0001C5.65272 14.9489 6.42678 16.8176 7.80469 18.1954C9.1825 19.5734 11.0512 20.3474 13 20.3474C14.9487 20.3474 16.8175 19.5733 18.1953 18.1954C19.5732 16.8176 20.3473 14.9489 20.3473 13.0001C20.3451 11.0521 19.5703 9.1848 18.1929 7.8073C16.8156 6.42986 14.9479 5.65508 13.0001 5.65289L13 5.65283ZM13 19.8225C11.1906 19.8225 9.45531 19.1038 8.17562 17.8242C6.89622 16.5448 6.17734 14.8095 6.17734 13.0002C6.17734 11.1907 6.89622 9.45549 8.17562 8.1758C9.45503 6.89611 11.1904 6.17752 13 6.17752C14.8093 6.17752 16.5447 6.89639 17.8241 8.1758C19.1036 9.45521 19.8223 11.1906 19.8223 13.0002C19.8203 14.8089 19.1009 16.543 17.8218 17.8221C16.5428 19.1011 14.8087 19.8205 13 19.8225L13 19.8225Z" fill="white"/>
                          <path d="M13 6.70255C11.3297 6.70255 9.72781 7.36598 8.54687 8.54701C7.36594 9.72805 6.70241 11.3299 6.70241 13.0001C6.70241 14.6703 7.36584 16.272 8.54687 17.4533C9.72791 18.6343 11.3297 19.2979 13 19.2979C14.6702 19.2979 16.2719 18.6343 17.4531 17.4533C18.6342 16.2722 19.2977 14.6704 19.2977 13.0001C19.2958 11.3305 18.6316 9.72983 17.451 8.5492C16.2704 7.36855 14.6697 6.70436 13.0001 6.70251L13 6.70255ZM7.75187 13C7.75187 13.1449 7.63432 13.2624 7.48942 13.2624C7.34453 13.2624 7.2271 13.1449 7.2271 13C7.2271 12.908 7.22917 12.8165 7.23344 12.7253H7.23332C7.24016 12.5804 7.3632 12.4684 7.5081 12.4751C7.653 12.482 7.76494 12.605 7.7581 12.7499C7.75395 12.8328 7.75187 12.9163 7.75187 13ZM7.90227 11.7505V11.7504C7.87346 11.868 7.76799 11.9506 7.64689 11.9504C7.62565 11.9505 7.60453 11.9479 7.58391 11.9428C7.44328 11.9083 7.3571 11.7663 7.39152 11.6256C7.69731 10.3695 8.41656 9.25262 9.43387 8.45493C10.4511 7.65721 11.7071 7.22471 12.9998 7.22727C13.1447 7.22727 13.2621 7.34471 13.2621 7.4896C13.2621 7.6345 13.1447 7.75205 12.9998 7.75205C11.8247 7.74986 10.6829 8.14305 9.75824 8.86827C8.83356 9.59349 8.17974 10.6087 7.90206 11.7505L7.90227 11.7505ZM16.8876 12.8905L15.6865 14.0687L15.9716 15.729C16.016 15.9826 15.9635 16.2436 15.8247 16.4605C15.6859 16.6774 15.4708 16.8343 15.2219 16.9002C14.973 16.966 14.7085 16.9361 14.4806 16.8163L12.9956 16.0309L11.519 16.8154C11.2912 16.935 11.0268 16.9649 10.7782 16.8991C10.5294 16.8333 10.3143 16.6766 10.1755 16.4599C10.0366 16.2433 9.98398 15.9825 10.0282 15.7289L10.3116 14.0654L9.11215 12.8914H9.11203C8.92819 12.7111 8.81809 12.4688 8.80356 12.2117C8.78903 11.9547 8.87094 11.7014 9.0333 11.5016C9.19577 11.3018 9.42686 11.1697 9.68148 11.1314L11.3416 10.8884L12.0782 9.37882C12.1911 9.14738 12.3869 8.96682 12.6268 8.87307C12.8667 8.77944 13.133 8.77944 13.3729 8.87307C13.6128 8.96682 13.8085 9.14736 13.9214 9.37882L14.6637 10.8924L16.3181 11.1316V11.1318C16.5727 11.17 16.8039 11.302 16.9663 11.5019C17.1286 11.7017 17.2105 11.9549 17.196 12.212C17.1815 12.4691 17.0715 12.7115 16.8875 12.8917L16.8876 12.8905Z" fill="white"/>
                        </g>
                        <defs>
                          <clipPath id="clip0_131_1349_card1">
                            <rect width="16" height="16" fill="white" transform="translate(5 5)"/>
                          </clipPath>
                        </defs>
                      </svg>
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
                      <svg width="26" height="26" viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="13" cy="13" r="13" fill="#92AF26"/>
                        <path d="M10.019 14.6638C10.2098 13.8861 7.562 12.3403 5.09059 13.4018C5.30531 14.6638 5.88965 15.7992 6.73415 16.6915C8.13209 15.6826 9.92103 15.4917 10.0188 14.6639L10.019 14.6638Z" fill="white"/>
                        <path d="M7.40715 11.5581C7.55266 11.5868 7.70293 11.5963 7.85087 11.5868C8.22537 11.563 8.7764 11.4151 8.27543 10.7018C8.27543 10.7018 6.86565 9.29909 8.06071 9.24906L8.35649 9.21085C8.9218 9.13931 9.42277 9.5806 9.42277 10.1531C9.42277 10.4036 9.62553 10.6063 9.87602 10.6063C10.1265 10.6063 10.3293 10.4036 10.3293 10.1531V9.37538C10.3293 9.05335 10.4938 8.75513 10.7658 8.57863C11.3001 8.22791 12.1566 7.45985 12.3068 6.07153C11.9919 6.02381 11.6723 6 11.3431 6C8.57121 6 6.2168 7.77953 5.35305 10.2581C5.84927 10.8736 6.5148 11.3817 7.40702 11.5582L7.40715 11.5581Z" fill="white"/>
                        <path d="M11.7343 12.6985C11.794 13.0754 12.023 13.3997 12.3093 13.6527C12.5765 13.8912 12.9295 14.4517 12.92 15.7472C13.1132 14.8144 13.6618 13.9796 14.4586 13.4333V10.1746C13.5092 10.4108 11.4839 11.1049 11.7343 12.6984L11.7343 12.6985Z" fill="white"/>
                        <path d="M18.1728 13.6979V8.2041C18.1728 7.30957 17.4476 6.58679 16.5555 6.58679C15.6609 6.58679 14.9382 7.31201 14.9382 8.2041V13.6979C13.9721 14.2584 13.3208 15.3009 13.3208 16.4959C13.3208 18.2827 14.7688 19.7306 16.5555 19.7306C18.3423 19.7306 19.7902 18.2826 19.7902 16.4959C19.79 15.2984 19.1387 14.2559 18.1726 13.6977L18.1728 13.6979ZM16.5553 18.8075C15.2815 18.8075 14.2438 17.7698 14.2438 16.496C14.2438 15.6754 14.6875 14.9097 15.4008 14.497L15.8612 14.2298V8.20414C15.8612 7.82242 16.1713 7.50992 16.5554 7.50992C16.9395 7.50992 17.2497 7.81998 17.2497 8.20414V14.2298L17.7101 14.497C18.4233 14.9097 18.8671 15.6754 18.8671 16.496C18.8645 17.7698 17.8292 18.8074 16.5553 18.8074L16.5553 18.8075Z" fill="white"/>
                        <path d="M19.0625 8.80066H19.7877C19.9189 8.80066 20.0262 8.69336 20.0262 8.56213C20.0262 8.43091 19.9189 8.32361 19.7877 8.32361H19.0625C18.9312 8.32361 18.8239 8.43091 18.8239 8.56213C18.8238 8.69336 18.9312 8.80066 19.0625 8.80066Z" fill="white"/>
                        <path d="M19.79 9.39685H19.0647C18.9335 9.39685 18.8262 9.50415 18.8262 9.63538C18.8262 9.7666 18.9335 9.8739 19.0647 9.8739H19.79C19.9212 9.8739 20.0285 9.7666 20.0285 9.63538C20.0285 9.50427 19.9212 9.39685 19.79 9.39685Z" fill="white"/>
                        <path d="M19.79 10.4703H19.0647C18.9335 10.4703 18.8262 10.5776 18.8262 10.7089C18.8262 10.8401 18.9335 10.9474 19.0647 10.9474H19.79C19.9212 10.9474 20.0285 10.8401 20.0285 10.7089C20.0285 10.5776 19.9212 10.4703 19.79 10.4703Z" fill="white"/>
                        <path d="M19.79 11.5437H19.0647C18.9335 11.5437 18.8262 11.651 18.8262 11.7822C18.8262 11.9135 18.9335 12.0208 19.0647 12.0208H19.79C19.9212 12.0208 20.0285 11.9135 20.0285 11.7822C20.0285 11.651 19.9212 11.5437 19.79 11.5437Z" fill="white"/>
                        <path d="M19.79 12.6172H19.0647C18.9335 12.6172 18.8262 12.7245 18.8262 12.8557C18.8262 12.9869 18.9335 13.0942 19.0647 13.0942H19.79C19.9212 13.0942 20.0285 12.9869 20.0285 12.8557C20.0285 12.7245 19.9212 12.6172 19.79 12.6172Z" fill="white"/>
                        <path d="M12.7981 17.4359C12.5143 17.1306 12.3878 16.7251 12.4236 16.2312C12.5381 14.6734 12.1588 14.1582 11.9918 14.0104C11.5863 13.6501 11.3334 13.2208 11.2619 12.7723C11.1736 12.2093 11.3001 11.6893 11.6341 11.229C12.3235 10.2843 13.7571 9.84777 14.4584 9.68565V8.2019C14.4584 7.80115 14.5729 7.42896 14.7661 7.10937L14.7232 6.97106C14.1316 6.59887 13.4732 6.31981 12.7719 6.15759C12.5859 7.72962 11.5982 8.59559 11.0234 8.97241C10.8851 9.0631 10.8039 9.21337 10.8039 9.37072V10.1507C10.8039 10.6636 10.3864 11.0811 9.87357 11.0811C9.36072 11.0811 8.94082 10.6636 8.94082 10.1507C8.94082 9.89074 8.73086 9.67847 8.47329 9.67847C8.4518 9.67847 8.43276 9.68091 8.41127 9.68323L8.11074 9.71899C8.2062 9.89551 8.40651 10.1603 8.60927 10.3607L8.63795 10.3917L8.6642 10.4252C8.95522 10.8402 9.02676 11.2124 8.87416 11.5297C8.76686 11.7491 8.50916 12.0211 7.87941 12.0616C7.83168 12.0641 7.78395 12.0664 7.73623 12.0664C7.59548 12.0664 7.45241 12.0521 7.31397 12.0259C6.50051 11.8661 5.78969 11.4509 5.18848 10.7926C5.06445 11.2864 5 11.8041 5 12.3359C5 12.5315 5.01196 12.7247 5.02869 12.9156C5.60841 12.6842 6.22619 12.5626 6.86547 12.5626C8.39453 12.5626 9.7185 13.2306 10.2339 13.8889C10.5106 14.2444 10.5297 14.5449 10.4867 14.7452C10.3842 15.48 9.62074 15.8067 8.73574 16.1812C8.20852 16.4078 7.61221 16.6655 7.08499 17.0305C7.345 17.269 7.62649 17.4861 7.92471 17.677V19.1058C7.92471 19.4064 8.168 19.6498 8.47096 19.6498C8.7715 19.6498 9.0149 19.4065 9.0149 19.1058V18.2351C9.26295 18.3329 9.51587 18.4164 9.77821 18.4832V19.7761C9.77821 20.0767 10.0215 20.3224 10.3221 20.3224C10.6251 20.3224 10.8684 20.0767 10.8684 19.7761V18.6574C11.0259 18.6693 11.1809 18.6764 11.3407 18.6764C11.4385 18.6764 11.5339 18.674 11.6317 18.6692V19.4994C11.6317 19.7999 11.875 20.0433 12.1756 20.0433C12.4786 20.0433 12.7219 19.8 12.7219 19.4994V18.5237C12.9318 18.4759 13.1394 18.4187 13.3421 18.3519C13.2086 18.1253 13.0988 17.8819 13.0177 17.6267C12.9366 17.5694 12.8626 17.5051 12.7982 17.4359L12.7981 17.4359Z" fill="white"/>
                      </svg>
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
                    <svg width="58" height="68" viewBox="0 0 29 34" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M23.9373 10.6437C23.9373 11.8775 23.2909 13.1114 22.3857 14.0988C23.2909 10.6437 22.3857 7.43543 19.9289 4.72096C18.636 3.36342 14.2398 0.15584 13.3345 0.0320218C12.8171 -0.0911049 12.3003 0.155149 12.0416 0.525793C11.7829 0.89581 11.7829 1.51271 12.0416 1.88334C13.4642 3.73399 11.1364 9.16358 10.361 10.1506C9.58481 11.0144 8.93835 11.8782 8.42161 12.7419C8.80936 11.1381 9.5855 10.3974 8.68031 9.6574C8.29256 9.28738 7.77513 9.16362 7.25771 9.41052C2.86154 11.2612 0.274966 15.0863 0.0169854 19.7752C-0.241723 24.9578 2.47381 30.0168 6.86998 32.6076C7.25773 32.8545 7.77516 32.8545 8.29258 32.6076C8.68033 32.3607 8.93904 31.8669 8.81002 31.3738C8.55131 30.0163 8.42227 29.0293 8.42227 28.2893C12.4307 31.7444 18.896 28.7831 18.3785 23.7242C20.0592 26.3155 19.6714 29.4 18.1198 32.1144C17.6023 33.1014 18.5075 34.2121 19.5424 33.9651C24.7147 32.6076 28.4645 27.6723 28.8522 21.6259C30.0148 7.80608 23.9373 8.29926 23.9373 10.6437Z" fill="black"/>
                    </svg>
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
                          <svg width="26" height="26" viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <circle cx="13" cy="13" r="13" fill="#9F0538"/>
                            <g clipPath="url(#clip0_131_1349_summary)">
                              <path d="M16.2422 11.6494L14.5823 11.4067V11.4066C14.4135 11.3819 14.2677 11.2755 14.1929 11.1222L13.4506 9.60861H13.4504C13.3955 9.49521 13.2998 9.40671 13.1825 9.36081C13.0652 9.31479 12.9348 9.31479 12.8174 9.36081C12.7001 9.40671 12.6044 9.49521 12.5494 9.60861L11.8071 11.1222C11.7322 11.2755 11.5863 11.3821 11.4173 11.4066L9.75768 11.6493V11.6494C9.66454 11.6622 9.57689 11.7013 9.50511 11.7621C9.43334 11.823 9.38048 11.9029 9.35253 11.9929C9.32176 12.083 9.31737 12.1802 9.33995 12.2727C9.36241 12.3653 9.41088 12.4496 9.4796 12.5155L10.6807 13.694H10.6805C10.8019 13.8133 10.8573 13.9844 10.8291 14.1521L10.5454 15.8156V15.8158C10.5282 15.9095 10.5381 16.0062 10.574 16.0946C10.6097 16.1828 10.67 16.2591 10.7478 16.3143C10.8228 16.3697 10.9119 16.4026 11.0048 16.4091C11.0978 16.4156 11.1907 16.3955 11.2726 16.351L12.7572 15.5656C12.9082 15.4862 13.0887 15.4862 13.2397 15.5656L14.7247 16.3513C14.8067 16.3956 14.8995 16.4156 14.9924 16.4092C15.0853 16.4027 15.1746 16.3698 15.2495 16.3146C15.3272 16.2594 15.3875 16.1831 15.4234 16.0948C15.4592 16.0064 15.4691 15.9098 15.4518 15.816L15.1683 14.1527H15.1685C15.14 13.9849 15.1952 13.8139 15.3164 13.6945L16.5177 12.5158C16.5864 12.4498 16.6349 12.3656 16.6574 12.2729C16.6798 12.1804 16.6754 12.0832 16.6447 11.9931C16.6171 11.9035 16.5646 11.8237 16.4933 11.7628C16.422 11.702 16.335 11.6626 16.2422 11.6494Z" fill="white"/>
                              <path d="M13 5.65283C11.0514 5.65283 9.1825 6.42689 7.80469 7.8048C6.42675 9.18261 5.65272 11.0514 5.65272 13.0001C5.65272 14.9489 6.42678 16.8176 7.80469 18.1954C9.1825 19.5734 11.0512 20.3474 13 20.3474C14.9487 20.3474 16.8175 19.5733 18.1953 18.1954C19.5732 16.8176 20.3473 14.9489 20.3473 13.0001C20.3451 11.0521 19.5703 9.1848 18.1929 7.8073C16.8156 6.42986 14.9479 5.65508 13.0001 5.65289L13 5.65283ZM13 19.8225C11.1906 19.8225 9.45531 19.1038 8.17562 17.8242C6.89622 16.5448 6.17734 14.8095 6.17734 13.0002C6.17734 11.1907 6.89622 9.45549 8.17562 8.1758C9.45503 6.89611 11.1904 6.17752 13 6.17752C14.8093 6.17752 16.5447 6.89639 17.8241 8.1758C19.1036 9.45521 19.8223 11.1906 19.8223 13.0002C19.8203 14.8089 19.1009 16.543 17.8218 17.8221C16.5428 19.1011 14.8087 19.8205 13 19.8225L13 19.8225Z" fill="white"/>
                              <path d="M13 6.70255C11.3297 6.70255 9.72781 7.36598 8.54687 8.54701C7.36594 9.72805 6.70241 11.3299 6.70241 13.0001C6.70241 14.6703 7.36584 16.272 8.54687 17.4533C9.72791 18.6343 11.3297 19.2979 13 19.2979C14.6702 19.2979 16.2719 18.6343 17.4531 17.4533C18.6342 16.2722 19.2977 14.6704 19.2977 13.0001C19.2958 11.3305 18.6316 9.72983 17.451 8.5492C16.2704 7.36855 14.6697 6.70436 13.0001 6.70251L13 6.70255ZM7.75187 13C7.75187 13.1449 7.63432 13.2624 7.48942 13.2624C7.34453 13.2624 7.2271 13.1449 7.2271 13C7.2271 12.908 7.22917 12.8165 7.23344 12.7253H7.23332C7.24016 12.5804 7.3632 12.4684 7.5081 12.4751C7.653 12.482 7.76494 12.605 7.7581 12.7499C7.75395 12.8328 7.75187 12.9163 7.75187 13ZM7.90227 11.7505V11.7504C7.87346 11.868 7.76799 11.9506 7.64689 11.9504C7.62565 11.9505 7.60453 11.9479 7.58391 11.9428C7.44328 11.9083 7.3571 11.7663 7.39152 11.6256C7.69731 10.3695 8.41656 9.25262 9.43387 8.45493C10.4511 7.65721 11.7071 7.22471 12.9998 7.22727C13.1447 7.22727 13.2621 7.34471 13.2621 7.4896C13.2621 7.6345 13.1447 7.75205 12.9998 7.75205C11.8247 7.74986 10.6829 8.14305 9.75824 8.86827C8.83356 9.59349 8.17974 10.6087 7.90206 11.7505L7.90227 11.7505ZM16.8876 12.8905L15.6865 14.0687L15.9716 15.729C16.016 15.9826 15.9635 16.2436 15.8247 16.4605C15.6859 16.6774 15.4708 16.8343 15.2219 16.9002C14.973 16.966 14.7085 16.9361 14.4806 16.8163L12.9956 16.0309L11.519 16.8154C11.2912 16.935 11.0268 16.9649 10.7782 16.8991C10.5294 16.8333 10.3143 16.6766 10.1755 16.4599C10.0366 16.2433 9.98398 15.9825 10.0282 15.7289L10.3116 14.0654L9.11215 12.8914H9.11203C8.92819 12.7111 8.81809 12.4688 8.80356 12.2117C8.78903 11.9547 8.87094 11.7014 9.0333 11.5016C9.19577 11.3018 9.42686 11.1697 9.68148 11.1314L11.3416 10.8884L12.0782 9.37882C12.1911 9.14738 12.3869 8.96682 12.6268 8.87307C12.8667 8.77944 13.133 8.77944 13.3729 8.87307C13.6128 8.96682 13.8085 9.14736 13.9214 9.37882L14.6637 10.8924L16.3181 11.1316V11.1318C16.5727 11.17 16.8039 11.302 16.9663 11.5019C17.1286 11.7017 17.2105 11.9549 17.196 12.212C17.1815 12.4691 17.0715 12.7115 16.8875 12.8917L16.8876 12.8905Z" fill="white"/>
                            </g>
                            <defs>
                              <clipPath id="clip0_131_1349_summary">
                                <rect width="16" height="16" fill="white" transform="translate(5 5)"/>
                              </clipPath>
                            </defs>
                          </svg>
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
                          <svg width="26" height="26" viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <circle cx="13" cy="13" r="13" fill="#92AF26"/>
                            <path d="M10.019 14.6638C10.2098 13.8861 7.562 12.3403 5.09059 13.4018C5.30531 14.6638 5.88965 15.7992 6.73415 16.6915C8.13209 15.6826 9.92103 15.4917 10.0188 14.6639L10.019 14.6638Z" fill="white"/>
                            <path d="M7.40715 11.5581C7.55266 11.5868 7.70293 11.5963 7.85087 11.5868C8.22537 11.563 8.7764 11.4151 8.27543 10.7018C8.27543 10.7018 6.86565 9.29909 8.06071 9.24906L8.35649 9.21085C8.9218 9.13931 9.42277 9.5806 9.42277 10.1531C9.42277 10.4036 9.62553 10.6063 9.87602 10.6063C10.1265 10.6063 10.3293 10.4036 10.3293 10.1531V9.37538C10.3293 9.05335 10.4938 8.75513 10.7658 8.57863C11.3001 8.22791 12.1566 7.45985 12.3068 6.07153C11.9919 6.02381 11.6723 6 11.3431 6C8.57121 6 6.2168 7.77953 5.35305 10.2581C5.84927 10.8736 6.5148 11.3817 7.40702 11.5582L7.40715 11.5581Z" fill="white"/>
                            <path d="M11.7343 12.6985C11.794 13.0754 12.023 13.3997 12.3093 13.6527C12.5765 13.8912 12.9295 14.4517 12.92 15.7472C13.1132 14.8144 13.6618 13.9796 14.4586 13.4333V10.1746C13.5092 10.4108 11.4839 11.1049 11.7343 12.6984L11.7343 12.6985Z" fill="white"/>
                            <path d="M18.1728 13.6979V8.2041C18.1728 7.30957 17.4476 6.58679 16.5555 6.58679C15.6609 6.58679 14.9382 7.31201 14.9382 8.2041V13.6979C13.9721 14.2584 13.3208 15.3009 13.3208 16.4959C13.3208 18.2827 14.7688 19.7306 16.5555 19.7306C18.3423 19.7306 19.7902 18.2826 19.7902 16.4959C19.79 15.2984 19.1387 14.2559 18.1726 13.6977L18.1728 13.6979ZM16.5553 18.8075C15.2815 18.8075 14.2438 17.7698 14.2438 16.496C14.2438 15.6754 14.6875 14.9097 15.4008 14.497L15.8612 14.2298V8.20414C15.8612 7.82242 16.1713 7.50992 16.5554 7.50992C16.9395 7.50992 17.2497 7.81998 17.2497 8.20414V14.2298L17.7101 14.497C18.4233 14.9097 18.8671 15.6754 18.8671 16.496C18.8645 17.7698 17.8292 18.8074 16.5553 18.8074L16.5553 18.8075Z" fill="white"/>
                            <path d="M19.0625 8.80066H19.7877C19.9189 8.80066 20.0262 8.69336 20.0262 8.56213C20.0262 8.43091 19.9189 8.32361 19.7877 8.32361H19.0625C18.9312 8.32361 18.8239 8.43091 18.8239 8.56213C18.8238 8.69336 18.9312 8.80066 19.0625 8.80066Z" fill="white"/>
                            <path d="M19.79 9.39685H19.0647C18.9335 9.39685 18.8262 9.50415 18.8262 9.63538C18.8262 9.7666 18.9335 9.8739 19.0647 9.8739H19.79C19.9212 9.8739 20.0285 9.7666 20.0285 9.63538C20.0285 9.50427 19.9212 9.39685 19.79 9.39685Z" fill="white"/>
                            <path d="M19.79 10.4703H19.0647C18.9335 10.4703 18.8262 10.5776 18.8262 10.7089C18.8262 10.8401 18.9335 10.9474 19.0647 10.9474H19.79C19.9212 10.9474 20.0285 10.8401 20.0285 10.7089C20.0285 10.5776 19.9212 10.4703 19.79 10.4703Z" fill="white"/>
                            <path d="M19.79 11.5437H19.0647C18.9335 11.5437 18.8262 11.651 18.8262 11.7822C18.8262 11.9135 18.9335 12.0208 19.0647 12.0208H19.79C19.9212 12.0208 20.0285 11.9135 20.0285 11.7822C20.0285 11.651 19.9212 11.5437 19.79 11.5437Z" fill="white"/>
                            <path d="M19.79 12.6172H19.0647C18.9335 12.6172 18.8262 12.7245 18.8262 12.8557C18.8262 12.9869 18.9335 13.0942 19.0647 13.0942H19.79C19.9212 13.0942 20.0285 12.9869 20.0285 12.8557C20.0285 12.7245 19.9212 12.6172 19.79 12.6172Z" fill="white"/>
                            <path d="M12.7981 17.4359C12.5143 17.1306 12.3878 16.7251 12.4236 16.2312C12.5381 14.6734 12.1588 14.1582 11.9918 14.0104C11.5863 13.6501 11.3334 13.2208 11.2619 12.7723C11.1736 12.2093 11.3001 11.6893 11.6341 11.229C12.3235 10.2843 13.7571 9.84777 14.4584 9.68565V8.2019C14.4584 7.80115 14.5729 7.42896 14.7661 7.10937L14.7232 6.97106C14.1316 6.59887 13.4732 6.31981 12.7719 6.15759C12.5859 7.72962 11.5982 8.59559 11.0234 8.97241C10.8851 9.0631 10.8039 9.21337 10.8039 9.37072V10.1507C10.8039 10.6636 10.3864 11.0811 9.87357 11.0811C9.36072 11.0811 8.94082 10.6636 8.94082 10.1507C8.94082 9.89074 8.73086 9.67847 8.47329 9.67847C8.4518 9.67847 8.43276 9.68091 8.41127 9.68323L8.11074 9.71899C8.2062 9.89551 8.40651 10.1603 8.60927 10.3607L8.63795 10.3917L8.6642 10.4252C8.95522 10.8402 9.02676 11.2124 8.87416 11.5297C8.76686 11.7491 8.50916 12.0211 7.87941 12.0616C7.83168 12.0641 7.78395 12.0664 7.73623 12.0664C7.59548 12.0664 7.45241 12.0521 7.31397 12.0259C6.50051 11.8661 5.78969 11.4509 5.18848 10.7926C5.06445 11.2864 5 11.8041 5 12.3359C5 12.5315 5.01196 12.7247 5.02869 12.9156C5.60841 12.6842 6.22619 12.5626 6.86547 12.5626C8.39453 12.5626 9.7185 13.2306 10.2339 13.8889C10.5106 14.2444 10.5297 14.5449 10.4867 14.7452C10.3842 15.48 9.62074 15.8067 8.73574 16.1812C8.20852 16.4078 7.61221 16.6655 7.08499 17.0305C7.345 17.269 7.62649 17.4861 7.92471 17.677V19.1058C7.92471 19.4064 8.168 19.6498 8.47096 19.6498C8.7715 19.6498 9.0149 19.4065 9.0149 19.1058V18.2351C9.26295 18.3329 9.51587 18.4164 9.77821 18.4832V19.7761C9.77821 20.0767 10.0215 20.3224 10.3221 20.3224C10.6251 20.3224 10.8684 20.0767 10.8684 19.7761V18.6574C11.0259 18.6693 11.1809 18.6764 11.3407 18.6764C11.4385 18.6764 11.5339 18.674 11.6317 18.6692V19.4994C11.6317 19.7999 11.875 20.0433 12.1756 20.0433C12.4786 20.0433 12.7219 19.8 12.7219 19.4994V18.5237C12.9318 18.4759 13.1394 18.4187 13.3421 18.3519C13.2086 18.1253 13.0988 17.8819 13.0177 17.6267C12.9366 17.5694 12.8626 17.5051 12.7982 17.4359L12.7981 17.4359Z" fill="white"/>
                          </svg>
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
