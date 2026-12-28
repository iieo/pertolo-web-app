import { z } from 'zod';

import { otherSeat, type DuelEngine, type Seat } from '../../types';

export const MAX_SIZE = 11;

export interface HexState {
  size: number;
  /** `row * size + col` on a slanted board. */
  cells: (Seat | null)[];
  /** Connects the first with the last row. The other seat connects the first with the last column. */
  rowsSeat: Seat;
  turn: Seat;
  stones: number;
  swapped: boolean;
  last: number | null;
  /** The winning chain from side to side. */
  path: number[];
  winner: Seat | null;
}

export type HexMove = { type: 'place'; cell: number } | { type: 'swap' };

const NEIGHBOURS = [
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
] as const;

export function neighbours(size: number, cell: number): number[] {
  const row = Math.floor(cell / size);
  const col = cell % size;
  return NEIGHBOURS.flatMap(([dRow, dCol]) => {
    const r = row + dRow;
    const c = col + dCol;
    return r >= 0 && c >= 0 && r < size && c < size ? [r * size + c] : [];
  });
}

/** Shortest chain of `seat` between its two sides, empty if there is none. */
export function connection(
  { cells, size, rowsSeat }: Pick<HexState, 'cells' | 'size' | 'rowsSeat'>,
  seat: Seat,
): number[] {
  const along = (cell: number) => (seat === rowsSeat ? Math.floor(cell / size) : cell % size);
  const from = new Map<number, number | null>();
  const queue: number[] = [];
  cells.forEach((owner, cell) => {
    if (owner === seat && along(cell) === 0) {
      from.set(cell, null);
      queue.push(cell);
    }
  });
  for (const cell of queue) {
    if (along(cell) === size - 1) {
      const path: number[] = [];
      for (let step: number | null = cell; step !== null; step = from.get(step) ?? null) {
        path.push(step);
      }
      return path;
    }
    for (const next of neighbours(size, cell)) {
      if (cells[next] === seat && !from.has(next)) {
        from.set(next, cell);
        queue.push(next);
      }
    }
  }
  return [];
}

export const canSwap = (state: HexState) => state.stones === 1 && !state.swapped;

const engine: DuelEngine<HexState, HexMove, HexState> = {
  options: [{ key: 'size', values: ['7', '9', '11'], default: '11' }],
  moveSchema: z.discriminatedUnion('type', [
    z.strictObject({
      type: z.literal('place'),
      cell: z
        .number()
        .int()
        .min(0)
        .max(MAX_SIZE * MAX_SIZE - 1),
    }),
    z.strictObject({ type: z.literal('swap') }),
  ]),

  setup: (options, starter) => {
    const size = Number(options.size);
    return {
      size,
      cells: Array.from({ length: size * size }, () => null),
      rowsSeat: 0,
      turn: starter,
      stones: 0,
      swapped: false,
      last: null,
      path: [],
      winner: null,
    };
  },

  active: (state) => (state.winner === null ? [state.turn] : []),

  move: (state, seat, move) => {
    if (move.type === 'swap') {
      if (!canSwap(state)) return { ok: false, error: 'noSwap' };
      return {
        ok: true,
        state: {
          ...state,
          cells: state.cells.map((owner) => (owner === null ? null : seat)),
          rowsSeat: otherSeat(state.rowsSeat),
          swapped: true,
          turn: otherSeat(seat),
        },
      };
    }
    if (move.cell >= state.cells.length) return { ok: false, error: 'INVALID_MOVE' };
    if (state.cells[move.cell] !== null) return { ok: false, error: 'occupied' };
    const cells = [...state.cells];
    cells[move.cell] = seat;
    const path = connection({ ...state, cells }, seat);
    return {
      ok: true,
      state: {
        ...state,
        cells,
        stones: state.stones + 1,
        last: move.cell,
        path,
        turn: otherSeat(seat),
        winner: path.length > 0 ? seat : null,
      },
    };
  },

  view: (state) => state,
  result: ({ winner }) => (winner === null ? null : { winner }),
};

export default engine;
