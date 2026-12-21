import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameModeId, GAME_MODES, CONFIG } from '../config';
import {
  generateLevel,
  validateMove,
  executeMove,
  isGameWon,
  hasNoMovesLeft,
  getHintMove,
  calculateStars,
  LevelData,
} from '../game/logic';
import { GameBoardCanvas } from '../components/GameBoardCanvas';
import {
  BackArrowIcon,
  CoinIcon,
  UndoIcon,
  RestartIcon,
  LightbulbIcon,
  PlusTubeIcon,
  TvAdIcon,
} from '../components/Icons';
import { audio } from '../services/audio';
import { haptics } from '../services/haptics';

interface GameScreenProps {
  mode: GameModeId;
  skinId: string;
  level: number;
  coins: number;
  colorBlind: boolean;
  adsEnabled: boolean;
  onBack: () => void;
  onWin: (stars: number, baseCoins: number, movesUsed: number, parMoves: number) => void;
  onSpendCoins: (amount: number) => boolean;
  onWatchRewardedAd: () => Promise<boolean>;
  onShowToast: (text: string) => void;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  mode,
  skinId,
  level,
  coins,
  colorBlind,
  adsEnabled,
  onBack,
  onWin,
  onSpendCoins,
  onWatchRewardedAd,
  onShowToast,
}) => {
  const modeInfo = GAME_MODES[mode];
  const skin = modeInfo.skins.find((s) => s.id === skinId) || modeInfo.skins[0];

  // Game board states
  const [levelData, setLevelData] = useState<LevelData>(() => generateLevel(level, mode));
  const [tubes, setTubes] = useState<number[][]>(() => levelData.tubes.map((t) => [...t]));
  const [hiddenMask, setHiddenMask] = useState<boolean[][] | undefined>(() =>
    levelData.hiddenMask ? levelData.hiddenMask.map((m) => [...m]) : undefined
  );
  const [history, setHistory] = useState<
    Array<{ tubes: number[][]; mask?: boolean[][]; completed: number[] }>
  >([]);
  const [movesCount, setMovesCount] = useState<number>(0);
  const [undosRemaining, setUndosRemaining] = useState<number>(CONFIG.FREE_UNDOS_PER_LEVEL);
  const [hasAddedTube, setHasAddedTube] = useState<boolean>(false);

  // Interaction & animation states
  const [selectedTube, setSelectedTube] = useState<number | null>(null);
  const [animatingMove, setAnimatingMove] = useState<{
    from: number;
    to: number;
    color: number;
    count: number;
    startTime: number;
    duration: number;
  } | null>(null);
  const [shakingTube, setShakingTube] = useState<number | null>(null);
  const [hintMove, setHintMove] = useState<{ from: number; to: number } | null>(null);
  const [completedTubes, setCompletedTubes] = useState<Set<number>>(new Set());

  // Deadlock & Timeout
  const [isDeadlocked, setIsDeadlocked] = useState<boolean>(false);
  const [isTimedOut, setIsTimedOut] = useState<boolean>(false);

  // Time Rush Mode timer
  const initialTime =
    CONFIG.TIME_RUSH_BASE_SECONDS +
    (levelData.colorCount - 3) * CONFIG.TIME_RUSH_PER_COLOR_ADD;
  const [timeRemaining, setTimeRemaining] = useState<number>(initialTime);
  const [comboCount, setComboCount] = useState<number>(0);
  const [comboText, setComboText] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  // Reset or load level
  const resetToInitial = useCallback(() => {
    const fresh = generateLevel(level, mode);
    setLevelData(fresh);
    setTubes(fresh.tubes.map((t) => [...t]));
    setHiddenMask(fresh.hiddenMask ? fresh.hiddenMask.map((m) => [...m]) : undefined);
    setHistory([]);
    setMovesCount(0);
    setSelectedTube(null);
    setAnimatingMove(null);
    setShakingTube(null);
    setHintMove(null);
    setCompletedTubes(new Set());
    setIsDeadlocked(false);
    setIsTimedOut(false);
    setTimeRemaining(initialTime);
    setComboCount(0);
    setComboText(null);
  }, [level, mode, initialTime]);

  // Check initial completed tubes
  useEffect(() => {
    const initialCompleted = new Set<number>();
    tubes.forEach((t, idx) => {
      if (t.length === CONFIG.TUBE_CAPACITY && t.every((c) => c === t[0])) {
        initialCompleted.add(idx);
      }
    });
    setCompletedTubes(initialCompleted);
  }, []);

  // Time Rush Countdown
  useEffect(() => {
    if (mode !== 'timerush' || isTimedOut || isGameWon(tubes)) return;

    timerRef.current = window.setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          setIsTimedOut(true);
          audio.playInvalid();
          haptics.invalid();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current !== null) {
        clearInterval(timerRef.current);
      }
    };
  }, [mode, isTimedOut, tubes]);

  // Handle Tube Tap
  const handleTubeTap = useCallback(
    (tubeIdx: number) => {
      // Disallow taps during active animations or terminal state
      if (animatingMove || isDeadlocked || isTimedOut) return;

      // Clear active hint when player moves
      if (hintMove) setHintMove(null);

      // Scenario 1: No tube currently selected
      if (selectedTube === null) {
        const source = tubes[tubeIdx];
        if (!source || source.length === 0) {
          // Empty tube tapped without selection
          audio.playInvalid();
          return;
        }
        // If tube is already fully completed, cannot lift
        if (source.length === CONFIG.TUBE_CAPACITY && source.every((c) => c === source[0])) {
          audio.playInvalid();
          return;
        }

        // Lift top item
        setSelectedTube(tubeIdx);
        audio.playPick();
        haptics.pick();
        return;
      }

      // Scenario 2: Tapping the same tube again (deselection / put back)
      if (selectedTube === tubeIdx) {
        setSelectedTube(null);
        audio.playDrop();
        haptics.drop();
        return;
      }

      // Scenario 3: Attempting move from selectedTube to tubeIdx
      const validation = validateMove(tubes, selectedTube, tubeIdx);

      if (!validation.valid) {
        // If tapping another non-empty tube that also cannot receive it, switch selection
        const candidate = tubes[tubeIdx];
        if (candidate && candidate.length > 0 && !candidate.every((c) => c === candidate[0] && candidate.length === CONFIG.TUBE_CAPACITY)) {
          setSelectedTube(tubeIdx);
          audio.playPick();
          haptics.pick();
          return;
        }

        // Shake tube on invalid move
        setShakingTube(tubeIdx);
        audio.playInvalid();
        haptics.invalid();
        setTimeout(() => setShakingTube(null), 300);
        return;
      }

      // Move is valid! Start animation
      const srcIdx = selectedTube;
      const dstIdx = tubeIdx;
      setSelectedTube(null);

      const animDuration = mode === 'water' ? 320 : 250;
      setAnimatingMove({
        from: srcIdx,
        to: dstIdx,
        color: validation.color,
        count: validation.movedCount,
        startTime: performance.now(),
        duration: animDuration,
      });

      if (mode === 'water') {
        audio.playPour();
      } else {
        audio.playDrop();
      }
      haptics.drop();

      // Execute actual state transformation after animation finishes
      setTimeout(() => {
        const moveRes = executeMove(tubes, srcIdx, dstIdx);
        if (!moveRes) {
          setAnimatingMove(null);
          return;
        }

        const newTubes = moveRes.newTubes;
        const newCompleted = new Set(completedTubes);

        // Save history for undo
        setHistory((prev) => [
          ...prev,
          {
            tubes: tubes.map((t) => [...t]),
            mask: hiddenMask ? hiddenMask.map((m) => [...m]) : undefined,
            completed: Array.from(completedTubes),
          },
        ]);
        setMovesCount((prev) => prev + 1);

        // Update Mystery mode hidden mask
        let newMask = hiddenMask ? hiddenMask.map((m) => [...m]) : undefined;
        if (mode === 'mystery' && newMask) {
          // Unmask top item of source tube if it was hidden
          const srcLen = newTubes[srcIdx].length;
          if (srcLen > 0 && newMask[srcIdx] && newMask[srcIdx][srcLen - 1]) {
            newMask[srcIdx][srcLen - 1] = false;
            audio.playTubeComplete();
          }
          // Unmask items moved to target
          const dstLen = newTubes[dstIdx].length;
          for (let k = 0; k < moveRes.step.count; k++) {
            if (newMask[dstIdx]) {
              newMask[dstIdx][dstLen - 1 - k] = false;
            }
          }
        }

        // Check if destination tube is now fully sorted
        const targetTube = newTubes[dstIdx];
        if (
          targetTube.length === CONFIG.TUBE_CAPACITY &&
          targetTube.every((c) => c === targetTube[0])
        ) {
          newCompleted.add(dstIdx);
          audio.playTubeComplete();

          // Time rush combo bonus
          if (mode === 'timerush') {
            setTimeRemaining((t) => t + CONFIG.TIME_RUSH_COMBO_BONUS_SEC);
            setComboCount((c) => c + 1);
            setComboText(`Combo x${comboCount + 1}! +${CONFIG.TIME_RUSH_COMBO_BONUS_SEC}s`);
            setTimeout(() => setComboText(null), 1200);
          }
        }

        setTubes(newTubes);
        setCompletedTubes(newCompleted);
        if (newMask) setHiddenMask(newMask);
        setAnimatingMove(null);

        // Check for Win condition
        if (isGameWon(newTubes)) {
          if (timerRef.current) clearInterval(timerRef.current);
          const stars = calculateStars(
            mode,
            movesCount + 1,
            levelData.parMoves,
            timeRemaining,
            initialTime
          );
          const baseCoins = CONFIG.PRICES.WIN_BASE + stars * CONFIG.PRICES.WIN_PER_STAR;
          setTimeout(() => {
            onWin(stars, baseCoins, movesCount + 1, levelData.parMoves);
          }, 450);
          return;
        }

        // Deadlock detection
        if (hasNoMovesLeft(newTubes)) {
          setIsDeadlocked(true);
          audio.playInvalid();
          haptics.invalid();
        }
      }, animDuration);
    },
    [
      tubes,
      selectedTube,
      animatingMove,
      isDeadlocked,
      isTimedOut,
      hintMove,
      mode,
      completedTubes,
      hiddenMask,
      movesCount,
      comboCount,
      timeRemaining,
      initialTime,
      levelData.parMoves,
      onWin,
    ]
  );

  // Undo Move
  const handleUndo = useCallback(() => {
    if (history.length === 0) {
      onShowToast('No moves to undo!');
      return;
    }

    if (undosRemaining <= 0) {
      onShowToast('No undos left! Watch ad or get more.');
      return;
    }

    audio.playTap();
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setTubes(last.tubes);
    if (last.mask) setHiddenMask(last.mask);
    setCompletedTubes(new Set(last.completed));
    setUndosRemaining((prev) => Math.max(0, prev - 1));
    setSelectedTube(null);
    setHintMove(null);
    setIsDeadlocked(false);
  }, [history, undosRemaining, onShowToast]);

  // Buy or Watch Ad for +5 Undos
  const handleGetMoreUndos = async () => {
    if (adsEnabled) {
      const rewarded = await onWatchRewardedAd();
      if (rewarded) {
        setUndosRemaining((prev) => prev + CONFIG.UNDOS_REWARD_ADD);
        onShowToast(`+${CONFIG.UNDOS_REWARD_ADD} Undos added!`);
        audio.playCoin();
      }
    } else {
      if (onSpendCoins(CONFIG.PRICES.EXTRA_UNDOS)) {
        setUndosRemaining((prev) => prev + CONFIG.UNDOS_REWARD_ADD);
        onShowToast(`+${CONFIG.UNDOS_REWARD_ADD} Undos purchased!`);
        audio.playCoin();
      } else {
        onShowToast('Not enough coins!');
      }
    }
  };

  // Add Extra Empty Tube
  const handleAddExtraTube = async (viaAd: boolean) => {
    if (hasAddedTube) {
      onShowToast('Extra tube already added this level!');
      return;
    }

    if (viaAd) {
      const rewarded = await onWatchRewardedAd();
      if (!rewarded) return;
    } else {
      if (!onSpendCoins(CONFIG.PRICES.EXTRA_TUBE)) {
        onShowToast('Not enough coins!');
        return;
      }
    }

    // Add empty tube
    setTubes((prev) => [...prev, []]);
    if (hiddenMask) {
      setHiddenMask((prev) => (prev ? [...prev, []] : undefined));
    }
    setHasAddedTube(true);
    setIsDeadlocked(false);
    audio.playTubeComplete();
    onShowToast('+1 Extra Tube added!');
  };

  // Request Hint
  const handleHint = async () => {
    if (animatingMove || isDeadlocked || isTimedOut) return;
    audio.playTap();

    const hint = getHintMove(tubes);
    if (hint) {
      setHintMove({ from: hint.from, to: hint.to });
      onShowToast('Hint: Follow the glowing arrow!');
    } else {
      onShowToast('No obvious move found!');
    }
  };

  // Reveal All in Mystery Mode (Rewarded Ad)
  const handleRevealAllMystery = async () => {
    if (!hiddenMask) return;
    const rewarded = await onWatchRewardedAd();
    if (rewarded) {
      setHiddenMask(tubes.map((t) => t.map(() => false)));
      audio.playTubeComplete();
      onShowToast('All items revealed!');
    }
  };

  return (
    <div
      data-testid="game-screen"
      className="screen-container select-none"
      style={{
        background: `linear-gradient(180deg, ${skin.bgGradient[0]} 0%, ${skin.bgGradient[1]} 100%)`,
      }}
    >
      {/* Top Header Bar */}
      <header className="w-full flex items-center justify-between gap-3 px-4 py-2.5 shrink-0 border-b border-white/10">
        <button
          onClick={() => {
            audio.playTap();
            onBack();
          }}
          aria-label="Back"
          className="w-10 h-10 rounded-full glass-card flex items-center justify-center text-slate-200 hover:text-white active:scale-95 transition-transform"
        >
          <BackArrowIcon className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center">
          <div className="flex items-center gap-2">
            <span className="text-sm font-black text-white uppercase tracking-wider">
              Level {level}
            </span>
            <span
              className="text-[10px] font-extrabold px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: `${skin.themeColor}33`,
                color: skin.themeColor,
                border: `1px solid ${skin.themeColor}66`,
              }}
            >
              {skin.name}
            </span>
          </div>
          <span className="text-[10px] text-slate-400 font-medium">
            Moves: {movesCount} / Par: {levelData.parMoves}
          </span>
        </div>

        {/* Coins Pill */}
        <div className="flex items-center gap-1.5 bg-black/40 border border-amber-400/30 px-3 py-1.5 rounded-full">
          <CoinIcon className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-extrabold text-amber-300 tabular-nums">{coins}</span>
        </div>
      </header>

      {/* Time Rush Mode Countdown Bar */}
      {mode === 'timerush' && (
        <div className="w-full px-4 pt-2 shrink-0">
          <div className="w-full max-w-sm mx-auto flex items-center justify-between text-xs font-extrabold mb-1">
            <span className="text-slate-300">TIME REMAINING</span>
            <span
              className={`tabular-nums ${
                timeRemaining <= 10 ? 'text-red-400 animate-pulse' : 'text-amber-300'
              }`}
            >
              {timeRemaining}s
            </span>
          </div>
          <div className="w-full max-w-sm mx-auto h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 rounded-full ${
                timeRemaining <= 10 ? 'bg-red-500' : 'bg-gradient-to-r from-amber-400 to-amber-500'
              }`}
              style={{ width: `${Math.min(100, (timeRemaining / initialTime) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Floating Combo Indicator */}
      {comboText && (
        <div className="absolute top-20 left-0 right-0 z-20 flex justify-center pointer-events-none">
          <div className="bg-amber-400 text-black font-black text-sm px-4 py-1.5 rounded-full shadow-lg animate-bounce">
            {comboText}
          </div>
        </div>
      )}

      {/* Center Game Board Canvas */}
      <main className="flex-1 w-full relative overflow-hidden flex items-center justify-center p-2">
        <GameBoardCanvas
          mode={mode}
          skinId={skin.id}
          tubes={tubes}
          hiddenMask={hiddenMask}
          selectedTube={selectedTube}
          animatingMove={animatingMove}
          shakingTube={shakingTube}
          hintMove={hintMove}
          completedTubes={completedTubes}
          colorBlind={colorBlind}
          onTubeTap={handleTubeTap}
        />
      </main>

      {/* Mystery Sort "Reveal All" quick action */}
      {mode === 'mystery' && adsEnabled && (
        <div className="w-full flex justify-center pb-1 shrink-0">
          <button
            onClick={handleRevealAllMystery}
            className="text-[11px] font-bold text-purple-300 bg-purple-500/20 border border-purple-400/30 px-3 py-1 rounded-full flex items-center gap-1.5 hover:bg-purple-500/30 active:scale-95 transition-all"
          >
            <TvAdIcon className="w-3.5 h-3.5" />
            <span>Watch Ad: Reveal All Items</span>
          </button>
        </div>
      )}

      {/* Bottom Action Bar: Undo, Restart, Hint, +Tube */}
      <footer className="w-full max-w-md mx-auto px-4 py-2.5 shrink-0 flex items-center justify-between gap-2 border-t border-white/10">
        {/* Undo */}
        <button
          onClick={undosRemaining > 0 ? handleUndo : handleGetMoreUndos}
          aria-label="Undo Move"
          className="flex-1 h-12 rounded-2xl glass-card flex flex-col items-center justify-center relative active:scale-95 transition-transform"
        >
          <UndoIcon className="w-5 h-5 text-slate-200" />
          <span className="text-[10px] font-bold text-slate-300 mt-0.5">
            {undosRemaining > 0 ? `Undo (${undosRemaining})` : '+5 Undos'}
          </span>
          {undosRemaining === 0 && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 rounded-full flex items-center justify-center text-[9px] font-black text-black">
              +
            </span>
          )}
        </button>

        {/* Restart */}
        <button
          onClick={() => {
            audio.playTap();
            resetToInitial();
          }}
          aria-label="Restart Level"
          className="flex-1 h-12 rounded-2xl glass-card flex flex-col items-center justify-center active:scale-95 transition-transform"
        >
          <RestartIcon className="w-5 h-5 text-slate-200" />
          <span className="text-[10px] font-bold text-slate-300 mt-0.5">Restart</span>
        </button>

        {/* Hint */}
        <button
          onClick={handleHint}
          aria-label="Hint"
          className="flex-1 h-12 rounded-2xl glass-card flex flex-col items-center justify-center active:scale-95 transition-transform"
        >
          <LightbulbIcon className="w-5 h-5 text-amber-400" />
          <span className="text-[10px] font-bold text-amber-300 mt-0.5">Hint</span>
        </button>

        {/* +Tube */}
        <button
          onClick={() => handleAddExtraTube(adsEnabled)}
          disabled={hasAddedTube}
          aria-label="Add Extra Tube"
          className={`flex-1 h-12 rounded-2xl glass-card flex flex-col items-center justify-center active:scale-95 transition-transform ${
            hasAddedTube ? 'opacity-40 cursor-not-allowed' : ''
          }`}
        >
          <PlusTubeIcon className="w-5 h-5 text-emerald-400" />
          <span className="text-[10px] font-bold text-emerald-300 mt-0.5">+Tube</span>
        </button>
      </footer>
    </div>
  );
};
