import { describe, expect, test } from 'vitest';

import { pick } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import engine, { canRemove, type IsolaState, stepsOf } from './engine';

const move = (cell: number) => ({ type: 'move' as const, cell });
const remove = (cell: number) => ({ type: 'remove' as const, cell });

/** Classic board where only these stones are left. */
function position(figures: [number, number], free: readonly number[]): IsolaState {
  const start = startGame(engine).state;
  const left = new Set([...figures, ...free]);
  return { ...start, figures, stones: start.stones.map((_, cell) => left.has(cell)) };
}

describe('the start', () => {
  test('the figures stand in the middle of the short sides', () => {
    expect(startGame(engine).state).toMatchObject({ cols: 6, rows: 8, figures: [44, 3] });
    const small = startGame(engine, { options: { board: 'small' } }).state;
    expect(small).toMatchObject({ cols: 5, rows: 7, figures: [32, 2] });
  });

  test('five steps from the edge, without wrapping around', () => {
    const { state } = startGame(engine);
    expect(stepsOf(state, 0).sort((a, b) => a - b)).toEqual([37, 38, 39, 43, 45]);
    expect(stepsOf({ ...state, figures: [24, 3] }, 0).sort((a, b) => a - b)).toEqual([
      18, 19, 25, 30, 31,
    ]);
  });
});

test('a turn is a step and then a stone', () => {
  const game = startGame(engine);
  expect(game.refuse(0, remove(10))).toBe('moveFirst');
  expect(game.refuse(0, move(32))).toBe('tooFar');
  expect(game.refuse(0, move(44))).toBe('tooFar');
  game.play(0, move(38));
  expect(game.active()).toEqual([0]);
  expect(game.refuse(0, move(32))).toBe('removeFirst');
  expect(game.refuse(0, remove(38))).toBe('occupied');
  expect(game.refuse(0, remove(3))).toBe('occupied');
  expect(game.refuse(0, remove(48))).toBe('INVALID_MOVE');
  game.play(0, remove(44));
  expect(game.active()).toEqual([1]);
  game.play(1, move(9));
  expect(game.refuse(1, remove(44))).toBe('gone');
  game.play(1, remove(37));
  expect(game.refuse(0, move(37))).toBe('tooFar');
});

test('nobody steps onto the other figure', () => {
  expect(stepsOf(position([14, 15], [20]), 0)).toEqual([20]);
});

describe('the end', () => {
  test('whoever cannot move loses', () => {
    const game = startGame(engine, { state: position([44, 3], [43, 42, 4]) });
    game.play(0, move(43)).play(0, remove(4));
    expect(game.result()).toEqual({ winner: 0 });
    expect(game.active()).toEqual([]);
  });

  test('if both are stuck the person who just moved wins', () => {
    const game = startGame(engine, { state: position([44, 3], [43]) });
    game.play(0, move(43)).play(0, remove(44));
    expect(stepsOf(game.state, 0)).toEqual([]);
    expect(game.result()).toEqual({ winner: 0 });
  });
});

test('random games always have a winner', () => {
  const summary = playRandomGames(engine, {
    games: 150,
    move: ({ view, seat, random }) =>
      view.step === 'move'
        ? move(pick(random, stepsOf(view, seat)))
        : remove(
            pick(
              random,
              view.stones.flatMap((_, cell) => (canRemove(view, cell) ? [cell] : [])),
            ),
          ),
  });
  expect(Object.keys(summary.results).sort()).toEqual(['0', '1']);
  expect(summary.longest).toBeLessThanOrEqual(92);
});
