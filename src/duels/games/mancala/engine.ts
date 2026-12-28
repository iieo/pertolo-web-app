import { z } from 'zod';

import { otherSeat, type DuelEngine, type Seat } from '../../types';

/**
 * The board is a ring in sowing order: pits 0 to 5 and store 6 belong to seat 0, pits 7 to 12 and
 * store 13 to seat 1.
 */
export const PITS = 6;
export const RING = 14;

export interface Sowing {
  seat: Seat;
  /** Place in the ring. */
  from: number;
  /** The board before this move. */
  before: number[];
  /** Where the stones were dropped, one after the other. */
  path: number[];
  /** Own pit and the pit across, both emptied by a capture. */
  captured: { pits: [number, number]; count: number } | null;
  /** The last stone fell into the own store. */
  again: boolean;
  /** Stones each side collected from its own pits at the very end. */
  swept: [number, number] | null;
}

export interface MancalaState {
  board: number[];
  turn: Seat;
  over: boolean;
  moves: number;
  last: Sowing | null;
}

export interface MancalaMove {
  type: 'sow';
  /** 0 to 5 in sowing order, 5 is next to the own store. */
  pit: number;
}

const moveSchema = z.strictObject({
  type: z.literal('sow'),
  pit: z
    .number()
    .int()
    .min(0)
    .max(PITS - 1),
});

export const storeOf = (seat: Seat) => (seat === 0 ? PITS : RING - 1);
export const pitOf = (seat: Seat, pit: number) => seat * (PITS + 1) + pit;
export const isStore = (place: number) => place === PITS || place === RING - 1;
export const ownerOf = (place: number): Seat => (place <= PITS ? 0 : 1);
const across = (place: number) => RING - 2 - place;

/** The places the stones of a pit fall into. The store of the other person is left out. */
export function pathFrom(board: readonly number[], from: number): number[] {
  const skip = storeOf(otherSeat(ownerOf(from)));
  const path: number[] = [];
  for (let place = from; path.length < board[from]!; ) {
    place = (place + 1) % RING;
    if (place !== skip) path.push(place);
  }
  return path;
}

const rowOf = (board: readonly number[], seat: Seat) =>
  board.slice(pitOf(seat, 0), pitOf(seat, PITS)).reduce((a, b) => a + b, 0);

const engine: DuelEngine<MancalaState, MancalaMove, MancalaState> = {
  options: [{ key: 'stones', values: ['3', '4', '6'], default: '4' }],
  moveSchema,

  setup: (options, starter) => ({
    board: Array.from({ length: RING }, (_, place) =>
      isStore(place) ? 0 : Number(options.stones),
    ),
    turn: starter,
    over: false,
    moves: 0,
    last: null,
  }),

  active: (state) => (state.over ? [] : [state.turn]),

  move: (state, seat, move) => {
    const from = pitOf(seat, move.pit);
    if (state.board[from] === 0) return { ok: false, error: 'emptyPit' };
    const board = [...state.board];
    const path = pathFrom(board, from);
    board[from] = 0;
    for (const place of path) board[place]! += 1;

    const end = path[path.length - 1]!;
    const store = storeOf(seat);
    let captured: Sowing['captured'] = null;
    if (!isStore(end) && ownerOf(end) === seat && board[end] === 1 && board[across(end)]! > 0) {
      const count = 1 + board[across(end)]!;
      captured = { pits: [end, across(end)], count };
      board[end] = 0;
      board[across(end)] = 0;
      board[store]! += count;
    }

    const rows = [rowOf(board, 0), rowOf(board, 1)] as [number, number];
    const over = rows[0] === 0 || rows[1] === 0;
    if (over) {
      for (const owner of [0, 1] as const) {
        for (let pit = 0; pit < PITS; pit++) board[pitOf(owner, pit)] = 0;
        board[storeOf(owner)]! += rows[owner];
      }
    }
    const again = end === store;
    return {
      ok: true,
      state: {
        board,
        turn: again ? seat : otherSeat(seat),
        over,
        moves: state.moves + 1,
        last: {
          seat,
          from,
          before: state.board,
          path,
          captured,
          again: again && !over,
          swept: over && rows[0] + rows[1] > 0 ? rows : null,
        },
      },
    };
  },

  view: (state) => state,

  result: (state) => {
    if (!state.over) return null;
    const score = [state.board[storeOf(0)]!, state.board[storeOf(1)]!] as const;
    return { winner: score[0] === score[1] ? 'draw' : score[0] > score[1] ? 0 : 1, score };
  },
};

export default engine;
