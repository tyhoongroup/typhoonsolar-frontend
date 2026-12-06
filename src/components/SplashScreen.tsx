'use client';

import React, { useState, useEffect } from 'react';

interface SplashScreenProps {
  onFinish?: () => void;
  minDuration?: number;
}

export function SplashScreen({ onFinish, minDuration = 1800 }: SplashScreenProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    // Check if splash already ran during this browser/PWA session
    const hasRun = sessionStorage.getItem('typhoon_splash_shown');
    if (hasRun) {
      setIsVisible(false);
      if (onFinish) onFinish();
      return;
    }

    const timer = setTimeout(() => {
      setIsFading(true);
      setTimeout(() => {
        setIsVisible(false);
        sessionStorage.setItem('typhoon_splash_shown', 'true');
        if (onFinish) onFinish();
      }, 500); // 500ms smooth fade transition
    }, minDuration);

    return () => clearTimeout(timer);
  }, [minDuration, onFinish]);

  if (!isVisible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] bg-gradient-to-br from-[#FFFDF9] via-[#FFF4DE] to-[#FDE5B8] flex flex-col items-center justify-center overflow-hidden transition-opacity duration-500 ease-out select-none ${
        isFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Top Concentric Solar Rings */}
      <div className="absolute -top-36 -left-28 w-96 h-96 rounded-full border border-[#0B192C]/[0.06] pointer-events-none" />
      <div className="absolute -top-24 -left-16 w-[480px] h-[480px] rounded-full border border-[#0B192C]/[0.05] pointer-events-none" />
      <div className="absolute -top-12 -left-4 w-[640px] h-[640px] rounded-full border border-[#0B192C]/[0.03] pointer-events-none" />

      {/* Bottom Concentric Solar Rings */}
      <div className="absolute -bottom-48 -right-40 w-[520px] h-[520px] rounded-full border border-[#0B192C]/[0.06] pointer-events-none" />
      <div className="absolute -bottom-32 -right-24 w-[680px] h-[680px] rounded-full border border-[#0B192C]/[0.05] pointer-events-none" />
      <div className="absolute -bottom-16 -right-8 w-[840px] h-[840px] rounded-full border border-[#0B192C]/[0.03] pointer-events-none" />

      {/* Center Branding Block */}
      <div className="relative z-10 flex flex-col items-center text-center px-6">
        <div className="mb-7">
          <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-3xl border border-amber-300/70 bg-white/85 backdrop-blur-sm shadow-xl p-4 flex items-center justify-center">
            <img
              src="/images/typhoon-logo.png"
              alt="Typhoon Solar"
              className="w-full h-full object-contain"
            />
          </div>
        </div>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold text-[#0B192C] tracking-tight">
          Typhoon Solar
        </h1>

        <p className="text-xs sm:text-sm font-bold tracking-[0.35em] text-amber-700 uppercase mt-2.5">
          TEAM APP
        </p>
      </div>
    </div>
  );
}
