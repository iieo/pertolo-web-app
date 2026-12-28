import { describe, expect, test } from 'vitest';

import { pick } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import type { Seat } from '../../types';
import engine, { isAllowed, type BoardOwner, type UltimateState } from './engine';

const at = (board: number, square: number) => board * 9 + square;
const mark = (board: number, square: number) => ({
  type: 'mark' as const,
  cell: at(board, square),
});

/** A state built from [board, square, seat]. Boards are as given. */
function position(
  marks: readonly [number, number, Seat][],
  boards: BoardOwner[],
  next: number | null,
): UltimateState {
  const cells: (Seat | null)[] = Array.from({ length: 81 }, () => null);
  for (const [board, square, seat] of marks) cells[at(board, square)] = seat;
  return { cells, boards, next, turn: 0, last: null, line: [], winner: null };
}

const OPEN: BoardOwner[] = Array.from({ length: 9 }, () => null);

describe('which board comes next', () => {
  test('the first mark is free, the square picks the next board', () => {
    const game = startGame(engine);
    expect(game.state.next).toBeNull();
    game.play(0, mark(4, 2));
    expect(game.state.next).toBe(2);
    expect(game.refuse(1, mark(4, 0))).toBe('wrongBoard');
    game.play(1, mark(2, 2));
    expect(game.refuse(0, mark(2, 2))).toBe('occupied');
    expect(game.refuse(1, mark(2, 1))).toBe('NOT_YOUR_TURN');
  });

  test('a won target board means free choice, but not in that board', () => {
    const boards = [...OPEN];
    boards[3] = 1;
    const game = startGame(engine, { state: position([], boards, 0) });
    game.play(0, mark(0, 3));
    expect(game.state.next).toBeNull();
    expect(game.refuse(1, mark(3, 0))).toBe('boardDone');
    game.play(1, mark(7, 7));
    expect(game.state.next).toBe(7);
  });

  test('winning a board with a mark that points to itself frees the choice', () => {
    const state = position(
      [
        [4, 0, 0],
        [4, 8, 0],
      ],
      [...OPEN],
      4,
    );
    const game = startGame(engine, { state }).play(0, mark(4, 4));
    expect(game.state.boards[4]).toBe(0);
    expect(game.state.next).toBeNull();
  });

  test('a full board without a row counts for nobody and frees the choice', () => {
    const rows: Seat[] = [0, 1, 0, 0, 1, 1, 1, 0, 0];
    const marks = rows
      .map((seat, square): [number, number, Seat] => [5, square, seat])
      .filter(([, square]) => square !== 8);
    const game = startGame(engine, { state: position(marks, [...OPEN], 5) }).play(0, mark(5, 8));
    expect(game.state.boards[5]).toBe('draw');
    expect(game.state.next).toBe(8);
    game.play(1, mark(8, 5));
    expect(game.state.next).toBeNull();
  });
});

describe('the end', () => {
  const almost: [number, number, Seat][] = [
    [2, 0, 0],
    [2, 1, 0],
  ];

  test('three boards in a row win', () => {
    const boards = [...OPEN];
    boards[0] = boards[1] = 0;
    const game = startGame(engine, { state: position(almost, boards, 2) }).play(0, mark(2, 2));
    expect(game.result()).toEqual({ winner: 0 });
    expect(game.state.line).toEqual([0, 1, 2]);
  });

  test('all boards decided without a row is a draw', () => {
    const boards: BoardOwner[] = [0, 1, null, 0, 1, 1, 1, 0, 0];
    const game = startGame(engine, { state: position(almost, boards, 2) }).play(0, mark(2, 2));
    expect(game.state.boards[2]).toBe(0);
    expect(game.result()).toEqual({ winner: 'draw' });
  });

  test('drawn boards do not count for a row', () => {
    const boards = [...OPEN];
    boards[0] = 0;
    boards[1] = 'draw';
    const game = startGame(engine, { state: position(almost, boards, 2) }).play(0, mark(2, 2));
    expect(game.result()).toBeNull();
  });
});

test('refuses nonsense', () => {
  const game = startGame(engine);
  for (const cell of [-1, 81, 0.5, '3']) {
    expect(game.refuse(0, { type: 'mark', cell })).toBe('INVALID_MOVE');
  }
});

test('random games end cleanly', () => {
  const summary = playRandomGames(engine, {
    games: 300,
    move: ({ view, random }) => {
      const cells = view.cells.flatMap((_, cell) => (isAllowed(view, cell) ? [cell] : []));
      return { type: 'mark', cell: pick(random, cells) };
    },
  });
  expect(Object.keys(summary.results).sort()).toEqual(['0', '1', 'draw']);
  expect(summary.longest).toBeLessThanOrEqual(81);
});
