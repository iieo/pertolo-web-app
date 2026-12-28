import { expect, test } from 'vitest';

import { pick } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import type { Seat } from '../../types';
import engine, { counts, flips, legalPlaces, type ReversiState } from './engine';

/** Rows of `0`, `1` and `.`, seat 0 to move. */
function board(rows: readonly string[]) {
  const cells = rows
    .map((row) => row.padEnd(8, '.'))
    .concat(Array.from({ length: 8 - rows.length }, () => '........'))
    .join('')
    .split('')
    .map((c): Seat | null => (c === '.' ? null : c === '0' ? 0 : 1));
  const state: ReversiState = { ...startGame(engine).state, cells };
  return startGame(engine, { state });
}

const place = (at: number) => ({ type: 'place' as const, at });

test('start and first move', () => {
  const game = startGame(engine);
  expect(legalPlaces(game.state.cells, 0)).toEqual([19, 26, 37, 44]);
  game.play(0, place(19));
  expect(counts(game.state.cells)).toEqual([4, 1]);
  expect(game.state.last).toEqual({ seat: 0, at: 19, flipped: [27] });
  expect(game.refuse(1, place(0))).toBe('noFlip');
  expect(game.refuse(1, place(27))).toBe('occupied');
});

test('flips in several directions, but not across a gap or the edge', () => {
  const cells = board(['.110', '1...', '1...', '0...']).state.cells;
  expect(flips(cells, 0, 0).sort((a, b) => a - b)).toEqual([1, 2, 8, 16]);
  expect(flips(board(['.1.10']).state.cells, 0, 0)).toEqual([]);
  expect(flips(board(['......11', '0.......']).state.cells, 0, 5)).toEqual([]);
});

test('passes when the other person has no move', () => {
  const game = board(['.....110', '........', '.....110']).play(0, place(4));
  expect(game.state).toMatchObject({ turn: 0, passed: 1, over: false });
  expect(game.active()).toEqual([0]);
  game.play(0, place(20));
  expect(game.state).toMatchObject({ passed: null, over: true });
  expect(game.result()).toEqual({ winner: 0, score: [8, 0] });
});

test('nobody can move: most discs win, the same number is a draw', () => {
  const lost = board(['.10', '11111111', '........', '........']);
  const state = { ...lost.state, over: true };
  expect(engine.result(state)).toEqual({ winner: 1, score: [1, 9] });
  const even = { ...state, cells: state.cells.map((_, at): Seat => (at < 32 ? 0 : 1)) };
  expect(engine.result(even)).toEqual({ winner: 'draw', score: [32, 32] });
});

test('random games end cleanly, some with a pass', () => {
  let passes = 0;
  const summary = playRandomGames(engine, {
    games: 150,
    move: ({ view, seat, random }) => place(pick(random, legalPlaces(view.cells, seat))),
    check: (state) => {
      if (state.passed !== null) passes++;
      if (!state.over) expect(legalPlaces(state.cells, state.turn).length).toBeGreaterThan(0);
    },
  });
  expect(summary.longest).toBeLessThanOrEqual(60);
  expect(passes).toBeGreaterThan(0);
});
