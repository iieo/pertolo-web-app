import { describe, expect, test } from 'vitest';

import { pick } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import { type Seat } from '../../types';
import engine, {
  type BackgammonState,
  BAR,
  CHECKERS,
  countAt,
  legalSteps,
  OFF,
  pipCount,
  type Position,
  startPosition,
  targetsFrom,
} from './engine';

/** Checkers by place, each counted by their own seat. The rest is off the board. */
function position(own: Record<number, number>, other: Record<number, number> = {}): Position {
  const result: Position = { points: Array(24).fill(0), bar: [0, 0], off: [CHECKERS, CHECKERS] };
  ([own, other] as const).forEach((side, seat) => {
    for (const [key, count] of Object.entries(side)) {
      const place = Number(key);
      result.off[seat]! -= count;
      if (place === BAR) result.bar[seat]! = count;
      else if (seat === 0) result.points[place - 1] = count;
      else result.points[24 - place] = -count;
    }
  });
  return result;
}

function turnWith(pos: Position, dice: number[], extra: Partial<BackgammonState> = {}) {
  const { state } = startGame(engine);
  return startGame(engine, {
    state: { ...state, position: pos, dice, left: dice, turn: 0, phase: 'move', ...extra },
  });
}

const steps = (pos: Position, dice: number[]) =>
  legalSteps(pos, 0, dice)
    .map(({ from, die }) => `${from}-${die}`)
    .sort();

test('start: 15 checkers and 167 pips each, mirrored', () => {
  const pos = startPosition();
  for (const seat of [0, 1] as const) {
    expect(pipCount(pos, seat)).toBe(167);
    expect([24, 13, 8, 6].map((place) => countAt(pos, seat, place))).toEqual([2, 5, 3, 5]);
  }
});

test('the higher opening die begins with both numbers', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const { state } = startGame(engine, { seed });
    const [a, b] = state.opening;
    expect(a).not.toBe(b);
    expect(state.turn).toBe(a > b ? 0 : 1);
    expect(state.dice).toEqual([Math.max(a, b), Math.min(a, b)]);
  }
});

describe('moving', () => {
  test('two or more checkers block a point, a single one is hit', () => {
    // Place 5 of the other person is place 20 for seat 0.
    expect(steps(position({ 24: 1 }, { 5: 2 }), [4])).toEqual([]);
    const game = turnWith(position({ 24: 1 }, { 5: 1 }), [4]);
    game.play(0, { type: 'move', from: 24, dice: [4] });
    expect(game.state.position.bar).toEqual([0, 1]);
    expect(game.state.trail?.moves).toEqual([{ from: 24, to: 20, hit: true }]);
  });

  test('checkers on the bar come in first', () => {
    const pos = position({ [BAR]: 1, 10: 2 }, { 3: 2 });
    expect(steps(pos, [3, 5])).toEqual(['25-5']);
    const game = turnWith(pos, [5, 3]);
    expect(game.refuse(0, { type: 'move', from: 10, dice: [3] })).toBe('barFirst');
    game.play(0, { type: 'move', from: BAR, dice: [5] });
    expect(countAt(game.state.position, 0, 20)).toBe(1);
  });

  test('a closed home means no move, and the turn passes', () => {
    const closed = { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2 };
    const game = turnWith(position({ [BAR]: 1, 10: 2 }, closed), [6, 6, 6, 6]);
    game.play(0, { type: 'confirm' });
    expect(game.state).toMatchObject({ phase: 'roll', turn: 1, trail: { seat: 0, moves: [] } });
  });

  test('a double is played four times', () => {
    const game = turnWith(position({ 24: 1, 6: 1 }), [2, 2, 2, 2]);
    game.play(0, { type: 'move', from: 24, dice: [2, 2, 2] });
    expect(game.refuse(0, { type: 'confirm' })).toBe('mustMove');
    game.play(0, { type: 'move', from: 6, dice: [2] }).play(0, { type: 'confirm' });
  });
});

describe('dice that have to be used', () => {
  test('both, if any order allows it', () => {
    // 1 from 24 would leave no 6. Only 24-6 and then 1, or 1 with the other checker.
    const pos = position({ 24: 1, 2: 1 }, { 8: 2, 2: 2 });
    expect(steps(pos, [6, 1])).toEqual(['2-1', '24-6']);
  });

  test('only one works: the larger one', () => {
    // From 20 both a 5 and a 4 are open, but never one after the other.
    const pos = position({ 20: 1 }, { 14: 2 });
    expect(steps(pos, [5, 4])).toEqual(['20-5']);
    const game = turnWith(pos, [5, 4]);
    expect(game.refuse(0, { type: 'move', from: 20, dice: [4] })).toBe('notAllowed');
    expect(game.refuse(0, { type: 'confirm' })).toBe('mustMove');
    game.play(0, { type: 'move', from: 20, dice: [5] }).play(0, { type: 'confirm' });
  });

  test('the smaller one if the larger one is blocked', () => {
    expect(steps(position({ 20: 1 }, { 10: 2, 14: 2 }), [5, 4])).toEqual(['20-4']);
  });
});

describe('bearing off', () => {
  test('only with all checkers at home', () => {
    expect(steps(position({ 7: 1, 2: 1 }), [2])).toEqual(['7-2']);
    expect(steps(position({ 6: 1, 2: 1 }), [2])).toEqual(['2-2', '6-2']);
  });

  test('a larger die takes the farthest checker, but not a nearer one', () => {
    expect(steps(position({ 4: 1, 3: 1 }), [6])).toEqual(['4-6']);
    expect(steps(position({ 6: 1, 3: 1 }), [5])).toEqual(['6-5']);
  });

  test('not while a checker is on the bar', () => {
    expect(steps(position({ [BAR]: 1, 1: 3 }), [1])).toEqual(['25-1']);
  });
});

describe('targets', () => {
  test('with one die and with both', () => {
    const targets = targetsFrom(position({ 24: 1, 6: 1 }), 0, [3, 1], 24);
    expect(targets.map(({ to }) => to).sort()).toEqual([20, 21, 23]);
    expect(targets.find(({ to }) => to === 20)?.dice).toHaveLength(2);
  });

  test('around a blocked point, and hitting on the way is preferred', () => {
    const blocked = targetsFrom(position({ 24: 1, 6: 1 }, { 4: 2 }), 0, [3, 1], 24);
    expect(blocked.find(({ to }) => to === 20)?.dice).toEqual([1, 3]);
    const hit = targetsFrom(position({ 24: 1, 6: 1 }, { 2: 1 }), 0, [3, 1], 24);
    expect(hit.find(({ to }) => to === 20)).toMatchObject({ dice: [1, 3], hits: 1 });
  });
});

test('undo goes back step by step, but not past the start of the turn', () => {
  const pos = position({ 24: 1, 6: 1 }, { 5: 1 });
  const game = turnWith(pos, [4, 1]);
  expect(game.refuse(0, { type: 'undo' })).toBe('INVALID_MOVE');
  game.play(0, { type: 'move', from: 24, dice: [4] });
  game.play(0, { type: 'move', from: 6, dice: [1] });
  game.play(0, { type: 'undo' }).play(0, { type: 'undo' });
  expect(game.state).toMatchObject({ position: pos, left: [4, 1], history: [], trail: null });
});

describe('winning', () => {
  const finish = (other: Record<number, number>, extra: Partial<BackgammonState> = {}) => {
    const pos = position({ 1: 1 }, other);
    return turnWith(pos, [6, 2], extra).play(0, { type: 'move', from: 1, dice: [6] });
  };

  test('the last checker ends the game at once', () => {
    const game = finish({ 3: 1 });
    expect(game.state.position.off[0]).toBe(CHECKERS);
    expect(game.result()).toEqual({ winner: 0 });
  });

  test.each([
    ['single', { 3: 14 }, 1],
    ['gammon', { 3: 14, 18: 1 }, 2],
    ['backgammon', { 3: 14, 19: 1 }, 3],
    ['backgammon', { 3: 14, [BAR]: 1 }, 3],
  ])('%s', (kind, other, points) => {
    const game = finish(other, { target: 5 });
    expect(game.state.won).toEqual({ seat: 0, kind, points });
    expect(game.state).toMatchObject({ phase: 'gameOver', wins: [points, 0] });
    game.play(1, { type: 'next' });
    expect(game.state).toMatchObject({ phase: 'move', game: 1, position: startPosition() });
  });

  test('every win counts one without the option', () => {
    const game = finish({ 3: 14, 19: 1 }, { target: 3, multiply: false });
    expect(game.state.wins).toEqual([1, 0]);
  });

  test('the match ends at the target, also when it is passed', () => {
    const game = finish({ 3: 14, 18: 1 }, { target: 3, wins: [2, 1] });
    expect(game.result()).toEqual({ winner: 0, score: [4, 1] });
  });
});

test('random games end with 15 checkers each', () => {
  const total = (pos: Position, seat: Seat) =>
    Array.from({ length: BAR + 1 }, (_, place) => countAt(pos, seat, place)).reduce(
      (a, b) => a + b,
    );
  const summary = playRandomGames(engine, {
    games: 8,
    maxMoves: 20_000,
    options: [
      { target: '1', gammon: 'yes' },
      { target: '3', gammon: 'yes' },
      { target: '3', gammon: 'no' },
    ],
    move: ({ view, random }) => {
      if (view.phase === 'gameOver') return { type: 'next' };
      if (view.phase === 'roll') return { type: 'roll' };
      if (view.history.length > 0 && random() < 0.02) return { type: 'undo' };
      const legal = legalSteps(view.position, view.turn, view.left);
      if (legal.length === 0) return { type: 'confirm' };
      const { from } = pick(random, legal);
      const targets = targetsFrom(view.position, view.turn, view.left, from);
      return { type: 'move', from, dice: pick(random, targets).dice };
    },
    // One expect per position: tens of thousands of them take longer than the games.
    check: ({ position: pos }) => {
      const shared = Array.from({ length: 24 }, (_, i) => i + 1).filter(
        (place) => countAt(pos, 0, place) > 0 && countAt(pos, 1, 25 - place) > 0,
      );
      const off = [countAt(pos, 0, OFF), countAt(pos, 1, OFF)];
      expect([total(pos, 0), total(pos, 1), shared, off]).toEqual([
        CHECKERS,
        CHECKERS,
        [],
        pos.off,
      ]);
    },
  });
  expect(summary.games).toBe(24);
  expect(summary.largestState).toBeLessThan(4_000);
});
