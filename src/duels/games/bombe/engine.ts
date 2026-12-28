import { z } from 'zod';

import { shuffled } from '../../kit/random';
import { type DuelEngine, otherSeat, type Seat } from '../../types';
import {
  type Action,
  type Chapters,
  ECHO_COLORS,
  type Facts,
  judge,
  type Kind,
  KINDS,
  makeChapters,
  makeFacts,
  makePuzzle,
  type Puzzle,
  WAYS,
} from './modules';

export const MAX_MISTAKES = 3;

export const LEVELS = {
  easy: { modules: 3, seconds: 300 },
  medium: { modules: 5, seconds: 420 },
  hard: { modules: 8, seconds: 540 },
} as const;
export type Level = keyof typeof LEVELS;

/** Passing one phone back and forth takes longer, even though the clock stops in between. */
const PASS_FACTOR = 1.5;

export interface Module {
  puzzle: Puzzle;
  solved: boolean;
}

export type Part = 'bomb' | 'manual';

export interface BombState {
  level: Level;
  /** One phone: both halves at once, or passed back and forth. */
  sharing: 'split' | 'pass';
  /** Sits in front of the bomb. The other one has the manual. */
  bomber: Seat;
  phase: 'ready' | 'running' | 'paused' | 'won' | 'lost';
  /** Which part the phone shows while it is passed around. */
  shown: Part;
  /** Point in time of the bang while running, otherwise null. */
  end: number | null;
  /** Milliseconds left while the clock stands still. */
  left: number;
  mistakes: number;
  lostBy: 'time' | 'mistakes' | null;
  facts: Facts;
  chapters: Chapters;
  modules: Module[];
  /** What happened last, for sound and message. */
  last: { count: number; module: number; outcome: 'solved' | 'mistake' } | null;
}

export type BombMove =
  | { type: 'start' }
  | { type: 'pass' }
  | { type: 'resume' }
  | { type: 'act'; module: number; action: Action };

interface Common {
  level: Level;
  sharing: BombState['sharing'];
  bomber: Seat;
  phase: BombState['phase'];
  shown: Part;
  end: number | null;
  left: number;
  mistakes: number;
  lostBy: BombState['lostBy'];
  last: BombState['last'];
  solved: number;
  total: number;
}
export type BombView = Common &
  (
    | { part: 'bomb'; facts: Facts | null; modules: Module[] }
    | { part: 'manual'; chapters: Chapters | null }
  );
export type BombSide = Extract<BombView, { part: 'bomb' }>;
export type ManualSide = Extract<BombView, { part: 'manual' }>;

const index = (max: number) =>
  z
    .number()
    .int()
    .min(0)
    .max(max - 1);

const actionSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('wires'), wire: index(6) }),
  z.strictObject({ kind: z.literal('signs'), sign: index(4) }),
  z.strictObject({ kind: z.literal('lamp'), channel: index(100) }),
  z.strictObject({ kind: z.literal('button'), press: z.enum(['tap', 'hold', 'release']) }),
  z.strictObject({ kind: z.literal('maze'), go: z.enum(WAYS as ['up', 'right', 'down', 'left']) }),
  z.strictObject({ kind: z.literal('echo'), color: z.enum(ECHO_COLORS) }),
  z.strictObject({ kind: z.literal('scale'), stones: z.array(index(5)).min(1).max(5) }),
  z.strictObject({ kind: z.literal('valves'), ways: z.array(index(4)).length(4) }),
  z.strictObject({ kind: z.literal('cipher'), option: index(4) }),
  z.strictObject({ kind: z.literal('sum'), value: index(100) }),
]);

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('start') }),
  z.strictObject({ type: z.literal('pass') }),
  z.strictObject({ type: z.literal('resume') }),
  z.strictObject({ type: z.literal('act'), module: index(8), action: actionSchema }),
]);

/** The last digit of the clock now and one second ago, because the way to the server takes time. */
export function clockDigits(end: number, now: number): number[] {
  const at = (time: number) => Math.max(0, Math.ceil((end - time) / 1000)) % 10;
  return [...new Set([at(now), at(now - 1000)])];
}

/** Who may act: the person at the bomb, or whoever is holding the one phone. */
export const holder = (state: Pick<BombState, 'bomber' | 'shown'>): Seat =>
  state.shown === 'bomb' ? state.bomber : otherSeat(state.bomber);

const isOver = (state: BombState) => state.phase === 'won' || state.phase === 'lost';

const engine: DuelEngine<BombState, BombMove, BombView> = {
  options: [
    { key: 'level', values: ['easy', 'medium', 'hard'], default: 'easy' },
    { key: 'sharing', values: ['split', 'pass'], default: 'split' },
  ],
  moveSchema,

  setup: (options, starter, ctx) => {
    const level: Level =
      options.level === 'hard' || options.level === 'medium' ? options.level : 'easy';
    const sharing = options.sharing === 'pass' ? 'pass' : 'split';
    const { modules, seconds } = LEVELS[level];
    const facts = makeFacts(ctx.random);
    const chapters = makeChapters(ctx.random);
    const kinds: Kind[] = shuffled(ctx.random, KINDS).slice(0, modules);
    return {
      level,
      sharing,
      bomber: starter,
      phase: 'ready',
      shown: 'bomb',
      end: null,
      left: seconds * 1000 * (sharing === 'pass' ? PASS_FACTOR : 1),
      mistakes: 0,
      lostBy: null,
      facts,
      chapters,
      modules: kinds.map((kind) => ({
        puzzle: makePuzzle(kind, ctx.random, chapters, facts),
        solved: false,
      })),
      last: null,
    };
  },

  active: (state) => (isOver(state) ? [] : [holder(state)]),

  move: (state, seat, move, ctx) => {
    const refuse = { ok: false, error: 'INVALID_MOVE' } as const;
    if (move.type === 'start' || move.type === 'resume') {
      if (state.phase !== (move.type === 'start' ? 'ready' : 'paused')) return refuse;
      return {
        ok: true,
        state: { ...state, phase: 'running', end: ctx.now + state.left, left: 0 },
      };
    }
    if (state.phase !== 'running' || state.end === null) return refuse;
    if (move.type === 'pass') {
      if (state.sharing !== 'pass') return refuse;
      return {
        ok: true,
        state: {
          ...state,
          phase: 'paused',
          shown: state.shown === 'bomb' ? 'manual' : 'bomb',
          left: Math.max(1, state.end - ctx.now),
          end: null,
        },
      };
    }

    if (seat !== state.bomber || state.shown !== 'bomb') return refuse;
    const target = state.modules[move.module];
    if (!target || target.solved) return refuse;
    const verdict = judge(state.chapters, target.puzzle, move.action, {
      facts: state.facts,
      mistakes: state.mistakes,
      random: ctx.random,
      digits: clockDigits(state.end, ctx.now),
    });
    if (!verdict) return refuse;

    const { outcome, puzzle } = verdict;
    const modules = state.modules.map((m, i) =>
      i === move.module ? { puzzle, solved: outcome === 'solved' } : m,
    );
    const next: BombState = { ...state, modules };
    if (outcome === 'ok') return { ok: true, state: next };
    next.last = { count: (state.last?.count ?? 0) + 1, module: move.module, outcome };
    const left = Math.max(0, state.end - ctx.now);
    if (outcome === 'mistake') {
      next.mistakes += 1;
      if (next.mistakes >= MAX_MISTAKES) {
        Object.assign(next, { phase: 'lost', lostBy: 'mistakes', end: null, left });
      }
    } else if (modules.every((m) => m.solved)) {
      Object.assign(next, { phase: 'won', end: null, left });
    }
    return { ok: true, state: next };
  },

  view: (state, seat) => {
    const common: Common = {
      level: state.level,
      sharing: state.sharing,
      bomber: state.bomber,
      phase: state.phase,
      shown: state.shown,
      end: state.end,
      left: state.left,
      mistakes: state.mistakes,
      lostBy: state.lostBy,
      last: state.last,
      solved: state.modules.filter((m) => m.solved).length,
      total: state.modules.length,
    };
    // Nobody gets a head start: both halves come with the clock.
    const hidden = state.phase === 'ready';
    return seat === state.bomber
      ? {
          ...common,
          part: 'bomb',
          facts: hidden ? null : state.facts,
          modules: hidden ? [] : state.modules,
        }
      : { ...common, part: 'manual', chapters: hidden ? null : state.chapters };
  },

  result: (state) => (isOver(state) ? { team: state.phase === 'won' ? 'won' : 'lost' } : null),

  deadline: (state) => (state.phase === 'running' ? state.end : null),
  expire: (state) => ({ ...state, phase: 'lost', lostBy: 'time', end: null, left: 0 }),
};

export default engine;

export const manualSeat = (view: BombView): Seat => otherSeat(view.bomber);
