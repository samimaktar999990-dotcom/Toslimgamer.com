import React, { useEffect } from 'react';
import { GameModeId, GAME_MODES } from '../config';
import { CSMProgress } from '../services/storage';
import { GearIcon, GiftIcon, CoinIcon, PlayIcon, StarIcon } from '../components/Icons';
import { audio } from '../services/audio';

interface HomeScreenProps {
  progress: CSMProgress;
  canClaimDaily: boolean;
  lastPlayedMode: GameModeId;
  onPlayMode: (mode: GameModeId, level: number) => void;
  onOpenLevelMap: (mode: GameModeId) => void;
  onOpenSettings: () => void;
  onOpenDailyReward: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  progress,
  canClaimDaily,
  lastPlayedMode,
  onPlayMode,
  onOpenLevelMap,
  onOpenSettings,
  onOpenDailyReward,
}) => {
  // Call GameBridge.showBanner() when Home screen mounts
  useEffect(() => {
    if (window.GameBridge) {
      window.GameBridge.showBanner();
    }
  }, []);

  const handlePlayLast = () => {
    audio.playTap();
    const lvl = progress.currentLevel[lastPlayedMode] || 1;
    onPlayMode(lastPlayedMode, lvl);
  };

  return (
    <div
      data-testid="home-screen"
      className="screen-container bg-gradient-to-b from-[#0E1330] via-[#141A42] to-[#1B2250] overflow-y-auto px-4 py-3 select-none"
    >
      {/* Top Header Bar */}
      <header className="w-full flex items-center justify-between gap-3 shrink-0 mb-3 pt-1">
        {/* Settings Button */}
        <button
          onClick={() => {
            audio.playTap();
            onOpenSettings();
          }}
          aria-label="Settings"
          className="w-12 h-12 rounded-full glass-card flex items-center justify-center text-slate-200 hover:text-white active:scale-95 transition-transform"
        >
          <GearIcon className="w-6 h-6" />
        </button>

        {/* Center: Daily Reward Gift Button */}
        <button
          onClick={() => {
            audio.playTap();
            onOpenDailyReward();
          }}
          aria-label="Daily Reward"
          className="relative px-3.5 py-2 rounded-full glass-card flex items-center gap-1.5 text-amber-300 hover:text-amber-200 active:scale-95 transition-transform"
        >
          <GiftIcon className="w-5 h-5 text-amber-400" />
          <span className="text-xs font-bold uppercase tracking-wider">Daily Gift</span>
          {canClaimDaily && (
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 rounded-full border-2 border-[#0E1330] animate-ping" />
          )}
        </button>

        {/* Coins Pill */}
        <div className="flex items-center gap-1.5 bg-black/40 border border-amber-400/40 px-3.5 py-2 rounded-full shadow-inner">
          <CoinIcon className="w-5 h-5 text-amber-400" />
          <span className="text-sm font-extrabold text-amber-300 tabular-nums">
            {progress.coins}
          </span>
        </div>
      </header>

      {/* Hero Title Section */}
      <div className="text-center my-auto flex flex-col items-center">
        <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-white uppercase drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)]">
          COLOR SORT
        </h1>
        <h2 className="text-3xl sm:text-4xl font-black tracking-widest text-amber-400 uppercase drop-shadow-[0_4px_16px_rgba(255,214,10,0.4)] mt-0.5">
          MANIA
        </h2>

        {/* Huge PLAY Button */}
        <div className="w-full max-w-xs mt-6 mb-6">
          <button
            onClick={handlePlayLast}
            data-testid="home-play-button"
            className="btn-primary-3d w-full h-16 rounded-full text-xl font-black tracking-wider uppercase flex items-center justify-center gap-3 shadow-2xl"
          >
            <PlayIcon className="w-7 h-7 text-black" />
            <span>PLAY NOW</span>
          </button>
          <div className="text-[11px] text-slate-400 text-center mt-2 font-medium">
            Continue {GAME_MODES[lastPlayedMode].name} · Level {progress.currentLevel[lastPlayedMode]}
          </div>
        </div>
      </div>

      {/* 4 Mode Cards (2x2 Grid) */}
      <div className="w-full max-w-md mx-auto grid grid-cols-2 gap-3 mb-2 shrink-0">
        {(Object.keys(GAME_MODES) as GameModeId[]).map((modeId) => {
          const modeInfo = GAME_MODES[modeId];
          const curLevel = progress.currentLevel[modeId] || 1;
          const starsMap = progress.stars[modeId] || {};
          const totalStars = Object.values(starsMap).reduce((a, b) => a + b, 0);

          return (
            <div
              key={modeId}
              onClick={() => {
                audio.playTap();
                onOpenLevelMap(modeId);
              }}
              data-testid={`mode-card-${modeId}`}
              className="glass-card p-3.5 flex flex-col justify-between cursor-pointer hover:border-white/30 active:scale-[0.98] transition-all relative overflow-hidden group min-h-[110px]"
            >
              {/* Top Row: Icon preview + Level badge */}
              <div className="flex items-center justify-between">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center shadow-md"
                  style={{ backgroundColor: `${modeInfo.skins[0].themeColor}33`, border: `1px solid ${modeInfo.skins[0].themeColor}66` }}
                >
                  <span className="text-xs font-black" style={{ color: modeInfo.skins[0].themeColor }}>
                    {modeId === 'classic' ? '●' : modeId === 'water' ? '≋' : modeId === 'mystery' ? '?' : '⚡'}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-slate-300 bg-white/10 px-2 py-0.5 rounded-full">
                  Lvl {curLevel}
                </span>
              </div>

              {/* Mode Name */}
              <div className="mt-2">
                <h3 className="text-sm font-extrabold text-white leading-tight">
                  {modeInfo.name}
                </h3>
                <p className="text-[10px] text-slate-400 truncate mt-0.5">
                  {modeInfo.tagline}
                </p>
              </div>

              {/* Stars earned count */}
              <div className="flex items-center gap-1 mt-2 text-[10px] text-amber-300 font-semibold">
                <StarIcon className="w-3.5 h-3.5 text-amber-400" />
                <span className="tabular-nums">{totalStars} Stars</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
