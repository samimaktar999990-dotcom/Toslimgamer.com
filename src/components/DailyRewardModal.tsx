import React, { useState } from 'react';
import { GiftIcon, CoinIcon, TvAdIcon } from './Icons';
import { CONFIG } from '../config';

interface DailyRewardModalProps {
  canClaim: boolean;
  adsEnabled: boolean;
  onClaimNormal: () => void;
  onClaimWithAd: () => Promise<boolean>;
  onClose: () => void;
}

export const DailyRewardModal: React.FC<DailyRewardModalProps> = ({
  canClaim,
  adsEnabled,
  onClaimNormal,
  onClaimWithAd,
  onClose,
}) => {
  const [loading, setLoading] = useState(false);

  const handleWatchAd = async () => {
    if (loading) return;
    setLoading(true);
    const success = await onClaimWithAd();
    setLoading(false);
    if (success) {
      onClose();
    }
  };

  return (
    <div
      data-testid="daily-reward-modal"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-200"
    >
      <div className="w-full max-w-sm glass-card p-6 flex flex-col items-center text-center">
        {/* Gift Icon Badge */}
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/30 mb-4 animate-bounce">
          <GiftIcon className="w-10 h-10 text-white" />
        </div>

        <h2 className="text-2xl font-black tracking-tight text-white mb-1">
          DAILY REWARD
        </h2>
        <p className="text-xs text-slate-300 mb-6">
          Come back every day to collect free bonus coins!
        </p>

        {canClaim ? (
          <>
            <div className="flex items-center gap-2 bg-amber-500/20 border border-amber-400/30 px-5 py-2.5 rounded-full mb-6">
              <CoinIcon className="w-6 h-6 text-amber-400" />
              <span className="text-2xl font-black text-amber-300">
                +{CONFIG.PRICES.DAILY_REWARD} Coins
              </span>
            </div>

            <div className="w-full flex flex-col gap-3">
              {adsEnabled && (
                <button
                  onClick={handleWatchAd}
                  disabled={loading}
                  className="btn-primary-3d w-full h-14 rounded-full text-base font-extrabold flex items-center justify-center gap-2"
                >
                  <TvAdIcon className="w-5 h-5 text-black" />
                  <span>WATCH AD: 3X (+{CONFIG.PRICES.DAILY_REWARD * 3})</span>
                </button>
              )}

              <button
                onClick={() => {
                  onClaimNormal();
                  onClose();
                }}
                className="btn-secondary-3d w-full h-12 rounded-full text-sm font-bold flex items-center justify-center"
              >
                Claim Normal (+{CONFIG.PRICES.DAILY_REWARD})
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="bg-white/10 px-4 py-3 rounded-xl text-sm font-semibold text-slate-300">
              You already collected your daily gift today! Check back tomorrow.
            </div>
            <button
              onClick={onClose}
              className="btn-secondary-3d w-full h-12 rounded-full text-sm font-bold"
            >
              Back to Game
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
