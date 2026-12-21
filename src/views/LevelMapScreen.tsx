import React from 'react';
import { GameModeId, GAME_MODES } from '../config';
import { BackArrowIcon, PaletteIcon, CoinIcon, StarIcon, LockIcon } from '../components/Icons';
import { audio } from '../services/audio';

interface LevelMapScreenProps {
  mode: GameModeId;
  currentLevel: number;
  starsMap: Record<number, number>;
  coins: number;
  onSelectLevel: (level: number) => void;
  onOpenSkins: () => void;
  onBack: () => void;
}

export const LevelMapScreen: React.FC<LevelMapScreenProps> = ({
  mode,
  currentLevel,
  starsMap,
  coins,
  onSelectLevel,
  onOpenSkins,
  onBack,
}) => {
  const modeInfo = GAME_MODES[mode];
  const maxLevels = 60; // Render first 60 levels for high performance
  const levels = Array.from({ length: maxLevels }, (_, i) => i + 1);

  return (
    <div
      data-testid="level-map-screen"
      className="screen-container bg-gradient-to-b from-[#0E1330] via-[#141A42] to-[#1B2250] select-none"
    >
      {/* Top Header */}
      <header className="w-full flex items-center justify-between gap-2 px-4 py-3 shrink-0 border-b border-white/10">
        <button
          onClick={() => {
            audio.playTap();
            onBack();
          }}
          aria-label="Back"
          className="w-11 h-11 rounded-full glass-card flex items-center justify-center text-slate-200 hover:text-white active:scale-95 transition-transform"
        >
          <BackArrowIcon className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center">
          <h2 className="text-base font-black text-white tracking-wide uppercase">
            {modeInfo.name}
          </h2>
          <span className="text-[10px] text-slate-400 font-semibold">Select Level</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Skins Button */}
          <button
            onClick={() => {
              audio.playTap();
              onOpenSkins();
            }}
            aria-label="Skins"
            className="w-11 h-11 rounded-full glass-card flex items-center justify-center text-amber-300 hover:text-amber-200 active:scale-95 transition-transform"
          >
            <PaletteIcon className="w-5 h-5 text-amber-400" />
          </button>

          {/* Coins */}
          <div className="flex items-center gap-1 bg-black/40 border border-amber-400/30 px-3 py-1.5 rounded-full">
            <CoinIcon className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-bold text-amber-300 tabular-nums">{coins}</span>
          </div>
        </div>
      </header>

      {/* Scrollable Levels Grid */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-md mx-auto grid grid-cols-4 sm:grid-cols-5 gap-3.5">
          {levels.map((lvl) => {
            const isCompleted = lvl < currentLevel;
            const isCurrent = lvl === currentLevel;
            const isLocked = lvl > currentLevel;
            const stars = starsMap[lvl] || 0;

            return (
              <button
                key={lvl}
                disabled={isLocked}
                onClick={() => {
                  audio.playTap();
                  onSelectLevel(lvl);
                }}
                className={`relative flex flex-col items-center justify-center aspect-square rounded-2xl transition-all ${
                  isCurrent
                    ? 'btn-primary-3d ring-4 ring-amber-400/60 animate-pulse-slow scale-105'
                    : isCompleted
                    ? 'glass-card border-amber-400/30 hover:border-amber-400/60 active:scale-95'
                    : 'bg-white/5 border border-white/5 opacity-50 cursor-not-allowed'
                }`}
              >
                {/* Level Number or Lock */}
                {isLocked ? (
                  <LockIcon className="w-5 h-5 text-slate-500" />
                ) : (
                  <span
                    className={`text-base font-black ${
                      isCurrent ? 'text-black' : 'text-white'
                    }`}
                  >
                    {lvl}
                  </span>
                )}

                {/* Stars earned under completed levels */}
                {isCompleted && (
                  <div className="flex items-center gap-0.5 mt-1">
                    {[1, 2, 3].map((s) => (
                      <StarIcon
                        key={s}
                        size={10}
                        filled={stars >= s}
                        className="text-amber-400"
                      />
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
