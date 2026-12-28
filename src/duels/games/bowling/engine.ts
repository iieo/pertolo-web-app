import { z } from 'zod';

import { type DuelEngine, otherSeat, type Seat } from '../../types';
import { ALL_PINS, MAX_X } from './lane';
import { roll } from './roll';
import { freshPins, isDone, points } from './score';

export interface BowlingShot {
  id: number;
  seat: Seat;
  standing: number[];
  /** As it really left the hand, with the small error of every throw. */
  x: number;
  dx: number;
  dy: number;
  power: number;
  spin: number;
  down: number[];
  gutter: boolean;
}

export interface BowlingState {
  /** How many frames each person plays. */
  length: number;
  starter: Seat;
  turn: Seat;
  frames: [number[][], number[][]];
  standing: number[];
  shot: BowlingShot | null;
  news: { what: 'strike' | 'spare' | 'gutter' | 'pins'; seat: Seat; pins: number } | null;
  phase: 'aim' | 'roll' | 'over';
}

export type BowlingMove =
  | { type: 'bowl'; x: number; dx: number; dy: number; power: number; spin: number }
  | { type: 'settle'; shot: number };

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('bowl'),
    x: z.number().min(-MAX_X).max(MAX_X),
    dx: z.number().min(-1).max(1),
    dy: z.number().min(-1).max(1),
    power: z.number().min(0).max(1),
    spin: z.number().min(-1).max(1),
  }),
  z.strictObject({ type: z.literal('settle'), shot: z.number().int().min(1).max(10_000) }),
]);

/** Off the line by this much at most, as sideways way per way forward. More with more power. */
const WOBBLE = 0.0175;
const STEP_ASIDE = 0.16;
/** Smallest part of the direction that has to point up the lane. */
const FORWARD = 0.95;

/** Index of the frame this person plays now. */
export function frameOf(state: Pick<BowlingState, 'frames' | 'length'>, seat: Seat): number {
  const frames = state.frames[seat];
  const last = frames.length - 1;
  if (last < 0) return 0;
  return isDone(frames[last]!, last === state.length - 1) ? last + 1 : last;
}

export const totalOf = (state: Pick<BowlingState, 'frames' | 'length'>, seat: Seat) =>
  points(state.frames[seat], state.length);

function settle(state: BowlingState, shot: BowlingShot): BowlingState {
  const { seat, down } = shot;
  const at = frameOf(state, seat);
  const own = state.frames[seat].slice();
  const isSecond = (own[at] ?? []).length > 0 && !freshPins(own[at]!);
  const frame = [...(own[at] ?? []), down.length];
  own[at] = frame;
  const frames: BowlingState['frames'] =
    seat === 0 ? [own, state.frames[1]] : [state.frames[0], own];
  const left = shot.standing.filter((pin) => !down.includes(pin));
  const next: BowlingState = {
    ...state,
    frames,
    standing: left.length === 0 ? ALL_PINS : left,
    phase: 'aim',
    news: {
      what:
        left.length === 0
          ? isSecond
            ? 'spare'
            : 'strike'
          : shot.gutter && down.length === 0
            ? 'gutter'
            : 'pins',
      seat,
      pins: down.length,
    },
  };
  if (!isDone(frame, at === state.length - 1)) return next;
  const other = otherSeat(seat);
  if (frameOf(next, seat) >= state.length && frameOf(next, other) >= state.length) {
    return { ...next, phase: 'over' };
  }
  return { ...next, turn: other, standing: ALL_PINS };
}

const engine: DuelEngine<BowlingState, BowlingMove, BowlingState> = {
  options: [{ key: 'frames', values: ['5', '10'], default: '5' }],
  moveSchema,

  setup: (options, starter) => ({
    length: Number(options.frames),
    starter,
    turn: starter,
    frames: [[], []],
    standing: ALL_PINS,
    shot: null,
    news: null,
    phase: 'aim',
  }),

  active: (state) => (state.phase === 'over' ? [] : [state.turn]),

  move: (state, seat, move, ctx) => {
    if (move.type === 'settle') {
      if (state.phase !== 'roll' || state.shot?.id !== move.shot) {
        return { ok: false, error: 'INVALID_MOVE' };
      }
      return { ok: true, state: settle(state, state.shot) };
    }
    if (state.phase !== 'aim') return { ok: false, error: 'stillRolling' };
    const { power, spin } = move;
    const length = Math.sqrt(move.dx * move.dx + move.dy * move.dy);
    if (length < 0.5 || -move.dy < FORWARD * length) return { ok: false, error: 'aimForward' };
    // Three dice in one: mostly small errors, seldom large ones
    const error = () => (ctx.random() + ctx.random() + ctx.random() - 1.5) / 1.5;
    const x = move.x + error() * STEP_ASIDE;
    const dx = move.dx / length + error() * WOBBLE * (1 + 0.9 * power);
    const dy = move.dy / length;
    const { standing } = state;
    const { down, gutter } = roll({ standing, x, dx, dy, power, spin });
    return {
      ok: true,
      state: {
        ...state,
        phase: 'roll',
        news: null,
        shot: {
          id: (state.shot?.id ?? 0) + 1,
          seat,
          standing,
          x,
          dx,
          dy,
          power,
          spin,
          down,
          gutter,
        },
      },
    };
  },

  view: (state) => state,

  result: (state) => {
    if (state.phase !== 'over') return null;
    const score: [number, number] = [totalOf(state, 0), totalOf(state, 1)];
    return { winner: score[0] === score[1] ? 'draw' : score[0] > score[1] ? 0 : 1, score };
  },
};

export default engine;
