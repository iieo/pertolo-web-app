import { describe, expect, test } from 'vitest';

import { seededRandom } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import engine from './engine';
import {
  GOAL,
  HALF_D,
  HALF_W,
  MAX_PUCK,
  newRink,
  PADDLE_R,
  PUCK_R,
  puckFor,
  type RinkEvent,
  sideOf,
  STEP,
  stepRink,
} from './sim';

const gap = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

describe('table', () => {
  test('three minutes of wild paddles: everything stays inside, nothing overlaps for long', () => {
    const random = seededRandom(5);
    const rink = newRink(0);
    let goals = 0;
    let deepest = 0;
    let fastest = 0;
    for (let i = 0; i < 180 / STEP; i++) {
      // Fingers jump across the whole table, also into the other half and outside
      if (i % 9 === 0) {
        for (const paddle of rink.paddles) {
          if (random() < 0.4) paddle.to = { x: (random() - 0.5) * 9, y: (random() - 0.5) * 15 };
          else if (random() < 0.5) paddle.to = { x: rink.puck.x, y: rink.puck.y };
        }
      }
      let scored: RinkEvent | null = null;
      stepRink(rink, (event) => {
        if (event.type === 'goal') scored = event;
      });
      const { puck, paddles } = rink;
      expect(Number.isFinite(puck.x + puck.y + puck.vx + puck.vy)).toBe(true);
      expect(Math.abs(puck.x)).toBeLessThanOrEqual(HALF_W - PUCK_R + 1e-9);
      fastest = Math.max(fastest, Math.hypot(puck.vx, puck.vy));
      if (scored) {
        goals++;
        expect(Math.abs(puck.x)).toBeLessThan(GOAL);
        expect((scored as { by: number }).by).toBe(puck.y > 0 ? 1 : 0);
        rink.puck = puckFor(puck.y > 0 ? 0 : 1);
        continue;
      }
      expect(Math.abs(puck.y)).toBeLessThanOrEqual(HALF_D + 0.05);
      ([0, 1] as const).forEach((seat) => {
        const paddle = paddles[seat];
        expect(sideOf(seat) * paddle.y).toBeGreaterThanOrEqual(PADDLE_R - 1e-9);
        expect(Math.abs(paddle.x)).toBeLessThanOrEqual(HALF_W - PADDLE_R + 1e-9);
        deepest = Math.max(deepest, PUCK_R + PADDLE_R - gap(puck, paddle));
      });
    }
    expect(goals).toBeGreaterThan(8);
    expect(fastest).toBeLessThanOrEqual(MAX_PUCK + 1e-9);
    expect(deepest).toBeLessThan(0.3);
  }, 60_000);

  test('wherever the puck comes to rest, a paddle can get to it', () => {
    for (let x = -HALF_W + PUCK_R; x <= HALF_W - PUCK_R; x += 0.23) {
      for (let y = -HALF_D + PUCK_R; y <= HALF_D - PUCK_R; y += 0.23) {
        const rink = newRink(0);
        rink.paddles.forEach((paddle) => (paddle.x = -Math.sign(x || 1) * 2));
        Object.assign(rink.puck, { x, y, vx: 0, vy: 0 });
        for (let i = 0; i < 5; i++) stepRink(rink, () => {});
        const start = { ...rink.puck };
        for (const paddle of rink.paddles) paddle.to = { ...start };
        let moved = 0;
        for (let i = 0; i < 240; i++) {
          stepRink(rink, () => {});
          moved = Math.max(moved, gap(rink.puck, start));
        }
        expect(moved, `${x} ${y}`).toBeGreaterThan(0.05);
      }
    }
  });

  test('a paddle at full speed does not jump over the puck', () => {
    for (let x = -0.8; x <= 0.8; x += 0.1) {
      const rink = newRink(0);
      const [paddle] = rink.paddles;
      Object.assign(paddle, { x, y: HALF_D - PADDLE_R, to: { x, y: 0 } });
      Object.assign(rink.puck, { x: 0, y: 2, vx: 0, vy: 0 });
      for (let i = 0; i < 40; i++) stepRink(rink, () => {});
      expect(rink.puck.vy).toBeLessThan(-3);
    }
  });

  test('a shot straight into the goal counts for the other side of it', () => {
    const rink = newRink(0);
    Object.assign(rink.puck, { x: 0.3, y: 0, vx: 0, vy: -MAX_PUCK });
    rink.paddles[1].to = { x: 2.4, y: -2 };
    const goals: number[] = [];
    for (let i = 0; i < 240 && goals.length === 0; i++) {
      stepRink(rink, (event) => event.type === 'goal' && goals.push(event.by));
    }
    expect(goals).toEqual([0]);
  });
});

describe('rules', () => {
  test('counts goals, the other person gets the puck, seven win', () => {
    const game = startGame(engine);
    game.play(0, { type: 'goal', by: 0, nth: 1 });
    expect(game.view(0)).toMatchObject({ goals: [1, 0], serve: 1, last: 0 });
    game.refuse(0, { type: 'goal', by: 0, nth: 1 });
    for (let nth = 2; nth <= 7; nth++) game.play(1, { type: 'goal', by: 0, nth });
    expect(game.result()).toEqual({ winner: 0, score: [7, 0] });
    expect(game.active()).toEqual([]);
  });

  test('random games end', () => {
    playRandomGames(engine, {
      games: 10,
      move: ({ state, random }) => ({
        type: 'goal',
        by: random() < 0.5 ? 0 : 1,
        nth: state.goals[0] + state.goals[1] + 1,
      }),
    });
  });
});
