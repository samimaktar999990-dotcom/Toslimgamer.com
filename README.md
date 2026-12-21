# Color Sort Mania

A premium mobile color-sorting casual puzzle game built for web and native Android WebView (Google AdMob ready).

## 1. Game Modes & Skins

The game features 4 distinct game modes with 2 unique visual skins per mode:

1. **Classic Ball Sort**
   - *Glossy Marbles* (Default, Free): Clear glass tubes with specularity & 3D marbles.
   - *Candy Pop* (Unlockable: 300 coins or 1 Rewarded Ad): Pastel jars & swirl candy balls.
2. **Water Sort (Liquid Pour)**
   - *Neon Lab* (Default, Free): Glowing neon laboratory test tubes with rising bubbles.
   - *Fresh Juice* (Unlockable: 300 coins or 1 Rewarded Ad): Fruity beverage glasses with dynamic surface wobble.
3. **Mystery Sort**
   - *Royal Gems* (Default, Free): Rich purple velvet background & faceted crystal gemstones; hidden items pop and reveal when uncovered.
   - *Galaxy Orbs* (Unlockable: 300 coins or 1 Rewarded Ad): Cosmic planets with rings and atmospheric halos.
4. **Time Rush**
   - *Arcade Neon* (Default, Free): Synthwave retro grid with glowing neon outline tubes and combo time bonuses.
   - *Gold Rush* (Unlockable: 300 coins or 1 Rewarded Ad): Polished brass rims & coin-style jewel tokens.

## 2. Ads Bridge Contract (`window.GameBridge`)

The application interacts with Android native AdMob ads via `window.GameBridge`:

- **Banner Ad (`showBanner()`, `hideBanner()`)**:
  - Automatically invoked on the Home screen.
  - Updates the CSS custom property `--ad-h` (default 60px) ensuring the UI never overlaps buttons or tubes.
  - Supports native `gamebridge:banner` events (`event.detail.height`).
- **Interstitial Ad (`showInterstitial()`)**:
  - Triggers only between levels right after the player taps **NEXT** on the Win screen.
  - Governed by `firstInterstitialLevel` (level 3+), `interstitialEvery` (every 3 wins), and `interstitialMinGapSec` (90s).
- **Rewarded Ad (`showRewarded()`)**:
  - Triggers when the player taps any button showing the TV ad icon (e.g. +1 Extra Tube, +5 Undos, 2X Win Coins, 3X Daily Reward, Skin Unlock, +15s Time Rush).
  - Rewards are granted only when the promise resolves `true`.
- **Android Back Button (`gamebridge:back`)**:
  - Closes open dialogs first, steps back through navigation, and on the Home screen displays an "Exit Game?" confirmation prompt whose "Yes" calls `GameBridge.exitApp()`.
- **Browser Preview Mock**:
  - When running without a native wrapper, `createMockBridge()` simulates the 60px banner bar, 2-second interstitial overlay, and 3-second rewarded ad overlay with real interactive states.

## 3. Configuration & Customization (`src/config.ts`)

All game settings, economy prices, and ad intervals are centralized in `src/config.ts`:

- `GAME_NAME`: Game title.
- `PRIVACY_URL`: Privacy policy URL.
- `ITEM_COLORS`: Array of 12 high-contrast vibrant hex colors.
- `COLOR_SYMBOLS`: SVG glyphs for Color-Blind accessibility mode.
- `PRICES`: Coin unlock costs (skin unlock: 300, extra tube: 100, extra undos: 50, daily reward: 50).
- `AD_DEFAULTS`: Default fallback settings for the Ads Bridge.
- `getDifficultyForLevel(level)`: Dynamic formula adjusting tube and color counts from Level 1 up to Level 1000.
