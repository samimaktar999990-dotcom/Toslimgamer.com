import { GameModeId, GAME_MODES, CONFIG } from '../config';

export interface UserSettings {
  sound: boolean;
  music: boolean;
  haptics: boolean;
  colorBlind: boolean;
}

export interface CSMProgress {
  coins: number;
  currentLevel: Record<GameModeId, number>;
  stars: Record<GameModeId, Record<number, number>>;
  unlockedSkins: Record<GameModeId, string[]>;
  selectedSkin: Record<GameModeId, string>;
  settings: UserSettings;
  lastDailyRewardDate: string | null;
  totalWins: number;
  lastInterstitialTimestamp: number;
}

const STORAGE_KEY = 'csm_save_v1';

export function getDefaultProgress(): CSMProgress {
  return {
    coins: 100, // Starter coins
    currentLevel: {
      classic: 1,
      water: 1,
      mystery: 1,
      timerush: 1,
    },
    stars: {
      classic: {},
      water: {},
      mystery: {},
      timerush: {},
    },
    unlockedSkins: {
      classic: [GAME_MODES.classic.skins[0].id],
      water: [GAME_MODES.water.skins[0].id],
      mystery: [GAME_MODES.mystery.skins[0].id],
      timerush: [GAME_MODES.timerush.skins[0].id],
    },
    selectedSkin: {
      classic: GAME_MODES.classic.skins[0].id,
      water: GAME_MODES.water.skins[0].id,
      mystery: GAME_MODES.mystery.skins[0].id,
      timerush: GAME_MODES.timerush.skins[0].id,
    },
    settings: {
      sound: CONFIG.DEFAULT_SETTINGS.sound,
      music: CONFIG.DEFAULT_SETTINGS.music,
      haptics: CONFIG.DEFAULT_SETTINGS.haptics,
      colorBlind: CONFIG.DEFAULT_SETTINGS.colorBlind,
    },
    lastDailyRewardDate: null,
    totalWins: 0,
    lastInterstitialTimestamp: 0,
  };
}

export function loadProgress(): CSMProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultProgress();
    const data = JSON.parse(raw);
    const defaults = getDefaultProgress();

    return {
      coins: typeof data.coins === 'number' ? data.coins : defaults.coins,
      currentLevel: { ...defaults.currentLevel, ...(data.currentLevel || {}) },
      stars: {
        classic: data.stars?.classic || {},
        water: data.stars?.water || {},
        mystery: data.stars?.mystery || {},
        timerush: data.stars?.timerush || {},
      },
      unlockedSkins: {
        classic: data.unlockedSkins?.classic || defaults.unlockedSkins.classic,
        water: data.unlockedSkins?.water || defaults.unlockedSkins.water,
        mystery: data.unlockedSkins?.mystery || defaults.unlockedSkins.mystery,
        timerush: data.unlockedSkins?.timerush || defaults.unlockedSkins.timerush,
      },
      selectedSkin: { ...defaults.selectedSkin, ...(data.selectedSkin || {}) },
      settings: { ...defaults.settings, ...(data.settings || {}) },
      lastDailyRewardDate: data.lastDailyRewardDate || null,
      totalWins: typeof data.totalWins === 'number' ? data.totalWins : 0,
      lastInterstitialTimestamp: typeof data.lastInterstitialTimestamp === 'number' ? data.lastInterstitialTimestamp : 0,
    };
  } catch {
    return getDefaultProgress();
  }
}

export function saveProgress(progress: CSMProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch (err) {
    console.error('Failed to save game progress:', err);
  }
}
