import { z } from 'zod';

import { otherSeat, type DuelEngine, type Seat } from '../../types';

export const SIZE = 8;
export const SQUARES = SIZE * SIZE;

type Cells = readonly (Seat | null)[];

export interface ReversiState {
  /** `row * 8 + col`, row 0 at the top. */
  cells: (Seat | null)[];
  turn: Seat;
  ply: number;
  last: { seat: Seat; at: number; flipped: number[] } | null;
  /** Had no move after the last one and was skipped. */
  passed: Seat | null;
  over: boolean;
}

export type ReversiMove = { type: 'place'; at: number };

const moveSchema = z.strictObject({
  type: z.literal('place'),
  at: z
    .number()
    .int()
    .min(0)
    .max(SQUARES - 1),
});

const DIRECTIONS = [-1, 0, 1].flatMap((dRow) =>
  [-1, 0, 1].flatMap((dCol) => (dRow === 0 && dCol === 0 ? [] : [[dRow, dCol] as const])),
);

/** The discs that turn over when `seat` plays `at`. Empty means the move is not allowed. */
export function flips(cells: Cells, seat: Seat, at: number): number[] {
  if (cells[at] !== null) return [];
  const startRow = Math.floor(at / SIZE);
  const startCol = at % SIZE;
  return DIRECTIONS.flatMap(([dRow, dCol]) => {
    const line: number[] = [];
    for (let n = 1; ; n++) {
      const row = startRow + dRow * n;
      const col = startCol + dCol * n;
      if (row < 0 || col < 0 || row >= SIZE || col >= SIZE) return [];
      const owner = cells[row * SIZE + col];
      if (owner === seat) return line;
      if (owner !== otherSeat(seat)) return [];
      line.push(row * SIZE + col);
    }
  });
}

export function legalPlaces(cells: Cells, seat: Seat): number[] {
  return cells.flatMap((_, at) => (flips(cells, seat, at).length > 0 ? [at] : []));
}

export function counts(cells: Cells): [number, number] {
  return [cells.filter((cell) => cell === 0).length, cells.filter((cell) => cell === 1).length];
}

const engine: DuelEngine<ReversiState, ReversiMove, ReversiState> = {
  moveSchema,

  setup: (_options, starter) => {
    const cells: (Seat | null)[] = Array.from({ length: SQUARES }, () => null);
    cells[28] = cells[35] = starter;
    cells[27] = cells[36] = otherSeat(starter);
    return { cells, turn: starter, ply: 0, last: null, passed: null, over: false };
  },

  active: (state) => (state.over ? [] : [state.turn]),

  move: (state, seat, { at }) => {
    if (state.cells[at] !== null) return { ok: false, error: 'occupied' };
    const flipped = flips(state.cells, seat, at);
    if (flipped.length === 0) return { ok: false, error: 'noFlip' };
    const cells = [...state.cells];
    for (const square of [at, ...flipped]) cells[square] = seat;

    const other = otherSeat(seat);
    const otherCan = legalPlaces(cells, other).length > 0;
    const over = !otherCan && legalPlaces(cells, seat).length === 0;
    return {
      ok: true,
      state: {
        cells,
        turn: otherCan ? other : seat,
        ply: state.ply + 1,
        last: { seat, at, flipped },
        passed: otherCan || over ? null : other,
        over,
      },
    };
  },

  view: (state) => state,

  result: ({ over, cells }) => {
    if (!over) return null;
    const score = counts(cells);
    return { winner: score[0] === score[1] ? 'draw' : score[0] > score[1] ? 0 : 1, score };
  },
};

export default engine;
