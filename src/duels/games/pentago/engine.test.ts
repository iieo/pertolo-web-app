import { describe, expect, test } from 'vitest';

import { pick, randomInt } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import type { Seat } from '../../types';
import engine, { fivesOf, type PentagoState, turnQuarter, turnedCell } from './engine';

const place = (cell: number) => ({ type: 'place' as const, cell });
const turn = (quarter: number, clockwise = true) => ({ type: 'turn' as const, quarter, clockwise });

function position(zero: readonly number[], one: readonly number[]): PentagoState {
  const cells: (Seat | null)[] = Array.from({ length: 36 }, () => null);
  for (const cell of zero) cells[cell] = 0;
  for (const cell of one) cells[cell] = 1;
  return { ...startGame(engine).state, cells };
}

describe('turning', () => {
  test('clockwise moves the top left corner to the top right', () => {
    expect(turnedCell(0, { quarter: 0, clockwise: true })).toBe(2);
    expect(turnedCell(0, { quarter: 0, clockwise: false })).toBe(12);
    expect(turnedCell(21, { quarter: 3, clockwise: true })).toBe(23);
    expect(turnedCell(28, { quarter: 3, clockwise: true })).toBe(28);
    expect(turnedCell(0, { quarter: 3, clockwise: true })).toBe(0);
  });

  test.each([0, 1, 2, 3])('quarter %i: four turns or there and back change nothing', (quarter) => {
    const { cells } = position([0, 4, 13, 22, 35, 30], [1, 9, 18, 27]);
    const right = { quarter, clockwise: true };
    let round = cells;
    for (let i = 0; i < 4; i++) round = turnQuarter(round, right);
    expect(round).toEqual(cells);
    expect(turnQuarter(turnQuarter(cells, right), { quarter, clockwise: false })).toEqual(cells);
  });

  test('the mark of the last marble moves along', () => {
    const game = startGame(engine).play(0, place(0)).play(0, turn(0));
    expect(game.state).toMatchObject({ last: 2, turns: 1, turn: 1, step: 'place' });
    expect(game.state.cells[2]).toBe(0);
  });
});

test('a turn is a marble and then a twist', () => {
  const game = startGame(engine);
  expect(game.refuse(0, turn(0))).toBe('placeFirst');
  game.play(0, place(7));
  expect(game.active()).toEqual([0]);
  expect(game.refuse(0, place(8))).toBe('turnFirst');
  game.play(0, turn(3, false));
  expect(game.refuse(1, place(7))).toBe('occupied');
  expect(game.refuse(1, place(36))).toBe('INVALID_MOVE');
  expect(game.refuse(1, { type: 'turn', quarter: 4, clockwise: true })).toBe('INVALID_MOVE');
  expect(game.refuse(1, { type: 'turn', quarter: 1 })).toBe('INVALID_MOVE');
});

describe('the end', () => {
  test.each([
    ['across', [6, 7, 8, 9, 10]],
    ['upright', [11, 17, 23, 29, 35]],
    ['falling', [1, 8, 15, 22, 29]],
    ['rising', [5, 10, 15, 20, 25]],
  ])('%s', (_name, five) => {
    expect(fivesOf(position(five, []).cells, 0)).toEqual(five);
    expect(fivesOf(position(five.slice(1), []).cells, 0)).toEqual([]);
  });

  test('rows do not wrap around the edge', () => {
    expect(fivesOf(position([3, 4, 5, 6, 7], []).cells, 0)).toEqual([]);
  });

  test('five before the twist win at once', () => {
    const game = startGame(engine, { state: position([0, 1, 2, 3], []) }).play(0, place(4));
    expect(game.result()).toEqual({ winner: 0 });
  });

  test('five through the twist', () => {
    // 5 comes to 3 when the top right quarter turns to the left and 11 comes to 4.
    const game = startGame(engine, { state: position([0, 1, 2, 5], [30]) });
    game.play(0, place(11)).play(0, turn(1, false));
    expect(game.state.cells.slice(0, 5)).toEqual([0, 0, 0, 0, 0]);
    expect(game.result()).toEqual({ winner: 0 });
  });

  test('a twist that only helps the other person lets them win', () => {
    const game = startGame(engine, { state: position([30], [0, 1, 2, 5, 11]) });
    game.play(0, place(31)).play(0, turn(1, false));
    expect(game.result()).toEqual({ winner: 1 });
  });

  test('both at once is a draw', () => {
    const mine = [0, 1, 2, 5];
    const theirs = [6, 7, 8, 4, 10];
    const game = startGame(engine, { state: position(mine, theirs) });
    game.play(0, place(11)).play(0, turn(1, false));
    expect(game.result()).toEqual({ winner: 'draw' });
    expect(game.state.line).toHaveLength(10);
  });
});

test('random games end cleanly', () => {
  const summary = playRandomGames(engine, {
    games: 300,
    move: ({ view, random }) =>
      view.step === 'turn'
        ? turn(randomInt(random, 4), random() < 0.5)
        : place(
            pick(
              random,
              view.cells.flatMap((owner, cell) => (owner === null ? [cell] : [])),
            ),
          ),
  });
  expect(summary.longest).toBeLessThanOrEqual(72);
  expect(Object.keys(summary.results)).toEqual(expect.arrayContaining(['0', '1']));
});
