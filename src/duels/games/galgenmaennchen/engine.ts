import { z } from 'zod';

import { type DuelEngine, otherSeat, type Seat } from '../../types';
import { foldLetters, isLetter, type WordLanguage } from '../../kit/words/letters';

export const MAX_TEXT = 24;
export const MAX_WORD = 16;
export const MAX_HINT = 40;

export interface FinishedWord {
  text: string;
  guesser: Seat;
  /** Mistakes that were still allowed, and so the points. 0 means the boat sank. */
  points: number;
}

export interface HangmanState {
  language: WordLanguage;
  lives: number;
  /** Words each person has to guess. */
  words: number;
  phase: 'set' | 'guess' | 'roundOver' | 'over';
  setter: Seat;
  text: string;
  hint: string;
  letters: string[];
  finished: FinishedWord[];
}

export type HangmanMove =
  | { type: 'set'; text: string; hint: string }
  | { type: 'guess'; letter: string }
  | { type: 'next' };

export interface HangmanView {
  language: WordLanguage;
  lives: number;
  words: number;
  phase: HangmanState['phase'];
  setter: Seat;
  /** The word as people see it. `null` stands for a letter that is still hidden. */
  pattern: (string | null)[];
  /** The whole word: always for whoever set it, for the other person once it is over. */
  text: string | null;
  hint: string;
  letters: { letter: string; hit: boolean }[];
  mistakes: number;
  points: [number, number];
  finished: FinishedWord[];
}

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('set'),
    text: z.string().max(60),
    hint: z.string().max(MAX_HINT),
  }),
  z.strictObject({ type: z.literal('guess'), letter: z.string().regex(/^[A-ZÄÖÜ]$/) }),
  z.strictObject({ type: z.literal('next') }),
]);

export type TextProblem = 'badSigns' | 'tooLong' | 'longWord' | 'tooShort';

/** Upper case, single spaces, and only letters, spaces, hyphens and apostrophes. */
export function readText(
  raw: string,
  language: WordLanguage,
): { text: string } | { problem: TextProblem } {
  const text = foldLetters(raw, language)
    .replace(/[’‘`´]/g, "'")
    .trim()
    .replace(/\s+/g, ' ');
  const letters = [...text].filter((char) => isLetter(char, language));
  if ([...text].some((char) => !isLetter(char, language) && !" '-".includes(char))) {
    return { problem: 'badSigns' };
  }
  if (text.length > MAX_TEXT) return { problem: 'tooLong' };
  if (text.split(/[ ]/).some((word) => word.length > MAX_WORD)) return { problem: 'longWord' };
  if (letters.length < 3 || new Set(letters).size < 2) return { problem: 'tooShort' };
  return { text };
}

function countMistakes(state: HangmanState): number {
  return state.letters.filter((letter) => !state.text.includes(letter)).length;
}

function isOpen(state: HangmanState, char: string): boolean {
  return !isLetter(char, state.language) || state.letters.includes(char);
}

function pointsOf(state: HangmanState): [number, number] {
  const points: [number, number] = [0, 0];
  for (const word of state.finished) points[word.guesser] += word.points;
  return points;
}

const engine: DuelEngine<HangmanState, HangmanMove, HangmanView> = {
  options: [
    { key: 'language', values: ['de', 'en'], default: 'de', byLocale: true },
    { key: 'words', values: ['1', '2', '3'], default: '2' },
    { key: 'lives', values: ['6', '8', '10'], default: '8' },
  ],
  moveSchema,

  setup: (options, starter) => ({
    language: options.language === 'en' ? 'en' : 'de',
    lives: Number(options.lives ?? 8),
    words: Number(options.words ?? 2),
    phase: 'set',
    setter: starter,
    text: '',
    hint: '',
    letters: [],
    finished: [],
  }),

  active: (state) => {
    if (state.phase === 'over') return [];
    return [state.phase === 'set' ? state.setter : otherSeat(state.setter)];
  },

  move: (state, seat, move) => {
    if (move.type === 'set') {
      if (state.phase !== 'set') return { ok: false, error: 'INVALID_MOVE' };
      const read = readText(move.text, state.language);
      if ('problem' in read) return { ok: false, error: read.problem };
      const hint = move.hint
        .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
        .trim()
        .replace(/\s+/g, ' ');
      return { ok: true, state: { ...state, phase: 'guess', text: read.text, hint, letters: [] } };
    }

    if (move.type === 'next') {
      if (state.phase !== 'roundOver') return { ok: false, error: 'INVALID_MOVE' };
      return {
        ok: true,
        state: { ...state, phase: 'set', setter: seat, text: '', hint: '', letters: [] },
      };
    }

    if (state.phase !== 'guess') return { ok: false, error: 'INVALID_MOVE' };
    if (!isLetter(move.letter, state.language)) return { ok: false, error: 'INVALID_MOVE' };
    if (state.letters.includes(move.letter)) return { ok: false, error: 'letterKnown' };
    const next = { ...state, letters: [...state.letters, move.letter] };
    const left = state.lives - countMistakes(next);
    const solved = [...next.text].every((char) => isOpen(next, char));
    if (!solved && left > 0) return { ok: true, state: next };
    const finished = [...state.finished, { text: state.text, guesser: seat, points: left }];
    return {
      ok: true,
      state: {
        ...next,
        finished,
        phase: finished.length >= state.words * 2 ? 'over' : 'roundOver',
      },
    };
  },

  view: (state, seat) => {
    const done = state.phase === 'roundOver' || state.phase === 'over';
    const knows = done || seat === state.setter;
    return {
      language: state.language,
      lives: state.lives,
      words: state.words,
      phase: state.phase,
      setter: state.setter,
      pattern: [...state.text].map((char) => (isOpen(state, char) ? char : null)),
      text: knows ? state.text : null,
      hint: state.hint,
      letters: state.letters.map((letter) => ({ letter, hit: state.text.includes(letter) })),
      mistakes: countMistakes(state),
      points: pointsOf(state),
      finished: state.finished,
    };
  },

  result: (state) => {
    if (state.phase !== 'over') return null;
    const score = pointsOf(state);
    const winner = score[0] === score[1] ? 'draw' : score[0] > score[1] ? 0 : 1;
    return { winner, score };
  },
};

export default engine;
