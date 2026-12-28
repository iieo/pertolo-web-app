import { z } from 'zod';

import { type DuelEngine, otherSeat, type Seat } from '../../types';
import type { Exhibit, LockKind, LockShape } from './exhibits';
import { ROOM_IDS, type RoomId, ROOMS } from './rooms';
import type { BuiltRoom, Side } from './rooms/types';

export const HINTS = 3;
/** A wrong answer jams the lock, longer every time, so that trying is slower than talking. */
const JAM_STEP = 5_000;
const JAM_MAX = 30_000;

export interface RoomState {
  room: RoomId;
  /** Who is on side a. */
  a: Seat;
  built: BuiltRoom;
  /** In the order they were solved. */
  solved: string[];
  /** Hints taken by puzzle. */
  hints: Record<string, number>;
  jams: Record<string, { fails: number; until: number }>;
  startedAt: number;
  endedAt: number | null;
  last: { count: number; puzzle: string; outcome: 'solved' | 'wrong' | 'hint' } | null;
}

export type RoomMove =
  | { type: 'try'; puzzle: string; answer: string[] }
  | { type: 'hint'; puzzle: string };

export interface LockView extends LockShape {
  puzzle: string;
  /** Only once it is open. */
  answer: string[] | null;
  /** Only once it is open. */
  seal: number | null;
  jammedUntil: number;
}

export interface ThingView {
  id: string;
  /** Came with the puzzle solved last. */
  fresh: boolean;
  exhibit: Exhibit | null;
  lock: LockView | null;
}

export interface HintView {
  puzzle: string;
  taken: number;
  /** Only with the last hint. */
  answer: string[] | null;
  kind: LockKind;
}

export interface RoomView {
  room: RoomId;
  side: Side;
  things: ThingView[];
  solved: string[];
  total: number;
  /** Puzzles that can be solved right now. */
  hints: HintView[];
  hintsTaken: number;
  mistakes: number;
  minutes: number | null;
  last: RoomState['last'];
}

/** The bells offer only the five that hang there. */
function shapeOf(state: RoomState, puzzle: string): LockShape {
  const { lock } = ROOMS[state.room].puzzles.find((p) => p.id === puzzle)!;
  const exhibit = state.built.exhibits[puzzle];
  return exhibit?.type === 'bells'
    ? { ...lock, options: exhibit.items.map((bell) => bell.object) }
    : lock;
}

const sideOf = (state: RoomState, seat: Seat): Side => (seat === state.a ? 'a' : 'b');

const engine: DuelEngine<RoomState, RoomMove, RoomView> = {
  options: [{ key: 'room', values: ROOM_IDS, default: 'lighthouse' }],

  moveSchema: z.discriminatedUnion('type', [
    z.strictObject({
      type: z.literal('try'),
      puzzle: z.string().max(20),
      answer: z.array(z.string().max(12)).min(1).max(9),
    }),
    z.strictObject({ type: z.literal('hint'), puzzle: z.string().max(20) }),
  ]),

  setup: (options, starter, ctx) => {
    const room = ROOM_IDS.find((id) => id === options.room) ?? 'lighthouse';
    return {
      room,
      a: starter,
      built: ROOMS[room].build(ctx.random),
      solved: [],
      hints: {},
      jams: {},
      startedAt: ctx.now,
      endedAt: null,
      last: null,
    };
  },

  active: (state) => (state.endedAt === null ? [state.a, otherSeat(state.a)] : []),

  move: (state, seat, move, ctx) => {
    const { puzzles, things } = ROOMS[state.room];
    const puzzle = puzzles.find((p) => p.id === move.puzzle);
    if (!puzzle || state.solved.includes(puzzle.id)) return { ok: false, error: 'INVALID_MOVE' };
    const count = (state.last?.count ?? 0) + 1;

    if (move.type === 'hint') {
      const taken = state.hints[puzzle.id] ?? 0;
      if (taken >= HINTS || !puzzle.needs.every((id) => state.solved.includes(id))) {
        return { ok: false, error: 'INVALID_MOVE' };
      }
      return {
        ok: true,
        state: {
          ...state,
          hints: { ...state.hints, [puzzle.id]: taken + 1 },
          last: { count, puzzle: puzzle.id, outcome: 'hint' },
        },
      };
    }

    const thing = things.find((t) => t.lock === puzzle.id)!;
    const shape = shapeOf(state, puzzle.id);
    const { answer } = move;
    const reachable =
      thing.side === sideOf(state, seat) && (!thing.after || state.solved.includes(thing.after));
    const wellFormed =
      answer.length === shape.slots &&
      answer.every((part) => shape.options.includes(part)) &&
      (!shape.unique || new Set(answer).size === answer.length);
    if (!reachable || !wellFormed) return { ok: false, error: 'INVALID_MOVE' };
    const jam = state.jams[puzzle.id];
    if (jam && ctx.now < jam.until) return { ok: false, error: 'JAMMED' };

    if (answer.some((part, i) => part !== state.built.answers[puzzle.id]![i])) {
      const fails = (jam?.fails ?? 0) + 1;
      const until = ctx.now + Math.min(JAM_MAX, fails * JAM_STEP);
      return {
        ok: true,
        state: {
          ...state,
          jams: { ...state.jams, [puzzle.id]: { fails, until } },
          last: { count, puzzle: puzzle.id, outcome: 'wrong' },
        },
      };
    }
    const solved = [...state.solved, puzzle.id];
    return {
      ok: true,
      state: {
        ...state,
        solved,
        endedAt: puzzle === puzzles.at(-1) ? ctx.now : null,
        last: { count, puzzle: puzzle.id, outcome: 'solved' },
      },
    };
  },

  view: (state, seat) => {
    const { puzzles, things } = ROOMS[state.room];
    const { answers, exhibits, seals } = state.built;
    const side = sideOf(state, seat);
    const isSolved = (id: string) => state.solved.includes(id);
    return {
      room: state.room,
      side,
      things: things
        .filter((thing) => thing.side === side && (!thing.after || isSolved(thing.after)))
        .map(({ id, after, lock }) => ({
          id,
          fresh: after !== undefined && after === state.solved.at(-1),
          exhibit: exhibits[id] ?? null,
          lock: lock
            ? {
                ...shapeOf(state, lock),
                puzzle: lock,
                answer: isSolved(lock) ? answers[lock]! : null,
                seal: isSolved(lock) ? (seals?.[lock] ?? null) : null,
                jammedUntil: state.jams[lock]?.until ?? 0,
              }
            : null,
        })),
      solved: state.solved,
      total: puzzles.length,
      hints: puzzles
        .filter((p) => !isSolved(p.id) && p.needs.every(isSolved))
        .map((p) => {
          const taken = state.hints[p.id] ?? 0;
          return {
            puzzle: p.id,
            taken,
            answer: taken >= HINTS ? answers[p.id]! : null,
            kind: p.lock.kind,
          };
        }),
      hintsTaken: Object.values(state.hints).reduce((sum, n) => sum + n, 0),
      mistakes: Object.values(state.jams).reduce((sum, jam) => sum + jam.fails, 0),
      minutes:
        state.endedAt === null
          ? null
          : Math.max(1, Math.round((state.endedAt - state.startedAt) / 60_000)),
      last: state.last,
    };
  },

  result: (state) => (state.endedAt === null ? null : { team: 'won' }),
};

export default engine;
