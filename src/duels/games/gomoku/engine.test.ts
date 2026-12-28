import { describe, expect, test } from 'vitest';

import { randomInt } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import type { Seat } from '../../types';
import engine, { winningLine, type GomokuState } from './engine';

const at = (row: number, col: number, size = 15) => row * size + col;

/** Seat 0 plays `mine`, seat 1 answers on the bottom row with gaps. */
function play(mine: readonly number[], size: '13' | '15' = '15') {
  const game = startGame(engine, { options: { size } });
  mine.forEach((cell, index) => {
    game.play(0, { type: 'place', cell });
    const n = Number(size);
    if (!game.result()) game.play(1, { type: 'place', cell: at(n - 1, index * 2, n) });
  });
  return game;
}

describe('five in a row', () => {
  test.each([
    ['across', [0, 1, 2, 3, 4].map((i) => at(3, 10 + i))],
    ['upright', [0, 1, 2, 3, 4].map((i) => at(i, 0))],
    ['falling', [0, 1, 2, 3, 4].map((i) => at(2 + i, 4 + i))],
    ['rising', [0, 1, 2, 3, 4].map((i) => at(6 - i, 4 + i))],
  ])('%s', (_name, cells) => {
    const game = play(cells);
    expect(game.result()).toEqual({ winner: 0 });
    expect(game.state.line).toEqual([...cells].sort((a, b) => a - b));
    expect(game.refuse(1, { type: 'place', cell: at(9, 9) })).toBe('GAME_OVER');
  });

  test('four is not enough and rows do not wrap around the edge', () => {
    expect(play([0, 1, 2, 3].map((i) => at(3, i))).result()).toBeNull();
    expect(play([at(3, 13), at(3, 14), at(4, 0), at(4, 1), at(4, 2)]).result()).toBeNull();
  });

  test('six in a row win too and are all marked', () => {
    const cells = [0, 1, 2, 4, 5, 3].map((i) => at(3, i));
    expect(play(cells).state.line).toHaveLength(6);
  });

  test('one stone can finish two rows', () => {
    const cells: GomokuState['cells'] = Array.from({ length: 225 }, () => null);
    for (let i = 0; i < 5; i++) cells[at(5, i)] = cells[at(5 + i, 2)] = 1;
    expect(winningLine(cells, 15, at(5, 2))).toHaveLength(9);
  });
});

test('a full board is a draw', () => {
  const size = 13;
  const cells = Array.from({ length: size * size }, (_, cell): Seat | null => {
    const row = Math.floor(cell / size);
    return ((Math.floor(row / 2) + (cell % size)) % 2) as Seat;
  });
  cells[0] = null;
  const start = startGame(engine, { options: { size: '13' } }).state;
  const game = startGame(engine, { state: { ...start, cells } });
  game.play(0, { type: 'place', cell: 0 });
  expect(game.result()).toEqual({ winner: 'draw' });
});

test('refuses wrong moves', () => {
  const game = startGame(engine, { options: { size: '13' } }).play(0, { type: 'place', cell: 5 });
  expect(game.refuse(1, { type: 'place', cell: 5 })).toBe('occupied');
  expect(game.refuse(1, { type: 'place', cell: 13 * 13 })).toBe('INVALID_MOVE');
  expect(game.refuse(1, { type: 'place', cell: -1 })).toBe('INVALID_MOVE');
  expect(game.refuse(1, { type: 'place', cell: 1.5 })).toBe('INVALID_MOVE');
  expect(game.refuse(0, { type: 'place', cell: 6 })).toBe('NOT_YOUR_TURN');
});

test('random games end cleanly', () => {
  const summary = playRandomGames(engine, {
    games: 40,
    move: ({ view, random }) => ({ type: 'place', cell: randomInt(random, view.cells.length) }),
  });
  expect(summary.results['0']).toBeGreaterThan(10);
  expect(summary.results['1']).toBeGreaterThan(10);
});
