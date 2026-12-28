import { describe, expect, test } from 'vitest';

import { playRandomGames, startGame } from '../../testing';
import engine, { type BowlingState, frameOf, totalOf } from './engine';
import { ALL_PINS, PINS, START_Y } from './lane';
import { roll } from './roll';
import { freshPins, isDone, marks, points, running } from './score';

const ctx = { random: () => 0.5, now: 0 };
const base = (more: Partial<BowlingState> = {}): BowlingState => ({
  ...engine.setup({ frames: '10' }, 0, ctx),
  ...more,
});

/** Puts an outcome into the state and settles it, so that rules are tested apart from the pins. */
function knock(state: BowlingState, pins: number): BowlingState {
  const shot = {
    id: 1,
    seat: state.turn,
    standing: state.standing,
    x: 0,
    dx: 0,
    dy: -1,
    power: 0.5,
    spin: 0,
    down: state.standing.slice(0, pins),
    gutter: pins === 0,
  };
  const game = startGame(engine, { state: { ...state, shot, phase: 'roll' } });
  game.play(state.turn, { type: 'settle', shot: 1 });
  return game.view(0);
}

/** Aims in a straight line at one pin from a place on the other side. */
function spare(pin: number) {
  const { x, y } = PINS[pin]!;
  const from = Math.max(-1.6, Math.min(1.6, -x * 0.6));
  const length = Math.hypot(x - from, START_Y - y);
  return { x: from, dx: (x - from) / length, dy: (y - START_Y) / length };
}

describe('score', () => {
  test('known games', () => {
    const strikes = [...Array(9).fill([10]), [10, 10, 10]];
    expect(points(strikes, 10)).toBe(300);
    expect(running(strikes, 10)[8]).toBe(270);
    expect(points([...Array(9).fill([5, 5]), [5, 5, 5]], 10)).toBe(150);
    expect(points(Array(10).fill([9, 0]), 10)).toBe(90);
    expect(points(Array(10).fill([0, 0]), 10)).toBe(0);
    // Example with everything in it
    const game = [[10], [7, 3], [9, 0], [10], [0, 8], [8, 2], [0, 6], [10], [10], [10, 8, 1]];
    expect(running(game, 10)).toEqual([20, 39, 48, 66, 74, 84, 90, 120, 148, 167]);
    expect(points(game, 10)).toBe(167);
  });

  test('open bonuses are not written yet', () => {
    expect(running([[10]], 10)[0]).toBeNull();
    expect(running([[10], [3]], 10)[0]).toBeNull();
    expect(running([[10], [3, 4]], 10).slice(0, 3)).toEqual([17, 24, null]);
    expect(running([[6, 4], [3]], 10).slice(0, 2)).toEqual([13, null]);
    expect(points([[6, 4], [3]], 10)).toBe(16);
  });

  test('the last frame', () => {
    expect(isDone([10], true)).toBe(false);
    expect(isDone([10, 4], true)).toBe(false);
    expect(isDone([4, 6], true)).toBe(false);
    expect(isDone([4, 5], true)).toBe(true);
    expect(isDone([10, 4, 6], true)).toBe(true);
    expect(freshPins([10])).toBe(true);
    expect(freshPins([10, 4])).toBe(false);
    expect(freshPins([10, 10])).toBe(true);
    expect(freshPins([4, 6])).toBe(true);
  });

  test('signs on the sheet', () => {
    expect(marks([10])).toEqual(['X']);
    expect(marks([7, 3])).toEqual(['7', '/']);
    expect(marks([0, 10])).toEqual(['-', '/']);
    expect(marks([10, 10, 10])).toEqual(['X', 'X', 'X']);
    expect(marks([10, 0, 10])).toEqual(['X', '-', '/']);
    expect(marks([4, 6, 10])).toEqual(['4', '/', 'X']);
    expect(marks([10, 3, 5])).toEqual(['X', '3', '5']);
  });
});

describe('pins', () => {
  test('every single pin can be hit from the other side', () => {
    for (const pin of ALL_PINS) {
      expect(roll({ standing: [pin], ...spare(pin), power: 0.6, spin: 0 }).down).toEqual([pin]);
    }
  });

  test('a strike is possible and not certain', () => {
    let strikes = 0;
    let all = 0;
    for (let x = -1.2; x <= 1.2; x += 0.1) {
      for (let a = -0.07; a <= 0.07; a += 0.01) {
        all++;
        if (
          roll({ standing: ALL_PINS, x, dx: a, dy: -1, power: 0.7, spin: -0.4 }).down.length === 10
        )
          strikes++;
      }
    }
    expect(strikes / all).toBeGreaterThan(0.08);
    expect(strikes / all).toBeLessThan(0.5);
  });

  test('gutter ball', () => {
    const { down, gutter, time } = roll({
      standing: ALL_PINS,
      x: 1.6,
      dx: 0.15,
      dy: -1,
      power: 0.5,
      spin: 0,
    });
    expect(gutter).toBe(true);
    expect(down).toEqual([]);
    expect(time).toBeLessThan(4);
  });

  test('spin curves to its side, late', () => {
    const end = (spin: number) =>
      roll({ standing: [], x: 0, dx: 0, dy: -1, power: 0.3, spin }, true).frames.map(
        ({ bodies }) => bodies[0]!,
      );
    const right = end(1);
    expect(right.find((at) => at.y < 2)!.x).toBeCloseTo(0);
    expect(right.find((at) => at.y < -3.8)!.x).toBeGreaterThan(0.5);
    expect(end(-1).find((at) => at.y < -3.8)!.x).toBeLessThan(-0.5);
  });

  test('the replay ends with the same pins', () => {
    const shot = { standing: ALL_PINS, x: 0.4, dx: -0.02, dy: -1, power: 0.6, spin: -0.4 };
    const replay = roll(shot, true);
    expect(replay.down).toEqual(roll(shot).down);
    expect(replay.falls.map((fall) => fall.pin).sort((a, b) => a - b)).toEqual(replay.down);
  });
});

describe('rules', () => {
  test('two balls, then the other person', () => {
    let state = knock(base(), 4);
    expect(state).toMatchObject({ turn: 0, standing: [4, 5, 6, 7, 8, 9] });
    state = knock(state, 3);
    expect(state).toMatchObject({ turn: 1, standing: ALL_PINS, frames: [[[4, 3]], []] });
    state = knock(state, 10);
    expect(state).toMatchObject({ turn: 0, news: { what: 'strike', seat: 1 } });
    expect(frameOf(state, 0)).toBe(1);
  });

  test('a spare is only a spare with the second ball', () => {
    const state = knock(knock(base(), 0), 10);
    expect(state.news?.what).toBe('spare');
    expect(state.frames[0]).toEqual([[0, 10]]);
  });

  test('three balls in the last frame after a strike or spare', () => {
    const nine = Array(9).fill([1, 1]);
    let state = base({ frames: [[...nine], [...nine, [1, 1]]] });
    state = knock(state, 10);
    expect(state).toMatchObject({ turn: 0, standing: ALL_PINS, phase: 'aim' });
    state = knock(state, 6);
    expect(state.standing).toHaveLength(4);
    state = knock(state, 4);
    expect(state.phase).toBe('over');
    expect(totalOf(state, 0)).toBe(18 + 20);
    expect(engine.result(state)).toEqual({ winner: 0, score: [38, 20] });
  });

  test('the same points are a draw', () => {
    const nine = Array(9).fill([1, 1]);
    let state = base({ frames: [[...nine], [...nine, [1, 1]]] });
    state = knock(knock(state, 2), 0);
    expect(engine.result(state)).toEqual({ winner: 'draw', score: [20, 20] });
  });

  test('throws only go up the lane', () => {
    const game = startGame(engine);
    const move = { type: 'bowl', x: 0, dx: 0.7, dy: -0.7, power: 0.5, spin: 0 } as const;
    expect(game.refuse(0, move)).toBe('aimForward');
    expect(game.refuse(0, { ...move, dx: 0, dy: 1 })).toBe('aimForward');
  });

  test('whole random games end with a possible score', () => {
    const summary = playRandomGames(engine, {
      games: 15,
      move: ({ state, random }) => {
        if (state.phase === 'roll') return { type: 'settle', shot: state.shot!.id };
        return {
          type: 'bowl',
          x: (random() - 0.5) * 3,
          dx: (random() - 0.5) * 0.3,
          dy: -1,
          power: random(),
          spin: random() * 2 - 1,
        };
      },
      check: (state) => {
        for (const seat of [0, 1] as const) {
          expect(totalOf(state, seat)).toBeLessThanOrEqual(300);
          for (const frame of state.frames[seat].slice(0, state.length - 1)) {
            expect(frame.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(10);
          }
        }
      },
    });
    expect(summary.games).toBeGreaterThan(0);
  }, 60_000);
});
