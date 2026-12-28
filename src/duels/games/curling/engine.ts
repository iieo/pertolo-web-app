import { z } from 'zod';

import { type DuelEngine, otherSeat, type Seat } from '../../types';
import { type Curl, glide } from './glide';
import { counting, isGuard, type Stone, STONES_EACH } from './sheet';

/** Up to this many throws in an end the guards of the other person are safe. */
export const PROTECTED_THROWS = 4;
export const EXTRA_ENDS = 2;
/** Smallest part of the direction that has to point up the ice. */
const FORWARD = 0.9;

export interface CurlingShot {
  id: number;
  seat: Seat;
  from: Stone[];
  dx: number;
  dy: number;
  power: number;
  curl: Curl;
  /** What stays on the ice. */
  end: Stone[];
  /** A protected guard was knocked out: everything goes back and this stone is gone. */
  guardHit: boolean;
  /** The thrown stone is out of play. */
  lost: boolean;
}

export interface CurlingState {
  ends: number;
  /** Points per end that is done. */
  scores: [number, number][];
  /** Throws first in this end. The other person has the last stone. */
  first: Seat;
  /** Throws done in this end. */
  thrown: number;
  stones: Stone[];
  shot: CurlingShot | null;
  news: { what: 'guardHit' | 'lost'; seat: Seat } | null;
  phase: 'aim' | 'roll' | 'endOver' | 'over';
}

export type CurlingMove =
  | { type: 'throw'; dx: number; dy: number; power: number; curl: Curl }
  | { type: 'settle'; shot: number }
  | { type: 'next' };

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('throw'),
    dx: z.number().min(-1).max(1),
    dy: z.number().min(-1).max(1),
    power: z.number().min(0).max(1),
    curl: z.enum(['left', 'right']),
  }),
  z.strictObject({ type: z.literal('settle'), shot: z.number().int().min(1).max(10_000) }),
  z.strictObject({ type: z.literal('next') }),
]);

export const turnOf = ({ first, thrown }: Pick<CurlingState, 'first' | 'thrown'>): Seat =>
  thrown % 2 === 0 ? first : otherSeat(first);

export const totalOf = ({ scores }: Pick<CurlingState, 'scores'>, seat: Seat) =>
  scores.reduce((sum, end) => sum + end[seat], 0);

const isOver = (state: CurlingState) =>
  state.scores.length >= state.ends &&
  (totalOf(state, 0) !== totalOf(state, 1) || state.scores.length >= state.ends + EXTRA_ENDS);

function settle(state: CurlingState, shot: CurlingShot): CurlingState {
  const thrown = state.thrown + 1;
  const next: CurlingState = {
    ...state,
    stones: shot.guardHit ? shot.from : shot.end,
    thrown,
    news: shot.guardHit
      ? { what: 'guardHit', seat: shot.seat }
      : shot.lost
        ? { what: 'lost', seat: shot.seat }
        : null,
    phase: 'aim',
  };
  if (thrown < STONES_EACH * 2) return next;
  const best = counting(next.stones);
  const points: [number, number] = [0, 0];
  if (best[0]) points[best[0].seat] = best.length;
  const done: CurlingState = { ...next, scores: [...state.scores, points], phase: 'endOver' };
  return isOver(done) ? { ...done, phase: 'over' } : done;
}

const engine: DuelEngine<CurlingState, CurlingMove, CurlingState> = {
  options: [{ key: 'ends', values: ['2', '4', '6'], default: '2' }],
  moveSchema,

  setup: (options, starter) => ({
    ends: Number(options.ends),
    scores: [],
    first: starter,
    thrown: 0,
    stones: [],
    shot: null,
    news: null,
    phase: 'aim',
  }),

  active: (state) =>
    state.phase === 'over' ? [] : state.phase === 'endOver' ? [0, 1] : [turnOf(state)],

  move: (state, seat, move) => {
    if (move.type === 'next') {
      if (state.phase !== 'endOver') return { ok: false, error: 'INVALID_MOVE' };
      const [a, b] = state.scores[state.scores.length - 1]!;
      return {
        ok: true,
        state: {
          ...state,
          first: a > b ? 0 : b > a ? 1 : state.first,
          thrown: 0,
          stones: [],
          news: null,
          phase: 'aim',
        },
      };
    }
    if (move.type === 'settle') {
      if (state.phase !== 'roll' || state.shot?.id !== move.shot) {
        return { ok: false, error: 'INVALID_MOVE' };
      }
      return { ok: true, state: settle(state, state.shot) };
    }
    if (state.phase !== 'aim') return { ok: false, error: 'stillSliding' };
    const { dx, dy, power, curl } = move;
    if (dx * dx + dy * dy < 0.5 || -dy < FORWARD * Math.sqrt(dx * dx + dy * dy)) {
      return { ok: false, error: 'aimForward' };
    }
    const from = state.stones;
    const { ends } = glide({ stones: from, dx, dy, power, curl });
    const end = from.flatMap((stone, i) => (ends[i] ? [{ ...stone, ...ends[i] }] : []));
    const own = ends[from.length];
    if (own) end.push({ id: state.thrown, seat, ...own });
    return {
      ok: true,
      state: {
        ...state,
        phase: 'roll',
        news: null,
        shot: {
          id: (state.shot?.id ?? 0) + 1,
          seat,
          from,
          dx,
          dy,
          power,
          curl,
          end,
          lost: !own,
          guardHit:
            state.thrown < PROTECTED_THROWS &&
            from.some((stone, i) => stone.seat !== seat && isGuard(stone) && !ends[i]),
        },
      },
    };
  },

  view: (state) => state,

  result: (state) => {
    if (state.phase !== 'over') return null;
    const score: [number, number] = [totalOf(state, 0), totalOf(state, 1)];
    return {
      winner: score[0] === score[1] ? 'draw' : score[0] > score[1] ? 0 : 1,
      score,
    };
  },
};

export default engine;
