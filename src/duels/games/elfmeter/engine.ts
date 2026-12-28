import { z } from 'zod';

import { randomInt } from '../../kit/random';
import { type DuelEngine, otherSeat, type Seat, SEATS } from '../../types';

export const COLUMNS = [0, 1, 2] as const;
/** 0 is high, 1 is low, as on the screen. */
export const ROWS = [0, 1] as const;
export const RISKS = ['safe', 'hard'] as const;
export type Risk = (typeof RISKS)[number];

export interface Field {
  col: number;
  row: number;
}
export interface Shot extends Field {
  risk: Risk;
}

/** Of ten kicks each. What is left over is a save. */
export const ODDS: Record<
  Risk,
  { wide: number; goal: { otherSide: number; otherHeight: number; exact: number } }
> = {
  safe: { wide: 0, goal: { otherSide: 10, otherHeight: 6, exact: 0 } },
  hard: { wide: 1, goal: { otherSide: 9, otherHeight: 7, exact: 4 } },
};

export type Outcome = 'goal' | 'saved' | 'wide';

export interface Kick {
  shooter: Seat;
  shot: Shot;
  dive: Field;
  outcome: Outcome;
}

/** Nobody shoots that long, but a match has to end. */
const MAX_PAIRS = 25;
const FINALE_MS = 25_000;

export interface PenaltyState {
  phase: 'choose' | 'finale' | 'over';
  /** Kicks per person before sudden death. */
  target: number;
  first: Seat;
  kicks: Kick[];
  shot: Shot | null;
  dive: Field | null;
  until: number;
}

export interface PenaltyView {
  phase: PenaltyState['phase'];
  target: number;
  first: Seat;
  kicks: Kick[];
  shooter: Seat;
  goals: [number, number];
  /** Only the own choice. The other person has a boolean. */
  shot: Shot | null;
  dive: Field | null;
  waiting: boolean;
}

export type PenaltyMove =
  | { type: 'shoot'; col: number; row: number; risk: Risk }
  | { type: 'dive'; col: number; row: number }
  | { type: 'end' };

const field = { col: z.number().int().min(0).max(2), row: z.number().int().min(0).max(1) };
const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('shoot'), ...field, risk: z.enum(RISKS) }),
  z.strictObject({ type: z.literal('dive'), ...field }),
  z.strictObject({ type: z.literal('end') }),
]);

export const shooterOf = ({ first, kicks }: Pick<PenaltyState, 'first' | 'kicks'>): Seat =>
  kicks.length % 2 === 0 ? first : otherSeat(first);

export function goalsOf(kicks: readonly Kick[]): [number, number] {
  const count = (seat: Seat) =>
    kicks.filter((kick) => kick.shooter === seat && kick.outcome === 'goal').length;
  return [count(0), count(1)];
}

/** `luck` is 0 to 9. */
export function outcomeOf(shot: Shot, dive: Field, luck: number): Outcome {
  const { wide, goal } = ODDS[shot.risk];
  if (luck < wide) return 'wide';
  const chance =
    shot.col !== dive.col ? goal.otherSide : shot.row !== dive.row ? goal.otherHeight : goal.exact;
  return luck < wide + chance ? 'goal' : 'saved';
}

/** The lead that nobody can catch up with, or a decision in sudden death. */
export function isDecided(state: Pick<PenaltyState, 'target' | 'first' | 'kicks'>): boolean {
  const { target, first, kicks } = state;
  const goals = goalsOf(kicks);
  const taken = [Math.ceil(kicks.length / 2), Math.floor(kicks.length / 2)] as const;
  if (kicks.length >= target * 2) {
    return kicks.length % 2 === 0 && (goals[0] !== goals[1] || kicks.length >= MAX_PAIRS * 2);
  }
  const best = (seat: Seat) => goals[seat] + target - taken[seat === first ? 0 : 1];
  return SEATS.some((seat) => goals[seat] > best(otherSeat(seat)));
}

const engine: DuelEngine<PenaltyState, PenaltyMove, PenaltyView> = {
  options: [{ key: 'kicks', values: ['3', '5'], default: '5' }],
  moveSchema,

  setup: (options, starter) => ({
    phase: 'choose',
    target: options.kicks === '3' ? 3 : 5,
    first: starter,
    kicks: [],
    shot: null,
    dive: null,
    until: 0,
  }),

  active(state) {
    if (state.phase === 'over') return [];
    if (state.phase === 'finale') return SEATS;
    const shooter = shooterOf(state);
    return SEATS.filter((seat) => (seat === shooter ? !state.shot : !state.dive));
  },

  move(state, seat, move, ctx) {
    if (move.type === 'end') {
      if (state.phase !== 'finale') return { ok: false, error: 'INVALID_MOVE' };
      return { ok: true, state: { ...state, phase: 'over' } };
    }
    const shooter = shooterOf(state);
    if (state.phase !== 'choose' || (move.type === 'shoot') !== (seat === shooter)) {
      return { ok: false, error: 'INVALID_MOVE' };
    }
    const { col, row } = move;
    const shot = move.type === 'shoot' ? { col, row, risk: move.risk } : state.shot;
    const dive = move.type === 'dive' ? { col, row } : state.dive;
    if (!shot || !dive) return { ok: true, state: { ...state, shot, dive } };

    const outcome = outcomeOf(shot, dive, randomInt(ctx.random, 10));
    const next = {
      ...state,
      kicks: [...state.kicks, { shooter, shot, dive, outcome }],
      shot: null,
      dive: null,
    };
    return {
      ok: true,
      state: isDecided(next) ? { ...next, phase: 'finale', until: ctx.now + FINALE_MS } : next,
    };
  },

  view(state, seat) {
    const { phase, target, first, kicks } = state;
    const shooter = shooterOf(state);
    const mine = seat === shooter;
    return {
      phase,
      target,
      first,
      kicks,
      shooter,
      goals: goalsOf(kicks),
      shot: mine ? state.shot : null,
      dive: mine ? null : state.dive,
      waiting: mine ? state.dive !== null : state.shot !== null,
    };
  },

  result(state) {
    if (state.phase !== 'over') return null;
    const score = goalsOf(state.kicks);
    return { winner: score[0] === score[1] ? 'draw' : score[0] > score[1] ? 0 : 1, score };
  },
  deadline: (state) => (state.phase === 'finale' ? state.until : null),
  expire: (state) => ({ ...state, phase: 'over' }),
};

export default engine;
