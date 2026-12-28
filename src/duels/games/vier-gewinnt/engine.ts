import { z } from 'zod';

import { otherSeat, type DuelEngine, type Seat } from '../../types';

export const COLS = 7;
export const ROWS = 6;

export interface FourState {
  bestOf: number;
  /** Counts from 0. */
  round: number;
  /** Who began the first round. The start alternates from there. */
  starter: Seat;
  wins: [number, number];
  /** `row * COLS + col`, row 0 is at the bottom. */
  cells: (Seat | null)[];
  turn: Seat;
  phase: 'play' | 'roundOver' | 'over';
  last: number | null;
  /** The winning cells, also more than four. */
  line: number[];
  roundWinner: Seat | 'draw' | null;
}

export type FourMove = { type: 'drop'; col: number } | { type: 'next' };

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('drop'),
    col: z
      .number()
      .int()
      .min(0)
      .max(COLS - 1),
  }),
  z.strictObject({ type: z.literal('next') }),
]);

export function landingRow(cells: FourState['cells'], col: number): number | null {
  for (let row = 0; row < ROWS; row++) if (cells[row * COLS + col] === null) return row;
  return null;
}

const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
] as const;

/** All cells of every line of four or more through `cell`. */
export function winningCells(cells: FourState['cells'], cell: number): number[] {
  const seat = cells[cell];
  if (seat === null || seat === undefined) return [];
  const row = Math.floor(cell / COLS);
  const col = cell % COLS;
  const found = new Set<number>();
  for (const [dRow, dCol] of DIRECTIONS) {
    const line = [cell];
    for (const sign of [1, -1]) {
      for (let step = 1; ; step++) {
        const r = row + dRow * step * sign;
        const c = col + dCol * step * sign;
        if (r < 0 || c < 0 || r >= ROWS || c >= COLS || cells[r * COLS + c] !== seat) break;
        line.push(r * COLS + c);
      }
    }
    if (line.length >= 4) line.forEach((index) => found.add(index));
  }
  return [...found].sort((a, b) => a - b);
}

function emptyBoard(): FourState['cells'] {
  return Array.from({ length: ROWS * COLS }, () => null);
}

/** Decided as soon as nobody can catch up in the rounds that are left. */
function isDecided(wins: readonly [number, number], played: number, bestOf: number) {
  return Math.abs(wins[0] - wins[1]) > bestOf - played || played >= bestOf;
}

const engine: DuelEngine<FourState, FourMove, FourState> = {
  options: [{ key: 'bestOf', values: ['1', '3', '5'], default: '1' }],
  moveSchema,

  setup: (options, starter) => ({
    bestOf: Number(options.bestOf),
    round: 0,
    starter,
    wins: [0, 0],
    cells: emptyBoard(),
    turn: starter,
    phase: 'play',
    last: null,
    line: [],
    roundWinner: null,
  }),

  active: (state) => {
    if (state.phase === 'over') return [];
    return state.phase === 'roundOver' ? [0, 1] : [state.turn];
  },

  move: (state, seat, move) => {
    if (move.type === 'next') {
      if (state.phase !== 'roundOver') return { ok: false, error: 'INVALID_MOVE' };
      const round = state.round + 1;
      return {
        ok: true,
        state: {
          ...state,
          round,
          cells: emptyBoard(),
          turn: round % 2 === 0 ? state.starter : otherSeat(state.starter),
          phase: 'play',
          last: null,
          line: [],
          roundWinner: null,
        },
      };
    }

    if (state.phase !== 'play') return { ok: false, error: 'INVALID_MOVE' };
    const row = landingRow(state.cells, move.col);
    if (row === null) return { ok: false, error: 'columnFull' };
    const last = row * COLS + move.col;
    const cells = [...state.cells];
    cells[last] = seat;
    const line = winningCells(cells, last);
    const full = cells.every((cell) => cell !== null);
    if (line.length === 0 && !full) {
      return { ok: true, state: { ...state, cells, last, turn: otherSeat(seat) } };
    }

    const won = line.length > 0;
    const wins: [number, number] = [...state.wins];
    if (won) wins[seat] += 1;
    return {
      ok: true,
      state: {
        ...state,
        cells,
        last,
        line,
        wins,
        roundWinner: won ? seat : 'draw',
        phase: isDecided(wins, state.round + 1, state.bestOf) ? 'over' : 'roundOver',
      },
    };
  },

  view: (state) => state,

  result: ({ phase, wins, bestOf }) => {
    if (phase !== 'over') return null;
    const winner = wins[0] === wins[1] ? 'draw' : wins[0] > wins[1] ? 0 : 1;
    return bestOf > 1 ? { winner, score: wins } : { winner };
  },
};

export default engine;
