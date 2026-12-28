import { describe, expect, test } from 'vitest';

import { randomInt, seededRandom } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import engine, { compareCodes, MAX_TRIES, randomCode } from './engine';

const answer = (guess: number[], code: number[]) => {
  const { exact, partial } = compareCodes(guess, code);
  return [exact, partial];
};
const set = (...code: number[]) => ({ type: 'set', code }) as const;
const guess = (...code: number[]) => ({ type: 'guess', code }) as const;

describe('pegs', () => {
  test.each([
    [
      [0, 1, 2, 3],
      [0, 1, 2, 3],
      [4, 0],
    ],
    [
      [3, 2, 1, 0],
      [0, 1, 2, 3],
      [0, 4],
    ],
    [
      [4, 4, 5, 5],
      [0, 1, 2, 3],
      [0, 0],
    ],
    [
      [0, 0, 1, 1],
      [0, 1, 2, 3],
      [1, 1],
    ],
    [
      [0, 0, 1, 1],
      [1, 1, 0, 0],
      [0, 4],
    ],
    [
      [0, 0, 0, 1],
      [0, 0, 1, 1],
      [3, 0],
    ],
    [
      [1, 0, 0, 0],
      [0, 1, 1, 1],
      [0, 2],
    ],
    [
      [2, 2, 2, 2],
      [2, 1, 2, 1],
      [2, 0],
    ],
    [
      [0, 1, 1, 2, 3],
      [1, 1, 0, 2, 2],
      [2, 2],
    ],
  ])('%j against %j', (tried, code, expected) => {
    expect(answer(tried, code)).toEqual(expected);
  });

  test('does not depend on the direction and never exceeds the length', () => {
    const random = seededRandom(3);
    const rules = { length: 5, colors: 6, repeats: true };
    for (let i = 0; i < 500; i++) {
      const [a, b] = [randomCode(rules, random), randomCode(rules, random)];
      expect(answer(a, b)).toEqual(answer(b, a));
      const [exact = 0, partial = 0] = answer(a, b);
      expect(exact + partial).toBeLessThanOrEqual(5);
      // Four right and one in the wrong place is impossible.
      expect(exact === 4 && partial === 1).toBe(false);
    }
  });
});

test('codes must fit the settings', () => {
  const game = startGame(engine);
  expect(game.refuse(0, set(0, 0, 1, 2))).toBe('noRepeats');
  expect(game.refuse(0, set(0, 1, 2, 6))).toBe('INVALID_MOVE');
  expect(game.refuse(0, set(0, 1, 2, 3, 4))).toBe('INVALID_MOVE');
  expect(game.refuse(1, set(0, 1, 2, 3))).toBe('NOT_YOUR_TURN');
  game.play(0, set(0, 1, 2, 3));
  expect(game.view(1).code).toBeNull();
  expect(game.view(0).code).toEqual([0, 1, 2, 3]);
  expect(game.refuse(1, guess(1, 1, 2, 3))).toBe('noRepeats');
  const open = startGame(engine, { options: { repeats: 'yes', colors: '8', length: '5' } });
  open.play(0, set(7, 7, 7, 7, 7));
});

test('fewer tries win, roles swap without passing the phone', () => {
  const game = startGame(engine).play(0, set(0, 1, 2, 3));
  game.play(1, guess(3, 2, 1, 0));
  expect(game.refuse(1, guess(3, 2, 1, 0))).toBe('alreadyTried');
  game.play(1, guess(0, 1, 2, 3));
  expect(game.view(0)).toMatchObject({ phase: 'roundOver', code: [0, 1, 2, 3] });
  expect(game.active()).toEqual([1]);
  game
    .play(1, { type: 'next' })
    .play(1, set(5, 4, 3, 2))
    .play(0, guess(5, 4, 3, 2));
  expect(game.result()).toEqual({ winner: 0 });
});

test('an uncracked code counts as eleven tries, both failing is a draw', () => {
  const game = startGame(engine);
  const codes = Array.from(
    { length: MAX_TRIES },
    (_, i) =>
      [
        [0, 1, 2, 3],
        [0, 1, 3, 2],
        [0, 2, 1, 3],
        [0, 2, 3, 1],
        [0, 3, 1, 2],
        [0, 3, 2, 1],
        [1, 0, 2, 3],
        [1, 0, 3, 2],
        [1, 2, 0, 3],
        [1, 2, 3, 0],
      ][i]!,
  );
  game.play(0, set(5, 4, 3, 2));
  for (const code of codes) game.play(1, guess(...code));
  expect(game.view(1).finished).toMatchObject([{ solved: false, tries: 11 }]);
  game.play(1, { type: 'next' }).play(1, set(5, 4, 3, 2));
  for (const code of codes) game.play(0, guess(...code));
  expect(game.result()).toEqual({ winner: 'draw' });
});

test('random games end and hide the code', () => {
  const summary = playRandomGames(engine, {
    move: ({ state, random }) => {
      if (state.phase === 'roundOver') return { type: 'next' };
      if (state.phase === 'set') return { type: 'set', code: randomCode(state, random) };
      return {
        type: 'guess',
        code: randomInt(random, 8) === 0 ? state.code : randomCode(state, random),
      };
    },
    scramble: (state, seat, random) => {
      if (state.phase !== 'guess' || seat === state.setter) return null;
      return { ...state, code: randomCode(state, random) };
    },
  });
  expect(Object.keys(summary.results).sort()).toEqual(['0', '1', 'draw']);
});
