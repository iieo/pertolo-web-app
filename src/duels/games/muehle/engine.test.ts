import { describe, expect, test } from 'vitest';

import { pick } from '../../kit/random';
import { playRandomGames, startGame, type TestGame } from '../../testing';
import { otherSeat, type Seat } from '../../types';
import engine, {
  LINES,
  type MuehleMove,
  type MuehleState,
  NEIGHBOURS,
  POINTS,
  QUIET_LIMIT,
  takeable,
  targets,
} from './engine';

type Game = TestGame<MuehleState, MuehleMove, MuehleState>;

function place(game: Game, points: readonly number[], first: Seat = 0) {
  let seat = first;
  for (const to of points) {
    game.play(seat, { type: 'place', to });
    seat = otherSeat(seat);
  }
  return game;
}

/** A game in the moving phase with these stones. */
function board(
  own: readonly number[],
  theirs: readonly number[],
  extra: Partial<MuehleState> = {},
) {
  const state: MuehleState = structuredClone(startGame(engine).state);
  const hand: [number, number] = [0, 0];
  own.forEach((at) => (state.cells[at] = 0));
  theirs.forEach((at) => (state.cells[at] = 1));
  return startGame(engine, { state: { ...state, hand, ply: 18, ...extra } });
}

test('the board has 16 mills and 32 connections, every point is in two mills', () => {
  expect(LINES).toHaveLength(16);
  expect(NEIGHBOURS.flat()).toHaveLength(64);
  for (let at = 0; at < POINTS; at++) {
    expect(LINES.filter((line) => line.includes(at))).toHaveLength(2);
    for (const next of NEIGHBOURS[at]!) expect(NEIGHBOURS[next]).toContain(at);
  }
});

describe('mills', () => {
  test('a mill while placing takes a stone', () => {
    const game = place(startGame(engine), [0, 3, 1, 6, 2]);
    expect(game.state).toMatchObject({ taking: true, turn: 0, mill: [0, 1, 2] });
    expect(game.refuse(0, { type: 'place', to: 9 })).toBe('takeFirst');
    expect(game.refuse(0, { type: 'take', at: 0 })).toBe('notTheirStone');
    expect(game.refuse(0, { type: 'take', at: 9 })).toBe('notTheirStone');
    game.play(0, { type: 'take', at: 6 });
    expect(game.state).toMatchObject({ taking: false, turn: 1 });
    expect(game.state.cells[6]).toBeNull();
    expect(game.state.last?.taken).toBe(6);
  });

  test('two mills at once still take only one stone', () => {
    const game = board([1, 2, 9, 21, 10], [6, 7, 15, 17], { hand: [1, 0] });
    game.play(0, { type: 'place', to: 0 });
    expect(game.state.mill).toEqual([0, 1, 2, 9, 21]);
    game.play(0, { type: 'take', at: 6 });
    expect(game.state).toMatchObject({ taking: false, turn: 1 });
  });

  test('stones in mills are safe unless all of them are in mills', () => {
    const game = board([0, 1, 14], [3, 4, 5, 22]);
    expect(takeable(game.state.cells, 1)).toEqual([22]);
    game.play(0, { type: 'move', from: 14, to: 2 });
    expect(game.refuse(0, { type: 'take', at: 4 })).toBe('inMill');
    game.play(0, { type: 'take', at: 22 });

    const all = board([0, 1, 14, 10], [3, 4, 5, 7, 6, 8]);
    expect(takeable(all.state.cells, 1)).toEqual([3, 4, 5, 6, 7, 8]);
    all.play(0, { type: 'move', from: 14, to: 2 }).play(0, { type: 'take', at: 4 });
    expect(all.state.turn).toBe(1);
  });

  test('opening and closing the same mill counts again', () => {
    const game = board([0, 1, 14, 17], [3, 6, 15, 19, 13]);
    game.play(0, { type: 'move', from: 14, to: 2 }).play(0, { type: 'take', at: 3 });
    game.play(1, { type: 'move', from: 6, to: 7 });
    game.play(0, { type: 'move', from: 2, to: 14 });
    game.play(1, { type: 'move', from: 7, to: 6 });
    game.play(0, { type: 'move', from: 14, to: 2 });
    expect(game.state.taking).toBe(true);
  });
});

describe('moving', () => {
  test('nobody moves while they still have stones in hand', () => {
    const game = place(startGame(engine), [0, 23]);
    expect(game.refuse(0, { type: 'move', from: 0, to: 1 })).toBe('placeFirst');
    expect(game.refuse(0, { type: 'place', to: 23 })).toBe('occupied');
  });

  test('one step along a line, with three stones anywhere', () => {
    const game = board([0, 4, 10, 17], [20, 21, 8]);
    expect(targets(game.state, 0)).toEqual([1, 9]);
    expect(game.refuse(0, { type: 'move', from: 0, to: 2 })).toBe('tooFar');
    expect(game.refuse(0, { type: 'move', from: 20, to: 13 })).toBe('INVALID_MOVE');
    expect(game.refuse(0, { type: 'place', to: 1 })).toBe('INVALID_MOVE');
    game.play(0, { type: 'move', from: 0, to: 1 });
    expect(targets(game.state, 20)).toHaveLength(24 - 7);
    game.play(1, { type: 'move', from: 20, to: 0 });
  });
});

describe('the end', () => {
  test('two stones left lose', () => {
    const game = board([0, 1, 14, 16], [20, 21, 8]);
    game.play(0, { type: 'move', from: 14, to: 2 }).play(0, { type: 'take', at: 8 });
    expect(game.result()).toEqual({ winner: 0 });
    expect(game.state.reason).toBe('few');
    expect(game.active()).toEqual([]);
  });

  test('stones in hand count as well', () => {
    const game = board([0, 1], [20, 21], { hand: [1, 2] });
    game.play(0, { type: 'place', to: 2 }).play(0, { type: 'take', at: 20 });
    expect(game.result()).toBeNull();
  });

  test('no legal move loses', () => {
    const theirs = [0, 2, 9, 14, 21, 23];
    const open = board([1, 10, 5, 22, 16], theirs).play(0, { type: 'move', from: 16, to: 19 });
    expect(open.result()).toBeNull();
    const shut = board([1, 10, 5, 22], theirs).play(0, { type: 'move', from: 5, to: 13 });
    expect(shut.result()).toEqual({ winner: 0 });
    expect(shut.state.reason).toBe('blocked');
  });

  test('the same position for the third time is a draw', () => {
    const game = board([0, 4, 10, 17], [20, 21, 8, 6]);
    const round = () => {
      game.play(0, { type: 'move', from: 0, to: 1 }).play(1, { type: 'move', from: 20, to: 13 });
      game.play(0, { type: 'move', from: 1, to: 0 }).play(1, { type: 'move', from: 13, to: 20 });
    };
    round();
    round();
    expect(game.result()).toBeNull();
    game.play(0, { type: 'move', from: 0, to: 1 });
    expect(game.result()).toEqual({ winner: 'draw' });
    expect(game.state.reason).toBe('repetition');
  });

  test('a long time without a capture is a draw', () => {
    const game = board([0, 4, 10, 17], [20, 21, 8, 6], { quiet: QUIET_LIMIT - 2 });
    game.play(0, { type: 'move', from: 0, to: 1 });
    expect(game.result()).toBeNull();
    game.play(1, { type: 'move', from: 20, to: 13 });
    expect(game.state).toMatchObject({ winner: 'draw', reason: 'quiet' });
  });
});

test('random games end cleanly', () => {
  const reasons = new Set<string>();
  const summary = playRandomGames(engine, {
    games: 150,
    move: ({ view, seat, random }) => {
      if (view.taking)
        return { type: 'take', at: pick(random, takeable(view.cells, otherSeat(seat))) };
      const free = view.cells.flatMap((cell, at) => (cell === null ? [at] : []));
      if (view.hand[seat] > 0) return { type: 'place', to: pick(random, free) };
      const moves = view.cells.flatMap((cell, from) =>
        cell === seat ? targets(view, from).map((to) => ({ type: 'move' as const, from, to })) : [],
      );
      return pick(random, moves);
    },
    check: (state) => {
      if (state.reason) reasons.add(state.reason);
    },
  });
  expect(summary.games).toBe(150);
  expect(reasons).toContain('few');
});
