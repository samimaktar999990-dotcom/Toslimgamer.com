import React, { useState } from 'react';
import { GameModeId, GAME_MODES, CONFIG } from '../config';
import { BackArrowIcon, CoinIcon, TvAdIcon, CheckIcon, LockIcon } from '../components/Icons';
import { audio } from '../services/audio';

interface SkinPickerScreenProps {
  mode: GameModeId;
  unlockedSkins: string[];
  selectedSkinId: string;
  coins: number;
  adsEnabled: boolean;
  onSelectSkin: (skinId: string) => void;
  onUnlockWithCoins: (skinId: string) => void;
  onUnlockWithAd: (skinId: string) => Promise<boolean>;
  onBack: () => void;
}

export const SkinPickerScreen: React.FC<SkinPickerScreenProps> = ({
  mode,
  unlockedSkins,
  selectedSkinId,
  coins,
  adsEnabled,
  onSelectSkin,
  onUnlockWithCoins,
  onUnlockWithAd,
  onBack,
}) => {
  const [loadingSkinId, setLoadingSkinId] = useState<string | null>(null);
  const modeInfo = GAME_MODES[mode];

  const handleWatchAdUnlock = async (skinId: string) => {
    if (loadingSkinId) return;
    setLoadingSkinId(skinId);
    const success = await onUnlockWithAd(skinId);
    setLoadingSkinId(null);
    if (success) {
      audio.playTubeComplete();
    }
  };

  return (
    <div
      data-testid="skin-picker-screen"
      className="screen-container bg-gradient-to-b from-[#0E1330] via-[#141A42] to-[#1B2250] select-none overflow-y-auto"
    >
      {/* Header */}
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
            {modeInfo.name} Skins
          </h2>
          <span className="text-[10px] text-slate-400 font-semibold">Choose Your Look</span>
        </div>

        {/* Coins display */}
        <div className="flex items-center gap-1 bg-black/40 border border-amber-400/30 px-3 py-1.5 rounded-full">
          <CoinIcon className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-bold text-amber-300 tabular-nums">{coins}</span>
        </div>
      </header>

      {/* 2 Big Live Preview Cards */}
      <div className="flex-1 max-w-md w-full mx-auto p-4 flex flex-col gap-6 justify-center">
        {modeInfo.skins.map((skin, idx) => {
          const isUnlocked = unlockedSkins.includes(skin.id);
          const isSelected = selectedSkinId === skin.id;

          return (
            <div
              key={skin.id}
              data-testid={`skin-card-${skin.id}`}
              className={`glass-card p-5 flex flex-col justify-between transition-all ${
                isSelected
                  ? 'ring-2 ring-amber-400/80 shadow-[0_0_24px_rgba(255,214,10,0.2)]'
                  : 'hover:border-white/20'
              }`}
            >
              {/* Card Header */}
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-lg font-black text-white flex items-center gap-2">
                    <span>{skin.name}</span>
                    {idx === 0 && (
                      <span className="text-[10px] bg-blue-500/20 text-blue-300 border border-blue-500/40 px-2 py-0.5 rounded-full font-bold">
                        Default
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-400">{skin.subtitle}</p>
                </div>

                {isSelected && (
                  <span className="flex items-center gap-1 text-xs font-extrabold text-amber-300 bg-amber-400/20 border border-amber-400/40 px-3 py-1 rounded-full">
                    <CheckIcon className="w-3.5 h-3.5" />
                    <span>EQUIPPED</span>
                  </span>
                )}
              </div>

              {/* Visual Skin Mini-Preview Banner */}
              <div
                className="w-full h-24 rounded-2xl flex items-center justify-center gap-4 my-2 border border-white/10 shadow-inner"
                style={{
                  background: `linear-gradient(135deg, ${skin.bgGradient[0]} 0%, ${skin.bgGradient[1]} 100%)`,
                }}
              >
                {/* 2 mini stylized preview tubes */}
                <div className="w-9 h-18 border-2 border-white/40 rounded-b-full bg-white/10 flex flex-col justify-end items-center pb-1 gap-1">
                  <div className="w-6 h-6 rounded-full bg-[#FF3B5C] shadow-sm" />
                  <div className="w-6 h-6 rounded-full bg-[#FFD60A] shadow-sm" />
                </div>
                <div className="w-9 h-18 border-2 border-white/40 rounded-b-full bg-white/10 flex flex-col justify-end items-center pb-1 gap-1">
                  <div className="w-6 h-6 rounded-full bg-[#22C55E] shadow-sm" />
                  <div className="w-6 h-6 rounded-full bg-[#3B82F6] shadow-sm" />
                </div>
              </div>

              {/* Actions */}
              <div className="mt-3">
                {isSelected ? (
                  <div className="w-full h-11 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold text-slate-400">
                    Selected
                  </div>
                ) : isUnlocked ? (
                  <button
                    onClick={() => {
                      audio.playTap();
                      onSelectSkin(skin.id);
                    }}
                    className="btn-secondary-3d w-full h-12 rounded-full text-sm font-black tracking-wider uppercase flex items-center justify-center"
                  >
                    SELECT
                  </button>
                ) : (
                  <div className="flex gap-2">
                    {/* Unlock with Coins */}
                    <button
                      onClick={() => {
                        audio.playTap();
                        onUnlockWithCoins(skin.id);
                      }}
                      disabled={coins < CONFIG.PRICES.UNLOCK_SKIN}
                      className={`btn-primary-3d flex-1 h-12 rounded-full text-xs font-black flex items-center justify-center gap-1.5 ${
                        coins < CONFIG.PRICES.UNLOCK_SKIN ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                    >
                      <CoinIcon className="w-4 h-4 text-black" />
                      <span>{CONFIG.PRICES.UNLOCK_SKIN} COINS</span>
                    </button>

                    {/* Unlock with Rewarded Ad */}
                    {adsEnabled && (
                      <button
                        onClick={() => handleWatchAdUnlock(skin.id)}
                        disabled={loadingSkinId === skin.id}
                        className="btn-success-3d flex-1 h-12 rounded-full text-xs font-black flex items-center justify-center gap-1.5"
                      >
                        <TvAdIcon className="w-4 h-4 text-black" />
                        <span>WATCH AD</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
