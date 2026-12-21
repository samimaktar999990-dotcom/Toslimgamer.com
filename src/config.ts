/**
 * Color Sort Mania - Global Configuration
 * All easily adjustable game parameters, economy prices, colors, and ad settings.
 */

export const CONFIG = {
  GAME_NAME: 'Color Sort Mania',
  DEVELOPER_NAME: 'TOSLIM GAMER',
  VERSION: '1.0.0',
  PRIVACY_URL: 'https://example.github.io/privacy.html',

  // Audio & Haptic defaults
  DEFAULT_SETTINGS: {
    sound: true,
    music: false, // OFF by default as per technical rules
    haptics: true,
    colorBlind: false,
  },

  // 12 High-Contrast Item Colors
  ITEM_COLORS: [
    '#FF3B5C', // 0: Red
    '#FF8A00', // 1: Orange
    '#FFD60A', // 2: Yellow
    '#9BE564', // 3: Lime
    '#22C55E', // 4: Green
    '#14B8A6', // 5: Teal
    '#22D3EE', // 6: Cyan
    '#3B82F6', // 7: Blue
    '#6366F1', // 8: Indigo
    '#A855F7', // 9: Purple
    '#F472B6', // 10: Pink
    '#A0522D', // 11: Brown
  ] as const,

  // Color-Blind accessibility symbols (names for rendering SVG glyphs inside items)
  COLOR_SYMBOLS: [
    'circle',
    'cross',
    'triangle',
    'square',
    'star',
    'diamond',
    'heart',
    'hexagon',
    'moon',
    'sun',
    'shield',
    'clover',
  ] as const,

  // Tube & Level geometry
  TUBE_CAPACITY: 4,
  MAX_LEVELS_DISPLAY: 1000,
  FREE_UNDOS_PER_LEVEL: 5,
  UNDOS_REWARD_ADD: 5,
  TIME_RUSH_BASE_SECONDS: 60,
  TIME_RUSH_PER_COLOR_ADD: 8,
  TIME_RUSH_COMBO_BONUS_SEC: 3,

  // Economy & Coin costs
  PRICES: {
    UNLOCK_SKIN: 300,
    EXTRA_TUBE: 100,
    EXTRA_UNDOS: 50,
    WIN_BASE: 10,
    WIN_PER_STAR: 5,
    DAILY_REWARD: 50,
    DAILY_REWARD_AD_MULTIPLIER: 3,
    WIN_REWARD_AD_MULTIPLIER: 2,
  },

  // Default Ad Bridge Settings
  AD_DEFAULTS: {
    adsEnabled: true,
    interstitialEvery: 3,
    interstitialMinGapSec: 90,
    firstInterstitialLevel: 3,
  },
} as const;

export const ITEM_COLORS = CONFIG.ITEM_COLORS;
export const COLOR_SYMBOLS = CONFIG.COLOR_SYMBOLS;

export type GameModeId = 'classic' | 'water' | 'mystery' | 'timerush';

export interface SkinDefinition {
  id: string;
  name: string;
  subtitle: string;
  isFree: boolean;
  themeColor: string;
  bgGradient: [string, string];
}

export interface GameModeInfo {
  id: GameModeId;
  name: string;
  tagline: string;
  description: string;
  skins: [SkinDefinition, SkinDefinition];
}

export const GAME_MODES: Record<GameModeId, GameModeInfo> = {
  classic: {
    id: 'classic',
    name: 'Classic Ball Sort',
    tagline: 'Pure Sorting Zen',
    description: 'Lift and drop colorful balls to organize tubes.',
    skins: [
      {
        id: 'glossy_marbles',
        name: 'Glossy Marbles',
        subtitle: 'Glass tubes & 3D marbles',
        isFree: true,
        themeColor: '#3B82F6',
        bgGradient: ['#0A1128', '#141E46'],
      },
      {
        id: 'candy_pop',
        name: 'Candy Pop',
        subtitle: 'Pastel jars & swirl candies',
        isFree: false,
        themeColor: '#F472B6',
        bgGradient: ['#281024', '#461E3F'],
      },
    ],
  },
  water: {
    id: 'water',
    name: 'Water Sort',
    tagline: 'Liquid Pour Physics',
    description: 'Tilt and pour flowing liquids with smooth physics.',
    skins: [
      {
        id: 'neon_lab',
        name: 'Neon Lab',
        subtitle: 'Glowing vials & bubbles',
        isFree: true,
        themeColor: '#22D3EE',
        bgGradient: ['#04151F', '#0D2C3D'],
      },
      {
        id: 'fresh_juice',
        name: 'Fresh Juice',
        subtitle: 'Fruit cocktails & waves',
        isFree: false,
        themeColor: '#FF8A00',
        bgGradient: ['#241505', '#452A0A'],
      },
    ],
  },
  mystery: {
    id: 'mystery',
    name: 'Mystery Sort',
    tagline: 'Hidden Mystery Items',
    description: 'Hidden dark items flip & pop when revealed.',
    skins: [
      {
        id: 'royal_gems',
        name: 'Royal Gems',
        subtitle: 'Cut jewels & purple velvet',
        isFree: true,
        themeColor: '#A855F7',
        bgGradient: ['#170B28', '#2D144A'],
      },
      {
        id: 'galaxy_orbs',
        name: 'Galaxy Orbs',
        subtitle: 'Planets, rings & starfields',
        isFree: false,
        themeColor: '#6366F1',
        bgGradient: ['#07081F', '#12143B'],
      },
    ],
  },
  timerush: {
    id: 'timerush',
    name: 'Time Rush',
    tagline: 'Race Against The Clock',
    description: 'Fast sorting combos for extra seconds and high scores.',
    skins: [
      {
        id: 'arcade_neon',
        name: 'Arcade Neon',
        subtitle: 'Synthwave neon & retro grid',
        isFree: true,
        themeColor: '#FF3B5C',
        bgGradient: ['#1E0A24', '#381242'],
      },
      {
        id: 'gold_rush',
        name: 'Gold Rush',
        subtitle: 'Gold rimmed tubes & coin gems',
        isFree: false,
        themeColor: '#FFD60A',
        bgGradient: ['#1F1705', '#3A2E0E'],
      },
    ],
  },
};

/**
 * Solvable level difficulty mapping:
 * Returns the number of colors and empty tubes for any level (1-1000).
 */
export function getDifficultyForLevel(level: number): { colorCount: number; emptyTubes: number } {
  if (level <= 1) return { colorCount: 3, emptyTubes: 2 }; // 5 tubes total
  if (level <= 3) return { colorCount: 4, emptyTubes: 2 }; // 6 tubes
  if (level <= 6) return { colorCount: 5, emptyTubes: 2 }; // 7 tubes
  if (level <= 12) return { colorCount: 6, emptyTubes: 2 }; // 8 tubes
  if (level <= 20) return { colorCount: 7, emptyTubes: 2 }; // 9 tubes
  if (level <= 35) return { colorCount: 8, emptyTubes: 2 }; // 10 tubes
  if (level <= 55) return { colorCount: 9, emptyTubes: 2 }; // 11 tubes
  if (level <= 80) return { colorCount: 10, emptyTubes: 2 }; // 12 tubes
  if (level <= 120) return { colorCount: 11, emptyTubes: 2 }; // 13 tubes
  return { colorCount: 12, emptyTubes: 2 }; // 14 tubes maximum (fits 2 rows cleanly)
}
