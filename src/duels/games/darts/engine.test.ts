import { describe, expect, test } from 'vitest';

import { pick, randomInt } from '../../kit/random';
import { playRandomGames, startGame, type TestGame } from '../../testing';
import type { Seat } from '../../types';
import { bedAt, bedCenter, bedPoints, checkout, isDouble, NUMBERS, type Target } from './beds';
import engine, { chance, type DartsMove, type DartsState, MAX_HOLD, swayAt } from './engine';

type Game = TestGame<DartsState, DartsMove, DartsState>;

const TARGETS: Target[] = [
  ...NUMBERS.flatMap((n) => [`S${n}`, `D${n}`, `T${n}`] as Target[]),
  'S25',
  'D25',
];

/** Waits until the crosshair is over the wanted bed, like a very patient person. */
function hit(game: Game, seat: Seat, target: Target) {
  const { sway, hand } = game.state;
  const center = bedCenter(target);
  for (let held = 0; held <= MAX_HOLD; held += 7) {
    const offset = swayAt(sway, hand, held);
    const x = Math.round((center.x + offset.x) * 10) / 10;
    const y = Math.round((center.y + offset.y) * 10) / 10;
    if (bedAt(x, y) === target) return game.play(seat, { type: 'throw', target, held });
  }
  throw new Error(`Could not hit ${target}`);
}

const at = (patch: Partial<DartsState>, options = {}) => {
  const fresh = startGame(engine, { options }).state;
  return startGame(engine, { state: { ...fresh, ...patch } });
};

describe('the board', () => {
  test('numbers are in the real order', () => {
    expect(NUMBERS).toHaveLength(20);
    expect(new Set(NUMBERS).size).toBe(20);
    // Known neighbours: 20 on top, 6 right, 3 below, 11 left
    expect(bedAt(0, -130)).toBe('S20');
    expect(bedAt(130, 0)).toBe('S6');
    expect(bedAt(0, 130)).toBe('S3');
    expect(bedAt(-130, 0)).toBe('S11');
    expect(bedAt(30, -120)).toBe('S1');
    expect(bedAt(-30, -120)).toBe('S5');
  });

  test('rings have the real sizes', () => {
    const up = (r: number) => bedAt(0, -r);
    expect(up(0)).toBe('D25');
    expect(up(6.3)).toBe('D25');
    expect(up(6.4)).toBe('S25');
    expect(up(15.9)).toBe('S25');
    expect(up(16)).toBe('S20');
    expect(up(98.9)).toBe('S20');
    expect(up(99)).toBe('T20');
    expect(up(107)).toBe('T20');
    expect(up(107.1)).toBe('S20');
    expect(up(162)).toBe('D20');
    expect(up(170)).toBe('D20');
    expect(up(170.1)).toBe('M');
  });

  test('the middle of every bed lies in it', () => {
    for (const target of TARGETS) {
      const { x, y } = bedCenter(target);
      expect(bedAt(x, y)).toBe(target);
    }
    expect(bedPoints('T20')).toBe(60);
    expect(bedPoints('D25')).toBe(50);
    expect(bedPoints('M')).toBe(0);
  });
});

describe('a turn', () => {
  test('three darts, then the other person', () => {
    const game = startGame(engine);
    hit(game, 0, 'T20');
    expect(game.state.rest).toEqual([241, 301]);
    hit(game, 0, 'S5');
    expect(game.active()).toEqual([0]);
    hit(game, 0, 'S1');
    expect(game.state.rest).toEqual([235, 301]);
    expect(game.active()).toEqual([1]);
    expect(game.state.last).toMatchObject({ seat: 0, points: 66, bust: false });
    expect(game.state.darts).toEqual([]);
    expect(game.refuse(0, { type: 'throw', target: 'S1', held: 0 })).toBe('NOT_YOUR_TURN');
  });

  test('too many points: the whole turn counts nothing and ends at once', () => {
    const game = at({ rest: [30, 301], before: 30 });
    hit(game, 0, 'S20');
    expect(game.state.rest[0]).toBe(10);
    hit(game, 0, 'S11');
    expect(game.state.rest[0]).toBe(30);
    expect(game.state.last).toMatchObject({ bust: true, points: 0 });
    expect(game.active()).toEqual([1]);
  });

  test('exactly zero wins without double out, even with the first dart', () => {
    const game = at({ rest: [20, 5], before: 20 });
    hit(game, 0, 'S20');
    expect(game.result()).toEqual({ winner: 0 });
    expect(game.active()).toEqual([]);
  });
});

describe('double out', () => {
  const options = { out: 'double' };
  test('zero without a double is bust', () => {
    const game = at({ rest: [20, 100], before: 20 }, options);
    hit(game, 0, 'S20');
    expect(game.result()).toBeNull();
    expect(game.state).toMatchObject({ rest: [20, 100], turn: 1 });
  });
  test('one point left is bust', () => {
    const game = at({ rest: [20, 100], before: 20 }, options);
    hit(game, 0, 'S19');
    expect(game.state.last?.bust).toBe(true);
    expect(game.state.rest[0]).toBe(20);
  });
  test.each(['D10', 'D25'] as const)('%s ends the game', (target) => {
    const points = bedPoints(target);
    const game = at({ rest: [points, 100], before: points }, options);
    hit(game, 0, target);
    expect(game.result()).toEqual({ winner: 0 });
  });
});

test('after the last round the lower rest wins', () => {
  const end = (rest: [number, number]) => {
    const game = at({ rest, before: rest[1], rounds: [20, 19], turn: 1 });
    for (let i = 0; i < 3; i++) hit(game, 1, 'S1');
    return game.result();
  };
  expect(end([50, 60])).toEqual({ winner: 0, score: [50, 57] });
  expect(end([80, 60])).toEqual({ winner: 1, score: [80, 57] });
  expect(end([57, 60])).toEqual({ winner: 'draw', score: [57, 57] });
});

test('refuses targets and times that do not exist', () => {
  const game = startGame(engine);
  for (const move of [
    { type: 'throw', target: 'T25', held: 10 },
    { type: 'throw', target: 'S21', held: 10 },
    { type: 'throw', target: 'T20', held: -1 },
    { type: 'throw', target: 'T20', held: 1.5 },
    { type: 'throw', target: 'T20', held: MAX_HOLD + 1 },
    { type: 'throw', target: 'T20', held: 10, x: 0 },
  ]) {
    expect(game.refuse(0, move)).toBe('INVALID_MOVE');
  }
});

describe('checkout hints', () => {
  test('every hint adds up, and every rest that can be done has one', () => {
    for (const doubleOut of [false, true]) {
      for (let rest = 1; rest <= 200; rest++) {
        for (const darts of [1, 2, 3]) {
          const way = checkout(rest, darts, doubleOut);
          if (!way) continue;
          expect(way.length).toBeLessThanOrEqual(darts);
          expect(way.reduce((sum, bed) => sum + bedPoints(bed), 0)).toBe(rest);
          if (doubleOut) expect(isDouble(way[way.length - 1]!)).toBe(true);
        }
      }
    }
    // The numbers nobody can finish with three darts and double out
    const impossible = [];
    for (let rest = 2; rest <= 170; rest++) if (!checkout(rest, 3, true)) impossible.push(rest);
    expect(impossible).toEqual([159, 162, 163, 165, 166, 168, 169]);
    expect(checkout(170, 3, true)).toEqual(['T20', 'T20', 'D25']);
    expect(checkout(40, 3, true)).toEqual(['D20']);
    expect(checkout(1, 3, true)).toBeNull();
  });
});

test('every throw offers about the same chance for a triple', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const { sway } = startGame(engine, { seed }).state;
    expect(Math.abs(chance(sway) - 0.035)).toBeLessThanOrEqual(0.012);
  }
});

test('random games end cleanly', () => {
  const summary = playRandomGames(engine, {
    games: 40,
    move: ({ random }) => ({
      type: 'throw',
      target: pick(random, TARGETS),
      held: randomInt(random, 9000),
    }),
  });
  expect(summary.games).toBe(160);
  expect(summary.results['0']).toBeGreaterThan(20);
  expect(summary.results['1']).toBeGreaterThan(20);
});
