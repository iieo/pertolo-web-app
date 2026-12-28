import { z } from 'zod';

import { otherSeat, type DuelEngine, type Seat } from '../../types';

export type BoardOwner = Seat | 'draw' | null;

export interface UltimateState {
  /** `board * 9 + square`, both from the top left row by row. */
  cells: (Seat | null)[];
  boards: BoardOwner[];
  /** The one board that must be played, null means free choice. */
  next: number | null;
  turn: Seat;
  last: number | null;
  /** The three winning boards. */
  line: number[];
  winner: Seat | 'draw' | null;
}

export type UltimateMove = { type: 'mark'; cell: number };

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
] as const;

function wonLines(squares: readonly BoardOwner[], seat: Seat) {
  return LINES.filter((line) => line.every((square) => squares[square] === seat));
}

export function isAllowed(state: UltimateState, cell: number): boolean {
  const board = Math.floor(cell / 9);
  return (
    state.winner === null &&
    state.cells[cell] === null &&
    state.boards[board] === null &&
    (state.next === null || state.next === board)
  );
}

/** The state after a legal mark. */
export function afterMark(state: UltimateState, seat: Seat, cell: number): UltimateState {
  const board = Math.floor(cell / 9);
  const cells = [...state.cells];
  cells[cell] = seat;
  const squares = cells.slice(board * 9, board * 9 + 9);
  const boards = [...state.boards];
  if (wonLines(squares, seat).length > 0) boards[board] = seat;
  else if (squares.every((square) => square !== null)) boards[board] = 'draw';
  const target = cell % 9;
  const line = [...new Set(wonLines(boards, seat).flat())].sort((a, b) => a - b);
  return {
    cells,
    boards,
    next: boards[target] === null ? target : null,
    turn: otherSeat(seat),
    last: cell,
    line,
    winner: line.length > 0 ? seat : boards.every((owner) => owner !== null) ? 'draw' : null,
  };
}

const engine: DuelEngine<UltimateState, UltimateMove, UltimateState> = {
  moveSchema: z.strictObject({ type: z.literal('mark'), cell: z.number().int().min(0).max(80) }),

  setup: (_options, starter) => ({
    cells: Array.from({ length: 81 }, () => null),
    boards: Array.from({ length: 9 }, () => null),
    next: null,
    turn: starter,
    last: null,
    line: [],
    winner: null,
  }),

  active: (state) => (state.winner === null ? [state.turn] : []),

  move: (state, seat, { cell }) => {
    const board = Math.floor(cell / 9);
    if (state.boards[board] !== null) return { ok: false, error: 'boardDone' };
    if (state.next !== null && state.next !== board) return { ok: false, error: 'wrongBoard' };
    if (state.cells[cell] !== null) return { ok: false, error: 'occupied' };
    return { ok: true, state: afterMark(state, seat, cell) };
  },

  view: (state) => state,
  result: ({ winner }) => (winner === null ? null : { winner }),
};

export default engine;
