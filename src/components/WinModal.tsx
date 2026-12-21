import React, { useEffect, useState, useRef } from 'react';
import { StarIcon, CoinIcon, TvAdIcon, RestartIcon } from './Icons';
import { audio } from '../services/audio';
import { haptics } from '../services/haptics';

interface WinModalProps {
  level: number;
  starsEarned: number;
  baseCoins: number;
  movesUsed: number;
  parMoves: number;
  adsEnabled: boolean;
  onNext: () => void;
  onReplay: () => void;
  onWatchAdDouble: () => Promise<boolean>;
}

export const WinModal: React.FC<WinModalProps> = ({
  level,
  starsEarned,
  baseCoins,
  movesUsed,
  parMoves,
  adsEnabled,
  onNext,
  onReplay,
  onWatchAdDouble,
}) => {
  const [starsVisible, setStarsVisible] = useState(0);
  const [displayedCoins, setDisplayedCoins] = useState(0);
  const [hasDoubled, setHasDoubled] = useState(false);
  const [isAdLoading, setIsAdLoading] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Animate stars and coins
  useEffect(() => {
    audio.playLevelWin();
    haptics.win();

    // Stagger star animations
    const t1 = setTimeout(() => {
      setStarsVisible(1);
      audio.playTap();
    }, 400);

    const t2 = setTimeout(() => {
      if (starsEarned >= 2) {
        setStarsVisible(2);
        audio.playTap();
      }
    }, 800);

    const t3 = setTimeout(() => {
      if (starsEarned >= 3) {
        setStarsVisible(3);
        audio.playTap();
      }
    }, 1200);

    // Count up coins
    const t4 = setTimeout(() => {
      let curr = 0;
      const interval = setInterval(() => {
        curr += 2;
        if (curr >= baseCoins) {
          curr = baseCoins;
          clearInterval(interval);
        }
        setDisplayedCoins(curr);
        audio.playCoin();
      }, 50);
    }, 1400);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [starsEarned, baseCoins]);

  // Confetti particles canvas animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#FF3B5C', '#FFD60A', '#22C55E', '#22D3EE', '#A855F7', '#FF8A00'];
    const confetti: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      rot: number;
      vRot: number;
      w: number;
      h: number;
      color: string;
    }> = [];

    for (let i = 0; i < 70; i++) {
      confetti.push({
        x: canvas.width / 2 + (Math.random() - 0.5) * 100,
        y: canvas.height * 0.4 + (Math.random() - 0.5) * 80,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 9,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.2,
        w: 8 + Math.random() * 6,
        h: 5 + Math.random() * 5,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }

    let animId: number;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      confetti.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.25; // gravity
        p.rot += p.vRot;
        p.vx *= 0.98;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, []);

  const handleDoubleCoins = async () => {
    if (hasDoubled || isAdLoading) return;
    setIsAdLoading(true);
    const success = await onWatchAdDouble();
    setIsAdLoading(false);
    if (success) {
      setHasDoubled(true);
      setDisplayedCoins(baseCoins * 2);
      audio.playCoin();
    }
  };

  return (
    <div
      data-testid="win-screen-modal"
      className="fixed inset-0 z-40 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 select-none animate-in fade-in duration-300"
    >
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-0" />

      <div className="relative z-10 w-full max-w-sm glass-card p-6 flex flex-col items-center text-center">
        {/* Title */}
        <h1 className="text-3xl font-black tracking-tight text-white mb-1 drop-shadow-md animate-bounce">
          LEVEL COMPLETE!
        </h1>
        <p className="text-xs text-slate-300 mb-6 font-semibold uppercase tracking-wider">
          Level {level} Solved in {movesUsed} moves
        </p>

        {/* 3 Stars */}
        <div className="flex items-center justify-center gap-3 mb-6">
          {[1, 2, 3].map((starIdx) => {
            const isLit = starsVisible >= starIdx;
            return (
              <div
                key={starIdx}
                className={`transition-all duration-300 transform ${
                  isLit ? 'scale-110 opacity-100 rotate-0' : 'scale-75 opacity-20 -rotate-12'
                }`}
              >
                <StarIcon className="w-12 h-12 text-amber-400 drop-shadow-[0_0_12px_rgba(255,214,10,0.6)]" />
              </div>
            );
          })}
        </div>

        {/* Coins reward badge */}
        <div className="flex items-center gap-2 bg-amber-500/20 border border-amber-400/30 px-5 py-2.5 rounded-full mb-6">
          <CoinIcon className="w-6 h-6 text-amber-400" />
          <span className="text-xl font-extrabold text-amber-300 tracking-wide">
            +{displayedCoins} Coins
          </span>
          {hasDoubled && (
            <span className="bg-emerald-400 text-black text-[10px] font-black px-1.5 py-0.5 rounded">
              2X!
            </span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="w-full flex flex-col gap-3">
          {/* Primary NEXT button */}
          <button
            onClick={onNext}
            className="btn-primary-3d w-full h-14 rounded-full text-lg tracking-wide uppercase font-black flex items-center justify-center shadow-lg"
          >
            NEXT LEVEL
          </button>

          {/* Double Coins Rewarded Ad button */}
          {adsEnabled && !hasDoubled && (
            <button
              onClick={handleDoubleCoins}
              disabled={isAdLoading}
              className="btn-success-3d w-full h-12 rounded-full text-sm font-bold flex items-center justify-center gap-2"
            >
              <TvAdIcon className="w-5 h-5" />
              <span>Watch Ad: 2X Coins (+{baseCoins})</span>
            </button>
          )}

          {/* Replay */}
          <button
            onClick={onReplay}
            className="text-xs text-slate-400 hover:text-white py-2 flex items-center justify-center gap-1 transition-colors"
          >
            <RestartIcon className="w-4 h-4" />
            <span>Replay Level</span>
          </button>
        </div>
      </div>
    </div>
  );
};
