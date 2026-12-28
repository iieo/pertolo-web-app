import { describe, expect, test } from 'vitest';

import { randomInt } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import engine, { type EstimateMove, gainOf } from './engine';
import { formatNumber, parseNumber } from './number';
import { ESTIMATES } from './questions';

describe('questions', () => {
  test('at least 120 with whole numbers, both languages and no doubles', () => {
    expect(ESTIMATES.length).toBeGreaterThanOrEqual(120);
    for (const locale of ['de', 'en'] as const) {
      expect(new Set(ESTIMATES.map((q) => q[locale])).size).toBe(ESTIMATES.length);
    }
    for (const { de, en, value, unit } of ESTIMATES) {
      expect(Number.isInteger(value) && value > 0, de).toBe(true);
      for (const text of [de, en, unit?.de ?? 'x', unit?.en ?? 'x']) {
        expect(text).not.toMatch(/[\u2013\u2014]| - |"/);
      }
      expect(Math.max(de.length, en.length), de).toBeLessThanOrEqual(135);
    }
  });

  test('sums can be computed again', () => {
    const value = (start: string) => ESTIMATES.find((q) => q.en.startsWith(start))?.value;
    expect(value('How many seconds are in a day')).toBe(24 * 60 * 60);
    expect(value('How many minutes are in a week')).toBe(7 * 24 * 60);
    expect(value('What do all whole numbers')).toBe((100 * 101) / 2);
    expect(value('What do all numbers on a roulette')).toBe((36 * 37) / 2);
    expect(value('How many days are there from 1 January')).toBe(365 - 30 - 31);
    expect(value('In how many different orders')).toBe(6 * 5 * 4 * 3 * 2);
  });
});

describe('numbers', () => {
  test.each([
    ['1.250', 'de', 1250],
    ['1.250.000', 'de', 1_250_000],
    ['3,5', 'de', 3.5],
    ['3.5', 'de', 3.5],
    ['1.250,5', 'de', 1250.5],
    ['12 756', 'de', 12756],
    ['1,250', 'en', 1250],
    ['3.5', 'en', 3.5],
    ['1,250.75', 'en', 1250.75],
    ['3,5', 'en', 3.5],
    ['12’756', 'en', 12756],
    ['0', 'en', 0],
    ['', 'de', null],
    ['.', 'de', null],
    ['1.2.3', 'de', null],
    ['1,2,3', 'de', null],
    ['9999999999999', 'de', null],
  ] as const)('%s in %s', (text, locale, value) => {
    expect(parseNumber(text, locale)).toBe(value);
  });

  test('what is shown can be read again', () => {
    for (const locale of ['de', 'en'] as const) {
      for (const value of [0, 7, 999, 1000, 12756, 1_234_567, 0.5]) {
        expect(parseNumber(formatNumber(value, locale), locale)).toBe(value);
      }
    }
    expect(formatNumber(1912, 'de', true)).toBe('1912');
  });
});

test('the closer guess gets a point, an exact one two, a tie gives both the same', () => {
  expect(gainOf(100, [90, 111])).toEqual([1, 0]);
  expect(gainOf(100, [100, 101])).toEqual([2, 0]);
  expect(gainOf(100, [90, 110])).toEqual([1, 1]);
  expect(gainOf(100, [100, 100])).toEqual([2, 2]);
  expect(gainOf(32, [31.8, 32.2])).toEqual([1, 1]);
  expect(gainOf(32, [32, 32.01])).toEqual([2, 0]);
});

describe('a question', () => {
  test('both guess unseen, then both see the answer', () => {
    const game = startGame(engine, { options: { rounds: '5' } });
    const { value } = ESTIMATES[game.state.id]!;
    game.play(1, { type: 'guess', round: 0, id: game.state.id, value: value + 1 });
    expect(game.active()).toEqual([0]);
    expect(game.view(0)).toMatchObject({ own: null, otherDone: true, canSwap: false, solved: [] });
    expect(JSON.stringify(game.view(0))).not.toContain('"value"');
    game.play(0, { type: 'guess', round: 0, id: game.state.id, value });
    expect(game.view(0).solved).toHaveLength(1);
    expect(game.view(0).score).toEqual([2, 0]);
    expect(game.view(0).scoreBefore).toEqual([0, 0]);
    game.play(1, { type: 'next', round: 0, avoid: [] });
    expect(game.view(0).phase).toBe('guess');
    const before = game.state;
    game.play(0, { type: 'next', round: 0, avoid: [] });
    expect(game.state).toEqual(before);
  });

  test('can be swapped until somebody has guessed', () => {
    const game = startGame(engine);
    const first = game.state.id;
    game.play(1, { type: 'swap', round: 0, id: game.state.id, avoid: [] });
    expect(game.state.id).not.toBe(first);
    expect(game.state.used).toHaveLength(2);
    game.play(0, { type: 'guess', round: 0, id: game.state.id, value: 5 });
    expect(game.refuse(1, { type: 'swap', round: 0, id: game.state.id, avoid: [] })).toBe('noSwap');
    expect(game.refuse(1, { type: 'guess', round: 1, id: game.state.id, value: 5 })).toBe(
      'INVALID_MOVE',
    );
    expect(game.refuse(1, { type: 'guess', round: 0, id: game.state.id, value: -1 })).toBe(
      'INVALID_MOVE',
    );
  });

  test('a guess or a swap for a question that was swapped meanwhile does not count', () => {
    const game = startGame(engine);
    const { id } = game.state;
    game.play(1, { type: 'swap', round: 0, id, avoid: [] });
    const fresh = game.state.id;
    expect(game.refuse(0, { type: 'guess', round: 0, id, value: 5 })).toBe('INVALID_MOVE');
    expect(game.refuse(0, { type: 'swap', round: 0, id, avoid: [] })).toBe('INVALID_MOVE');
    expect(game.state).toMatchObject({ id: fresh, guesses: [null, null] });
    game.play(0, { type: 'guess', round: 0, id: fresh, value: 5 });
    expect(game.state.guesses).toEqual([5, null]);
  });

  test('swapping always leaves enough questions', () => {
    const game = startGame(engine, { options: { rounds: '15' } });
    let swaps = 0;
    while (game.view(0).canSwap) {
      game.play(0, { type: 'swap', round: 0, id: game.state.id, avoid: [] });
      swaps++;
    }
    expect(game.refuse(0, { type: 'swap', round: 0, id: game.state.id, avoid: [] })).toBe('noSwap');
    expect(ESTIMATES.length - game.state.used.length).toBeGreaterThanOrEqual(14);
    expect(swaps).toBeGreaterThan(50);
  });
});

test('random games end, never repeat a question and never show the other guess', () => {
  const summary = playRandomGames(engine, {
    move: ({ state, view, random }): EstimateMove => {
      const { round, id } = state;
      if (view.phase === 'reveal') return { type: 'next', round, avoid: [randomInt(random, 120)] };
      if (random() < 0.1) return { type: 'swap', round, id, avoid: [] };
      return { type: 'guess', round, id, value: randomInt(random, 2000) };
    },
    scramble: (state, seat) => {
      const other = seat === 0 ? 1 : 0;
      if (state.phase !== 'guess' || state.guesses[other] === null) return null;
      const guesses: typeof state.guesses = [...state.guesses];
      guesses[other] = 123_456;
      return { ...state, guesses };
    },
    check: (state) => expect(new Set(state.used).size).toBe(state.used.length),
  });
  expect(summary.results['0']).toBeGreaterThan(0);
  expect(summary.results['1']).toBeGreaterThan(0);
});
