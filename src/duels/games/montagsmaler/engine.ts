import { z } from 'zod';

import { otherSeat, type DuelEngine, type Seat, SEATS } from '../../types';
import { avoidSchema, drawIds } from '../../kit/draw';
import { cleanText } from '../../kit/text';
import { isMatch } from './compare';
import { MAX_CHARS, MAX_STROKES, sizeOf, type Stroke, strokeSchema } from './strokes';
import { WORDS } from './words';

export const CHOICES = 3;
export const MAX_GUESS = 40;
/** Wrong guesses both can see. */
const KEEP_GUESSES = 6;

/** Words you need to guess together, by number of rounds. */
export const NEEDED: Record<string, number> = { '6': 4, '10': 7 };

export interface Drawn {
  word: number;
  drawer: Seat;
  guessed: boolean;
}

export interface SketchState {
  rounds: number;
  seconds: number;
  round: number;
  phase: 'word' | 'draw' | 'reveal' | 'over';
  drawer: Seat;
  /** Words to choose from, only for the person who draws. */
  choices: number[];
  /** Words that were already offered in this game. */
  offered: number[];
  word: number | null;
  deadline: number | null;
  strokes: Stroke[];
  guesses: string[];
  history: Drawn[];
}

export type SketchMove =
  | { type: 'swap'; round: number; avoid: number[] }
  | { type: 'start'; round: number; word: number }
  | { type: 'paint'; round: number; keep: number; add: Stroke[] }
  | { type: 'guess'; round: number; text: string }
  | { type: 'guessed'; round: number }
  | { type: 'next'; round: number; avoid: number[] };

export interface SketchView {
  rounds: number;
  needed: number;
  seconds: number;
  round: number;
  phase: SketchState['phase'];
  drawer: Seat;
  choices: number[] | null;
  /** Only for the person who draws. */
  word: number | null;
  deadline: number | null;
  /** The drawing of this round, or the last one while the next word is being chosen. */
  strokes: Stroke[];
  guesses: string[];
  history: Drawn[];
}

const round = z.number().int().min(0).max(20);

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('swap'), round, avoid: avoidSchema }),
  z.strictObject({
    type: z.literal('start'),
    round,
    word: z.number().int().min(0).max(999),
  }),
  z.strictObject({
    type: z.literal('paint'),
    round,
    keep: z.number().int().min(0).max(MAX_STROKES),
    add: z.array(strokeSchema).max(MAX_STROKES),
  }),
  z.strictObject({ type: z.literal('guess'), round, text: z.string().max(MAX_GUESS * 2) }),
  z.strictObject({ type: z.literal('guessed'), round }),
  z.strictObject({ type: z.literal('next'), round, avoid: avoidSchema }),
]);

const ALL = WORDS.map((_, id) => id);

function offer(random: () => number, avoid: readonly number[], offered: readonly number[]) {
  const fresh = drawIds(random, ALL, CHOICES, avoid, offered);
  // Whoever swaps through the whole list starts again.
  return fresh.length === CHOICES
    ? { choices: fresh, offered: [...offered, ...fresh] }
    : { choices: drawIds(random, ALL, CHOICES, avoid), offered: [] };
}

function solve(state: SketchState, guessed: boolean): SketchState {
  return {
    ...state,
    phase: 'reveal',
    deadline: null,
    history: [...state.history, { word: state.word!, drawer: state.drawer, guessed }],
  };
}

const refused = { ok: false, error: 'INVALID_MOVE' } as const;

const engine: DuelEngine<SketchState, SketchMove, SketchView> = {
  options: [
    { key: 'rounds', values: ['6', '10'], default: '6' },
    { key: 'time', values: ['60', '90', '120'], default: '90' },
  ],
  moveSchema,

  setup: (options, starter, ctx, seen = []) => ({
    rounds: Number(options.rounds ?? 6),
    seconds: Number(options.time ?? 90),
    round: 0,
    phase: 'word',
    drawer: starter,
    ...offer(ctx.random, seen, []),
    word: null,
    deadline: null,
    strokes: [],
    guesses: [],
    history: [],
  }),

  active: (state) => {
    if (state.phase === 'over') return [];
    return state.phase === 'word' ? [state.drawer] : SEATS;
  },

  move: (state, seat, move, ctx) => {
    if (move.type === 'swap' || move.type === 'start') {
      if (state.phase !== 'word' || move.round !== state.round) return refused;
      if (move.type === 'swap') {
        return {
          ok: true,
          state: { ...state, ...offer(ctx.random, move.avoid, state.offered) },
        };
      }
      if (!state.choices.includes(move.word)) return refused;
      return {
        ok: true,
        state: {
          ...state,
          phase: 'draw',
          word: move.word,
          deadline: ctx.now + state.seconds * 1000,
          strokes: [],
          guesses: [],
        },
      };
    }

    if (move.type === 'next') {
      // On two phones both tap. The second tap changes nothing.
      if (move.round < state.round) return { ok: true, state };
      if (state.phase !== 'reveal' || move.round !== state.round) return refused;
      if (state.round + 1 >= state.rounds) return { ok: true, state: { ...state, phase: 'over' } };
      return {
        ok: true,
        state: {
          ...state,
          round: state.round + 1,
          phase: 'word',
          drawer: otherSeat(state.drawer),
          word: null,
          ...offer(ctx.random, move.avoid, state.offered),
        },
      };
    }

    if (move.round > state.round) return refused;
    // The round ended while this was on its way.
    if (move.round < state.round || state.phase !== 'draw') return { ok: true, state };

    if (move.type === 'guess') {
      if (seat === state.drawer) return refused;
      const text = cleanText(move.text).slice(0, MAX_GUESS);
      if (text === '') return { ok: false, error: 'empty' };
      if (isMatch(text, state.word!)) return { ok: true, state: solve(state, true) };
      const others = state.guesses.filter((old) => old.toLowerCase() !== text.toLowerCase());
      return { ok: true, state: { ...state, guesses: [...others, text].slice(-KEEP_GUESSES) } };
    }

    if (seat !== state.drawer) return refused;
    if (move.type === 'guessed') return { ok: true, state: solve(state, true) };

    if (move.keep > state.strokes.length) return refused;
    const strokes = [...state.strokes.slice(0, move.keep), ...move.add];
    if (strokes.length > MAX_STROKES || sizeOf(strokes) > MAX_CHARS) {
      return { ok: false, error: 'full' };
    }
    return { ok: true, state: { ...state, strokes } };
  },

  view: (state, seat) => {
    const draws = seat === state.drawer;
    return {
      rounds: state.rounds,
      needed: NEEDED[state.rounds] ?? state.rounds,
      seconds: state.seconds,
      round: state.round,
      phase: state.phase,
      drawer: state.drawer,
      choices: draws && state.phase === 'word' ? state.choices : null,
      word: draws ? state.word : null,
      deadline: state.deadline,
      strokes: state.strokes,
      guesses: state.guesses,
      history: state.history,
    };
  },

  result: (state) => {
    if (state.phase !== 'over') return null;
    const hits = state.history.filter((drawn) => drawn.guessed).length;
    return { team: hits >= (NEEDED[state.rounds] ?? state.rounds) ? 'won' : 'lost' };
  },

  deadline: (state) => state.deadline,
  expire: (state) => solve(state, false),
};

export default engine;
