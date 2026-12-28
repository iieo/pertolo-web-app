import { describe, expect, test } from 'vitest';

import { pick } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import { KEY_ROWS } from '../../kit/words/letters';
import engine, { MAX_HINT, readText } from './engine';
import { IDEAS } from './ideas';

const set = (text: string, hint = '') => ({ type: 'set', text, hint }) as const;
const guess = (letter: string) => ({ type: 'guess', letter }) as const;

describe('reading words', () => {
  test('folds and cleans', () => {
    expect(readText('  große   Straße ', 'de')).toEqual({ text: 'GROSSE STRASSE' });
    expect(readText('Café-Möwe', 'de')).toEqual({ text: 'CAFE-MÖWE' });
    expect(readText('It’s über', 'en')).toEqual({ text: "IT'S UBER" });
  });

  test('says what is wrong', () => {
    expect(readText('Apollo 13', 'de')).toEqual({ problem: 'badSigns' });
    expect(readText('ab', 'de')).toEqual({ problem: 'tooShort' });
    expect(readText('aaaa', 'de')).toEqual({ problem: 'tooShort' });
    expect(readText('Donaudampfschifffahrt', 'de')).toEqual({ problem: 'longWord' });
    expect(readText('eins zwei drei vier fünf', 'de')).toHaveProperty('text');
    expect(readText('eins zwei drei vier fünf sechs', 'de')).toEqual({ problem: 'tooLong' });
  });

  test('every idea fits', () => {
    for (const language of ['de', 'en'] as const) {
      expect(IDEAS[language].length).toBeGreaterThan(40);
      for (const idea of IDEAS[language]) {
        expect(readText(idea.text, language), idea.text).toHaveProperty('text');
        expect(idea.hint.length).toBeGreaterThan(0);
        expect(idea.hint.length).toBeLessThanOrEqual(MAX_HINT);
      }
    }
  });
});

describe('guessing', () => {
  test('letters open everywhere, signs are open from the start', () => {
    const game = startGame(engine).play(0, set('Käse-Tee am See', ' Tipp '));
    expect(game.active()).toEqual([1]);
    expect(game.view(1).text).toBeNull();
    expect(game.view(0).text).toBe('KÄSE-TEE AM SEE');
    expect(game.view(1).hint).toBe('Tipp');
    game.play(1, guess('E'));
    expect(
      game
        .view(1)
        .pattern.map((char) => char ?? '_')
        .join(''),
    ).toBe('___E-_EE __ _EE');
    game.play(1, guess('A'));
    expect(game.view(1).mistakes).toBe(0);
    expect(game.view(1).pattern[1]).toBeNull();
    expect(game.refuse(1, guess('A'))).toBe('letterKnown');
    expect(game.refuse(0, guess('K'))).toBe('NOT_YOUR_TURN');
  });

  test('points are the mistakes still allowed, then roles swap', () => {
    const game = startGame(engine, { options: { words: '1' } }).play(0, set('Uhu'));
    game.play(1, guess('X')).play(1, guess('U')).play(1, guess('H'));
    expect(game.view(0)).toMatchObject({ phase: 'roundOver', points: [0, 7], text: 'UHU' });
    expect(game.active()).toEqual([1]);
    game.play(1, { type: 'next' });
    expect(game.active()).toEqual([1]);
    game.play(1, set('Ente'));
    expect(game.active()).toEqual([0]);
    for (const letter of 'XYZQWUIO') game.play(0, guess(letter));
    expect(game.result()).toEqual({ winner: 1, score: [0, 7] });
    expect(game.view(0).text).toBe('ENTE');
  });

  test('the last mistake sinks the boat, one before still counts', () => {
    const game = startGame(engine, { options: { lives: '6', words: '1' } }).play(0, set('Uhu'));
    for (const letter of 'ABCDE') game.play(1, guess(letter));
    game.play(1, guess('U')).play(1, guess('H'));
    expect(game.view(1).points).toEqual([0, 1]);
  });
});

test('random games end and hide the word', () => {
  const summary = playRandomGames(engine, {
    move: ({ state, random }) => {
      if (state.phase === 'set') {
        const idea = pick(random, IDEAS[state.language]);
        return set(idea.text, idea.hint);
      }
      if (state.phase === 'roundOver') return { type: 'next' };
      const all =
        random() < 0.6 ? state.text.replace(/[^A-ZÄÖÜ]/g, '') : KEY_ROWS[state.language].join('');
      return guess(pick(random, [...all]));
    },
    secrets: (state, seat) =>
      state.phase === 'guess' &&
      seat !== state.setter &&
      !state.finished.some((word) => word.text === state.text)
        ? [state.text]
        : [],
    scramble: (state, seat) => {
      if (state.phase !== 'guess' || seat === state.setter) return null;
      // Another word with the same open letters: swap a hidden letter for one never tried.
      const free = KEY_ROWS[state.language]
        .join('')
        .replace(/./g, (letter) =>
          state.letters.includes(letter) || state.text.includes(letter) ? '' : letter,
        );
      const hidden = [...state.text].find(
        (char) => /[A-ZÄÖÜ]/.test(char) && !state.letters.includes(char),
      );
      return free[0] && hidden ? { ...state, text: state.text.replaceAll(hidden, free[0]) } : null;
    },
  });
  expect(summary.results['0']).toBeGreaterThan(0);
  expect(summary.results['1']).toBeGreaterThan(0);
});
