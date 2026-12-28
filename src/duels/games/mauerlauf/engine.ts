import { z } from 'zod';

import { otherSeat, type DuelEngine, type Seat } from '../../types';

export const SIZE = 9;
export const SQUARES = SIZE * SIZE;
export const WALLS = 10;

/**
 * A wall is two squares long. Its middle is the corner above and to the right of square
 * (`row`, `col`). `h` lies flat and blocks the way up and down, `v` stands upright.
 */
export interface Wall {
  row: number;
  col: number;
  dir: 'h' | 'v';
}

export interface MauerState {
  /** Square of each person, `row * 9 + col`. Row 0 is the home row of seat 0. */
  pawns: [number, number];
  walls: Wall[];
  /** Walls each person still has. */
  left: [number, number];
  turn: Seat;
  ply: number;
  last: (({ type: 'step'; from: number; to: number } | { type: 'wall' }) & { seat: Seat }) | null;
  /** Positions since the last wall. */
  seen: string[];
  winner: Seat | 'draw' | null;
  /** On one phone the board turns to the person whose turn it is. */
  turning: boolean;
}

export type MauerMove = { type: 'step'; to: number } | ({ type: 'wall' } & Wall);

const corner = z
  .number()
  .int()
  .min(0)
  .max(SIZE - 2);

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('step'),
    to: z
      .number()
      .int()
      .min(0)
      .max(SQUARES - 1),
  }),
  z.strictObject({ type: z.literal('wall'), row: corner, col: corner, dir: z.enum(['h', 'v']) }),
]);

export const goalRow = (seat: Seat) => (seat === 0 ? SIZE - 1 : 0);
const rowOf = (square: number) => Math.floor(square / SIZE);

type Direction = readonly [number, number];
const UP: Direction = [1, 0];
const DOWN: Direction = [-1, 0];
const RIGHT: Direction = [0, 1];
const LEFT: Direction = [0, -1];
const DIRECTIONS = [UP, DOWN, RIGHT, LEFT];

/** The square next to `square`, or null at the edge or behind a wall. */
type Go = (square: number, direction: Direction) => number | null;

function walker(walls: readonly Wall[]): Go {
  const closedUp = new Set<number>();
  const closedRight = new Set<number>();
  for (const { row, col, dir } of walls) {
    const square = row * SIZE + col;
    if (dir === 'h') closedUp.add(square).add(square + 1);
    else closedRight.add(square).add(square + SIZE);
  }
  return (square, [dRow, dCol]) => {
    const row = rowOf(square) + dRow;
    const col = (square % SIZE) + dCol;
    if (row < 0 || col < 0 || row >= SIZE || col >= SIZE) return null;
    const next = row * SIZE + col;
    const closed =
      dCol === 0 ? closedUp.has(Math.min(square, next)) : closedRight.has(Math.min(square, next));
    return closed ? null : next;
  };
}

/** Steps to the goal row, without counting the other person. null if every way is closed. */
export function distance(walls: readonly Wall[], from: number, goal: number): number | null {
  const go = walker(walls);
  const visited = new Set([from]);
  let edge = [from];
  for (let steps = 0; edge.length > 0; steps++) {
    if (edge.some((square) => rowOf(square) === goal)) return steps;
    const next: number[] = [];
    for (const square of edge) {
      for (const direction of DIRECTIONS) {
        const to = go(square, direction);
        if (to === null || visited.has(to)) continue;
        visited.add(to);
        next.push(to);
      }
    }
    edge = next;
  }
  return null;
}

export function legalSteps({ walls, pawns }: Pick<MauerState, 'walls' | 'pawns'>, seat: Seat) {
  const go = walker(walls);
  const from = pawns[seat];
  const other = pawns[otherSeat(seat)];
  const found: number[] = [];
  for (const direction of DIRECTIONS) {
    const next = go(from, direction);
    if (next === null) continue;
    if (next !== other) {
      found.push(next);
      continue;
    }
    const behind = go(other, direction);
    if (behind !== null) {
      found.push(behind);
      continue;
    }
    for (const side of direction[0] === 0 ? [UP, DOWN] : [LEFT, RIGHT]) {
      const beside = go(other, side);
      if (beside !== null) found.push(beside);
    }
  }
  return found;
}

/** Why this wall cannot stand here, or null. */
export function wallError(
  { walls, pawns, left }: Pick<MauerState, 'walls' | 'pawns' | 'left'>,
  seat: Seat,
  { row, col, dir }: Wall,
): 'noWalls' | 'wallThere' | 'wallCloses' | null {
  if (left[seat] === 0) return 'noWalls';
  const clash = walls.some((wall) => {
    const along = dir === 'h' ? Math.abs(wall.col - col) : Math.abs(wall.row - row);
    const across = dir === 'h' ? wall.row - row : wall.col - col;
    return across === 0 && (along === 0 || (along === 1 && wall.dir === dir));
  });
  if (clash) return 'wallThere';
  const after = [...walls, { row, col, dir }];
  const open = distance(after, pawns[0], goalRow(0)) !== null;
  return open && distance(after, pawns[1], goalRow(1)) !== null ? null : 'wallCloses';
}

const HOME: [number, number] = [4, (SIZE - 1) * SIZE + 4];
const positionKey = (pawns: readonly number[], turn: Seat) => `${pawns.join()},${turn}`;

const engine: DuelEngine<MauerState, MauerMove, MauerState> = {
  options: [{ key: 'board', values: ['fixed', 'turn'], default: 'fixed' }],
  moveSchema,

  setup: (options, starter) => ({
    pawns: HOME,
    walls: [],
    left: [WALLS, WALLS],
    turn: starter,
    ply: 0,
    last: null,
    seen: [positionKey(HOME, starter)],
    winner: null,
    turning: options.board === 'turn',
  }),

  active: (state) => (state.winner === null ? [state.turn] : []),

  move: (state, seat, move) => {
    const ply = state.ply + 1;
    const other = otherSeat(seat);
    let next: MauerState;

    if (move.type === 'wall') {
      const { row, col, dir } = move;
      const wall: Wall = { row, col, dir };
      const error = wallError(state, seat, wall);
      if (error) return { ok: false, error };
      const left: [number, number] = [...state.left];
      left[seat] -= 1;
      const walls = [...state.walls, wall];
      next = { ...state, walls, left, ply, last: { type: 'wall', seat }, seen: [] };
    } else {
      if (!legalSteps(state, seat).includes(move.to)) return { ok: false, error: 'badStep' };
      const pawns: [number, number] = [...state.pawns];
      pawns[seat] = move.to;
      const last = { type: 'step' as const, seat, from: state.pawns[seat], to: move.to };
      next = { ...state, pawns, ply, last };
      if (rowOf(move.to) === goalRow(seat)) {
        return { ok: true, state: { ...next, winner: seat } };
      }
    }

    // Nobody can get stuck: if the only way out is the square of the other person, that person has
    // another way out, and then a jump or a step past them is allowed.
    const key = positionKey(next.pawns, other);
    const seen = [...next.seen, key];
    const repeated = seen.filter((old) => old === key).length >= 3;
    return { ok: true, state: { ...next, turn: other, seen, winner: repeated ? 'draw' : null } };
  },

  // The history is only for the repetition rule, nobody has to download it.
  view: (state) => ({ ...state, seen: [] }),

  result: ({ winner }) => (winner === null ? null : { winner }),
};

export default engine;
