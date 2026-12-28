import { describe, expect, test } from 'vitest';

import { pick, seededRandom, shuffled } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import type { Seat } from '../../types';
import engine, { canSwap, connection, neighbours } from './engine';

const at = (row: number, col: number, size = 7) => row * size + col;
const place = (cell: number) => ({ type: 'place' as const, cell });
const small = { options: { size: '7' } };

test('neighbours touch both ways, inner fields have six', () => {
  for (let cell = 0; cell < 49; cell++) {
    for (const next of neighbours(7, cell)) expect(neighbours(7, next)).toContain(cell);
  }
  expect(neighbours(7, at(3, 3))).toHaveLength(6);
  expect(neighbours(7, at(0, 0))).toHaveLength(2);
  expect(neighbours(7, at(0, 6))).toHaveLength(3);
});

describe('winning', () => {
  test('seat 0 connects the rows, also around corners', () => {
    const game = startGame(engine, small);
    const mine = [at(0, 3), at(1, 2), at(2, 2), at(3, 1), at(4, 1), at(5, 1), at(6, 0)];
    const other = [at(0, 6), at(1, 6), at(2, 6), at(3, 6), at(4, 6), at(5, 6)];
    mine.forEach((cell, i) => {
      game.play(0, place(cell));
      if (i < 6) game.play(1, place(other[i]!));
    });
    expect(game.result()).toEqual({ winner: 0 });
    expect(new Set(game.state.path)).toEqual(new Set(mine));
  });

  test('seat 1 connects the columns, the same line does nothing for seat 0', () => {
    const start = startGame(engine, small).state;
    const row = (seat: Seat) =>
      start.cells.map((_, cell) => (Math.floor(cell / 7) === 3 ? seat : null));
    expect(connection({ ...start, cells: row(1) }, 1)).toHaveLength(7);
    expect(connection({ ...start, cells: row(0) }, 0)).toEqual([]);
  });

  test('a full board always has exactly one winner', () => {
    const start = startGame(engine, small).state;
    const random = seededRandom(5);
    for (let i = 0; i < 300; i++) {
      const cells = shuffled(
        random,
        start.cells.map((_, cell): Seat => (cell % 2 ? 1 : 0)),
      );
      const board = { ...start, cells };
      expect(connection(board, 0).length > 0).toBe(connection(board, 1).length === 0);
    }
  });
});

describe('swapping', () => {
  test('takes over the stone and the sides, then the first person goes on', () => {
    const game = startGame(engine, small).play(0, place(at(3, 3)));
    expect(canSwap(game.state)).toBe(true);
    game.play(1, { type: 'swap' });
    expect(game.state.cells[at(3, 3)]).toBe(1);
    expect(game.state.rowsSeat).toBe(1);
    expect(game.active()).toEqual([0]);
    expect(game.refuse(0, { type: 'swap' })).toBe('noSwap');
    expect(game.refuse(0, place(at(3, 3)))).toBe('occupied');
    game.play(0, place(0));
    expect(game.refuse(1, { type: 'swap' })).toBe('noSwap');
  });

  test('only right after the first stone', () => {
    const game = startGame(engine, small);
    expect(game.refuse(0, { type: 'swap' })).toBe('noSwap');
    game.play(0, place(0)).play(1, place(1));
    expect(game.refuse(0, { type: 'swap' })).toBe('noSwap');
  });
});

test('refuses wrong moves', () => {
  const game = startGame(engine, small);
  expect(game.refuse(0, place(49))).toBe('INVALID_MOVE');
  expect(game.refuse(0, place(-1))).toBe('INVALID_MOVE');
  expect(game.refuse(1, place(0))).toBe('NOT_YOUR_TURN');
});

test('random games always have a winner', () => {
  const summary = playRandomGames(engine, {
    games: 40,
    move: ({ view, random }) => {
      if (canSwap(view) && random() < 0.5) return { type: 'swap' };
      const free = view.cells.flatMap((owner, cell) => (owner === null ? [cell] : []));
      return place(pick(random, free));
    },
  });
  expect(Object.keys(summary.results).sort()).toEqual(['0', '1']);
});
