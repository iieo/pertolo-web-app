import { z } from 'zod';

import { otherSeat, type DuelEngine, type Seat } from '../../types';
import { bedAt, bedPoints, bedCenter, isDouble, NUMBERS, type Bed, type Target } from './beds';

/** Turns per person before the lower rest decides. */
export const MAX_ROUNDS = { 301: 20, 501: 30 } as const;
export const DARTS_PER_TURN = 3;
/** Nobody holds a dart for longer than this. In ms. */
export const MAX_HOLD = 60_000;

export type Hand = 'steady' | 'normal';

export interface Dart {
  /** Millimetres from the bull, y points down. */
  x: number;
  y: number;
  bed: Bed;
  points: number;
}

/** How the hand moves during the next throw. Everybody sees the movement, nobody knows it before. */
export interface Sway {
  /** Turns per second and start of the turn, across and up. */
  fx: number;
  fy: number;
  px: number;
  py: number;
}

export interface FinishedTurn {
  seat: Seat;
  darts: Dart[];
  points: number;
  bust: boolean;
}

export interface DartsState {
  start: 301 | 501;
  doubleOut: boolean;
  hand: Hand;
  rest: [number, number];
  turn: Seat;
  /** Darts of the running turn. */
  darts: Dart[];
  /** Points that were left when the running turn began. */
  before: number;
  rounds: [number, number];
  last: FinishedTurn | null;
  sway: Sway;
  /** All darts so far, the board plays every one once. */
  thrown: number;
  bestTurn: [number, number];
  winner: Seat | 'draw' | null;
  /** The rounds ran out before anybody reached zero. */
  outOfRounds: boolean;
}

export type DartsMove = { type: 'throw'; target: Target; held: number };

const TARGETS = [
  ...NUMBERS.flatMap((n) => [`S${n}`, `D${n}`, `T${n}`]),
  'S25',
  'D25',
] as unknown as readonly [Target, ...Target[]];

const moveSchema = z.strictObject({
  type: z.literal('throw'),
  target: z.enum(TARGETS),
  held: z.number().int().min(0).max(MAX_HOLD),
});

const REACH: Record<Hand, number> = { normal: 1, steady: 0.55 };

/** Swing of the hand in mm: calms down for two seconds, stays calm, then the arm gets tired. */
export function reach(hand: Hand, held: number): number {
  const s = held / 1000;
  const calm = 40;
  const wide = 75;
  const share = s < 2 ? 1 - s / 2 : s < 5 ? 0 : Math.min(1, (s - 5) / 4);
  return (calm + (wide - calm) * share * share) * REACH[hand];
}

/** Where the crosshair is, seen from the middle of the target. The board draws exactly this. */
export function swayAt(sway: Sway, hand: Hand, held: number): { x: number; y: number } {
  const turn = (held / 1000) * 2 * Math.PI;
  const r = reach(hand, held);
  return {
    x: r * Math.sin(turn * sway.fx + sway.px * 2 * Math.PI),
    y: r * Math.sin(turn * sway.fy + sway.py * 2 * Math.PI),
  };
}

/** Share of the calm time in which the crosshair covers a narrow field such as a triple. */
export function chance(sway: Sway): number {
  let inside = 0;
  let all = 0;
  for (let held = 1000; held <= 6000; held += 20, all++) {
    const { x, y } = swayAt(sway, 'normal', held);
    if (Math.abs(x) < 15 && Math.abs(y) < 4) inside++;
  }
  return inside / all;
}

/** Fair for both: movements that hardly ever or nearly always cross the middle are thrown away. */
function newSway(random: () => number): Sway {
  const round = (value: number) => Math.round(value * 1000) / 1000;
  let sway: Sway;
  let tries = 0;
  do {
    sway = {
      fx: round(0.55 + random() * 0.25),
      fy: round(0.75 + random() * 0.25),
      px: round(random()),
      py: round(random()),
    };
  } while (++tries < 60 && Math.abs(chance(sway) - 0.035) > 0.012);
  return sway;
}

const round1 = (value: number) => Math.round(value * 10) / 10;

const engine: DuelEngine<DartsState, DartsMove, DartsState> = {
  options: [
    { key: 'start', values: ['301', '501'], default: '301' },
    { key: 'out', values: ['single', 'double'], default: 'single' },
    { key: 'hand', values: ['steady', 'normal'], default: 'normal' },
  ],
  moveSchema,

  setup(options, starter, ctx) {
    const start = options.start === '501' ? 501 : 301;
    return {
      start,
      doubleOut: options.out === 'double',
      hand: options.hand === 'steady' ? 'steady' : 'normal',
      rest: [start, start],
      turn: starter,
      darts: [],
      before: start,
      rounds: [0, 0],
      last: null,
      sway: newSway(ctx.random),
      thrown: 0,
      bestTurn: [0, 0],
      winner: null,
      outOfRounds: false,
    };
  },

  active: (state) => (state.winner === null ? [state.turn] : []),

  move(state, seat, move, ctx) {
    const center = bedCenter(move.target);
    const offset = swayAt(state.sway, state.hand, move.held);
    const x = round1(center.x + offset.x);
    const y = round1(center.y + offset.y);
    const bed = bedAt(x, y);
    const dart: Dart = { x, y, bed, points: bedPoints(bed) };
    const darts = [...state.darts, dart];
    const left = state.rest[seat] - dart.points;
    const out = left === 0 && (!state.doubleOut || isDouble(bed));
    const bust = !out && left < (state.doubleOut ? 2 : 1);
    const over = out || bust || darts.length === DARTS_PER_TURN;

    const rest: [number, number] = [...state.rest];
    rest[seat] = bust ? state.before : left;
    const next: DartsState = {
      ...state,
      rest,
      darts,
      thrown: state.thrown + 1,
      sway: newSway(ctx.random),
    };
    if (!over) return { ok: true, state: next };

    const points = bust ? 0 : darts.reduce((sum, d) => sum + d.points, 0);
    const rounds: [number, number] = [...state.rounds];
    rounds[seat]++;
    const bestTurn: [number, number] = [...state.bestTurn];
    bestTurn[seat] = Math.max(bestTurn[seat], points);
    const other = otherSeat(seat);
    const limit = MAX_ROUNDS[state.start];
    const outOfRounds = !out && rounds[0] >= limit && rounds[1] >= limit;
    return {
      ok: true,
      state: {
        ...next,
        last: { seat, darts, points, bust },
        darts: [],
        turn: other,
        before: rest[other],
        rounds,
        bestTurn,
        outOfRounds,
        winner: out
          ? seat
          : outOfRounds
            ? rest[0] === rest[1]
              ? 'draw'
              : rest[0] < rest[1]
                ? 0
                : 1
            : null,
      },
    };
  },

  view: (state) => state,
  result: (state) =>
    state.winner === null
      ? null
      : { winner: state.winner, ...(state.outOfRounds ? { score: state.rest } : {}) },
};

export default engine;
