import { z } from 'zod';

import { type DuelEngine, otherSeat, type Seat } from '../../types';
import { HOLES, type Point, ROUNDS } from './course';
import { putt, type Putt } from './putt';

/** After this many strokes without holing out the hole is over and counts one more. */
export const MAX_STROKES = 6;

export interface GolfShot extends Putt {
  id: number;
  seat: Seat;
  /** Index in HOLES. */
  hole: number;
  outcome: 'rest' | 'cup' | 'water';
  end: Point;
  endClock: number;
}

export interface GolfState {
  /** Indexes in HOLES. */
  course: number[];
  /** Position in `course`. */
  at: number;
  turn: Seat;
  /** Who begins on this hole. */
  opener: Seat;
  ball: Point;
  clock: number;
  /** On this hole, of the person whose turn it is. Water counts one extra. */
  strokes: number;
  /** Finished holes, by seat and position in `course`. */
  cards: [number[], number[]];
  shot: GolfShot | null;
  /** What the settled shot led to, for the status line. */
  news: { seat: Seat; strokes: number; what: 'cup' | 'water' | 'limit' } | null;
  phase: 'aim' | 'roll' | 'over';
}

export type GolfMove =
  | { type: 'putt'; dx: number; dy: number; power: number }
  | { type: 'settle'; shot: number };

const component = z.number().min(-1).max(1);
const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('putt'),
    dx: component,
    dy: component,
    power: z.number().min(0).max(1),
  }),
  z.strictObject({ type: z.literal('settle'), shot: z.number().int().min(1).max(10_000) }),
]);

export const total = (card: readonly number[]) => card.reduce((sum, strokes) => sum + strokes, 0);

function settle(state: GolfState, shot: GolfShot): GolfState {
  const strokes = state.strokes + (shot.outcome === 'water' ? 1 : 0);
  if (shot.outcome !== 'cup' && strokes < MAX_STROKES) {
    const wet = shot.outcome === 'water';
    return {
      ...state,
      phase: 'aim',
      strokes,
      ball: wet ? shot.from : shot.end,
      clock: wet ? shot.clock : shot.endClock,
      news: wet ? { seat: state.turn, strokes, what: 'water' } : null,
    };
  }

  const score = shot.outcome === 'cup' ? strokes : MAX_STROKES + 1;
  const cards: GolfState['cards'] = [[...state.cards[0]], [...state.cards[1]]];
  cards[state.turn].push(score);
  const news = {
    seat: state.turn,
    strokes: score,
    what: shot.outcome === 'cup' ? ('cup' as const) : ('limit' as const),
  };
  const both = state.turn !== state.opener;
  const at = both ? state.at + 1 : state.at;
  if (at >= state.course.length) return { ...state, cards, news, strokes: 0, phase: 'over' };
  const next = otherSeat(state.opener);
  return {
    ...state,
    cards,
    news,
    at,
    opener: both ? next : state.opener,
    turn: next,
    ball: HOLES[state.course[at]!]!.tee,
    clock: 0,
    strokes: 0,
    phase: 'aim',
  };
}

const engine: DuelEngine<GolfState, GolfMove, GolfState> = {
  options: [{ key: 'holes', values: ['5', '9'], default: '9' }],
  moveSchema,

  setup: (options, starter) => {
    const course = [...(ROUNDS[options.holes ?? ''] ?? ROUNDS['9']!)];
    return {
      course,
      at: 0,
      turn: starter,
      opener: starter,
      ball: HOLES[course[0]!]!.tee,
      clock: 0,
      strokes: 0,
      cards: [[], []],
      shot: null,
      news: null,
      phase: 'aim',
    };
  },

  active: (state) => (state.phase === 'over' ? [] : [state.turn]),

  move: (state, seat, move) => {
    if (move.type === 'settle') {
      if (state.phase !== 'roll' || state.shot?.id !== move.shot) {
        return { ok: false, error: 'INVALID_MOVE' };
      }
      return { ok: true, state: settle(state, state.shot) };
    }
    if (state.phase !== 'aim') return { ok: false, error: 'stillRolling' };
    if (move.dx * move.dx + move.dy * move.dy < 0.01) return { ok: false, error: 'noDirection' };
    const hole = state.course[state.at]!;
    const input: Putt = {
      from: state.ball,
      clock: state.clock,
      dx: move.dx,
      dy: move.dy,
      power: move.power,
    };
    const end = putt(HOLES[hole]!, input);
    return {
      ok: true,
      state: {
        ...state,
        phase: 'roll',
        strokes: state.strokes + 1,
        news: null,
        shot: {
          ...input,
          id: (state.shot?.id ?? 0) + 1,
          seat,
          hole,
          outcome: end.outcome,
          end: end.ball,
          endClock: end.clock,
        },
      },
    };
  },

  view: (state) => state,

  result: ({ phase, cards }) => {
    if (phase !== 'over') return null;
    const score: [number, number] = [total(cards[0]), total(cards[1])];
    return { winner: score[0] === score[1] ? 'draw' : score[0] < score[1] ? 0 : 1, score };
  },
};

export default engine;
