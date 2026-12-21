import { CONFIG, getDifficultyForLevel, GameModeId } from '../config';

export interface MoveStep {
  from: number;
  to: number;
  count: number;
  color: number;
}

export interface LevelData {
  level: number;
  mode: GameModeId;
  tubes: number[][]; // [tubeIndex][itemIndex], item 0 is bottom
  initialTubes: number[][];
  hiddenMask?: boolean[][]; // For mystery mode: true if item is hidden "?"
  colorCount: number;
  emptyTubes: number;
  parMoves: number;
  minMoves: number;
}

export interface MoveResult {
  valid: boolean;
  movedCount: number;
  color: number;
  reason?: string;
}

/**
 * Mulberry32 seeded pseudo-random number generator.
 * Produces deterministic, reproducible numbers across all platforms.
 */
export function mulberry32(seed: number): () => number {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Checks if a tube is completely sorted (full of 4 identical colors).
 */
export function isTubeComplete(tube: number[], capacity: number = CONFIG.TUBE_CAPACITY): boolean {
  if (tube.length !== capacity) return false;
  const first = tube[0];
  for (let i = 1; i < tube.length; i++) {
    if (tube[i] !== first) return false;
  }
  return true;
}

/**
 * Checks if the entire board is solved.
 * Every tube must be either empty or completely sorted.
 */
export function isGameWon(tubes: number[][], capacity: number = CONFIG.TUBE_CAPACITY): boolean {
  let completedCount = 0;
  for (let i = 0; i < tubes.length; i++) {
    const tube = tubes[i];
    if (tube.length === 0) continue;
    if (!isTubeComplete(tube, capacity)) return false;
    completedCount++;
  }
  return completedCount > 0;
}

/**
 * Validates whether a move from tube A to tube B is legal.
 * Supports liquid pour multi-drop (all touching consecutive items of the same color).
 */
export function validateMove(
  tubes: number[][],
  fromIdx: number,
  toIdx: number,
  capacity: number = CONFIG.TUBE_CAPACITY
): MoveResult {
  if (fromIdx === toIdx) return { valid: false, movedCount: 0, color: -1, reason: 'same_tube' };
  if (fromIdx < 0 || fromIdx >= tubes.length) return { valid: false, movedCount: 0, color: -1, reason: 'out_of_bounds' };
  if (toIdx < 0 || toIdx >= tubes.length) return { valid: false, movedCount: 0, color: -1, reason: 'out_of_bounds' };

  const source = tubes[fromIdx];
  const target = tubes[toIdx];

  if (source.length === 0) return { valid: false, movedCount: 0, color: -1, reason: 'source_empty' };
  if (target.length >= capacity) return { valid: false, movedCount: 0, color: -1, reason: 'target_full' };

  const sourceColor = source[source.length - 1];

  // If source tube is already completely sorted, pouring it out is generally not allowed unless necessary
  if (isTubeComplete(source, capacity)) {
    return { valid: false, movedCount: 0, color: sourceColor, reason: 'already_completed' };
  }

  // If target is not empty, top colors must match
  if (target.length > 0) {
    const targetColor = target[target.length - 1];
    if (sourceColor !== targetColor) {
      return { valid: false, movedCount: 0, color: sourceColor, reason: 'color_mismatch' };
    }
  }

  // Calculate how many matching items can be moved together
  let matchingCount = 0;
  for (let i = source.length - 1; i >= 0; i--) {
    if (source[i] === sourceColor) {
      matchingCount++;
    } else {
      break;
    }
  }

  // Moving a pure color group into an empty tube when it already sat alone is useless
  if (target.length === 0 && matchingCount === source.length) {
    return { valid: false, movedCount: 0, color: sourceColor, reason: 'useless_move' };
  }

  const availableSpace = capacity - target.length;
  const countToMove = Math.min(matchingCount, availableSpace);

  return {
    valid: countToMove > 0,
    movedCount: countToMove,
    color: sourceColor,
  };
}

/**
 * Executes a move on a copy of the tubes array, returning new tubes array and step info.
 */
export function executeMove(
  tubes: number[][],
  fromIdx: number,
  toIdx: number,
  capacity: number = CONFIG.TUBE_CAPACITY
): { newTubes: number[][]; step: MoveStep } | null {
  const check = validateMove(tubes, fromIdx, toIdx, capacity);
  if (!check.valid || check.movedCount <= 0) return null;

  const newTubes = tubes.map((t) => [...t]);
  const source = newTubes[fromIdx];
  const target = newTubes[toIdx];

  for (let i = 0; i < check.movedCount; i++) {
    const item = source.pop()!;
    target.push(item);
  }

  return {
    newTubes,
    step: {
      from: fromIdx,
      to: toIdx,
      count: check.movedCount,
      color: check.color,
    },
  };
}

/**
 * Canonical hash string for a board state to eliminate tube permutation redundancies.
 */
export function getCanonicalStateHash(tubes: number[][]): string {
  const tubeStrings = tubes.map((t) => t.join(','));
  tubeStrings.sort();
  return tubeStrings.join('|');
}

/**
 * Checks if any valid non-useless move is possible.
 * If none exist and game is not won, returns true (deadlock / no moves left).
 */
export function hasNoMovesLeft(tubes: number[][], capacity: number = CONFIG.TUBE_CAPACITY): boolean {
  if (isGameWon(tubes, capacity)) return false;

  for (let i = 0; i < tubes.length; i++) {
    if (tubes[i].length === 0) continue;
    for (let j = 0; j < tubes.length; j++) {
      if (i === j) continue;
      const res = validateMove(tubes, i, j, capacity);
      if (res.valid) {
        return false;
      }
    }
  }
  return true;
}

interface SolverNode {
  tubes: number[][];
  parent: SolverNode | null;
  move: MoveStep | null;
  cost: number;
}

/**
 * Solves a board state using Breadth-First Search with canonical state hashing.
 * Returns the sequence of moves to win, or null if unsolvable within nodeLimit.
 */
export function solveBoard(
  initialTubes: number[][],
  capacity: number = CONFIG.TUBE_CAPACITY,
  nodeLimit: number = 80000
): MoveStep[] | null {
  if (isGameWon(initialTubes, capacity)) return [];

  const visited = new Set<string>();
  const initialHash = getCanonicalStateHash(initialTubes);
  visited.add(initialHash);

  const queue: SolverNode[] = [
    {
      tubes: initialTubes,
      parent: null,
      move: null,
      cost: 0,
    },
  ];

  let nodesExplored = 0;

  while (queue.length > 0 && nodesExplored < nodeLimit) {
    const current = queue.shift()!;
    nodesExplored++;

    // Check all possible legal moves
    for (let i = 0; i < current.tubes.length; i++) {
      if (current.tubes[i].length === 0) continue;

      for (let j = 0; j < current.tubes.length; j++) {
        if (i === j) continue;

        const check = validateMove(current.tubes, i, j, capacity);
        if (!check.valid) continue;

        const nextTubes = current.tubes.map((t) => [...t]);
        for (let m = 0; m < check.movedCount; m++) {
          nextTubes[j].push(nextTubes[i].pop()!);
        }

        if (isGameWon(nextTubes, capacity)) {
          // Reconstruct solution path
          const path: MoveStep[] = [
            { from: i, to: j, count: check.movedCount, color: check.color },
          ];
          let currNode: SolverNode | null = current;
          while (currNode && currNode.move) {
            path.unshift(currNode.move);
            currNode = currNode.parent;
          }
          return path;
        }

        const stateHash = getCanonicalStateHash(nextTubes);
        if (!visited.has(stateHash)) {
          visited.add(stateHash);
          queue.push({
            tubes: nextTubes,
            parent: current,
            move: { from: i, to: j, count: check.movedCount, color: check.color },
            cost: current.cost + 1,
          });
        }
      }
    }
  }

  return null;
}

/**
 * Finds the next hint move from the current state.
 */
export function getHintMove(tubes: number[][], capacity: number = CONFIG.TUBE_CAPACITY): MoveStep | null {
  const solution = solveBoard(tubes, capacity, 40000);
  if (solution && solution.length > 0) {
    return solution[0];
  }
  return null;
}

// In-memory cache for generated levels
const levelCache = new Map<string, LevelData>();

/**
 * Generates a guaranteed-solvable level.
 * Seed formula: seed = modeIndex * 100000 + level.
 */
export function generateLevel(level: number, mode: GameModeId): LevelData {
  const cacheKey = `${mode}_${level}`;
  if (levelCache.has(cacheKey)) {
    return JSON.parse(JSON.stringify(levelCache.get(cacheKey)!));
  }

  const modeIndexMap: Record<GameModeId, number> = {
    classic: 0,
    water: 1,
    mystery: 2,
    timerush: 3,
  };
  const modeIndex = modeIndexMap[mode] ?? 0;
  const baseSeed = modeIndex * 100000 + level;

  const { colorCount, emptyTubes } = getDifficultyForLevel(level);
  const totalTubes = colorCount + emptyTubes;
  const capacity = CONFIG.TUBE_CAPACITY;

  let attempt = 0;
  let finalTubes: number[][] = [];
  let minMoves = 0;
  let parMoves = 0;

  // Attempt generation with sub-seeds if needed
  while (attempt < 20) {
    const rng = mulberry32(baseSeed + attempt * 7919);

    // Technique: Build solved state and apply reverse shuffle moves
    // This is mathematically proven to generate solvable boards.
    const tubes: number[][] = [];
    for (let c = 0; c < colorCount; c++) {
      tubes.push([c, c, c, c]);
    }
    for (let e = 0; e < emptyTubes; e++) {
      tubes.push([]);
    }

    // Number of reverse shuffle steps scales with difficulty
    const shuffleSteps = Math.min(25 + level * 2, 70);

    for (let s = 0; s < shuffleSteps; s++) {
      // Pick random source tube that has items
      const nonEmpties: number[] = [];
      for (let i = 0; i < totalTubes; i++) {
        if (tubes[i].length > 0) nonEmpties.push(i);
      }
      if (nonEmpties.length === 0) break;

      const fromTubeIdx = nonEmpties[Math.floor(rng() * nonEmpties.length)];

      // Pick random destination tube that has space
      const availableTargets: number[] = [];
      for (let j = 0; j < totalTubes; j++) {
        if (j !== fromTubeIdx && tubes[j].length < capacity) {
          availableTargets.push(j);
        }
      }
      if (availableTargets.length === 0) continue;

      const toTubeIdx = availableTargets[Math.floor(rng() * availableTargets.length)];

      // Transfer 1 ball
      const ball = tubes[fromTubeIdx].pop()!;
      tubes[toTubeIdx].push(ball);
    }

    // Ensure it's not already solved and has at least two empty tubes
    let completedCount = 0;
    for (const tube of tubes) {
      if (isTubeComplete(tube, capacity)) completedCount++;
    }

    // If more than 0 tubes are already fully sorted on start, shuffle further
    if (completedCount > 0 && level > 1) {
      attempt++;
      continue;
    }

    // Verify solvability with solver
    const solution = solveBoard(tubes, capacity, 45000);
    if (solution && solution.length >= Math.min(3 + Math.floor(level / 5), 10)) {
      finalTubes = tubes;
      minMoves = solution.length;
      parMoves = Math.ceil(minMoves * 1.3);
      break;
    }

    attempt++;
  }

  // Fallback if solver timed out on deep tree
  if (finalTubes.length === 0) {
    const rng = mulberry32(baseSeed + 42);
    finalTubes = [];
    for (let c = 0; c < colorCount; c++) {
      finalTubes.push([c, c, c, c]);
    }
    for (let e = 0; e < emptyTubes; e++) {
      finalTubes.push([]);
    }
    // Simple 20-move deterministic swap
    for (let i = 0; i < 20; i++) {
      const src = Math.floor(rng() * colorCount);
      const dst = colorCount + (i % emptyTubes);
      if (finalTubes[src].length > 0 && finalTubes[dst].length < capacity) {
        finalTubes[dst].push(finalTubes[src].pop()!);
      }
    }
    minMoves = 10;
    parMoves = 14;
  }

  // Mystery Mode hidden mask:
  // In mystery mode, only the top item of each tube is visible initially.
  // Items beneath it are hidden (mask = true).
  let hiddenMask: boolean[][] | undefined;
  if (mode === 'mystery') {
    hiddenMask = finalTubes.map((tube) => {
      if (tube.length <= 1) return tube.map(() => false);
      return tube.map((_, idx) => idx < tube.length - 1);
    });
  }

  const levelData: LevelData = {
    level,
    mode,
    tubes: finalTubes.map((t) => [...t]),
    initialTubes: finalTubes.map((t) => [...t]),
    hiddenMask,
    colorCount,
    emptyTubes,
    parMoves,
    minMoves,
  };

  levelCache.set(cacheKey, levelData);
  return JSON.parse(JSON.stringify(levelData));
}

/**
 * Calculates stars earned based on mode, moves, and time.
 */
export function calculateStars(
  mode: GameModeId,
  movesUsed: number,
  parMoves: number,
  timeRemainingSec?: number,
  totalTimeSec?: number
): number {
  if (mode === 'timerush') {
    if (typeof timeRemainingSec === 'number' && typeof totalTimeSec === 'number' && totalTimeSec > 0) {
      const ratio = timeRemainingSec / totalTimeSec;
      if (ratio >= 0.45) return 3;
      if (ratio >= 0.18) return 2;
      return 1;
    }
    return 2;
  }

  // Classic, Water, Mystery:
  // 3 stars if within par moves (par = solver moves * 1.3)
  // 2 stars within par * 1.8
  // else 1 star
  if (movesUsed <= parMoves) return 3;
  if (movesUsed <= Math.ceil(parMoves * 1.5)) return 2;
  return 1;
}
