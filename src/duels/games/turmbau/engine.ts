import { z } from 'zod';

import { type DuelEngine, otherSeat, type Seat, SEATS } from '../../types';
import { type Balance, type Block, land, MAX_BLOCKS, nextWidth } from './tower';

const FINALE_MS = 25_000;
/** Ten minutes. The crane keeps moving, the board starts over before that. */
export const MAX_DROP_MS = 600_000;

export interface Drop {
  /** Counts all drops of the match, the board plays each one once. */
  number: number;
  seat: Seat;
  /** Seconds after the turn began. */
  time: number;
  side: -1 | 1;
  kind: 'placed' | 'toppled' | 'missed' | 'full';
  block: Block;
  /** The tower before this block. */
  before: Block[];
  balance: Balance | null;
}

export interface TowerState {
  phase: 'play' | 'roundOver' | 'finale' | 'over';
  bestOf: number;
  /** Counts from 0. */
  round: number;
  starter: Seat;
  wins: [number, number];
  blocks: Block[];
  next: { w: number; side: -1 | 1 };
  turn: Seat;
  last: Drop | null;
  until: number;
}

export type TowerMove = { type: 'drop'; ms: number } | { type: 'next' } | { type: 'end' };

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('drop'),
    ms: z.number().int().min(0).max(MAX_DROP_MS),
  }),
  z.strictObject({ type: z.literal('next') }),
  z.strictObject({ type: z.literal('end') }),
]);

const newNext = (random: () => number, count: number): TowerState['next'] => ({
  w: nextWidth(count, random()),
  side: random() < 0.5 ? -1 : 1,
});

/** Decided as soon as nobody can catch up in the rounds that are left. */
const isDecided = (wins: readonly [number, number], played: number, bestOf: number) =>
  Math.abs(wins[0] - wins[1]) > bestOf - played || played >= bestOf;

const engine: DuelEngine<TowerState, TowerMove, TowerState> = {
  options: [{ key: 'bestOf', values: ['1', '3', '5'], default: '3' }],
  moveSchema,

  setup: (options, starter, ctx) => ({
    phase: 'play',
    bestOf: Number(options.bestOf),
    round: 0,
    starter,
    wins: [0, 0],
    blocks: [],
    next: newNext(ctx.random, 0),
    turn: starter,
    last: null,
    until: 0,
  }),

  active(state) {
    if (state.phase === 'over') return [];
    return state.phase === 'play' ? [state.turn] : SEATS;
  },

  move(state, seat, move, ctx) {
    if (move.type === 'end') {
      if (state.phase !== 'finale') return { ok: false, error: 'INVALID_MOVE' };
      return { ok: true, state: { ...state, phase: 'over' } };
    }
    if (move.type === 'next') {
      if (state.phase !== 'roundOver') return { ok: false, error: 'INVALID_MOVE' };
      const round = state.round + 1;
      return {
        ok: true,
        state: {
          ...state,
          phase: 'play',
          round,
          blocks: [],
          next: newNext(ctx.random, 0),
          turn: round % 2 === 0 ? state.starter : otherSeat(state.starter),
          last: null,
        },
      };
    }
    if (state.phase !== 'play') return { ok: false, error: 'INVALID_MOVE' };

    const time = move.ms / 1000;
    const { kind, x, balance } = land(state.blocks, state.next, seat, time);
    const block: Block = { x, w: state.next.w, seat };
    const stands = kind === 'placed';
    const blocks = stands ? [...state.blocks, block] : state.blocks;
    const full = stands && blocks.length >= MAX_BLOCKS;
    const last: Drop = {
      number: (state.last?.number ?? 0) + 1,
      seat,
      time,
      side: state.next.side,
      kind: full ? 'full' : kind,
      block,
      before: state.blocks,
      balance,
    };
    if (stands && !full) {
      return {
        ok: true,
        state: {
          ...state,
          blocks,
          last,
          turn: otherSeat(seat),
          next: newNext(ctx.random, blocks.length),
        },
      };
    }
    const wins: [number, number] = [...state.wins];
    if (!full) wins[otherSeat(seat)]++;
    const over = isDecided(wins, state.round + 1, state.bestOf);
    return {
      ok: true,
      state: {
        ...state,
        phase: over ? 'finale' : 'roundOver',
        blocks,
        wins,
        last,
        until: ctx.now + FINALE_MS,
      },
    };
  },

  view: (state) => state,

  result({ phase, wins, bestOf }) {
    if (phase !== 'over') return null;
    const winner = wins[0] === wins[1] ? 'draw' : wins[0] > wins[1] ? 0 : 1;
    return bestOf > 1 ? { winner, score: wins } : { winner };
  },
  deadline: (state) => (state.phase === 'finale' ? state.until : null),
  expire: (state) => ({ ...state, phase: 'over' }),
};

export default engine;
