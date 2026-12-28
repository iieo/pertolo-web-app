import { describe, expect, test } from 'vitest';

import { randomInt } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import engine, { pathFrom } from './engine';

/** Own pits, own store, pits of the other person, their store: all in sowing order. */
function withBoard(own: number[], store: number, other: number[], otherStore: number, turn = 0) {
  const { state } = startGame(engine);
  const board = [...own, store, ...other, otherStore];
  return startGame(engine, { state: { ...state, board, turn: turn as 0 | 1 } });
}

const sow = (pit: number) => ({ type: 'sow', pit }) as const;

test('setup with the chosen number of stones', () => {
  const { state } = startGame(engine, { options: { stones: '6' }, starter: 1 });
  expect(state.board).toEqual([6, 6, 6, 6, 6, 6, 0, 6, 6, 6, 6, 6, 6, 0]);
  expect(state.turn).toBe(1);
});

test('sows one stone per pit and passes the turn', () => {
  const game = startGame(engine).play(0, sow(3));
  expect(game.state.board).toEqual([4, 4, 4, 0, 5, 5, 1, 5, 4, 4, 4, 4, 4, 0]);
  expect(game.active()).toEqual([1]);
  expect(game.refuse(0, sow(0))).toBe('NOT_YOUR_TURN');
});

test('the last stone in the own store brings another turn, for both', () => {
  const game = startGame(engine).play(0, sow(2));
  expect(game.active()).toEqual([0]);
  expect(game.state.last?.again).toBe(true);
  expect(game.refuse(0, sow(2))).toBe('emptyPit');
  expect(startGame(engine, { starter: 1 }).play(1, sow(2)).active()).toEqual([1]);
});

test('leaves out the store of the other person', () => {
  const own = [0, 0, 0, 0, 0, 9, 0, 1, 1, 1, 1, 1, 1, 5];
  expect(pathFrom(own, 5)).toEqual([6, 7, 8, 9, 10, 11, 12, 0, 1]);
  const game = withBoard([1, 1, 1, 1, 1, 1], 5, [1, 0, 0, 0, 0, 8], 0, 1).play(1, sow(5));
  expect(game.state.board).toEqual([2, 2, 2, 2, 2, 2, 5, 2, 0, 0, 0, 0, 0, 1]);
});

describe('capture', () => {
  test('last stone in an empty own pit takes the pit across', () => {
    const game = withBoard([1, 0, 0, 0, 0, 3], 2, [1, 1, 1, 1, 5, 1], 4).play(0, sow(0));
    expect(game.state.board).toEqual([0, 0, 0, 0, 0, 3, 8, 1, 1, 1, 1, 0, 1, 4]);
    expect(game.state.last?.captured).toEqual({ pits: [1, 11], count: 6 });
    expect(game.active()).toEqual([1]);
  });

  test('nothing happens when the pit across is empty', () => {
    const game = withBoard([1, 0, 0, 0, 0, 3], 2, [1, 1, 1, 1, 0, 1], 4).play(0, sow(0));
    expect(game.state.board.slice(0, 7)).toEqual([0, 1, 0, 0, 0, 3, 2]);
    expect(game.state.last?.captured).toBeNull();
  });

  test('not in a pit of the other person and not in a filled own pit', () => {
    const far = withBoard([1, 0, 0, 0, 0, 2], 0, [0, 1, 1, 1, 1, 1], 0).play(0, sow(5));
    expect(far.state.last?.captured).toBeNull();
    const own = withBoard([1, 2, 0, 0, 0, 2], 0, [1, 1, 1, 1, 1, 1], 0).play(0, sow(0));
    expect(own.state.last?.captured).toBeNull();
  });

  test('a full round ends in the pit it began in', () => {
    const game = withBoard([13, 0, 0, 0, 0, 1], 0, [1, 1, 1, 1, 1, 1], 0).play(0, sow(0));
    expect(game.state.last?.captured).toEqual({ pits: [0, 12], count: 3 });
  });
});

describe('the end', () => {
  test('an empty side ends the game and the rest goes to its owner', () => {
    const game = withBoard([0, 0, 0, 0, 0, 1], 20, [2, 3, 0, 0, 0, 1], 21).play(0, sow(5));
    expect(game.state.board).toEqual([0, 0, 0, 0, 0, 0, 21, 0, 0, 0, 0, 0, 0, 27]);
    expect(game.state.last?.swept).toEqual([0, 6]);
    expect(game.result()).toEqual({ winner: 1, score: [21, 27] });
    expect(game.active()).toEqual([]);
  });

  test('equal stores are a draw', () => {
    const game = withBoard([0, 0, 0, 0, 0, 1], 23, [4, 0, 0, 0, 0, 0], 20).play(0, sow(5));
    expect(game.result()).toEqual({ winner: 'draw', score: [24, 24] });
  });
});

test('random games end and never lose a stone', () => {
  const summary = playRandomGames(engine, {
    games: 80,
    move: ({ random }) => ({ type: 'sow', pit: randomInt(random, 6) }),
    check: ({ board }) => {
      expect([36, 48, 72]).toContain(board.reduce((a, b) => a + b, 0));
    },
  });
  expect(summary.games).toBe(240);
  expect(summary.largestState).toBeLessThan(1_000);
});
