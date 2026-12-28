import { describe, expect, test } from 'vitest';

import { seededRandom } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import type { Seat } from '../../types';
import engine, { type TowerMove, type TowerState } from './engine';
import { dropping, lengthOf } from './motion';
import {
  type Block,
  craneTime,
  craneX,
  land,
  MAX_BLOCKS,
  swayAt,
  swaySize,
  weakest,
} from './tower';

const tower = (...xs: number[]): Block[] => xs.map((x) => ({ x, w: 2, seat: 0 }));

/** The moment in which the hook is closest to the wished place. */
function timeFor({ blocks, next }: Pick<TowerState, 'blocks' | 'next'>, wish: number): number {
  let best = { ms: 0, gap: Infinity };
  for (let ms = 0; ms <= craneTime(blocks.length) * 1000; ms += 4) {
    const { x } = land(blocks, next, 0, ms / 1000);
    if (Math.abs(x - wish) < best.gap) best = { ms, gap: Math.abs(x - wish) };
  }
  return best.ms;
}

/** Someone who balances the tower, but is late or early by up to `slip` seconds. */
function balanced(state: TowerState, random: () => number, slip: number): TowerMove {
  const below = state.blocks.at(-1)?.x ?? 0;
  const mass = weakest(state.blocks)?.mass ?? 0;
  const ms = timeFor(state, below - (mass + below) * 0.25);
  const late = (random() + random() - 1) * slip * 1000;
  return { type: 'drop', ms: Math.max(0, Math.round(ms + late)) };
}

describe('balance', () => {
  test('a straight tower is under no strain', () => {
    expect(weakest(tower(0, 0, 0))).toMatchObject({ mass: 0, strain: 0 });
  });

  test('a block falls when more than half of it hangs over', () => {
    expect(weakest(tower(0, 0.99))!.strain).toBeLessThan(1);
    expect(weakest(tower(0, 1.01))).toMatchObject({ level: 1 });
    expect(weakest(tower(0, 1.01))!.strain).toBeGreaterThan(1);
  });

  test('many small steps to one side bring down a joint further below', () => {
    const steps = tower(0, 0.55, 1.1, 1.65);
    const found = weakest(steps)!;
    expect(found.strain).toBeGreaterThan(1);
    expect(found.level).toBeLessThan(3);
    expect(found.mass).toBeGreaterThan(found.to);
  });

  test('a block on the other side saves it', () => {
    expect(weakest(tower(0, 0.6, 1.1))!.strain).toBeGreaterThan(
      weakest(tower(0, 0.6, 0.3))!.strain,
    );
  });

  test('a crooked tower sways more', () => {
    expect(swaySize(tower(0, 0.8, 0.8))).toBeGreaterThan(swaySize(tower(0, 0, 0)) * 3);
  });
});

describe('dropping', () => {
  test('the place follows from crane and sway alone', () => {
    const blocks = tower(0, 0.5);
    const { x } = land(blocks, { w: 2, side: 1 }, 1, 0.7);
    expect(x).toBeCloseTo(craneX(2, 1, 0.7) - swayAt(swaySize(blocks), 1.1), 2);
  });

  test('a good drop goes on with the other person', () => {
    const game = startGame(engine);
    game.play(0, { type: 'drop', ms: timeFor(game.state, 0) });
    expect(game.state).toMatchObject({ phase: 'play', turn: 1, wins: [0, 0] });
    expect(game.state.blocks).toHaveLength(1);
    expect(game.state.last).toMatchObject({ kind: 'placed', number: 1, seat: 0 });
  });

  test('missing the tower loses the round, then the other person begins', () => {
    const game = startGame(engine);
    // At time 0 the hook is at the very side
    game.play(0, { type: 'drop', ms: timeFor(game.state, 0) }).play(1, { type: 'drop', ms: 0 });
    expect(game.state).toMatchObject({ phase: 'roundOver', wins: [1, 0] });
    expect(game.state.last?.kind).toBe('missed');
    expect(game.refuse(0, { type: 'drop', ms: 10 })).toBe('INVALID_MOVE');
    game.play(1, { type: 'next' });
    expect(game.state).toMatchObject({ phase: 'play', turn: 1, blocks: [], round: 1 });
  });

  test('two lost rounds end the match, after the fall was shown', () => {
    const game = startGame(engine);
    game.play(0, { type: 'drop', ms: 0 }).play(0, { type: 'next' });
    game.play(1, { type: 'drop', ms: timeFor(game.state, 0) }).play(0, { type: 'drop', ms: 0 });
    expect(game.state.phase).toBe('finale');
    expect(game.result()).toBeNull();
    game.play(1, { type: 'end' });
    expect(game.result()).toEqual({ winner: 1, score: [0, 2] });
  });

  test('a finished tower counts for nobody', () => {
    const blocks = Array.from(
      { length: MAX_BLOCKS - 1 },
      (_, i): Block => ({
        x: 0,
        w: 2,
        seat: (i % 2) as Seat,
      }),
    );
    const base = startGame(engine, { options: { bestOf: '1' } }).state;
    const game = startGame<TowerState, TowerMove, TowerState>(engine, {
      state: { ...base, blocks },
    });
    game.play(0, { type: 'drop', ms: timeFor(game.state, 0) });
    expect(game.state).toMatchObject({ phase: 'finale', wins: [0, 0], last: { kind: 'full' } });
    game.play(0, { type: 'end' });
    expect(game.result()).toEqual({ winner: 'draw' });
  });

  test('refuses times that cannot be', () => {
    const game = startGame(engine);
    for (const ms of [-1, 0.5, 600_001, NaN, '5']) {
      expect(game.refuse(0, { type: 'drop', ms })).toBe('INVALID_MOVE');
    }
    expect(game.refuse(0, { type: 'next' })).toBe('INVALID_MOVE');
    expect(game.refuse(0, { type: 'end' })).toBe('INVALID_MOVE');
  });
});

test('the picture of a fall shows the joint that gave way', () => {
  const before = tower(0, 0.5, 0.95, 1.2, 1.2, 1.2, 1.2, 1.2);
  const block = { x: 1.9, w: 2, seat: 1 as const };
  const balance = weakest([...before, block])!;
  const drop = {
    ...{ number: 1, seat: 1 as const, time: 1, side: 1 as const, kind: 'toppled' as const },
    ...{ block, before, balance },
  };
  for (let time = 0; time <= lengthOf(drop); time += 0.05) {
    for (const piece of dropping(drop, time).blocks) {
      expect(Number.isFinite(piece.x + piece.y + piece.lean)).toBe(true);
      expect(piece.y).toBeGreaterThanOrEqual(0);
    }
  }
  const end = dropping(drop, lengthOf(drop));
  expect(end.joint!.strain).toBeGreaterThan(1);
  expect(end.joint!.y).toBeGreaterThan(end.rise);
  expect(end.joint!.y).toBeLessThan(end.rise + 5);
});

test('people with a steady hand build higher towers', () => {
  const height = (slip: number) => {
    const random = seededRandom(5);
    const heights: number[] = [];
    for (let seed = 1; seed <= 150; seed++) {
      const game = startGame(engine, { seed, options: { bestOf: '1' } });
      while (game.state.phase === 'play') {
        game.play(game.state.turn, balanced(game.state, random, slip));
      }
      heights.push(game.state.last!.before.length);
    }
    return heights.sort((a, b) => a - b)[75]!;
  };
  const [steady, normal, shaky] = [height(0.08), height(0.16), height(0.3)];
  expect(normal).toBeGreaterThanOrEqual(8);
  expect(normal).toBeLessThanOrEqual(24);
  expect(steady).toBeGreaterThan(normal);
  expect(shaky).toBeLessThan(normal);
  expect(shaky).toBeGreaterThanOrEqual(3);
});

test('random games end cleanly', () => {
  const summary = playRandomGames<TowerState, TowerMove, TowerState>(engine, {
    games: 60,
    move: ({ state, random }) =>
      state.phase === 'finale'
        ? { type: 'end' }
        : state.phase === 'roundOver'
          ? { type: 'next' }
          : balanced(state, random, 0.4),
  });
  expect(summary.results['0']).toBeGreaterThan(30);
  expect(summary.results['1']).toBeGreaterThan(30);
});
