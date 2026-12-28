import { describe, expect, test } from 'vitest';

import { pick } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import { otherSeat } from '../../types';
import engine, { letterMarks, markGuess } from './engine';
import { foldLetters, isLetter } from '../../kit/words/letters';
import { WORDS } from './words';

const short = (guess: string, secret: string) =>
  markGuess(guess, secret)
    .map((mark) => ({ right: 'R', elsewhere: 'e', absent: '.' })[mark])
    .join('');

const set = (word: string, sure = false) => ({ type: 'set', word, sure }) as const;
const guess = (word: string) => ({ type: 'guess', word }) as const;

/** Seat 0 is ready last and begins. */
const started = (options = {}) =>
  startGame(engine, { options }).play(1, set('KATZE')).play(0, set('SONNE'));

describe('feedback', () => {
  test('double letters are only marked as often as the secret has them', () => {
    expect(short('HALLE', 'HALLE')).toBe('RRRRR');
    expect(short('HALLE', 'LAMPE')).toBe('.Re.R');
    expect(short('LLAMA', 'HALLE')).toBe('eee..');
    expect(short('ANNAN', 'SONNE')).toBe('.eR..');
    expect(short('SONNE', 'NONNE')).toBe('.RRRR');
    expect(short('EEEEE', 'KEKSE')).toBe('.R..R');
    expect(short('AABBB', 'BBAAA')).toBe('eeee.');
  });

  test('umlauts are letters of their own', () => {
    expect(short('MOWEN', 'MÖWEN')).toBe('R.RRR');
  });

  test('the keyboard keeps the best mark', () => {
    const marks = (word: string) => ({ word, marks: markGuess(word, 'KATZE') });
    expect(letterMarks([marks('TAFEL'), marks('KISTE'), marks('ELLEN')])).toMatchObject({
      T: 'elsewhere',
      A: 'right',
      E: 'right',
      K: 'right',
      L: 'absent',
    });
  });
});

test('word lists: five letters of the language, no doubles', () => {
  for (const language of ['de', 'en'] as const) {
    const words = WORDS[language];
    expect(words.length).toBeGreaterThan(200);
    expect(new Set(words).size).toBe(words.length);
    const wrong = words.filter(
      (word) => word.length !== 5 || ![...word].every((letter) => isLetter(letter, language)),
    );
    expect(wrong).toEqual([]);
  }
});

test('folding of letters', () => {
  expect(foldLetters('Straße', 'de')).toBe('STRASSE');
  expect(foldLetters('Café Möwe', 'de')).toBe('CAFE MÖWE');
  expect(foldLetters('mo\u0308we', 'de')).toBe('MÖWE');
  expect(foldLetters('naïve Über', 'en')).toBe('NAIVE UBER');
});

describe('game', () => {
  test('both set a word, unknown words need a confirmation', () => {
    const game = startGame(engine);
    expect(game.active()).toEqual([0, 1]);
    expect(game.refuse(0, set('XQZJK'))).toBe('unknownWord');
    expect(game.refuse(0, set('KATZEN'))).toBe('INVALID_MOVE');
    expect(game.refuse(0, set('katze'))).toBe('INVALID_MOVE');
    game.play(0, set('XQZJK', true));
    expect(game.active()).toEqual([1]);
    expect(game.view(1).otherReady).toBe(true);
    game.play(1, set('KATZE'));
    expect(game.active()).toEqual([1]);
  });

  test('English words have no umlauts', () => {
    const game = startGame(engine, { options: { language: 'en' } });
    expect(game.refuse(0, set('MÖWEN', true))).toBe('wrongLetters');
  });

  test('the second person gets a last try', () => {
    const game = started().play(0, guess('KATZE'));
    expect(game.result()).toBeNull();
    expect(game.view(1).lastChance).toBe(true);
    expect(game.view(0).lastChance).toBe(false);
    game.play(1, guess('TISCH'));
    expect(game.result()).toEqual({ winner: 0 });
    expect(game.view(1).otherWord).toBe('SONNE');
  });

  test('both in the same round is a draw', () => {
    const game = started().play(0, guess('KATZE')).play(1, guess('SONNE'));
    expect(game.result()).toEqual({ winner: 'draw' });
  });

  test('the second person wins right away', () => {
    const game = started().play(0, guess('TISCH')).play(1, guess('SONNE'));
    expect(game.result()).toEqual({ winner: 1 });
  });

  test('nobody finds the word: draw after the last try', () => {
    const game = started({ tries: '6' });
    for (const word of WORDS.de.slice(0, 6)) game.play(0, guess(word)).play(1, guess(word));
    expect(game.result()).toEqual({ winner: 'draw' });
  });

  test('the same guess twice is refused', () => {
    const game = started().play(0, guess('TISCH')).play(1, guess('TISCH'));
    expect(game.refuse(0, guess('TISCH'))).toBe('alreadyGuessed');
    expect(game.refuse(1, guess('LAMPE'))).toBe('NOT_YOUR_TURN');
  });
});

test('random games end and keep the secret', () => {
  const summary = playRandomGames(engine, {
    move: ({ state, seat, random }) => {
      const words = WORDS[state.language];
      if (state.phase === 'set') return set(pick(random, words));
      const secret = state.words[otherSeat(seat)]!;
      return guess(random() < 0.15 ? secret : pick(random, words));
    },
    secrets: (state, seat) => {
      const secret = state.words[otherSeat(seat)];
      const known = state.phase === 'over' || (secret && state.guesses[seat].includes(secret));
      // Both may have picked the same word by chance.
      return secret &&
        !known &&
        secret !== state.words[seat] &&
        !state.guesses[1 - seat]!.includes(secret)
        ? [secret]
        : [];
    },
  });
  expect(Object.keys(summary.results).sort()).toEqual(['0', '1', 'draw']);
});
