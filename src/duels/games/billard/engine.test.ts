import { describe, expect, test } from 'vitest';

import type { Seat } from '../../types';
import { playRandomGames, startGame } from '../../testing';
import engine, { mustCall, onEight, type PoolMove, type PoolState, targets } from './engine';
import { lookAhead, strike } from './strike';
import { BALL_R, canPlace, freeSpot, HALF_D, HALF_W, type Point } from './table';

const ctx = { random: () => 0.5, now: 0 };
const ROOM = { x: 0, y: 5 };

/** A table with only these balls, not the break, seat 0 to play. */
function table(balls: Record<number, Point>, more: Partial<PoolState> = {}): PoolState {
  return {
    ...engine.setup({ call: 'off' }, 0, ctx),
    isBreak: false,
    hand: null,
    balls: Array.from({ length: 16 }, (_, n) => balls[n] ?? null),
    ...more,
  };
}

/** Plays a shot from the white ball towards a point and settles it. */
function shoot(state: PoolState, to: Point, power: number, extra: Partial<PoolMove> = {}) {
  const cue = state.balls[0]!;
  const length = Math.hypot(to.x - cue.x, to.y - cue.y);
  const game = startGame(engine, { state });
  game.play(state.turn, {
    type: 'shoot',
    dx: (to.x - cue.x) / length,
    dy: (to.y - cue.y) / length,
    power,
    ...extra,
  } as PoolMove);
  expect(game.view(0).phase).toBe('roll');
  game.play(state.turn, { type: 'settle', shot: game.view(0).shot!.id });
  return game.view(0);
}

/** Straight into the far left corner: target on the line, white ball behind it. */
const LINE = { x: -3.5, y: -7.5 };
const BEHIND = { x: -1.5, y: -5.5 };
const FAR = { x: 3, y: 6 };

describe('physics', () => {
  test('a hard break keeps every ball on the table or in a pocket', () => {
    const start = engine.setup({ call: 'off' }, 0, ctx);
    for (let i = 0; i < 40; i++) {
      const end = strike({ balls: start.balls, dx: (i - 20) / 200, dy: -1, power: 1 });
      expect(end.time).toBeLessThan(24);
      const left = end.balls.filter((ball) => ball !== null);
      expect(left.length + end.pots.length).toBe(16);
      for (const ball of left) {
        expect(Math.abs(ball.x)).toBeLessThan(HALF_W + 0.4);
        expect(Math.abs(ball.y)).toBeLessThan(HALF_D + 0.4);
      }
      left.forEach((a, n) =>
        left.slice(n + 1).forEach((b) => {
          expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(BALL_R * 2 - 0.03);
        }),
      );
    }
  });

  test('the replay ends exactly where the engine ends', () => {
    const { balls } = engine.setup({ call: 'off' }, 0, ctx);
    const shot = { balls, dx: 0.02, dy: -1, power: 0.9 };
    const replay = strike(shot, true);
    expect(replay.balls).toEqual(strike(shot).balls);
    const last = replay.frames[replay.frames.length - 1]!.bodies;
    replay.balls.forEach((ball, n) => {
      if (ball) expect({ x: last[n]!.x, y: last[n]!.y }).toEqual(ball);
      else expect(last[n]!.out).toBe(true);
    });
  });

  test('after a full hit the white ball rolls on a little', () => {
    const { balls } = strike({
      balls: table({ 0: { x: 0, y: 4 }, 3: { x: 0, y: 0 } }).balls,
      dx: 0,
      dy: -1,
      power: 0.35,
    });
    expect(balls[0]!.y).toBeLessThan(0.2);
    expect(balls[0]!.y).toBeGreaterThan(-6);
  });

  test('the aiming line finds the first ball and its way', () => {
    const { balls } = table({ 0: { x: 0, y: 4 }, 3: { x: 0, y: 0 }, 5: { x: 0, y: -4 } });
    const ahead = lookAhead(balls, 0, -1)!;
    expect(ahead.ball).toBe(3);
    expect(ahead.at.y).toBeCloseTo(BALL_R * 2);
    expect(ahead.push!.x).toBe(0);
    expect(ahead.push!.y).toBeCloseTo(-1);
    expect(lookAhead(balls, 1, 0)).toMatchObject({ ball: null, push: null });
  });
});

describe('rules', () => {
  test('the first ball that falls decides the groups', () => {
    const next = shoot(table({ 0: BEHIND, 11: LINE, 2: FAR, 8: { x: 3, y: 0 } }), LINE, 0.3);
    expect(next.solids).toBe(1);
    expect(next.turn).toBe(0);
    expect(next.news).toMatchObject({ what: 'groups', group: 'stripe', seat: 0 });
    expect(targets(next, 1)).toEqual([2]);
  });

  test('without a ball the turn changes and the table stays open', () => {
    const next = shoot(
      table({ 0: { x: 0, y: 3 }, 2: { x: 0, y: 0 }, 8: FAR }),
      { x: 0, y: 0 },
      0.2,
    );
    expect(next).toMatchObject({ solids: null, turn: 1, hand: null });
  });

  test('potting only the ball of the other person ends the turn', () => {
    const state = table({ 0: BEHIND, 1: { x: -2.7, y: -6.7 }, 11: LINE, 8: FAR }, { solids: 0 });
    const next = shoot(state, LINE, 0.55);
    expect(next.balls[11]).toBeNull();
    if (next.balls[1]) expect(next.turn).toBe(1);
  });

  test('a scratch is a foul: ball in hand for the other person', () => {
    const next = shoot(
      table({ 0: BEHIND, 2: { x: 0, y: 5 }, 8: FAR }),
      { x: -HALF_W - 0.2, y: -HALF_D - 0.2 },
      0.5,
    );
    expect(next).toMatchObject({ turn: 1, hand: 'table', news: { what: 'scratch' } });
    expect(next.balls[0]).not.toBeNull();
    expect(canPlace(next.balls, next.balls[0]!, 'table')).toBe(true);
  });

  test('missing everything, the wrong ball and the eight first are fouls', () => {
    const none = table({ 0: ROOM, 2: { x: -3, y: -3 }, 8: FAR });
    expect(shoot(none, { x: 1, y: 5 }, 0.05).news?.what).toBe('nothing');
    const wrong = table({ 0: ROOM, 11: { x: 0, y: 2 }, 2: FAR, 8: { x: -3, y: 0 } }, { solids: 0 });
    expect(shoot(wrong, { x: 0, y: 2 }, 0.2).news?.what).toBe('wrong');
    const eight = table({ 0: ROOM, 8: { x: 0, y: 2 }, 2: FAR });
    expect(shoot(eight, { x: 0, y: 2 }, 0.2)).toMatchObject({
      news: { what: 'eightFirst' },
      hand: 'table',
      turn: 1,
    });
  });

  test('a foul does not decide the groups, balls stay down', () => {
    // The white ball follows the target into the pocket
    const state = table({ 0: BEHIND, 2: LINE, 12: FAR, 8: { x: 3, y: 0 } });
    const next = shoot(state, LINE, 1);
    if (next.news?.what === 'scratch') {
      expect(next.solids).toBeNull();
      expect(next.balls[2]).toBeNull();
    }
  });

  test('the eight at the end wins, too early it loses', () => {
    const last = table({ 0: BEHIND, 8: LINE, 12: FAR }, { solids: 0 });
    expect(onEight(last, 0)).toBe(true);
    expect(shoot(last, LINE, 0.3).end).toEqual({ winner: 0, why: 'eight' });
    const early = table({ 0: BEHIND, 8: LINE, 3: FAR, 12: { x: 3, y: 0 } }, { solids: 0 });
    expect(shoot(early, LINE, 0.3).end).toEqual({ winner: 1, why: 'early' });
  });

  test('called pockets: the eight has to fall where it was called', () => {
    const last = table({ 0: BEHIND, 8: LINE, 12: FAR }, { solids: 0, call: 'eight' });
    expect(mustCall(last, 0)).toBe(true);
    const game = startGame(engine, { state: last });
    expect(game.refuse(0, { type: 'shoot', dx: -0.7, dy: -0.7, power: 0.3 })).toBe('choosePocket');
    expect(shoot(last, LINE, 0.3, { pocket: 0 }).end?.winner).toBe(0);
    expect(shoot(last, LINE, 0.3, { pocket: 3 }).end).toEqual({ winner: 1, why: 'eightPocket' });
  });

  test('calling every shot: a ball in another pocket ends the turn', () => {
    const state = table(
      { 0: BEHIND, 2: LINE, 8: FAR, 12: { x: 3, y: 0 } },
      { solids: 0, call: 'all' },
    );
    expect(shoot(state, LINE, 0.3, { pocket: 0 })).toMatchObject({
      turn: 0,
      news: { what: 'again' },
    });
    expect(shoot(state, LINE, 0.3, { pocket: 5 })).toMatchObject({
      turn: 1,
      hand: null,
      news: { what: 'wrongPocket' },
    });
  });

  test('the eight on the break comes back to the table', () => {
    const state = table(
      { 0: BEHIND, 8: LINE, 2: FAR, 12: { x: 3, y: 0 } },
      { isBreak: true, hand: 'kitchen' },
    );
    const next = shoot(state, LINE, 0.3);
    expect(next).toMatchObject({ phase: 'aim', turn: 0, end: null, news: { what: 'eightBack' } });
    expect(next.balls[8]).not.toBeNull();
  });

  test('an opening shot that touches nothing leaves the break to the other person', () => {
    const start = table(
      { 0: BEHIND, 8: LINE, 2: FAR, 12: { x: 3, y: 0 } },
      { isBreak: true, hand: 'kitchen' },
    );
    const missed = shoot(start, { x: BEHIND.x, y: 5 }, 0.05);
    expect(missed).toMatchObject({ turn: 1, isBreak: true, hand: 'table' });
    const next = shoot({ ...missed, balls: start.balls }, LINE, 0.3);
    expect(next).toMatchObject({ phase: 'aim', isBreak: false, news: { what: 'eightBack' } });
  });

  test('the white ball may only be moved in hand and only to a free spot', () => {
    const shot = { type: 'shoot', dx: 0, dy: -1, power: 0.2 } as const;
    const blocked = startGame(engine, { state: table({ 0: ROOM, 2: { x: 0, y: 0 }, 8: FAR }) });
    expect(blocked.refuse(0, { ...shot, cue: { x: 1, y: 1 } })).toBe('notInHand');
    const hand = startGame(engine, {
      state: table({ 0: ROOM, 2: { x: 0, y: 0 }, 8: FAR }, { hand: 'table' }),
    });
    expect(hand.refuse(0, { ...shot, cue: { x: 0.1, y: 0.1 } })).toBe('noRoom');
    hand.play(0, { ...shot, cue: { x: 0, y: 3 } });
    expect(hand.view(0).shot!.first).toBe(2);
    const opening = startGame(engine);
    expect(opening.refuse(0, { ...shot, cue: { x: 0, y: 0 } })).toBe('noRoom');
  });

  test('when fouls have cleared the table only the eight is left for both', () => {
    const state = table({ 0: BEHIND, 8: LINE });
    expect(targets(state, 0)).toEqual([8]);
    expect(shoot(state, LINE, 0.3).end).toEqual({ winner: 0, why: 'eight' });
  });

  test('whole random games end', () => {
    const summary = playRandomGames(engine, {
      games: 10,
      move: ({ state, seat, random }) => {
        if (state.phase === 'roll') return { type: 'settle', shot: state.shot!.id };
        const cue = state.hand
          ? freeSpot(
              state.balls,
              { x: (random() - 0.5) * 9, y: state.hand === 'kitchen' ? 6 : (random() - 0.5) * 16 },
              state.hand,
            )
          : undefined;
        const from = cue ?? state.balls[0]!;
        const options = targets(state, seat as Seat);
        const goal = state.balls[options[Math.floor(random() * options.length)]!]!;
        const x = goal.x - from.x + (random() - 0.5) * 0.5;
        const y = goal.y - from.y + (random() - 0.5) * 0.5;
        const length = Math.hypot(x, y);
        return {
          type: 'shoot',
          dx: x / length,
          dy: y / length,
          power: 0.2 + random() * 0.8,
          ...(cue ? { cue } : {}),
          ...(mustCall(state, seat) ? { pocket: Math.floor(random() * 6) } : {}),
        };
      },
    });
    expect(summary.games).toBe(30);
  }, 120_000);
});
