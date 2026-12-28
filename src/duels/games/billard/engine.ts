import { z } from 'zod';

import { shuffled } from '../../kit/random';
import { type DuelEngine, type EngineContext, otherSeat, type Seat } from '../../types';
import { type Pot, strike } from './strike';
import {
  BALL_R,
  type Balls,
  canPlace,
  EIGHT,
  FOOT_Y,
  freeSpot,
  type Group,
  groupOf,
  HALF_D,
  HALF_W,
  HEAD_Y,
  onTable,
  POCKETS,
  type Point,
} from './table';

export type Foul = 'scratch' | 'nothing' | 'wrong' | 'eightFirst';

export interface PoolShot {
  id: number;
  seat: Seat;
  /** All balls before the shot, the white one where it was put. */
  from: (Point | null)[];
  dx: number;
  dy: number;
  power: number;
  /** Called pocket. */
  pocket: number | null;
  isBreak: boolean;
  first: number | null;
  pots: Pot[];
  end: (Point | null)[];
}

export type News =
  | { what: Foul }
  | { what: 'again' | 'missed' | 'eightBack' | 'wrongPocket' }
  | { what: 'groups'; group: Group };

export interface PoolState {
  call: 'off' | 'eight' | 'all';
  /** By number, 0 is the white ball. */
  balls: (Point | null)[];
  turn: Seat;
  /** Who plays the solids. null: still open. */
  solids: Seat | null;
  /** Where the white ball may be put before this shot. */
  hand: 'kitchen' | 'table' | null;
  isBreak: boolean;
  shot: PoolShot | null;
  news: (News & { seat: Seat }) | null;
  phase: 'aim' | 'roll' | 'over';
  end: { winner: Seat; why: 'eight' | 'early' | 'eightFoul' | 'eightPocket' } | null;
}

export type PoolMove =
  | {
      type: 'shoot';
      dx: number;
      dy: number;
      power: number;
      cue?: Point;
      pocket?: number;
    }
  | { type: 'settle'; shot: number };

const component = z.number().min(-1).max(1);
const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('shoot'),
    dx: component,
    dy: component,
    power: z.number().min(0).max(1),
    cue: z
      .strictObject({
        x: z.number().min(-HALF_W).max(HALF_W),
        y: z.number().min(-HALF_D).max(HALF_D),
      })
      .optional(),
    pocket: z
      .number()
      .int()
      .min(0)
      .max(POCKETS.length - 1)
      .optional(),
  }),
  z.strictObject({ type: z.literal('settle'), shot: z.number().int().min(1).max(10_000) }),
]);

/** Triangle with the eight in the middle and one of each kind in the back corners. */
function rack(ctx: EngineContext): (Point | null)[] {
  const solids = shuffled(ctx.random, [1, 2, 3, 4, 5, 6, 7]);
  const stripes = shuffled(ctx.random, [9, 10, 11, 12, 13, 14, 15]);
  const corners = shuffled(ctx.random, [solids.pop()!, stripes.pop()!]);
  const rest = shuffled(ctx.random, [...solids, ...stripes]);
  const order = Array.from({ length: 15 }, (_, i) =>
    i === 4 ? EIGHT : i === 10 ? corners[0]! : i === 14 ? corners[1]! : rest.pop()!,
  );
  const balls: (Point | null)[] = Array.from({ length: 16 }, () => null);
  balls[0] = { x: 0, y: HEAD_Y + 0.6 };
  const gap = BALL_R * 2 + 0.012;
  let i = 0;
  for (let row = 0; row < 5; row++) {
    for (let k = 0; k <= row; k++) {
      balls[order[i++]!] = {
        x: (k - row / 2) * gap + (ctx.random() - 0.5) * 0.008,
        y: FOOT_Y - row * gap * 0.8661,
      };
    }
  }
  return balls;
}

export function groupOfSeat(state: Pick<PoolState, 'solids'>, seat: Seat): Group | null {
  if (state.solids === null) return null;
  return state.solids === seat ? 'solid' : 'stripe';
}

/** This person has nothing left but the eight. */
export function onEight(state: Pick<PoolState, 'solids' | 'balls'>, seat: Seat): boolean {
  const group = groupOfSeat(state, seat);
  if (group) return onTable(state.balls, group).length === 0;
  // Fouls can clear the table before anyone has a group
  return [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15].every((n) => !state.balls[n]);
}

export function mustCall(state: PoolState, seat: Seat): boolean {
  if (state.isBreak || state.call === 'off') return false;
  return state.call === 'all' || onEight(state, seat);
}

/** Balls this person may touch first. */
export function targets(state: Pick<PoolState, 'solids' | 'balls'>, seat: Seat): number[] {
  const group = groupOfSeat(state, seat);
  if (group) {
    const own = onTable(state.balls, group);
    return own.length > 0 ? own : [EIGHT];
  }
  const open = [...onTable(state.balls, 'solid'), ...onTable(state.balls, 'stripe')];
  return open.length > 0 ? open : [EIGHT];
}

function foulOf(state: PoolState, shot: PoolShot): Foul | null {
  if (shot.pots.some((pot) => pot.ball === 0)) return 'scratch';
  if (shot.first === null) return 'nothing';
  if (shot.isBreak) return null;
  if (targets({ solids: state.solids, balls: shot.from }, shot.seat).includes(shot.first)) {
    return null;
  }
  return shot.first === EIGHT ? 'eightFirst' : 'wrong';
}

function settle(state: PoolState, shot: PoolShot): PoolState {
  const { seat } = shot;
  const foul = foulOf(state, shot);
  const eight = shot.pots.find((pot) => pot.ball === EIGHT);
  const cleared = onEight({ solids: state.solids, balls: shot.from }, seat);
  let balls: (Point | null)[] = shot.end;

  if (eight && !shot.isBreak) {
    const why = !cleared
      ? 'early'
      : foul
        ? 'eightFoul'
        : shot.pocket !== null && shot.pocket !== eight.pocket
          ? 'eightPocket'
          : 'eight';
    const winner = why === 'eight' ? seat : otherSeat(seat);
    return { ...state, balls, phase: 'over', news: null, end: { winner, why } };
  }
  if (eight) {
    balls = [...balls];
    balls[EIGHT] = freeSpot([null, ...balls.slice(1)], { x: 0, y: FOOT_Y }, 'table');
    const cue = balls[0];
    if (cue && !canPlace(balls, cue, 'table'))
      balls[EIGHT] = freeSpot(balls, { x: 0, y: 0 }, 'table');
  }

  const next = {
    ...state,
    balls,
    // Without a touched ball the opening shot is still to come
    isBreak: shot.isBreak && shot.first === null,
    phase: 'aim' as const,
  };
  if (foul) {
    balls = [...balls];
    balls[0] = freeSpot(balls, { x: 0, y: HEAD_Y + 0.6 }, 'table');
    return {
      ...next,
      balls,
      turn: otherSeat(seat),
      hand: 'table',
      news: { what: foul, seat },
    };
  }

  const fallen = shot.pots.filter((pot) => pot.ball !== EIGHT);
  if (shot.isBreak) {
    const again = fallen.length > 0 || eight !== undefined;
    return {
      ...next,
      hand: null,
      turn: again ? seat : otherSeat(seat),
      news: { what: eight ? 'eightBack' : again ? 'again' : 'missed', seat },
    };
  }

  const called = fallen.filter((pot) => shot.pocket === null || pot.pocket === shot.pocket);
  let { solids } = state;
  if (solids === null && called.length > 0) {
    solids = groupOf(called[0]!.ball) === 'solid' ? seat : otherSeat(seat);
  }
  const group = groupOfSeat({ solids }, seat);
  const again = called.some((pot) => groupOf(pot.ball) === group);
  const strayed = !again && fallen.some((pot) => group === null || groupOf(pot.ball) === group);
  const news: News =
    solids !== state.solids
      ? { what: 'groups', group: group! }
      : { what: again ? 'again' : strayed ? 'wrongPocket' : 'missed' };
  return {
    ...next,
    solids,
    hand: null,
    turn: again ? seat : otherSeat(seat),
    news: { ...news, seat },
  };
}

const engine: DuelEngine<PoolState, PoolMove, PoolState> = {
  options: [{ key: 'call', values: ['off', 'eight', 'all'], default: 'off' }],
  moveSchema,

  setup: (options, starter, ctx) => ({
    call: options.call as PoolState['call'],
    balls: rack(ctx),
    turn: starter,
    solids: null,
    hand: 'kitchen',
    isBreak: true,
    shot: null,
    news: null,
    phase: 'aim',
    end: null,
  }),

  active: (state) => (state.phase === 'over' ? [] : [state.turn]),

  move: (state, seat, move) => {
    if (move.type === 'settle') {
      if (state.phase !== 'roll' || state.shot?.id !== move.shot) {
        return { ok: false, error: 'INVALID_MOVE' };
      }
      return { ok: true, state: settle(state, state.shot) };
    }
    if (state.phase !== 'aim') return { ok: false, error: 'stillRolling' };
    const { dx, dy, power } = move;
    if (dx * dx + dy * dy < 0.01) return { ok: false, error: 'noDirection' };
    const from = [...state.balls];
    if (move.cue) {
      if (!state.hand) return { ok: false, error: 'notInHand' };
      const cue = { x: move.cue.x, y: move.cue.y };
      if (!canPlace(state.balls, cue, state.hand)) return { ok: false, error: 'noRoom' };
      from[0] = cue;
    }
    const calls = mustCall(state, seat);
    if (calls && move.pocket === undefined) return { ok: false, error: 'choosePocket' };
    const { first, pots, balls } = strike({ balls: from, dx, dy, power });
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
          pocket: calls ? (move.pocket ?? null) : null,
          isBreak: state.isBreak,
          first,
          pots,
          end: balls,
        },
      },
    };
  },

  view: (state) => state,

  result: ({ end }) => (end ? { winner: end.winner } : null),
};

export type { Balls };
export default engine;
