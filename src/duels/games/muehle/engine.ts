import { z } from 'zod';

import { otherSeat, type DuelEngine, type Seat } from '../../types';

export const STONES = 9;
export const POINTS = 24;
/** Moves in a row without a capture, both people together, after which the game is a draw. */
export const QUIET_LIMIT = 60;

/** Column and row on a grid of 7 by 7, row 0 at the top. */
export const PLACES: readonly (readonly [number, number])[] = [
  [0, 0],
  [3, 0],
  [6, 0],
  [1, 1],
  [3, 1],
  [5, 1],
  [2, 2],
  [3, 2],
  [4, 2],
  [0, 3],
  [1, 3],
  [2, 3],
  [4, 3],
  [5, 3],
  [6, 3],
  [2, 4],
  [3, 4],
  [4, 4],
  [1, 5],
  [3, 5],
  [5, 5],
  [0, 6],
  [3, 6],
  [6, 6],
];

export const LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [9, 10, 11],
  [12, 13, 14],
  [15, 16, 17],
  [18, 19, 20],
  [21, 22, 23],
  [0, 9, 21],
  [3, 10, 18],
  [6, 11, 15],
  [1, 4, 7],
  [16, 19, 22],
  [8, 12, 17],
  [5, 13, 20],
  [2, 14, 23],
];

export const NEIGHBOURS: readonly (readonly number[])[] = Array.from({ length: POINTS }, (_, at) =>
  LINES.flatMap(([a, b, c]) => {
    if (at === b) return [a, c];
    return at === a || at === c ? [b] : [];
  }),
);

type Cells = readonly (Seat | null)[];

export interface MuehleState {
  cells: (Seat | null)[];
  /** Stones that are not on the board yet. */
  hand: [number, number];
  turn: Seat;
  /** `turn` has closed a mill and takes a stone now. */
  taking: boolean;
  /** Counts every placed or moved stone. */
  ply: number;
  last: { seat: Seat; from: number | null; to: number; taken: number | null } | null;
  /** The points of the mills closed by the last move. */
  mill: number[];
  /** Moves since the last capture, counted once all stones are placed. */
  quiet: number;
  /** Positions since the last capture, to notice repetitions. */
  seen: string[];
  winner: Seat | 'draw' | null;
  reason: 'few' | 'blocked' | 'repetition' | 'quiet' | null;
}

export type MuehleMove =
  | { type: 'place'; to: number }
  | { type: 'move'; from: number; to: number }
  | { type: 'take'; at: number };

const point = z
  .number()
  .int()
  .min(0)
  .max(POINTS - 1);

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('place'), to: point }),
  z.strictObject({ type: z.literal('move'), from: point, to: point }),
  z.strictObject({ type: z.literal('take'), at: point }),
]);

export function countOf(cells: Cells, seat: Seat): number {
  return cells.filter((cell) => cell === seat).length;
}

/** The points of every mill that runs through `at`. */
export function millPoints(cells: Cells, at: number): number[] {
  const owner = cells[at];
  if (owner === null || owner === undefined) return [];
  const lines = LINES.filter((line) => line.includes(at) && line.every((p) => cells[p] === owner));
  return [...new Set(lines.flat())].sort((a, b) => a - b);
}

/** Stones of `seat` the other person may take: none from a mill, unless all are in mills. */
export function takeable(cells: Cells, seat: Seat): number[] {
  const own = cells.flatMap((cell, at) => (cell === seat ? [at] : []));
  const free = own.filter((at) => millPoints(cells, at).length === 0);
  return free.length > 0 ? free : own;
}

export function canJump({ cells, hand }: Pick<MuehleState, 'cells' | 'hand'>, seat: Seat) {
  return hand[seat] === 0 && countOf(cells, seat) === 3;
}

/** Where the stone at `from` may go. */
export function targets(state: Pick<MuehleState, 'cells' | 'hand'>, from: number): number[] {
  const owner = state.cells[from];
  if (owner === null || owner === undefined || state.hand[owner] > 0) return [];
  if (!canJump(state, owner)) {
    return (NEIGHBOURS[from] ?? []).filter((to) => state.cells[to] === null);
  }
  return state.cells.flatMap((cell, to) => (cell === null ? [to] : []));
}

function isStuck(state: MuehleState, seat: Seat) {
  if (state.hand[seat] > 0) return false;
  return !state.cells.some((cell, at) => cell === seat && targets(state, at).length > 0);
}

function finish(
  state: MuehleState,
  winner: Seat | 'draw',
  reason: NonNullable<MuehleState['reason']>,
): MuehleState {
  return { ...state, taking: false, winner, reason };
}

/** Hands the turn over and checks everything that can end the game. */
function endTurn(state: MuehleState): MuehleState {
  const seat = state.turn;
  const next = otherSeat(seat);
  if (state.hand[next] + countOf(state.cells, next) < 3) return finish(state, seat, 'few');
  const passed: MuehleState = { ...state, turn: next, taking: false };
  if (isStuck(passed, next)) return finish(passed, seat, 'blocked');
  if (passed.hand[0] + passed.hand[1] > 0) return passed;

  const key = `${passed.cells.map((cell) => cell ?? '.').join('')}${next}`;
  const seen = [...passed.seen, key];
  if (seen.filter((other) => other === key).length >= 3) {
    return finish({ ...passed, seen }, 'draw', 'repetition');
  }
  if (passed.quiet >= QUIET_LIMIT) return finish({ ...passed, seen }, 'draw', 'quiet');
  return { ...passed, seen };
}

const engine: DuelEngine<MuehleState, MuehleMove, MuehleState> = {
  moveSchema,

  setup: (_options, starter) => ({
    cells: Array.from({ length: POINTS }, () => null),
    hand: [STONES, STONES],
    turn: starter,
    taking: false,
    ply: 0,
    last: null,
    mill: [],
    quiet: 0,
    seen: [],
    winner: null,
    reason: null,
  }),

  active: (state) => (state.winner === null ? [state.turn] : []),

  move: (state, seat, move) => {
    if (state.taking) {
      if (move.type !== 'take') return { ok: false, error: 'takeFirst' };
      const other = otherSeat(seat);
      if (state.cells[move.at] !== other) return { ok: false, error: 'notTheirStone' };
      if (!takeable(state.cells, other).includes(move.at)) return { ok: false, error: 'inMill' };
      const cells = [...state.cells];
      cells[move.at] = null;
      const last = state.last && { ...state.last, taken: move.at };
      return { ok: true, state: endTurn({ ...state, cells, last, quiet: 0, seen: [] }) };
    }

    if (move.type === 'take') return { ok: false, error: 'INVALID_MOVE' };
    const cells = [...state.cells];
    const hand: [number, number] = [...state.hand];
    let from: number | null = null;
    if (move.type === 'place') {
      if (hand[seat] === 0) return { ok: false, error: 'INVALID_MOVE' };
      if (cells[move.to] !== null) return { ok: false, error: 'occupied' };
      hand[seat] -= 1;
    } else {
      if (hand[seat] > 0) return { ok: false, error: 'placeFirst' };
      if (cells[move.from] !== seat) return { ok: false, error: 'INVALID_MOVE' };
      if (cells[move.to] !== null) return { ok: false, error: 'occupied' };
      if (!targets(state, move.from).includes(move.to)) return { ok: false, error: 'tooFar' };
      from = move.from;
      cells[from] = null;
    }
    cells[move.to] = seat;
    const mill = millPoints(cells, move.to);
    const next: MuehleState = {
      ...state,
      cells,
      hand,
      mill,
      ply: state.ply + 1,
      last: { seat, from, to: move.to, taken: null },
      quiet: from === null ? 0 : state.quiet + 1,
    };
    return { ok: true, state: mill.length > 0 ? { ...next, taking: true } : endTurn(next) };
  },

  // The history is only for the repetition rule, nobody has to download it.
  view: (state) => ({ ...state, seen: [] }),

  result: ({ winner }) => (winner === null ? null : { winner }),
};

export default engine;
