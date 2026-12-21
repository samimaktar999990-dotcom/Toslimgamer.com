import React, { useEffect } from 'react';
import { CONFIG } from '../config';

interface SplashScreenProps {
  onFinish: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  useEffect(() => {
    // Check if ?autostart=1 query param is present
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      onFinish();
      return;
    }

    const timer = setTimeout(() => {
      onFinish();
    }, 1200);

    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div
      data-testid="splash-screen"
      onClick={onFinish}
      className="screen-container items-center justify-center bg-gradient-to-b from-[#0E1330] via-[#141A42] to-[#1B2250] text-center select-none cursor-pointer"
    >
      {/* Animated tube with falling balls */}
      <div className="relative w-16 h-40 mb-8 mx-auto flex flex-col items-center justify-end pb-3">
        {/* Glass tube silhouette */}
        <div className="absolute inset-0 border-2 border-white/30 border-t-0 rounded-b-full bg-white/5 backdrop-blur-sm shadow-[0_0_20px_rgba(255,255,255,0.1)]">
          {/* Rim */}
          <div className="absolute -top-1 -left-1 -right-1 h-2 rounded-full bg-white/40" />
        </div>

        {/* 4 Colorful bouncing balls inside tube */}
        <div className="relative z-10 flex flex-col gap-1 items-center">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#FF3B5C] to-[#FFAAB6] shadow-md animate-bounce" style={{ animationDelay: '0.3s' }} />
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#FFD60A] to-[#FFF3B0] shadow-md animate-bounce" style={{ animationDelay: '0.2s' }} />
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#22C55E] to-[#99F6B8] shadow-md animate-bounce" style={{ animationDelay: '0.1s' }} />
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#3B82F6] to-[#93C5FD] shadow-md animate-bounce" style={{ animationDelay: '0s' }} />
        </div>
      </div>

      {/* Huge Bold Title */}
      <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white uppercase drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
        COLOR SORT
      </h1>
      <h2 className="text-3xl sm:text-4xl font-black tracking-widest text-amber-400 uppercase drop-shadow-[0_4px_12px_rgba(255,214,10,0.4)] mt-1">
        MANIA
      </h2>

      <p className="text-xs text-slate-400 mt-6 font-semibold tracking-widest uppercase">
        Tap to Start · Offline Ready
      </p>
    </div>
  );
};
