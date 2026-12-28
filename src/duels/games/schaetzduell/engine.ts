import { z } from 'zod';

import {
  otherSeat,
  type DuelEngine,
  type EngineContext,
  type Locale,
  type Seat,
  SEATS,
} from '../../types';
import { avoidSchema, drawIds } from '../../kit/draw';
import { MAX_GUESS } from './number';
import { ESTIMATES } from './questions';

interface Solved {
  id: number;
  guesses: [number, number];
  gain: [number, number];
}

export interface EstimateState {
  rounds: number;
  round: number;
  phase: 'guess' | 'reveal' | 'over';
  id: number;
  /** Everything that came up in this game, also questions that were swapped. */
  used: number[];
  guesses: [number | null, number | null];
  history: Solved[];
}

export type EstimateMove =
  /** `id` is the question this phone showed. The other person may have swapped it just now. */
  | { type: 'guess'; round: number; id: number; value: number }
  | { type: 'swap'; round: number; id: number; avoid: number[] }
  | { type: 'next'; round: number; avoid: number[] };

export interface ShownEstimate {
  id: number;
  text: Record<Locale, string>;
  /** Null for years. */
  unit: Record<Locale, string> | null;
}

export type SolvedView = ShownEstimate & { value: number } & Pick<Solved, 'guesses' | 'gain'>;

export interface EstimateView {
  rounds: number;
  round: number;
  phase: EstimateState['phase'];
  question: ShownEstimate | null;
  own: number | null;
  otherDone: boolean;
  canSwap: boolean;
  score: [number, number];
  /** Score without the question that is being solved right now. */
  scoreBefore: [number, number];
  /** Finished questions, the last one is the solution to show. */
  solved: SolvedView[];
}

const round = z.number().int().min(0).max(50);
const question = z
  .number()
  .int()
  .min(0)
  .max(ESTIMATES.length - 1);

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('guess'),
    round,
    id: question,
    value: z.number().min(0).max(MAX_GUESS),
  }),
  z.strictObject({ type: z.literal('swap'), round, id: question, avoid: avoidSchema }),
  z.strictObject({ type: z.literal('next'), round, avoid: avoidSchema }),
]);

const ALL_IDS = ESTIMATES.map((_, id) => id);

/** One point for the closer guess, both on a tie. An exact guess is worth two. */
export function gainOf(value: number, guesses: readonly [number, number]): [number, number] {
  // Rounded, so 31.8 and 32.2 are equally far from 32 in floating point as well.
  const off = guesses.map((guess) => Math.round(Math.abs(guess - value) * 1000)) as [
    number,
    number,
  ];
  const best = Math.min(...off);
  return off.map((distance) => (distance > best ? 0 : distance === 0 ? 2 : 1)) as [number, number];
}

function shown(id: number): ShownEstimate {
  const { de, en, unit } = ESTIMATES[id]!;
  return { id, text: { de, en }, unit };
}

function scoreOf(history: readonly Solved[]): [number, number] {
  return [
    history.reduce((sum, { gain }) => sum + gain[0], 0),
    history.reduce((sum, { gain }) => sum + gain[1], 0),
  ];
}

function ask(state: EstimateState, avoid: readonly number[], ctx: EngineContext): EstimateState {
  const [id] = drawIds(ctx.random, ALL_IDS, 1, avoid, state.used);
  if (id === undefined) return state;
  return { ...state, id, used: [...state.used, id], guesses: [null, null], phase: 'guess' };
}

function canSwap(state: EstimateState): boolean {
  const left = ALL_IDS.length - state.used.length;
  return (
    state.phase === 'guess' &&
    state.guesses.every((guess) => guess === null) &&
    left >= state.rounds - state.round
  );
}

const engine: DuelEngine<EstimateState, EstimateMove, EstimateView> = {
  options: [{ key: 'rounds', values: ['5', '10', '15'], default: '10' }],
  moveSchema,

  setup: (options, _starter, ctx, seen = []) =>
    ask(
      {
        rounds: Number(options.rounds ?? 10),
        round: 0,
        phase: 'guess',
        id: 0,
        used: [],
        guesses: [null, null],
        history: [],
      },
      seen,
      ctx,
    ),

  active: (state) => {
    if (state.phase === 'over') return [];
    if (state.phase === 'reveal') return SEATS;
    return SEATS.filter((seat) => state.guesses[seat] === null);
  },

  move: (state, seat, move, ctx) => {
    if (move.type === 'next') {
      // On two phones both tap. The second tap changes nothing.
      if (move.round < state.round) return { ok: true, state };
      if (state.phase !== 'reveal' || move.round !== state.round) {
        return { ok: false, error: 'INVALID_MOVE' };
      }
      if (state.round + 1 >= state.rounds) return { ok: true, state: { ...state, phase: 'over' } };
      return { ok: true, state: ask({ ...state, round: state.round + 1 }, move.avoid, ctx) };
    }

    if (state.phase !== 'guess' || move.round !== state.round || move.id !== state.id) {
      return { ok: false, error: 'INVALID_MOVE' };
    }
    if (move.type === 'swap') {
      if (!canSwap(state)) return { ok: false, error: 'noSwap' };
      return { ok: true, state: ask(state, move.avoid, ctx) };
    }

    const guesses: EstimateState['guesses'] = [...state.guesses];
    guesses[seat] = move.value;
    const [a, b] = guesses;
    if (a === null || b === null) return { ok: true, state: { ...state, guesses } };
    const gain = gainOf(ESTIMATES[state.id]!.value, [a, b]);
    return {
      ok: true,
      state: {
        ...state,
        guesses,
        phase: 'reveal',
        history: [...state.history, { id: state.id, guesses: [a, b], gain }],
      },
    };
  },

  view: (state, seat) => {
    const score = scoreOf(state.history);
    return {
      rounds: state.rounds,
      round: state.round,
      phase: state.phase,
      question: state.phase === 'guess' ? shown(state.id) : null,
      own: state.guesses[seat],
      otherDone: state.phase === 'guess' && state.guesses[otherSeat(seat)] !== null,
      canSwap: canSwap(state),
      score,
      scoreBefore: state.phase === 'reveal' ? scoreOf(state.history.slice(0, -1)) : score,
      solved: state.history.map((item) => ({
        ...shown(item.id),
        value: ESTIMATES[item.id]!.value,
        guesses: item.guesses,
        gain: item.gain,
      })),
    };
  },

  result: (state) => {
    if (state.phase !== 'over') return null;
    const score = scoreOf(state.history);
    if (score[0] === score[1]) return { winner: 'draw', score };
    const winner: Seat = score[0] > score[1] ? 0 : 1;
    return { winner, score };
  },
};

export default engine;
