import { describe, expect, test } from 'vitest';

import { randomInt } from '../../kit/random';
import { playRandomGames, startGame, type TestGame } from '../../testing';
import { otherSeat, type Seat } from '../../types';
import engine, { type FourMove, type FourState } from './engine';

type Game = TestGame<FourState, FourMove, FourState>;

/** Drops into these columns, taking turns from `first` on. */
function drop(game: Game, cols: readonly number[], first: Seat = 0) {
  let seat = first;
  for (const col of cols) {
    game.play(seat, { type: 'drop', col });
    seat = otherSeat(seat);
  }
  return game;
}

/** A full board without four in a row. */
const DRAW = [
  0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 2, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3, 2, 4, 5, 4, 5, 4, 5, 5, 4, 5,
  4, 5, 4, 6, 6, 6, 6, 6, 6,
];

describe('winning', () => {
  test.each([
    ['across', [0, 0, 1, 1, 2, 2, 3]],
    ['upright', [0, 1, 0, 1, 0, 1, 0]],
    ['rising', [0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]],
    ['falling', [6, 5, 5, 4, 4, 3, 4, 3, 3, 0, 3]],
  ])('%s', (_name, cols) => {
    const game = drop(startGame(engine), cols);
    expect(game.result()).toEqual({ winner: 0 });
    expect(game.active()).toEqual([]);
    expect(game.state.line).toHaveLength(4);
  });

  test('three is not enough and rows do not wrap around the edge', () => {
    expect(drop(startGame(engine), [4, 4, 5, 5, 6, 6]).result()).toBeNull();
    const game = drop(startGame(engine), [5, 0, 6, 0, 0, 1, 1]);
    expect(game.result()).toBeNull();
  });

  test('five in a row marks all five', () => {
    const game = drop(startGame(engine), [0, 0, 1, 1, 3, 3, 4, 4, 2]);
    expect(game.state.line).toEqual([0, 1, 2, 3, 4]);
  });
});

test('a full board is a draw', () => {
  const game = drop(startGame(engine), DRAW);
  expect(game.state.cells.every((cell) => cell !== null)).toBe(true);
  expect(game.result()).toEqual({ winner: 'draw' });
});

test('refuses wrong moves', () => {
  const game = startGame(engine);
  expect(game.refuse(1, { type: 'drop', col: 0 })).toBe('NOT_YOUR_TURN');
  expect(game.refuse(0, { type: 'drop', col: 7 })).toBe('INVALID_MOVE');
  expect(game.refuse(0, { type: 'drop', col: 1.5 })).toBe('INVALID_MOVE');
  expect(game.refuse(0, { type: 'next' })).toBe('INVALID_MOVE');
  drop(game, [0, 0, 0, 0, 0, 0]);
  expect(game.refuse(0, { type: 'drop', col: 0 })).toBe('columnFull');
});

describe('several rounds', () => {
  const WIN_FIRST = [0, 1, 0, 1, 0, 1, 0];

  test('the start alternates and two wins of three are enough', () => {
    const game = drop(startGame(engine, { options: { bestOf: '3' }, starter: 1 }), WIN_FIRST, 1);
    expect(game.state).toMatchObject({ phase: 'roundOver', wins: [0, 1], roundWinner: 1 });
    expect(game.active()).toEqual([0, 1]);
    expect(game.refuse(0, { type: 'drop', col: 0 })).toBe('INVALID_MOVE');
    game.play(0, { type: 'next' });
    expect(game.active()).toEqual([0]);
    drop(game, [0, 1, 0, 1, 0, 1, 6, 1], 0);
    expect(game.result()).toEqual({ winner: 1, score: [0, 2] });
  });

  test('a drawn round counts as played', () => {
    const game = drop(startGame(engine, { options: { bestOf: '3' } }), DRAW);
    expect(game.state).toMatchObject({ phase: 'roundOver', roundWinner: 'draw', wins: [0, 0] });
  });
});

test('random games end cleanly', () => {
  const summary = playRandomGames(engine, {
    games: 60,
    move: ({ view, random }) =>
      view.phase === 'roundOver' ? { type: 'next' } : { type: 'drop', col: randomInt(random, 7) },
  });
  expect(summary.games).toBe(180);
  expect(summary.results['0']).toBeGreaterThan(20);
  expect(summary.results['1']).toBeGreaterThan(20);
});
