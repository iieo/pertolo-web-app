import { z } from 'zod';

import { shuffled } from '../../kit/random';
import { otherSeat, type DuelEngine, type Seat, SEATS } from '../../types';
import { cleanText } from '../../kit/text';

export const MIN_LENGTH = 3;
export const MAX_LENGTH = 120;

interface Entry {
  /** Already in mixed order. */
  texts: string[];
  /** Place of the lie in `texts`. */
  lie: number;
}

interface Round {
  entries: [Entry, Entry];
  /** `picks[seat]`: which text of the other person this seat took for the lie. */
  picks: [number, number];
}

export interface TruthState {
  rounds: number;
  round: number;
  phase: 'write' | 'guess' | 'reveal' | 'over';
  entries: [Entry | null, Entry | null];
  picks: [number | null, number | null];
  history: Round[];
}

export type TruthMove =
  | { type: 'write'; round: number; truths: string[]; lie: string }
  | { type: 'guess'; round: number; place: number }
  | { type: 'next'; round: number };

export interface SolvedEntry {
  author: Seat;
  texts: string[];
  lie: number;
  pick: number;
}

export interface TruthView {
  rounds: number;
  round: number;
  phase: TruthState['phase'];
  /** What this seat wrote in this round. */
  own: { texts: string[]; lie: number } | null;
  otherDone: boolean;
  /** Sentences of the other person, once both have written. */
  texts: string[] | null;
  /** The other person's sentences after this seat has guessed. */
  guessed: SolvedEntry | null;
  score: [number, number];
  /** Score without the round that is being solved right now. */
  scoreBefore: [number, number];
  /** Finished rounds, both entries each. */
  solved: [SolvedEntry, SolvedEntry][];
}

const round = z.number().int().min(0).max(20);
const text = z.string().max(400);

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('write'), round, truths: z.array(text).length(2), lie: text }),
  z.strictObject({ type: z.literal('guess'), round, place: z.number().int().min(0).max(2) }),
  z.strictObject({ type: z.literal('next'), round }),
]);

export type TextError = 'tooShort' | 'tooLong' | 'same';

/** Checks the three sentences. The board uses it too, so people see problems while typing. */
export function checkTexts(raw: readonly string[]): TextError | null {
  const texts = raw.map(cleanText);
  if (texts.some((t) => [...t].length < MIN_LENGTH)) return 'tooShort';
  if (texts.some((t) => t.length > MAX_LENGTH)) return 'tooLong';
  if (new Set(texts.map((t) => t.toLowerCase())).size < texts.length) return 'same';
  return null;
}

function scoreOf(history: readonly Round[]): [number, number] {
  const score: [number, number] = [0, 0];
  for (const { entries, picks } of history) {
    for (const seat of SEATS) {
      const found = picks[seat] === entries[otherSeat(seat)].lie;
      score[found ? seat : otherSeat(seat)] += 1;
    }
  }
  return score;
}

const engine: DuelEngine<TruthState, TruthMove, TruthView> = {
  options: [{ key: 'rounds', values: ['1', '2', '3'], default: '2' }],
  moveSchema,

  setup: (options) => ({
    rounds: Number(options.rounds ?? 2),
    round: 0,
    phase: 'write',
    entries: [null, null],
    picks: [null, null],
    history: [],
  }),

  active: (state) => {
    if (state.phase === 'over') return [];
    if (state.phase === 'reveal') return SEATS;
    const done = state.phase === 'write' ? state.entries : state.picks;
    return SEATS.filter((seat) => done[seat] === null);
  },

  move: (state, seat, move, ctx) => {
    if (move.type === 'next') {
      // On two phones both tap. The second tap changes nothing.
      if (move.round < state.round) return { ok: true, state };
      if (state.phase !== 'reveal' || move.round !== state.round) {
        return { ok: false, error: 'INVALID_MOVE' };
      }
      if (state.round + 1 >= state.rounds) return { ok: true, state: { ...state, phase: 'over' } };
      return {
        ok: true,
        state: {
          ...state,
          round: state.round + 1,
          phase: 'write',
          entries: [null, null],
          picks: [null, null],
        },
      };
    }
    if (move.round !== state.round) return { ok: false, error: 'INVALID_MOVE' };

    if (move.type === 'write') {
      if (state.phase !== 'write') return { ok: false, error: 'INVALID_MOVE' };
      const texts = [...move.truths, move.lie].map(cleanText);
      const error = checkTexts(texts);
      if (error) return { ok: false, error };
      const order = shuffled(ctx.random, [0, 1, 2]);
      const entries: TruthState['entries'] = [...state.entries];
      entries[seat] = { texts: order.map((i) => texts[i]!), lie: order.indexOf(2) };
      const ready = entries.every((entry) => entry !== null);
      return { ok: true, state: { ...state, entries, phase: ready ? 'guess' : 'write' } };
    }

    const [first, second] = state.entries;
    if (state.phase !== 'guess' || !first || !second) return { ok: false, error: 'INVALID_MOVE' };
    const picks: TruthState['picks'] = [...state.picks];
    picks[seat] = move.place;
    const [a, b] = picks;
    if (a === null || b === null) return { ok: true, state: { ...state, picks } };
    return {
      ok: true,
      state: {
        ...state,
        picks,
        phase: 'reveal',
        history: [...state.history, { entries: [first, second], picks: [a, b] }],
      },
    };
  },

  view: (state, seat) => {
    const other = otherSeat(seat);
    const theirs = state.phase === 'write' ? null : state.entries[other];
    const pick = state.picks[seat];
    const score = scoreOf(state.history);
    const waiting = state.phase === 'write' ? state.entries : state.picks;
    return {
      rounds: state.rounds,
      round: state.round,
      phase: state.phase,
      own: state.entries[seat],
      otherDone: (state.phase === 'write' || state.phase === 'guess') && waiting[other] !== null,
      texts: theirs?.texts ?? null,
      guessed: theirs && pick !== null ? { author: other, ...theirs, pick } : null,
      score,
      scoreBefore: state.phase === 'reveal' ? scoreOf(state.history.slice(0, -1)) : score,
      solved: state.history.map(({ entries, picks }) => [
        { author: 0, ...entries[0], pick: picks[1] },
        { author: 1, ...entries[1], pick: picks[0] },
      ]),
    };
  },

  result: (state) => {
    if (state.phase !== 'over') return null;
    const score = scoreOf(state.history);
    if (score[0] === score[1]) return { winner: 'draw', score };
    return { winner: score[0] > score[1] ? 0 : 1, score };
  },
};

export default engine;
