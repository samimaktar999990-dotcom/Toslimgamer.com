import React, { useState, useEffect } from 'react';
import { AdOverlayState, setAdOverlayListener } from '../services/bridge';
import { TvAdIcon } from './Icons';

interface AdOverlaysProps {
  adsEnabled: boolean;
}

export const AdOverlays: React.FC<AdOverlaysProps> = ({ adsEnabled }) => {
  const [overlayState, setOverlayState] = useState<AdOverlayState>({ type: 'none' });
  const [interstitialSecondsLeft, setInterstitialSecondsLeft] = useState(2);
  const [rewardedSecondsLeft, setRewardedSecondsLeft] = useState(3);
  const [bannerVisible, setBannerVisible] = useState(false);

  useEffect(() => {
    setAdOverlayListener((state) => {
      setOverlayState(state);
      if (state.type === 'interstitial') {
        setInterstitialSecondsLeft(2);
      } else if (state.type === 'rewarded') {
        setRewardedSecondsLeft(3);
      }
    });

    const onMockBanner = (e: Event) => {
      const detail = (e as CustomEvent<{ visible: boolean }>).detail;
      setBannerVisible(!!detail?.visible);
    };
    window.addEventListener('mock:banner', onMockBanner);

    return () => {
      setAdOverlayListener(null);
      window.removeEventListener('mock:banner', onMockBanner);
    };
  }, []);

  // Interstitial countdown
  useEffect(() => {
    if (overlayState.type !== 'interstitial') return;
    if (interstitialSecondsLeft <= 0) return;

    const timer = setInterval(() => {
      setInterstitialSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [overlayState, interstitialSecondsLeft]);

  // Rewarded countdown
  useEffect(() => {
    if (overlayState.type !== 'rewarded') return;
    if (rewardedSecondsLeft <= 0) {
      // Auto complete reward when countdown ends
      overlayState.resolve(true);
      return;
    }

    const timer = setInterval(() => {
      setRewardedSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [overlayState, rewardedSecondsLeft]);

  return (
    <>
      {/* Test Banner Ad Bar at bottom (60px high) */}
      {adsEnabled && bannerVisible && (
        <div
          data-testid="test-banner-ad"
          style={{ height: 'var(--ad-h, 60px)' }}
          className="fixed bottom-0 left-0 right-0 z-40 bg-[#161B2E] border-t border-slate-700/80 flex items-center justify-between px-4 text-xs select-none"
        >
          <div className="flex items-center gap-2">
            <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.5 rounded text-[10px] font-bold">
              Ad
            </span>
            <span className="text-slate-300 font-medium truncate max-w-[200px]">
              Test Banner Ad · Google AdMob Ready
            </span>
          </div>
          <span className="text-[10px] text-slate-500 font-mono">320x50</span>
        </div>
      )}

      {/* Interstitial Ad Fullscreen Overlay */}
      {overlayState.type === 'interstitial' && (
        <div
          data-testid="interstitial-ad-overlay"
          className="fixed inset-0 z-50 bg-[#070A18] flex flex-col justify-between p-6 select-none animate-in fade-in duration-200"
        >
          <div className="flex items-center justify-between">
            <span className="bg-amber-400 text-black font-extrabold text-xs px-2.5 py-1 rounded">
              INTERSTITIAL AD
            </span>
            {interstitialSecondsLeft > 0 ? (
              <span className="text-sm font-semibold text-slate-400 bg-white/10 px-3 py-1.5 rounded-full">
                Skip in {interstitialSecondsLeft}s
              </span>
            ) : (
              <button
                onClick={() => overlayState.resolve()}
                className="btn-primary-3d px-4 py-2 text-sm rounded-full"
              >
                Close ✕
              </button>
            )}
          </div>

          <div className="flex flex-col items-center justify-center text-center my-auto">
            <div className="w-20 h-20 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center mb-4">
              <TvAdIcon className="w-10 h-10 text-amber-400" />
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white mb-2">
              Test Interstitial Ad
            </h2>
            <p className="text-sm text-slate-400 max-w-xs">
              Simulating standard full-screen AdMob interstitial between levels.
            </p>
          </div>

          <div className="text-center text-xs text-slate-500 font-mono">
            Color Sort Mania · Ads Bridge Contract Active
          </div>
        </div>
      )}

      {/* Rewarded Ad Fullscreen Overlay */}
      {overlayState.type === 'rewarded' && (
        <div
          data-testid="rewarded-ad-overlay"
          className="fixed inset-0 z-50 bg-[#070A18] flex flex-col justify-between p-6 select-none animate-in fade-in duration-200"
        >
          <div className="flex items-center justify-between">
            <span className="bg-emerald-400 text-black font-extrabold text-xs px-2.5 py-1 rounded">
              REWARDED AD
            </span>
            <button
              onClick={() => overlayState.resolve(false)}
              className="text-xs text-slate-400 hover:text-white bg-white/10 px-3 py-1.5 rounded-full"
            >
              Cancel
            </button>
          </div>

          <div className="flex flex-col items-center justify-center text-center my-auto">
            <div className="w-20 h-20 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mb-4 animate-bounce">
              <TvAdIcon className="w-10 h-10 text-emerald-400" />
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white mb-2">
              Watching Rewarded Ad
            </h2>
            <p className="text-sm text-slate-400 mb-6">
              Reward will unlock in {rewardedSecondsLeft} seconds...
            </p>

            <div className="w-48 h-2.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-1000 ease-linear rounded-full"
                style={{ width: `${((3 - rewardedSecondsLeft) / 3) * 100}%` }}
              />
            </div>
          </div>

          <div className="text-center text-xs text-slate-500 font-mono">
            Keep watching to receive your bonus reward!
          </div>
        </div>
      )}
    </>
  );
};
