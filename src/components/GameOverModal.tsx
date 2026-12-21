import React, { useState } from 'react';
import { UndoIcon, PlusTubeIcon, RestartIcon, TvAdIcon, CoinIcon } from './Icons';
import { CONFIG } from '../config';

interface GameOverModalProps {
  reason: 'deadlock' | 'timeout';
  adsEnabled: boolean;
  coins: number;
  onUndo: () => void;
  onAddTubeWithAd: () => Promise<boolean>;
  onAddTubeWithCoins: () => void;
  onAddTimeWithAd: () => Promise<boolean>;
  onRestart: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  reason,
  adsEnabled,
  coins,
  onUndo,
  onAddTubeWithAd,
  onAddTubeWithCoins,
  onAddTimeWithAd,
  onRestart,
}) => {
  const [loading, setLoading] = useState(false);

  const isTimeout = reason === 'timeout';

  const handleExtraTubeAd = async () => {
    if (loading) return;
    setLoading(true);
    await onAddTubeWithAd();
    setLoading(false);
  };

  const handleAddTimeAd = async () => {
    if (loading) return;
    setLoading(true);
    await onAddTimeWithAd();
    setLoading(false);
  };

  return (
    <div
      data-testid="game-over-modal"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-200"
    >
      <div className="w-full max-w-sm glass-card p-6 flex flex-col items-center text-center">
        <h2 className="text-2xl font-black tracking-tight text-white mb-2">
          {isTimeout ? "TIME'S UP!" : 'NO MOVES LEFT!'}
        </h2>
        <p className="text-xs text-slate-300 mb-6 max-w-xs">
          {isTimeout
            ? 'The timer ran out before the tubes were completed.'
            : 'No further valid moves can be made in this puzzle.'}
        </p>

        <div className="w-full flex flex-col gap-3">
          {isTimeout ? (
            <>
              {adsEnabled && (
                <button
                  onClick={handleAddTimeAd}
                  disabled={loading}
                  className="btn-primary-3d w-full h-14 rounded-full text-sm font-extrabold flex items-center justify-center gap-2"
                >
                  <TvAdIcon className="w-5 h-5 text-black" />
                  <span>WATCH AD: +15 SECONDS</span>
                </button>
              )}
            </>
          ) : (
            <>
              {/* Undo option */}
              <button
                onClick={onUndo}
                className="btn-primary-3d w-full h-12 rounded-full text-sm font-bold flex items-center justify-center gap-2"
              >
                <UndoIcon className="w-5 h-5" />
                <span>Undo Last Move</span>
              </button>

              {/* Extra Tube with Ad */}
              {adsEnabled && (
                <button
                  onClick={handleExtraTubeAd}
                  disabled={loading}
                  className="btn-success-3d w-full h-12 rounded-full text-sm font-bold flex items-center justify-center gap-2"
                >
                  <TvAdIcon className="w-5 h-5 text-black" />
                  <span>Watch Ad: +1 Extra Tube</span>
                </button>
              )}

              {/* Extra Tube with Coins */}
              {coins >= CONFIG.PRICES.EXTRA_TUBE && (
                <button
                  onClick={onAddTubeWithCoins}
                  className="btn-secondary-3d w-full h-12 rounded-full text-sm font-bold flex items-center justify-center gap-2"
                >
                  <PlusTubeIcon className="w-5 h-5" />
                  <span>+1 Tube ({CONFIG.PRICES.EXTRA_TUBE} Coins)</span>
                </button>
              )}
            </>
          )}

          {/* Restart */}
          <button
            onClick={onRestart}
            className="w-full h-11 rounded-full bg-white/10 hover:bg-white/15 text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <RestartIcon className="w-4 h-4" />
            <span>Restart Level</span>
          </button>
        </div>
      </div>
    </div>
  );
};
