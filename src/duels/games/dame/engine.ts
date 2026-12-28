import { z } from 'zod';

import { otherSeat, type DuelEngine, type Seat } from '../../types';

export const SIZE = 8;
export const SQUARES = SIZE * SIZE;
/** Moves in a row, both people together, without a capture and without moving a man. */
export const QUIET_LIMIT = 40;

export interface Piece {
  seat: Seat;
  king: boolean;
}

/** One whole turn: the start square and every square the piece lands on. */
export interface Route {
  path: number[];
  captures: number[];
}

type Cells = readonly (Piece | null)[];

export interface DameState {
  /** `row * 8 + col`. Row 0 is the home row of `first`, square 0 (a1) is dark. */
  cells: (Piece | null)[];
  /** Who began. Moves up the rows. */
  first: Seat;
  turn: Seat;
  ply: number;
  /** `kings` says for every captured piece if it was a king. */
  last: (Route & { seat: Seat; crowned: boolean; kings: boolean[] }) | null;
  quiet: number;
  /** Positions since the last capture or move of a man. */
  seen: string[];
  winner: Seat | 'draw' | null;
  reason: 'captured' | 'blocked' | 'repetition' | 'quiet' | null;
  /** On one phone the board turns to the person whose turn it is. */
  turning: boolean;
}

export type DameMove = { type: 'move'; path: number[] };

const moveSchema = z.strictObject({
  type: z.literal('move'),
  path: z
    .array(
      z
        .number()
        .int()
        .min(0)
        .max(SQUARES - 1),
    )
    .min(2)
    .max(13),
});

export const isDark = (square: number) => (Math.floor(square / SIZE) + (square % SIZE)) % 2 === 0;

function step(square: number, dRow: number, dCol: number): number | null {
  const row = Math.floor(square / SIZE) + dRow;
  const col = (square % SIZE) + dCol;
  return row < 0 || col < 0 || row >= SIZE || col >= SIZE ? null : row * SIZE + col;
}

const DIAGONALS = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

function directions(piece: Piece, first: Seat) {
  if (piece.king) return DIAGONALS;
  const forward = piece.seat === first ? 1 : -1;
  return DIAGONALS.filter(([dRow]) => dRow === forward);
}

/** All single jumps of `piece` from `square`. Captured pieces stay on the board until the end. */
function jumps(cells: Cells, first: Seat, piece: Piece, square: number, taken: readonly number[]) {
  const found: { over: number; to: number }[] = [];
  for (const [dRow, dCol] of directions(piece, first)) {
    let at = step(square, dRow, dCol);
    if (piece.king) while (at !== null && !cells[at]) at = step(at, dRow, dCol);
    if (at === null || !cells[at] || cells[at]?.seat === piece.seat || taken.includes(at)) continue;
    const over = at;
    for (let to = step(over, dRow, dCol); to !== null && !cells[to]; to = step(to, dRow, dCol)) {
      found.push({ over, to });
      if (!piece.king) break;
    }
  }
  return found;
}

/** Every complete turn of `seat`. If anything can be captured, only captures are in the list. */
export function legalRoutes({ cells, first }: Pick<DameState, 'cells' | 'first'>, seat: Seat) {
  const captures: Route[] = [];
  const quiet: Route[] = [];

  cells.forEach((piece, start) => {
    if (piece?.seat !== seat) return;
    // The moving piece has left its square, so it may cross or reach it again.
    const board = cells.map((other, at) => (at === start ? null : other));
    const follow = (path: number[], taken: number[]) => {
      const next = jumps(board, first, piece, path[path.length - 1]!, taken);
      if (next.length === 0 && taken.length > 0) captures.push({ path, captures: taken });
      for (const { over, to } of next) follow([...path, to], [...taken, over]);
    };
    follow([start], []);

    for (const [dRow, dCol] of directions(piece, first)) {
      for (let to = step(start, dRow, dCol); to !== null && !cells[to]; to = step(to, dRow, dCol)) {
        quiet.push({ path: [start, to], captures: [] });
        if (!piece.king) break;
      }
    }
  });
  return captures.length > 0 ? captures : quiet;
}

function positionKey(cells: Cells, turn: Seat) {
  return (
    cells
      .filter((_, square) => isDark(square))
      .map((piece) => (piece ? 'abAB'[piece.seat + (piece.king ? 2 : 0)] : '.'))
      .join('') + turn
  );
}

const engine: DuelEngine<DameState, DameMove, DameState> = {
  options: [{ key: 'board', values: ['fixed', 'turn'], default: 'fixed' }],
  moveSchema,

  setup: (options, starter) => {
    const cells = Array.from({ length: SQUARES }, (_, square): Piece | null => {
      if (!isDark(square)) return null;
      const row = Math.floor(square / SIZE);
      if (row < 3) return { seat: starter, king: false };
      return row > 4 ? { seat: otherSeat(starter), king: false } : null;
    });
    return {
      cells,
      first: starter,
      turn: starter,
      ply: 0,
      last: null,
      quiet: 0,
      seen: [positionKey(cells, starter)],
      winner: null,
      reason: null,
      turning: options.board === 'turn',
    };
  },

  active: (state) => (state.winner === null ? [state.turn] : []),

  move: (state, seat, move) => {
    const [from] = move.path;
    const piece = from === undefined ? null : state.cells[from];
    if (from === undefined || !piece || piece.seat !== seat) {
      return { ok: false, error: 'INVALID_MOVE' };
    }
    const routes = legalRoutes(state, seat);
    const same = (route: Route) => move.path.every((square, i) => route.path[i] === square);
    const route = routes.find((r) => r.path.length === move.path.length && same(r));
    if (!route) {
      if (routes.some(same)) return { ok: false, error: 'keepCapturing' };
      return { ok: false, error: routes[0]?.captures.length ? 'mustCapture' : 'INVALID_MOVE' };
    }

    const to = route.path[route.path.length - 1]!;
    const homeRow = seat === state.first ? SIZE - 1 : 0;
    const crowned = !piece.king && Math.floor(to / SIZE) === homeRow;
    const cells = [...state.cells];
    cells[from] = null;
    for (const square of route.captures) cells[square] = null;
    cells[to] = { seat, king: piece.king || crowned };

    const turn = otherSeat(seat);
    const calm = piece.king && route.captures.length === 0;
    const key = positionKey(cells, turn);
    const seen = calm ? [...state.seen, key] : [key];
    const next: DameState = {
      ...state,
      cells,
      turn,
      ply: state.ply + 1,
      last: {
        ...route,
        seat,
        crowned,
        kings: route.captures.map((square) => state.cells[square]?.king === true),
      },
      quiet: calm ? state.quiet + 1 : 0,
      seen,
    };
    const end = (winner: Seat | 'draw', reason: DameState['reason']) => ({
      ok: true as const,
      state: { ...next, winner, reason },
    });
    if (!cells.some((other) => other?.seat === turn)) return end(seat, 'captured');
    if (legalRoutes(next, turn).length === 0) return end(seat, 'blocked');
    if (seen.filter((other) => other === key).length >= 3) return end('draw', 'repetition');
    if (next.quiet >= QUIET_LIMIT) return end('draw', 'quiet');
    return { ok: true, state: next };
  },

  // The history is only for the repetition rule, nobody has to download it.
  view: (state) => ({ ...state, seen: [] }),

  result: ({ winner }) => (winner === null ? null : { winner }),
};

export default engine;
