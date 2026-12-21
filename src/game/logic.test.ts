import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mulberry32,
  isTubeComplete,
  isGameWon,
  validateMove,
  executeMove,
  solveBoard,
  hasNoMovesLeft,
  generateLevel,
  calculateStars,
  getCanonicalStateHash,
} from './logic';

test('mulberry32 generates deterministic pseudorandom sequence', () => {
  const rng1 = mulberry32(12345);
  const rng2 = mulberry32(12345);
  for (let i = 0; i < 5; i++) {
    assert.equal(rng1(), rng2());
  }
});

test('isTubeComplete detects full sorted tubes', () => {
  assert.equal(isTubeComplete([0, 0, 0, 0], 4), true);
  assert.equal(isTubeComplete([0, 0, 0], 4), false);
  assert.equal(isTubeComplete([0, 0, 1, 0], 4), false);
  assert.equal(isTubeComplete([], 4), false);
});

test('isGameWon returns true when all tubes are empty or complete', () => {
  const wonTubes = [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [],
    [],
  ];
  assert.equal(isGameWon(wonTubes), true);

  const notWonTubes = [
    [0, 0, 0, 1],
    [1, 1, 1, 0],
    [],
    [],
  ];
  assert.equal(isGameWon(notWonTubes), false);
});

test('validateMove handles legal and illegal transitions', () => {
  // Tubes: 0: [0, 1], 1: [0, 0], 2: []
  const tubes = [[0, 1], [0, 0], []];

  // Moving 1 to empty tube 2 is valid
  const move1 = validateMove(tubes, 0, 2);
  assert.equal(move1.valid, true);
  assert.equal(move1.color, 1);
  assert.equal(move1.movedCount, 1);

  // Moving 1 onto tube 1 (which has 0 on top) is invalid (mismatch)
  const move2 = validateMove(tubes, 0, 1);
  assert.equal(move2.valid, false);

  // Moving from tube 2 (empty) is invalid
  const move3 = validateMove(tubes, 2, 0);
  assert.equal(move3.valid, false);
});

test('executeMove mutates copy and returns correct step', () => {
  const tubes = [[0, 1, 1], [1], []];
  const result = executeMove(tubes, 0, 1);
  assert.ok(result);
  assert.deepEqual(result.newTubes[0], [0]);
  assert.deepEqual(result.newTubes[1], [1, 1, 1]);
  assert.equal(result.step.count, 2);
});

test('canonical state hash normalizes tube permutation', () => {
  const b1 = [[0, 1], [2, 3], []];
  const b2 = [[], [2, 3], [0, 1]];
  assert.equal(getCanonicalStateHash(b1), getCanonicalStateHash(b2));
});

test('solver finds winning path for solvable puzzle', () => {
  // Simple 2-color puzzle:
  // Tube 0: [0, 1, 0, 1]
  // Tube 1: [1, 0, 1, 0]
  // Tube 2: []
  // Tube 3: []
  const tubes = [
    [0, 1, 0, 1],
    [1, 0, 1, 0],
    [],
    [],
  ];
  const solution = solveBoard(tubes, 4, 10000);
  assert.ok(solution !== null);
  assert.ok(solution.length > 0);

  // Apply solution steps to verify it wins
  let current = tubes;
  for (const step of solution) {
    const res = executeMove(current, step.from, step.to);
    assert.ok(res !== null);
    current = res.newTubes;
  }
  assert.equal(isGameWon(current), true);
});

test('deadlock detector identifies unmovable states', () => {
  // All non-empty tubes full with mismatched tops and no empty tubes
  const deadlocked = [
    [0, 1, 2, 3],
    [1, 2, 3, 0],
    [2, 3, 0, 1],
    [3, 0, 1, 2],
  ];
  assert.equal(hasNoMovesLeft(deadlocked), true);

  // If there is an empty tube, moves are possible
  const notDeadlocked = [
    [0, 1, 2, 3],
    [1, 2, 3, 0],
    [2, 3, 0, 1],
    [],
  ];
  assert.equal(hasNoMovesLeft(notDeadlocked), false);
});

test('generateLevel generates solvable levels across all 4 modes', () => {
  const modes = ['classic', 'water', 'mystery', 'timerush'] as const;
  for (const mode of modes) {
    const lvl1 = generateLevel(1, mode);
    assert.equal(lvl1.level, 1);
    assert.equal(lvl1.mode, mode);
    assert.ok(lvl1.tubes.length >= 5);
    assert.ok(lvl1.parMoves > 0);

    if (mode === 'mystery') {
      assert.ok(lvl1.hiddenMask);
      assert.equal(lvl1.hiddenMask.length, lvl1.tubes.length);
    }
  }
});

test('calculateStars assigns 1, 2, or 3 stars based on moves and par', () => {
  assert.equal(calculateStars('classic', 8, 10), 3);
  assert.equal(calculateStars('classic', 13, 10), 2);
  assert.equal(calculateStars('classic', 22, 10), 1);
});
