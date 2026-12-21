/**
 * Color Sort Mania
 * Main Application Shell & Navigation Flow
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { CONFIG, GameModeId, GAME_MODES } from './config';
import {
  CSMProgress,
  loadProgress,
  saveProgress,
  UserSettings,
} from './services/storage';
import { audio } from './services/audio';
import { haptics } from './services/haptics';
import {
  ensureGameBridge,
  shouldShowInterstitial,
} from './services/bridge';
import { SplashScreen } from './views/SplashScreen';
import { HomeScreen } from './views/HomeScreen';
import { LevelMapScreen } from './views/LevelMapScreen';
import { SkinPickerScreen } from './views/SkinPickerScreen';
import { GameScreen } from './views/GameScreen';
import { WinModal } from './components/WinModal';
import { SettingsModal } from './components/SettingsModal';
import { DailyRewardModal } from './components/DailyRewardModal';
import { GameOverModal } from './components/GameOverModal';
import { ExitModal } from './components/ExitModal';
import { AdOverlays } from './components/AdOverlays';
import { Toast, ToastMessage } from './components/Toast';

type Screen = 'splash' | 'home' | 'level_map' | 'skin_picker' | 'game';

export default function App() {
  const [screen, setScreen] = useState<Screen>('splash');
  const [progress, setProgress] = useState<CSMProgress>(() => loadProgress());
  const [activeMode, setActiveMode] = useState<GameModeId>('classic');
  const [activeLevel, setActiveLevel] = useState<number>(1);

  // Active Modals
  const [showSettings, setShowSettings] = useState(false);
  const [showDailyReward, setShowDailyReward] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [winModalData, setWinModalData] = useState<{
    level: number;
    stars: number;
    baseCoins: number;
    movesUsed: number;
    parMoves: number;
  } | null>(null);
  const [gameOverData, setGameOverData] = useState<{
    reason: 'deadlock' | 'timeout';
  } | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Keep ref to latest state for event handlers
  const stateRef = useRef({
    screen,
    showSettings,
    showDailyReward,
    showExitModal,
    winModalData,
    gameOverData,
    progress,
    activeMode,
  });
  stateRef.current = {
    screen,
    showSettings,
    showDailyReward,
    showExitModal,
    winModalData,
    gameOverData,
    progress,
    activeMode,
  };

  // Toast helper
  const showToast = useCallback((text: string, type: 'info' | 'success' | 'warn' = 'info') => {
    const id = `${Date.now()}_${Math.random()}`;
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2400);
  }, []);

  // Update progress helper
  const updateProgress = useCallback((updater: (prev: CSMProgress) => CSMProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  // Initialize GameBridge and global event handlers
  useEffect(() => {
    ensureGameBridge();

    // Sync initial audio/haptics settings
    audio.setSoundEnabled(progress.settings.sound);
    audio.setMusicEnabled(progress.settings.music);
    haptics.setEnabled(progress.settings.haptics);

    // Android back button handler
    const onBackButton = () => {
      const { screen, showSettings, showDailyReward, showExitModal, winModalData, gameOverData } =
        stateRef.current;

      // Close open modals first
      if (showSettings) {
        setShowSettings(false);
        return;
      }
      if (showDailyReward) {
        setShowDailyReward(false);
        return;
      }
      if (showExitModal) {
        setShowExitModal(false);
        return;
      }
      if (gameOverData) {
        setGameOverData(null);
        return;
      }
      if (winModalData) {
        return; // Complete level first
      }

      // Navigate backwards through screens
      if (screen === 'skin_picker') {
        setScreen('level_map');
      } else if (screen === 'game') {
        setScreen('level_map');
      } else if (screen === 'level_map') {
        setScreen('home');
      } else if (screen === 'home') {
        setShowExitModal(true);
      }
    };

    // Pause / Resume handler
    const onPause = () => audio.pauseAll();
    const onResume = () => audio.resumeAll();
    const onVisibilityChange = () => {
      if (document.hidden) {
        audio.pauseAll();
      } else {
        audio.resumeAll();
      }
    };

    window.addEventListener('gamebridge:back', onBackButton);
    window.addEventListener('gamebridge:pause', onPause);
    window.addEventListener('gamebridge:resume', onResume);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('gamebridge:back', onBackButton);
      window.removeEventListener('gamebridge:pause', onPause);
      window.removeEventListener('gamebridge:resume', onResume);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [progress.settings]);

  // Check Daily Reward Eligibility
  const todayDateString = new Date().toISOString().slice(0, 10);
  const canClaimDaily = progress.lastDailyRewardDate !== todayDateString;

  // Rewarded Ad Wrapper
  const handleWatchRewardedAd = useCallback(async (): Promise<boolean> => {
    const bridge = window.GameBridge;
    if (!bridge || !bridge.config.adsEnabled) {
      showToast('Ad not available');
      return false;
    }

    try {
      const rewarded = await bridge.showRewarded();
      if (!rewarded) {
        showToast('Ad not ready, try again');
      }
      return rewarded;
    } catch {
      showToast('Ad not ready, try again');
      return false;
    }
  }, [showToast]);

  // Spend Coins Helper
  const handleSpendCoins = useCallback(
    (amount: number): boolean => {
      if (progress.coins < amount) return false;
      updateProgress((prev) => ({
        ...prev,
        coins: prev.coins - amount,
      }));
      return true;
    },
    [progress.coins, updateProgress]
  );

  // Settings update
  const handleUpdateSettings = useCallback(
    (newSettings: UserSettings) => {
      audio.setSoundEnabled(newSettings.sound);
      audio.setMusicEnabled(newSettings.music);
      haptics.setEnabled(newSettings.haptics);
      updateProgress((prev) => ({
        ...prev,
        settings: newSettings,
      }));
    },
    [updateProgress]
  );

  // Reset Progress
  const handleResetProgress = useCallback(() => {
    localStorage.removeItem('csm_save_v1');
    const fresh = loadProgress();
    setProgress(fresh);
    showToast('Progress reset successfully');
  }, [showToast]);

  // Claim Daily Reward
  const handleClaimDailyNormal = useCallback(() => {
    updateProgress((prev) => ({
      ...prev,
      coins: prev.coins + CONFIG.PRICES.DAILY_REWARD,
      lastDailyRewardDate: todayDateString,
    }));
    audio.playCoin();
    showToast(`+${CONFIG.PRICES.DAILY_REWARD} Coins Claimed!`);
  }, [todayDateString, updateProgress, showToast]);

  const handleClaimDailyWithAd = useCallback(async (): Promise<boolean> => {
    const success = await handleWatchRewardedAd();
    if (success) {
      const bonus = CONFIG.PRICES.DAILY_REWARD * CONFIG.PRICES.DAILY_REWARD_AD_MULTIPLIER;
      updateProgress((prev) => ({
        ...prev,
        coins: prev.coins + bonus,
        lastDailyRewardDate: todayDateString,
      }));
      audio.playCoin();
      showToast(`+${bonus} Coins Claimed (3X Bonus)!`);
      return true;
    }
    return false;
  }, [handleWatchRewardedAd, todayDateString, updateProgress, showToast]);

  // Level Win Trigger
  const handleLevelWin = useCallback(
    (stars: number, baseCoins: number, movesUsed: number, parMoves: number) => {
      setWinModalData({
        level: activeLevel,
        stars,
        baseCoins,
        movesUsed,
        parMoves,
      });

      // Update progress immediately
      updateProgress((prev) => {
        const currentStarsForLevel = prev.stars[activeMode]?.[activeLevel] || 0;
        const newStars = Math.max(currentStarsForLevel, stars);
        const curLevel = prev.currentLevel[activeMode] || 1;
        const nextLevel = Math.max(curLevel, activeLevel + 1);

        return {
          ...prev,
          coins: prev.coins + baseCoins,
          currentLevel: {
            ...prev.currentLevel,
            [activeMode]: nextLevel,
          },
          stars: {
            ...prev.stars,
            [activeMode]: {
              ...(prev.stars[activeMode] || {}),
              [activeLevel]: newStars,
            },
          },
          totalWins: prev.totalWins + 1,
        };
      });
    },
    [activeLevel, activeMode, updateProgress]
  );

  // Next Level from Win Modal (Handles Interstitial Ad Contract)
  const handleNextLevelFromWin = useCallback(async () => {
    const nextLevel = activeLevel + 1;
    const wins = progress.totalWins;
    const lastTimestamp = progress.lastInterstitialTimestamp;

    // Check interstitial condition
    if (shouldShowInterstitial(nextLevel, wins, lastTimestamp)) {
      try {
        await window.GameBridge?.showInterstitial();
        updateProgress((prev) => ({
          ...prev,
          lastInterstitialTimestamp: Date.now(),
        }));
      } catch {
        // Continue if interstitial failed
      }
    }

    setWinModalData(null);
    setActiveLevel(nextLevel);
  }, [activeLevel, progress.totalWins, progress.lastInterstitialTimestamp, updateProgress]);

  // Unlock Skin with Coins
  const handleUnlockSkinWithCoins = useCallback(
    (skinId: string) => {
      if (!handleSpendCoins(CONFIG.PRICES.UNLOCK_SKIN)) {
        showToast('Not enough coins!');
        return;
      }
      updateProgress((prev) => {
        const modeSkins = prev.unlockedSkins[activeMode] || [];
        return {
          ...prev,
          unlockedSkins: {
            ...prev.unlockedSkins,
            [activeMode]: [...modeSkins, skinId],
          },
          selectedSkin: {
            ...prev.selectedSkin,
            [activeMode]: skinId,
          },
        };
      });
      showToast('Skin Unlocked & Equipped!');
    },
    [activeMode, handleSpendCoins, updateProgress, showToast]
  );

  // Unlock Skin with Rewarded Ad
  const handleUnlockSkinWithAd = useCallback(
    async (skinId: string): Promise<boolean> => {
      const success = await handleWatchRewardedAd();
      if (success) {
        updateProgress((prev) => {
          const modeSkins = prev.unlockedSkins[activeMode] || [];
          return {
            ...prev,
            unlockedSkins: {
              ...prev.unlockedSkins,
              [activeMode]: [...modeSkins, skinId],
            },
            selectedSkin: {
              ...prev.selectedSkin,
              [activeMode]: skinId,
            },
          };
        });
        showToast('Skin Unlocked & Equipped!');
        return true;
      }
      return false;
    },
    [activeMode, handleWatchRewardedAd, updateProgress, showToast]
  );

  const adsEnabled = window.GameBridge?.config.adsEnabled ?? CONFIG.AD_DEFAULTS.adsEnabled;
  const currentSkinId =
    progress.selectedSkin[activeMode] || GAME_MODES[activeMode].skins[0].id;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0E1330] text-white">
      {/* Toast Notifications */}
      <Toast toasts={toasts} />

      {/* Screen Views */}
      {screen === 'splash' && (
        <SplashScreen onFinish={() => setScreen('home')} />
      )}

      {screen === 'home' && (
        <HomeScreen
          progress={progress}
          canClaimDaily={canClaimDaily}
          lastPlayedMode={activeMode}
          onPlayMode={(mode, lvl) => {
            setActiveMode(mode);
            setActiveLevel(lvl);
            setScreen('game');
          }}
          onOpenLevelMap={(mode) => {
            setActiveMode(mode);
            setScreen('level_map');
          }}
          onOpenSettings={() => setShowSettings(true)}
          onOpenDailyReward={() => setShowDailyReward(true)}
        />
      )}

      {screen === 'level_map' && (
        <LevelMapScreen
          mode={activeMode}
          currentLevel={progress.currentLevel[activeMode] || 1}
          starsMap={progress.stars[activeMode] || {}}
          coins={progress.coins}
          onSelectLevel={(lvl) => {
            setActiveLevel(lvl);
            setScreen('game');
          }}
          onOpenSkins={() => setScreen('skin_picker')}
          onBack={() => setScreen('home')}
        />
      )}

      {screen === 'skin_picker' && (
        <SkinPickerScreen
          mode={activeMode}
          unlockedSkins={progress.unlockedSkins[activeMode] || []}
          selectedSkinId={currentSkinId}
          coins={progress.coins}
          adsEnabled={adsEnabled}
          onSelectSkin={(skinId) => {
            updateProgress((prev) => ({
              ...prev,
              selectedSkin: {
                ...prev.selectedSkin,
                [activeMode]: skinId,
              },
            }));
            showToast('Skin Equipped!');
          }}
          onUnlockWithCoins={handleUnlockSkinWithCoins}
          onUnlockWithAd={handleUnlockSkinWithAd}
          onBack={() => setScreen('level_map')}
        />
      )}

      {screen === 'game' && (
        <GameScreen
          key={`${activeMode}_${activeLevel}_${currentSkinId}`}
          mode={activeMode}
          skinId={currentSkinId}
          level={activeLevel}
          coins={progress.coins}
          colorBlind={progress.settings.colorBlind}
          adsEnabled={adsEnabled}
          onBack={() => setScreen('level_map')}
          onWin={handleLevelWin}
          onSpendCoins={handleSpendCoins}
          onWatchRewardedAd={handleWatchRewardedAd}
          onShowToast={showToast}
        />
      )}

      {/* Modals & Overlays */}
      {showSettings && (
        <SettingsModal
          settings={progress.settings}
          onUpdateSettings={handleUpdateSettings}
          onResetProgress={handleResetProgress}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showDailyReward && (
        <DailyRewardModal
          canClaim={canClaimDaily}
          adsEnabled={adsEnabled}
          onClaimNormal={handleClaimDailyNormal}
          onClaimWithAd={handleClaimDailyWithAd}
          onClose={() => setShowDailyReward(false)}
        />
      )}

      {winModalData && (
        <WinModal
          level={winModalData.level}
          starsEarned={winModalData.stars}
          baseCoins={winModalData.baseCoins}
          movesUsed={winModalData.movesUsed}
          parMoves={winModalData.parMoves}
          adsEnabled={adsEnabled}
          onNext={handleNextLevelFromWin}
          onReplay={() => {
            setWinModalData(null);
            // Re-render GameScreen
            setActiveLevel((lvl) => lvl);
          }}
          onWatchAdDouble={async () => {
            const success = await handleWatchRewardedAd();
            if (success) {
              updateProgress((prev) => ({
                ...prev,
                coins: prev.coins + winModalData.baseCoins,
              }));
              showToast(`2X Coins Awarded (+${winModalData.baseCoins})!`);
              return true;
            }
            return false;
          }}
        />
      )}

      {gameOverData && (
        <GameOverModal
          reason={gameOverData.reason}
          adsEnabled={adsEnabled}
          coins={progress.coins}
          onUndo={() => {
            setGameOverData(null);
          }}
          onAddTubeWithAd={async () => {
            const success = await handleWatchRewardedAd();
            if (success) {
              setGameOverData(null);
            }
            return success;
          }}
          onAddTubeWithCoins={() => {
            if (handleSpendCoins(CONFIG.PRICES.EXTRA_TUBE)) {
              setGameOverData(null);
            } else {
              showToast('Not enough coins!');
            }
          }}
          onAddTimeWithAd={async () => {
            const success = await handleWatchRewardedAd();
            if (success) {
              setGameOverData(null);
            }
            return success;
          }}
          onRestart={() => {
            setGameOverData(null);
          }}
        />
      )}

      {showExitModal && (
        <ExitModal
          onConfirmExit={() => {
            setShowExitModal(false);
            window.GameBridge?.exitApp();
          }}
          onCancel={() => setShowExitModal(false)}
        />
      )}

      {/* Ad Overlays (Mock banner, Interstitial countdown, Rewarded countdown) */}
      <AdOverlays adsEnabled={adsEnabled} />
    </div>
  );
}
