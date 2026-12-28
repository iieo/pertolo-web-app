import { z } from 'zod';

import { otherSeat, type DuelEngine, type Seat } from '../../types';

export const MAX_SIZE = 15;

export interface GomokuState {
  size: number;
  /** `row * size + col`, row 0 is at the top. */
  cells: (Seat | null)[];
  turn: Seat;
  last: number | null;
  /** The winning stones, also more than five. */
  line: number[];
  winner: Seat | 'draw' | null;
}

export type GomokuMove = { type: 'place'; cell: number };

const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
] as const;

/** All stones of every row of five or more through `cell`. */
export function winningLine(cells: GomokuState['cells'], size: number, cell: number): number[] {
  const seat = cells[cell];
  if (seat === null || seat === undefined) return [];
  const row = Math.floor(cell / size);
  const col = cell % size;
  const found = new Set<number>();
  for (const [dRow, dCol] of DIRECTIONS) {
    const line = [cell];
    for (const sign of [1, -1]) {
      for (let step = 1; ; step++) {
        const r = row + dRow * step * sign;
        const c = col + dCol * step * sign;
        if (r < 0 || c < 0 || r >= size || c >= size || cells[r * size + c] !== seat) break;
        line.push(r * size + c);
      }
    }
    if (line.length >= 5) line.forEach((index) => found.add(index));
  }
  return [...found].sort((a, b) => a - b);
}

const engine: DuelEngine<GomokuState, GomokuMove, GomokuState> = {
  options: [{ key: 'size', values: ['13', '15'], default: '15' }],
  moveSchema: z.strictObject({
    type: z.literal('place'),
    cell: z
      .number()
      .int()
      .min(0)
      .max(MAX_SIZE * MAX_SIZE - 1),
  }),

  setup: (options, starter) => {
    const size = Number(options.size);
    return {
      size,
      cells: Array.from({ length: size * size }, () => null),
      turn: starter,
      last: null,
      line: [],
      winner: null,
    };
  },

  active: (state) => (state.winner === null ? [state.turn] : []),

  move: (state, seat, { cell }) => {
    if (cell >= state.cells.length) return { ok: false, error: 'INVALID_MOVE' };
    if (state.cells[cell] !== null) return { ok: false, error: 'occupied' };
    const cells = [...state.cells];
    cells[cell] = seat;
    const line = winningLine(cells, state.size, cell);
    const full = cells.every((owner) => owner !== null);
    return {
      ok: true,
      state: {
        ...state,
        cells,
        last: cell,
        line,
        turn: otherSeat(seat),
        winner: line.length > 0 ? seat : full ? 'draw' : null,
      },
    };
  },

  view: (state) => state,
  result: ({ winner }) => (winner === null ? null : { winner }),
};

export default engine;
