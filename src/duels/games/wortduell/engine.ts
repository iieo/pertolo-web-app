import { z } from 'zod';

import { type DuelEngine, otherSeat, type Seat } from '../../types';
import { isLetter, type Mark, type WordLanguage } from '../../kit/words/letters';
import { WORDS } from './words';

export const WORD_LENGTH = 5;

export interface WordState {
  language: WordLanguage;
  tries: number;
  phase: 'set' | 'guess' | 'over';
  turn: Seat;
  /** Guesses first in every round. The other person always gets the same number of tries. */
  first: Seat;
  /** `words[seat]`: the secret this seat has set. */
  words: [string | null, string | null];
  /** `guesses[seat]`: what this seat has tried. */
  guesses: [string[], string[]];
  winner: Seat | 'draw' | null;
}

export type WordMove =
  | { type: 'set'; word: string; sure: boolean }
  | { type: 'guess'; word: string };

export interface Guess {
  word: string;
  marks: Mark[];
}

export interface WordView {
  language: WordLanguage;
  tries: number;
  phase: WordState['phase'];
  turn: Seat;
  ownWord: string | null;
  /** Only once the game is over. */
  otherWord: string | null;
  otherReady: boolean;
  /** Own guesses at the word of the other person. */
  own: Guess[];
  /** Guesses of the other person at the own word. */
  other: Guess[];
  /** The other person already has the word, this is the last try. */
  lastChance: boolean;
  winner: WordState['winner'];
}

const wordSchema = z.string().regex(/^[A-ZÄÖÜ]{5}$/);

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('set'), word: wordSchema, sure: z.boolean() }),
  z.strictObject({ type: z.literal('guess'), word: wordSchema }),
]);

/**
 * Right places first, then the others from left to right. Every letter of the secret counts once:
 * a letter guessed twice gets a second mark only if the secret has it twice.
 */
export function markGuess(guess: string, secret: string): Mark[] {
  const letters = [...guess];
  const left = [...secret].filter((letter, i) => letter !== letters[i]);
  return letters.map((letter, i) => {
    if (letter === secret[i]) return 'right';
    const at = left.indexOf(letter);
    if (at < 0) return 'absent';
    left.splice(at, 1);
    return 'elsewhere';
  });
}

export function isListed(word: string, language: WordLanguage): boolean {
  return WORDS[language].includes(word);
}

/** Best mark per letter, for the keyboard. */
export function letterMarks(guesses: readonly Guess[]): Record<string, Mark> {
  const rank = { absent: 0, elsewhere: 1, right: 2 };
  const best: Record<string, Mark> = {};
  for (const { word, marks } of guesses) {
    [...word].forEach((letter, i) => {
      const mark = marks[i];
      const old = best[letter];
      if (mark && (!old || rank[mark] > rank[old])) best[letter] = mark;
    });
  }
  return best;
}

function marked(guesses: readonly string[], secret: string | null): Guess[] {
  return guesses.map((word) => ({ word, marks: markGuess(word, secret ?? '') }));
}

const engine: DuelEngine<WordState, WordMove, WordView> = {
  options: [
    { key: 'language', values: ['de', 'en'], default: 'de', byLocale: true },
    { key: 'tries', values: ['6', '8', '10'], default: '8' },
  ],
  moveSchema,

  setup: (options, starter) => ({
    language: options.language === 'en' ? 'en' : 'de',
    tries: Number(options.tries ?? 8),
    phase: 'set',
    turn: starter,
    first: starter,
    words: [null, null],
    guesses: [[], []],
    winner: null,
  }),

  active: (state) => {
    if (state.phase === 'over') return [];
    if (state.phase === 'guess') return [state.turn];
    return ([0, 1] as const).filter((seat) => state.words[seat] === null);
  },

  move: (state, seat, move) => {
    if (![...move.word].every((letter) => isLetter(letter, state.language))) {
      return { ok: false, error: 'wrongLetters' };
    }

    if (move.type === 'set') {
      if (state.phase !== 'set') return { ok: false, error: 'INVALID_MOVE' };
      if (!move.sure && !isListed(move.word, state.language)) {
        return { ok: false, error: 'unknownWord' };
      }
      const words: WordState['words'] = [...state.words];
      words[seat] = move.word;
      if (words[otherSeat(seat)] === null) return { ok: true, state: { ...state, words } };
      // Whoever is ready last begins: on one phone that person already holds it.
      return { ok: true, state: { ...state, words, phase: 'guess', turn: seat, first: seat } };
    }

    if (state.phase !== 'guess') return { ok: false, error: 'INVALID_MOVE' };
    if (state.guesses[seat].includes(move.word)) return { ok: false, error: 'alreadyGuessed' };
    const guesses: WordState['guesses'] = [...state.guesses];
    guesses[seat] = [...guesses[seat], move.word];
    const next = { ...state, guesses, turn: otherSeat(seat) };
    if (seat === state.first) return { ok: true, state: next };

    const solved = ([0, 1] as const).filter(
      (who) => guesses[who].at(-1) === state.words[otherSeat(who)],
    );
    const over = solved.length > 0 || guesses[seat].length >= state.tries;
    if (!over) return { ok: true, state: next };
    const [winner] = solved;
    return {
      ok: true,
      state: {
        ...next,
        phase: 'over',
        winner: solved.length === 1 && winner !== undefined ? winner : 'draw',
      },
    };
  },

  view: (state, seat) => {
    const other = otherSeat(seat);
    const lastOther = state.guesses[other].at(-1);
    return {
      language: state.language,
      tries: state.tries,
      phase: state.phase,
      turn: state.turn,
      ownWord: state.words[seat],
      otherWord: state.phase === 'over' ? state.words[other] : null,
      otherReady: state.words[other] !== null,
      own: marked(state.guesses[seat], state.words[other]),
      other: marked(state.guesses[other], state.words[seat]),
      lastChance:
        state.phase === 'guess' && lastOther !== undefined && lastOther === state.words[seat],
      winner: state.winner,
    };
  },

  result: (state) => (state.winner === null ? null : { winner: state.winner }),
};

export default engine;
