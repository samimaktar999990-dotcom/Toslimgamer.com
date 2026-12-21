import { CONFIG } from '../config';

export interface GameBridgeConfig {
  adsEnabled: boolean;
  interstitialEvery: number;
  interstitialMinGapSec: number;
  firstInterstitialLevel: number;
}

export interface GameBridge {
  isNative: boolean;
  showBanner(): void;
  hideBanner(): void;
  showInterstitial(): Promise<void>;
  showRewarded(): Promise<boolean>;
  exitApp(): void;
  config: GameBridgeConfig;
}

declare global {
  interface Window {
    GameBridge?: GameBridge;
  }
}

export type AdOverlayState =
  | { type: 'none' }
  | { type: 'interstitial'; resolve: () => void }
  | { type: 'rewarded'; resolve: (rewarded: boolean) => void };

let adOverlayListener: ((state: AdOverlayState) => void) | null = null;

export function setAdOverlayListener(listener: ((state: AdOverlayState) => void) | null) {
  adOverlayListener = listener;
}

export function setBannerCssHeight(heightPx: number) {
  document.documentElement.style.setProperty('--ad-h', `${heightPx}px`);
}

/**
 * Creates the browser preview mock bridge when native wrapper is not present.
 */
export function createMockBridge(): GameBridge {
  let bannerVisible = false;

  return {
    isNative: false,
    config: {
      adsEnabled: CONFIG.AD_DEFAULTS.adsEnabled,
      interstitialEvery: CONFIG.AD_DEFAULTS.interstitialEvery,
      interstitialMinGapSec: CONFIG.AD_DEFAULTS.interstitialMinGapSec,
      firstInterstitialLevel: CONFIG.AD_DEFAULTS.firstInterstitialLevel,
    },
    showBanner() {
      bannerVisible = true;
      setBannerCssHeight(60);
      window.dispatchEvent(new CustomEvent('mock:banner', { detail: { visible: true, height: 60 } }));
    },
    hideBanner() {
      bannerVisible = false;
      setBannerCssHeight(0);
      window.dispatchEvent(new CustomEvent('mock:banner', { detail: { visible: false, height: 0 } }));
    },
    showInterstitial(): Promise<void> {
      return new Promise<void>((resolve) => {
        if (!this.config.adsEnabled) {
          resolve();
          return;
        }
        if (adOverlayListener) {
          adOverlayListener({
            type: 'interstitial',
            resolve: () => {
              if (adOverlayListener) adOverlayListener({ type: 'none' });
              resolve();
            },
          });
        } else {
          // Fallback if no UI mounted
          setTimeout(resolve, 2000);
        }
      });
    },
    showRewarded(): Promise<boolean> {
      return new Promise<boolean>((resolve) => {
        if (!this.config.adsEnabled) {
          resolve(false);
          return;
        }
        if (adOverlayListener) {
          adOverlayListener({
            type: 'rewarded',
            resolve: (success) => {
              if (adOverlayListener) adOverlayListener({ type: 'none' });
              resolve(success);
            },
          });
        } else {
          setTimeout(() => resolve(true), 3000);
        }
      });
    },
    exitApp() {
      // Native exit or browser fallback
      window.dispatchEvent(new CustomEvent('gamebridge:exited'));
    },
  };
}

/**
 * Ensures window.GameBridge exists and sets up event listeners for banner and back button.
 */
export function ensureGameBridge(): GameBridge {
  if (typeof window === 'undefined') {
    return createMockBridge();
  }

  if (!window.GameBridge) {
    window.GameBridge = createMockBridge();
  }

  // Listen for native wrapper banner height event
  window.addEventListener('gamebridge:banner', (e: Event) => {
    const detail = (e as CustomEvent<{ height?: number }>).detail;
    if (detail && typeof detail.height === 'number') {
      setBannerCssHeight(detail.height);
    }
  });

  return window.GameBridge;
}

/**
 * Checks whether an interstitial ad should be triggered according to rules:
 * - config.adsEnabled is true
 * - level >= firstInterstitialLevel
 * - winsCount % interstitialEvery === 0
 * - at least interstitialMinGapSec seconds after last interstitial
 */
export function shouldShowInterstitial(level: number, totalWins: number, lastTimestamp: number): boolean {
  const bridge = window.GameBridge;
  if (!bridge || !bridge.config.adsEnabled) return false;

  const { firstInterstitialLevel, interstitialEvery, interstitialMinGapSec } = bridge.config;
  if (level < firstInterstitialLevel) return false;
  if (totalWins <= 0 || totalWins % interstitialEvery !== 0) return false;

  const now = Date.now();
  const elapsedSec = (now - lastTimestamp) / 1000;
  if (elapsedSec < interstitialMinGapSec) return false;

  return true;
}
