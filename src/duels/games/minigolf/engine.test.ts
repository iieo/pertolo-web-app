import { describe, expect, test } from 'vitest';

import { seededRandom } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import { BALL_R, gateX, HOLES, inRect, LANE_D, LANE_W, type Point } from './course';
import engine, { type GolfMove, MAX_STROKES } from './engine';
import { putt } from './putt';

const DIRECTIONS = Array.from({ length: 96 }, (_, i) => {
  const angle = (i / 96) * Math.PI * 2;
  return { dx: Math.cos(angle), dy: Math.sin(angle) };
});
const POWERS = [0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.7, 0.82, 1];

/** Fewest strokes a search finds, with a coarse grid of shots like people aim. */
function solve(hole: (typeof HOLES)[number], limit: number): number | null {
  let open: { ball: Point; clock: number }[] = [{ ball: hole.tee, clock: 0 }];
  for (let stroke = 1; stroke <= limit; stroke++) {
    const next = new Map<string, { ball: Point; clock: number }>();
    for (const { ball, clock } of open) {
      for (const direction of DIRECTIONS) {
        for (const power of POWERS) {
          const end = putt(hole, { from: ball, clock, ...direction, power });
          if (end.outcome === 'cup') return stroke;
          if (end.outcome === 'water') continue;
          const key = `${Math.round(end.ball.x)},${Math.round(end.ball.y)}`;
          if (!next.has(key)) next.set(key, { ball: end.ball, clock: end.clock });
        }
      }
    }
    open = [...next.values()].sort(
      (a, b) => distance(a.ball, hole.cup) - distance(b.ball, hole.cup),
    );
    open = [...open.slice(0, 5), ...open.slice(5).filter((_, i) => i % 7 === 0)].slice(0, 14);
  }
  return null;
}
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

describe.each(HOLES)('hole $key', (hole) => {
  test('can be done within par', () => {
    const strokes = solve(hole, hole.par);
    expect(strokes).not.toBeNull();
    expect(strokes!).toBeLessThanOrEqual(hole.par);
  }, 60_000);

  test('no shot leaves the lane, ends inside a block or runs for ever', () => {
    const random = seededRandom(11);
    let ball = hole.tee;
    let clock = 0;
    for (let i = 0; i < 250; i++) {
      const direction = DIRECTIONS[Math.floor(random() * DIRECTIONS.length)]!;
      const end = putt(hole, { from: ball, clock, ...direction, power: random() });
      expect(Math.abs(end.ball.x)).toBeLessThanOrEqual(LANE_W / 2 - BALL_R + 0.02);
      expect(Math.abs(end.ball.y)).toBeLessThanOrEqual(LANE_D / 2 - BALL_R + 0.02);
      for (const block of hole.blocks ?? []) expect(inRect(end.ball, block)).toBe(false);
      expect(end.time).toBeLessThan(15.9);
      if (end.outcome === 'rest') ({ ball, clock } = end);
      else {
        ball = hole.tee;
        clock = 0;
      }
    }
  });

  test('the replay ends exactly where the engine ends', () => {
    for (const direction of DIRECTIONS.filter((_, i) => i % 9 === 0)) {
      const shot = { from: hole.tee, clock: 1.3, ...direction, power: 0.8 };
      const replay = putt(hole, shot, true);
      const last = replay.frames[replay.frames.length - 1]!.bodies[0]!;
      expect({ x: last.x, y: last.y }).toEqual(putt(hole, shot).ball);
    }
  });
});

test('tee and cup lie free on every hole', () => {
  for (const hole of HOLES) {
    for (const spot of [hole.tee, hole.cup]) {
      for (const block of hole.blocks ?? []) {
        expect(inRect(spot, { ...block, w: block.w + 0.5, d: block.d + 0.5 })).toBe(false);
      }
      for (const water of hole.water ?? []) expect(inRect(spot, water)).toBe(false);
    }
  }
});

test('the gate slides to and fro and never leaves its way', () => {
  const gate = { y: 0, w: 2, d: 0.5, from: -1, to: 1, speed: 2 };
  expect(gateX(gate, 0)).toBe(-1);
  expect(gateX(gate, 0.5)).toBe(0);
  expect(gateX(gate, 1)).toBe(1);
  expect(gateX(gate, 1.5)).toBe(0);
  expect(gateX(gate, 2)).toBe(-1);
});

describe('rules', () => {
  const settleOf = (id: number): GolfMove => ({ type: 'settle', shot: id });

  test('a stroke counts, rolls and is settled before anything else happens', () => {
    const game = startGame(engine);
    const seat = game.active()[0]!;
    game.play(seat, { type: 'putt', dx: 0, dy: -1, power: 0.05 });
    expect(game.view(0)).toMatchObject({ phase: 'roll', strokes: 1, turn: seat });
    game.refuse(seat, { type: 'putt', dx: 0, dy: -1, power: 0.05 });
    game.refuse(seat, settleOf(2));
    game.play(seat, settleOf(1));
    expect(game.view(0)).toMatchObject({ phase: 'aim', strokes: 1, turn: seat });
    expect(game.view(0).ball.y).toBeLessThan(HOLES[0]!.tee.y);
  });

  test('without a direction there is no shot', () => {
    const game = startGame(engine);
    game.refuse(game.active()[0]!, { type: 'putt', dx: 0, dy: 0, power: 0.5 });
  });

  test('after six strokes the hole counts seven and the other person plays it', () => {
    const game = startGame(engine);
    const seat = game.active()[0]!;
    for (let i = 1; i <= MAX_STROKES; i++) {
      game.play(seat, { type: 'putt', dx: 1, dy: 0, power: 0 });
      game.play(seat, settleOf(i));
    }
    const view = game.view(0);
    expect(view.cards[seat]).toEqual([7]);
    expect(view.turn).not.toBe(seat);
    expect(view.at).toBe(0);
    expect(view.ball).toEqual(HOLES[0]!.tee);
    expect(view.strokes).toBe(0);
  });

  test('water costs an extra stroke and the ball goes back', () => {
    const state = engine.setup({ holes: '9' }, 0, { random: () => 0.5, now: 0 });
    const ctx = { random: () => 0.5, now: 0 };
    const pond = { ...state, at: 4, ball: { x: 1.6, y: 4 } };
    const rolled = engine.move(pond, 0, { type: 'putt', dx: 0, dy: -1, power: 0.4 }, ctx);
    if (!rolled.ok) throw new Error(rolled.error);
    expect(rolled.state.shot?.outcome).toBe('water');
    const settled = engine.move(rolled.state, 0, settleOf(1), ctx);
    if (!settled.ok) throw new Error(settled.error);
    expect(settled.state).toMatchObject({ strokes: 2, ball: { x: 1.6, y: 4 }, phase: 'aim' });
    expect(settled.state.news?.what).toBe('water');
  });

  test('whole random games end, fewer strokes win', () => {
    const summary = playRandomGames(engine, {
      games: 12,
      move: ({ state, random }) => {
        if (state.phase === 'roll') return settleOf(state.shot!.id);
        const direction = DIRECTIONS[Math.floor(random() * DIRECTIONS.length)]!;
        return { type: 'putt', ...direction, power: random() };
      },
    });
    expect(summary.games).toBe(24);
  }, 60_000);
});
