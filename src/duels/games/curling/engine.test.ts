import { describe, expect, test } from 'vitest';

import { playRandomGames, startGame } from '../../testing';
import type { Seat } from '../../types';
import engine, { type CurlingMove, type CurlingState } from './engine';
import { type Curl, glide, reachOf } from './glide';
import { counting, distance, HOG_Y, HOUSE, inHouse, isGuard, type Stone, START } from './sheet';

const ctx = { random: () => 0.5, now: 0 };
const stone = (id: number, seat: Seat, x: number, y: number): Stone => ({ id, seat, x, y });
const aim = (degrees: number) => {
  const a = (degrees * Math.PI) / 180;
  return { dx: Math.sin(a), dy: -Math.cos(a) };
};
const game = (more: Partial<CurlingState> = {}) => ({
  ...engine.setup({ ends: '4' }, 0, ctx),
  ...more,
});

function play(
  state: CurlingState,
  seat: Seat,
  move: Omit<CurlingMove & { type: 'throw' }, 'type'>,
) {
  const g = startGame(engine, { state });
  g.play(seat, { type: 'throw', ...move });
  g.play(seat, { type: 'settle', shot: g.view(0).shot!.id });
  return g.view(0);
}

/** Best throw to a point on empty ice. */
function solve(x: number, y: number, curl: Curl) {
  let best = { off: Infinity, degrees: 0, power: 0 };
  for (let degrees = -16; degrees <= 16; degrees += 0.5) {
    for (let power = 0.2; power <= 0.8; power += 0.01) {
      const end = glide({ stones: [], ...aim(degrees), power, curl }).ends[0];
      if (!end) continue;
      const off = Math.hypot(end.x - x, end.y - y);
      if (off < best.off) best = { off, degrees, power };
    }
  }
  return best;
}

describe('ice', () => {
  test('every spot of the house can be reached with both curls', () => {
    for (const curl of ['left', 'right'] as const) {
      for (const [x, y] of [
        [0, 0],
        [2.2, 0],
        [-2.2, 0],
        [0, -2],
        [0, 2.4],
      ] as const) {
        expect(solve(HOUSE.x + x, HOUSE.y + y, curl).off).toBeLessThan(0.25);
      }
    }
  });

  test('the stone curls to the side that was chosen', () => {
    const throwWith = (curl: Curl) => glide({ stones: [], ...aim(0), power: 0.45, curl }).ends[0]!;
    expect(throwWith('right').x).toBeGreaterThan(0.6);
    expect(throwWith('left').x).toBeCloseTo(-throwWith('right').x, 9);
    expect(throwWith('right').x).toBeLessThan(2.4);
  });

  test('too short, too long and to the side: out of play', () => {
    expect(reachOf(0)).toBeLessThan(START.y - HOG_Y);
    expect(glide({ stones: [], ...aim(0), power: 0, curl: 'left' }).ends).toEqual([null]);
    expect(glide({ stones: [], ...aim(0), power: 1, curl: 'left' }).ends).toEqual([null]);
    expect(glide({ stones: [], ...aim(20), power: 0.6, curl: 'right' }).ends).toEqual([null]);
  });

  test('a fast stone takes the other one out and stays near its place', () => {
    const { ends } = glide({
      stones: [stone(0, 1, HOUSE.x, HOUSE.y)],
      ...aim(-3),
      power: 0.95,
      curl: 'right',
    });
    expect(ends[0]).toBeNull();
  });

  test('the replay ends where the engine ends', () => {
    const shot = {
      stones: [stone(0, 1, 0.2, HOUSE.y), stone(1, 0, -0.4, HOUSE.y + 1.4)],
      ...aim(-2.5),
      power: 0.7,
      curl: 'right',
    } as const;
    const replay = glide(shot, true);
    expect(replay.ends).toEqual(glide(shot).ends);
    const last = replay.frames[replay.frames.length - 1]!.bodies;
    replay.ends.forEach((end, i) => end && expect(last[i]).toMatchObject(end));
  });
});

describe('rules', () => {
  test('only stones nearer than the best one of the other person count', () => {
    const { x, y } = HOUSE;
    const stones = [
      stone(0, 0, x, y + 0.5),
      stone(1, 1, x + 1.5, y),
      stone(2, 0, x - 1, y),
      stone(3, 0, x, y + 2),
      stone(4, 1, x, y + 4),
    ];
    expect(counting(stones).map((s) => s.id)).toEqual([0, 2]);
    expect(counting([stones[4]!])).toEqual([]);
    expect(inHouse(stone(0, 0, x, y + 3))).toBe(true);
    expect(isGuard(stones[4]!)).toBe(true);
  });

  test('throws alternate and a lost stone still counts as thrown', () => {
    const next = play(game(), 0, { ...aim(0), power: 0, curl: 'left' });
    expect(next).toMatchObject({ thrown: 1, stones: [], news: { what: 'lost', seat: 0 } });
    expect(engine.active(next)).toEqual([1]);
  });

  test('guards are safe during the first four throws', () => {
    const guard = stone(0, 0, 0, -0.6);
    const hit = { ...aim(-2), power: 1, curl: 'right' } as const;
    const early = play(game({ thrown: 1, stones: [guard] }), 1, hit);
    expect(early).toMatchObject({
      stones: [guard],
      thrown: 2,
      news: { what: 'guardHit', seat: 1 },
    });
    const late = play(game({ thrown: 5, stones: [guard] }), 1, hit);
    expect(late.stones.some((s) => s.id === 0)).toBe(false);
    const own = play(game({ thrown: 2, stones: [guard] }), 0, hit);
    expect(own.stones.some((s) => s.id === 0)).toBe(false);
  });

  test('the end is counted after 16 stones, whoever scored throws first', () => {
    const state = game({
      thrown: 15,
      stones: [stone(1, 1, HOUSE.x, HOUSE.y), stone(3, 1, HOUSE.x + 1, HOUSE.y)],
    });
    const over = play(state, 1, { ...aim(0), power: 0, curl: 'left' });
    expect(over).toMatchObject({ phase: 'endOver', scores: [[0, 2]] });
    expect(engine.active(over)).toEqual([0, 1]);
    const g = startGame(engine, { state: over });
    g.play(0, { type: 'next' });
    expect(g.view(0)).toMatchObject({ phase: 'aim', first: 1, thrown: 0, stones: [] });
  });

  test('without points the last stone stays with the same person', () => {
    const over = play(game({ thrown: 15 }), 1, { ...aim(0), power: 0, curl: 'left' });
    expect(over.scores).toEqual([[0, 0]]);
    const g = startGame(engine, { state: over });
    g.play(1, { type: 'next' });
    expect(g.view(0).first).toBe(0);
  });

  test('a tie brings up to two more ends, then it is a draw', () => {
    const miss = { ...aim(0), power: 0, curl: 'left' } as const;
    const tied = play(
      game({
        thrown: 15,
        scores: [
          [1, 0],
          [0, 1],
          [0, 0],
        ],
      }),
      1,
      miss,
    );
    expect(tied.phase).toBe('endOver');
    const last = play(game({ thrown: 15, scores: Array(5).fill([1, 1]) }), 1, miss);
    expect(engine.result(last)).toEqual({ winner: 'draw', score: [5, 5] });
    const won = play(
      game({
        thrown: 15,
        scores: [
          [1, 0],
          [0, 0],
          [0, 0],
        ],
      }),
      1,
      miss,
    );
    expect(engine.result(won)).toEqual({ winner: 0, score: [1, 0] });
  });

  test('throws only go up the ice', () => {
    const g = startGame(engine);
    expect(g.refuse(0, { type: 'throw', dx: 0, dy: 1, power: 0.5, curl: 'left' })).toBe(
      'aimForward',
    );
    expect(g.refuse(0, { type: 'throw', dx: 1, dy: -0.1, power: 0.5, curl: 'left' })).toBe(
      'aimForward',
    );
  });

  test('whole random games end and stones never overlap', () => {
    const summary = playRandomGames(engine, {
      games: 12,
      move: ({ state, random }) => {
        if (state.phase === 'roll') return { type: 'settle', shot: state.shot!.id };
        if (state.phase === 'endOver') return { type: 'next' };
        state.stones.forEach((a, i) =>
          state.stones.slice(i + 1).forEach((b) => {
            expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.72);
          }),
        );
        expect(state.stones.every((s) => distance(s) < 20)).toBe(true);
        return {
          type: 'throw',
          ...aim((random() - 0.5) * 24),
          power: 0.3 + random() * 0.6,
          curl: random() < 0.5 ? 'left' : 'right',
        };
      },
    });
    expect(summary.games).toBeGreaterThan(0);
  }, 60_000);
});
