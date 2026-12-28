import { z } from 'zod';

import { otherSeat, type DuelEngine, type Seat } from '../../types';

export const SIZE = 6;

export interface Turned {
  /** 0 top left, 1 top right, 2 bottom left, 3 bottom right. */
  quarter: number;
  clockwise: boolean;
}

export interface PentagoState {
  /** `row * 6 + col`, row 0 is at the top. */
  cells: (Seat | null)[];
  turn: Seat;
  step: 'place' | 'turn';
  /** Where the last marble is now, also after turning. */
  last: number | null;
  turned: Turned | null;
  turns: number;
  /** All cells of every five in a row, of both seats. */
  line: number[];
  winner: Seat | 'draw' | null;
}

export type PentagoMove = { type: 'place'; cell: number } | ({ type: 'turn' } & Turned);

export const quarterOf = (cell: number) =>
  Math.floor(cell / SIZE / 3) * 2 + Math.floor((cell % SIZE) / 3);

/** Every five neighbouring cells in a straight line. */
const FIVES: number[][] = Array.from({ length: SIZE * SIZE }, (_, cell) => cell).flatMap((cell) =>
  [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ].flatMap(([dRow, dCol]) => {
    const row = Math.floor(cell / SIZE) + 4 * dRow!;
    const col = (cell % SIZE) + 4 * dCol!;
    if (row >= SIZE || col < 0 || col >= SIZE) return [];
    return [Array.from({ length: 5 }, (_, i) => cell + i * (dRow! * SIZE + dCol!))];
  }),
);

export function fivesOf(cells: PentagoState['cells'], seat: Seat): number[] {
  const found = FIVES.filter((five) => five.every((cell) => cells[cell] === seat)).flat();
  return [...new Set(found)].sort((a, b) => a - b);
}

/** Where a marble ends up when its quarter is turned. */
export function turnedCell(cell: number, { quarter, clockwise }: Turned): number {
  if (quarterOf(cell) !== quarter) return cell;
  const top = Math.floor(quarter / 2) * 3;
  const left = (quarter % 2) * 3;
  const row = Math.floor(cell / SIZE) - top;
  const col = (cell % SIZE) - left;
  const [newRow, newCol] = clockwise ? [col, 2 - row] : [2 - col, row];
  return (top + newRow) * SIZE + left + newCol;
}

export function turnQuarter(cells: PentagoState['cells'], turned: Turned): PentagoState['cells'] {
  const next = [...cells];
  cells.forEach((owner, cell) => (next[turnedCell(cell, turned)] = owner));
  return next;
}

const engine: DuelEngine<PentagoState, PentagoMove, PentagoState> = {
  moveSchema: z.discriminatedUnion('type', [
    z.strictObject({
      type: z.literal('place'),
      cell: z
        .number()
        .int()
        .min(0)
        .max(SIZE * SIZE - 1),
    }),
    z.strictObject({
      type: z.literal('turn'),
      quarter: z.number().int().min(0).max(3),
      clockwise: z.boolean(),
    }),
  ]),

  setup: (_options, starter) => ({
    cells: Array.from({ length: SIZE * SIZE }, () => null),
    turn: starter,
    step: 'place',
    last: null,
    turned: null,
    turns: 0,
    line: [],
    winner: null,
  }),

  active: (state) => (state.winner === null ? [state.turn] : []),

  move: (state, seat, move) => {
    if (move.type === 'place') {
      if (state.step !== 'place') return { ok: false, error: 'turnFirst' };
      if (state.cells[move.cell] !== null) return { ok: false, error: 'occupied' };
      const cells = [...state.cells];
      cells[move.cell] = seat;
      const line = fivesOf(cells, seat);
      return {
        ok: true,
        state: {
          ...state,
          cells,
          last: move.cell,
          turned: null,
          line,
          ...(line.length > 0 ? { winner: seat } : { step: 'turn' }),
        },
      };
    }

    if (state.step !== 'turn') return { ok: false, error: 'placeFirst' };
    const turned: Turned = { quarter: move.quarter, clockwise: move.clockwise };
    const cells = turnQuarter(state.cells, turned);
    const mine = fivesOf(cells, seat);
    const theirs = fivesOf(cells, otherSeat(seat));
    let winner: PentagoState['winner'] = null;
    if (mine.length > 0) winner = theirs.length > 0 ? 'draw' : seat;
    else if (theirs.length > 0) winner = otherSeat(seat);
    else if (cells.every((owner) => owner !== null)) winner = 'draw';
    return {
      ok: true,
      state: {
        cells,
        turn: otherSeat(seat),
        step: 'place',
        last: state.last === null ? null : turnedCell(state.last, turned),
        turned,
        turns: state.turns + 1,
        line: [...mine, ...theirs],
        winner,
      },
    };
  },

  view: (state) => state,
  result: ({ winner }) => (winner === null ? null : { winner }),
};

export default engine;
