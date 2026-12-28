import { z } from 'zod';

import { otherSeat, type DuelEngine, type EngineContext, type Seat } from '../../types';
import {
  capturedSquare,
  type ChessMove,
  isCheck,
  isDeadPosition,
  type Kind,
  kindOf,
  legalMoves,
  play,
  type Position,
  positionKey,
  type Side,
  sideOf,
  START,
  whyNot,
} from './rules';

/** Half moves without a capture or a pawn move. */
export const QUIET_LIMIT = 100;

export type Reason =
  | 'mate'
  | 'stalemate'
  | 'repetition'
  | 'quiet'
  | 'material'
  | 'time'
  | 'timeDraw'
  | 'resigned'
  | 'agreed';

export interface LastMove extends ChessMove {
  seat: Seat;
  kind: Kind;
  captured: Kind | null;
  castled: boolean;
}

export interface SchachState {
  position: Position;
  /** Who plays white. White begins. */
  white: Seat;
  ply: number;
  last: LastMove | null;
  check: boolean;
  /** Taken pieces as letters like on the board. */
  taken: string;
  quiet: number;
  /** Positions since the last capture or pawn move. */
  seen: string[];
  /** Who has offered a draw. Stands until the other person has moved. */
  offer: Seat | null;
  /** Remaining time per seat in ms. Runs for the person to move since `since`. */
  clock: { left: [number, number]; since: number | null } | null;
  winner: Seat | 'draw' | null;
  reason: Reason | null;
  /** On one phone the board turns to the person whose turn it is. */
  turning: boolean;
}

export type SchachMove =
  | ({ type: 'move' } & ChessMove)
  | { type: 'offer' }
  | { type: 'accept' }
  | { type: 'resign' };

const square = z.number().int().min(0).max(63);

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('move'),
    from: square,
    to: square,
    promotion: z.enum(['q', 'r', 'b', 'n']).optional(),
  }),
  z.strictObject({ type: z.literal('offer') }),
  z.strictObject({ type: z.literal('accept') }),
  z.strictObject({ type: z.literal('resign') }),
]);

export function seatOf(side: Side, white: Seat): Seat {
  return side === 'w' ? white : otherSeat(white);
}

export const turnOf = ({ position, white }: Pick<SchachState, 'position' | 'white'>) =>
  seatOf(position.turn, white);

/** Stops the clock of the person to move. */
function spent(state: SchachState, now: number): SchachState['clock'] {
  const { clock } = state;
  if (!clock || clock.since === null) return clock;
  const left: [number, number] = [...clock.left];
  const seat = turnOf(state);
  left[seat] = Math.max(0, left[seat] - Math.max(0, now - clock.since));
  return { left, since: null };
}

function finish(
  state: SchachState,
  winner: Seat | 'draw',
  reason: Reason,
  { now }: EngineContext,
): SchachState {
  return { ...state, clock: spent(state, now), winner, reason };
}

function deadline({ winner, clock, ...state }: SchachState): number | null {
  if (winner !== null || !clock || clock.since === null) return null;
  return clock.since + clock.left[turnOf(state)];
}

const engine: DuelEngine<SchachState, SchachMove, SchachState> = {
  options: [
    { key: 'clock', values: ['0', '5', '10', '20'], default: '0' },
    { key: 'board', values: ['fixed', 'turn'], default: 'fixed' },
  ],
  moveSchema,

  setup: (options, starter) => {
    const time = Number(options.clock) * 60_000;
    return {
      position: START,
      white: starter,
      ply: 0,
      last: null,
      check: false,
      taken: '',
      quiet: 0,
      seen: [positionKey(START)],
      offer: null,
      clock: time > 0 ? { left: [time, time], since: null } : null,
      winner: null,
      reason: null,
      turning: options.board === 'turn',
    };
  },

  active: (state) => (state.winner === null ? [turnOf(state)] : []),

  move: (state, seat, move, ctx) => {
    if (move.type === 'resign') {
      return { ok: true, state: finish(state, otherSeat(seat), 'resigned', ctx) };
    }
    if (move.type === 'accept') {
      if (state.offer !== otherSeat(seat)) return { ok: false, error: 'INVALID_MOVE' };
      return { ok: true, state: finish(state, 'draw', 'agreed', ctx) };
    }
    if (move.type === 'offer') {
      if (state.offer !== null) return { ok: false, error: 'offerOpen' };
      return { ok: true, state: { ...state, offer: seat } };
    }

    const { from, to, promotion } = move;
    const { position } = state;
    const legal = legalMoves(position).filter((other) => other.from === from && other.to === to);
    const chosen = legal.find((other) => other.promotion === promotion);
    if (!chosen) {
      if (legal.length > 0) return { ok: false, error: 'choosePromotion' };
      return { ok: false, error: whyNot(position, from, to) };
    }

    const piece = position.board[from]!;
    const takenAt = capturedSquare(position, chosen);
    const captured = takenAt === null ? null : position.board[takenAt]!;
    const after = play(position, chosen);
    const key = positionKey(after);
    const calm = captured === null && kindOf(piece) !== 'p';
    const clock = spent(state, ctx.now);
    const next: SchachState = {
      ...state,
      position: after,
      ply: state.ply + 1,
      last: {
        ...chosen,
        seat,
        kind: kindOf(piece),
        captured: captured === null ? null : kindOf(captured),
        castled: kindOf(piece) === 'k' && Math.abs(to - from) === 2,
      },
      check: isCheck(after),
      taken: captured === null ? state.taken : state.taken + captured,
      quiet: calm ? state.quiet + 1 : 0,
      seen: calm ? [...state.seen, key] : [key],
      offer: state.offer === seat ? seat : null,
      clock: clock && { ...clock, since: ctx.now },
    };
    const end = (winner: Seat | 'draw', reason: Reason) => ({
      ok: true as const,
      state: finish(next, winner, reason, ctx),
    });
    if (legalMoves(after).length === 0) {
      return next.check ? end(seat, 'mate') : end('draw', 'stalemate');
    }
    if (isDeadPosition(after.board)) return end('draw', 'material');
    if (next.seen.filter((other) => other === key).length >= 3) return end('draw', 'repetition');
    if (next.quiet >= QUIET_LIMIT) return end('draw', 'quiet');
    return { ok: true, state: next };
  },

  // The history is only for the repetition rule, nobody has to download it.
  view: (state) => ({ ...state, seen: [] }),

  result: ({ winner }) => (winner === null ? null : { winner }),

  deadline,

  expire: (state, ctx) => {
    const late = turnOf(state);
    const rival = otherSeat(late);
    const canWin = [...state.position.board].some((piece) => {
      const side = sideOf(piece);
      return side !== null && kindOf(piece) !== 'k' && seatOf(side, state.white) === rival;
    });
    return finish(state, canWin ? rival : 'draw', canWin ? 'time' : 'timeDraw', ctx);
  },
};

export default engine;
