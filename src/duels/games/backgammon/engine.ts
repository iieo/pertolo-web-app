import { z } from 'zod';

import { rollDie } from '../../kit/random';
import { otherSeat, type DuelEngine, type Seat, SEATS } from '../../types';

/**
 * Places are counted from the view of the person moving: 1 to 24 is the way that is left, so 1 to 6
 * is the own home. 25 is the bar, 0 is off the board.
 */
export const BAR = 25;
export const OFF = 0;
export const CHECKERS = 15;

export interface Position {
  /** 24 points counted by seat 0. Above zero: checkers of seat 0, below: checkers of seat 1. */
  points: number[];
  bar: [number, number];
  off: [number, number];
}

export type WinKind = 'single' | 'gammon' | 'backgammon';

export interface BackgammonState {
  /** Points needed to win the match. */
  target: number;
  /** Gammon counts two and backgammon three points. */
  multiply: boolean;
  /** Points of the match. */
  wins: [number, number];
  game: number;
  /** The first roll of this game: one die each, seat 0 first. */
  opening: [number, number];
  phase: 'roll' | 'move' | 'gameOver' | 'over';
  turn: Seat;
  position: Position;
  /** The dice of this turn. A double has four entries. */
  dice: number[];
  /** Dice that can still be played. */
  left: number[];
  /** Positions before every move of this turn, for undo. */
  history: { position: Position; left: number[] }[];
  /** The latest moves, for marking them: own ones or those of the turn before. */
  trail: { seat: Seat; dice: number[]; moves: Trail[] } | null;
  won: { seat: Seat; kind: WinKind; points: number } | null;
}

export interface Trail {
  from: number;
  to: number;
  hit: boolean;
}

export type BackgammonMove =
  | { type: 'roll' }
  /** One checker, with one or more dice in this order. */
  | { type: 'move'; from: number; dice: number[] }
  | { type: 'undo' }
  | { type: 'confirm' }
  | { type: 'next' };

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('roll') }),
  z.strictObject({
    type: z.literal('move'),
    from: z.number().int().min(1).max(BAR),
    dice: z.array(z.number().int().min(1).max(6)).min(1).max(4),
  }),
  z.strictObject({ type: z.literal('undo') }),
  z.strictObject({ type: z.literal('confirm') }),
  z.strictObject({ type: z.literal('next') }),
]);

const indexOf = (seat: Seat, place: number) => (seat === 0 ? place - 1 : 24 - place);

/** Same point, counted by the other person. */
export const mirrored = (place: number) => 25 - place;

/** Own checkers on a place, also on the bar and off the board. */
export function countAt(position: Position, seat: Seat, place: number): number {
  if (place === BAR) return position.bar[seat];
  if (place === OFF) return position.off[seat];
  const value = position.points[indexOf(seat, place)]!;
  return Math.max(0, seat === 0 ? value : -value);
}

export function startPosition(): Position {
  const points = Array.from({ length: 24 }, () => 0);
  for (const [place, count] of [
    [24, 2],
    [13, 5],
    [8, 3],
    [6, 5],
  ] as const) {
    points[indexOf(0, place)] = count;
    points[indexOf(1, place)] = -count;
  }
  return { points, bar: [0, 0], off: [0, 0] };
}

/** The farthest place with an own checker. */
function farthest(position: Position, seat: Seat): number {
  for (let place = BAR; place > 0; place--) if (countAt(position, seat, place) > 0) return place;
  return 0;
}

/** Whether one die can move a checker, without looking at the other dice. */
function canStep(position: Position, seat: Seat, from: number, die: number): boolean {
  if (countAt(position, seat, from) === 0) return false;
  if (from !== BAR && position.bar[seat] > 0) return false;
  const to = from - die;
  if (to > 0) return countAt(position, otherSeat(seat), mirrored(to)) <= 1;
  const last = farthest(position, seat);
  // A larger die than needed takes the farthest checker off.
  return last <= 6 && (to === 0 || from === last);
}

function step(position: Position, seat: Seat, from: number, die: number) {
  const next: Position = {
    points: [...position.points],
    bar: [...position.bar],
    off: [...position.off],
  };
  const sign = seat === 0 ? 1 : -1;
  const to = Math.max(OFF, from - die);
  const other = otherSeat(seat);
  if (from === BAR) next.bar[seat] -= 1;
  else next.points[indexOf(seat, from)]! -= sign;
  let hit = false;
  if (to === OFF) next.off[seat] += 1;
  else {
    hit = countAt(position, other, mirrored(to)) === 1;
    if (hit) {
      next.points[indexOf(seat, to)] = 0;
      next.bar[other] += 1;
    }
    next.points[indexOf(seat, to)]! += sign;
  }
  return { position: next, to, hit };
}

const without = (dice: readonly number[], die: number) => {
  const rest = [...dice];
  rest.splice(rest.indexOf(die), 1);
  return rest;
};

const places = Array.from({ length: BAR }, (_, i) => i + 1);

function rawSteps(position: Position, seat: Seat, dice: readonly number[]) {
  return [...new Set(dice)].flatMap((die) =>
    places.filter((from) => canStep(position, seat, from, die)).map((from) => ({ from, die })),
  );
}

/** How many of these dice can be played at most. */
function mostDice(
  position: Position,
  seat: Seat,
  dice: readonly number[],
  known = new Map<string, number>(),
): number {
  if (dice.length === 0) return 0;
  const key = `${position.points.join()}|${position.bar.join()}|${dice.join()}`;
  const old = known.get(key);
  if (old !== undefined) return old;
  let best = 0;
  for (const { from, die } of rawSteps(position, seat, dice)) {
    const after = step(position, seat, from, die).position;
    best = Math.max(best, 1 + mostDice(after, seat, without(dice, die), known));
    if (best === dice.length) break;
  }
  known.set(key, best);
  return best;
}

/**
 * All steps the rules allow: as many dice as possible have to be played, and the larger one if only
 * one of two works.
 */
export function legalSteps(position: Position, seat: Seat, dice: readonly number[]) {
  const steps = rawSteps(position, seat, dice);
  if (steps.length === 0) return [];
  const known = new Map<string, number>();
  const most = mostDice(position, seat, dice, known);
  const allowed = steps.filter(({ from, die }) => {
    const after = step(position, seat, from, die).position;
    return 1 + mostDice(after, seat, without(dice, die), known) === most;
  });
  if (most > 1 || dice.length !== 2) return allowed;
  const larger = allowed.filter(({ die }) => die === Math.max(...dice));
  return larger.length > 0 ? larger : allowed;
}

export interface Target {
  to: number;
  dice: number[];
  hits: number;
}

/** Everywhere the checker on `from` can go this turn, also with several dice at once. */
export function targetsFrom(
  position: Position,
  seat: Seat,
  dice: readonly number[],
  from: number,
): Target[] {
  const found = new Map<number, Target>();
  const walk = (
    now: Position,
    left: readonly number[],
    at: number,
    used: number[],
    hits: number,
  ) => {
    for (const { from: start, die } of legalSteps(now, seat, left)) {
      if (start !== at) continue;
      const next = step(now, seat, at, die);
      const target = { to: next.to, dice: [...used, die], hits: hits + (next.hit ? 1 : 0) };
      const old = found.get(next.to);
      const better =
        !old ||
        target.dice.length < old.dice.length ||
        (target.dice.length === old.dice.length && target.hits > old.hits);
      if (better) found.set(next.to, target);
      if (next.to !== OFF)
        walk(next.position, without(left, die), next.to, target.dice, target.hits);
    }
  };
  walk(position, dice, from, [], 0);
  return [...found.values()];
}

/** Pips both still need to bring everything off. */
export function pipCount(position: Position, seat: Seat): number {
  return places.reduce((sum, place) => sum + place * countAt(position, seat, place), 0);
}

function winKind(position: Position, winner: Seat): WinKind {
  const loser = otherSeat(winner);
  if (position.off[loser] > 0) return 'single';
  // The home of the winner is the farthest quarter for the loser.
  return farthest(position, loser) >= 19 ? 'backgammon' : 'gammon';
}

const WIN_POINTS: Record<WinKind, number> = { single: 1, gammon: 2, backgammon: 3 };

/** One die each until they differ. The higher one begins and plays both numbers. */
function newGame(random: () => number) {
  let opening: [number, number];
  do opening = [rollDie(random), rollDie(random)];
  while (opening[0] === opening[1]);
  const dice = [...opening].sort((a, b) => b - a);
  return {
    opening,
    phase: 'move' as const,
    turn: (opening[0] > opening[1] ? 0 : 1) as Seat,
    position: startPosition(),
    dice,
    left: dice,
    history: [],
    trail: null,
    won: null,
  };
}

const engine: DuelEngine<BackgammonState, BackgammonMove, BackgammonState> = {
  options: [
    { key: 'target', values: ['1', '3', '5', '7'], default: '1' },
    { key: 'gammon', values: ['yes', 'no'], default: 'yes' },
  ],
  moveSchema,

  // The dice decide who begins, as usual in backgammon, so `starter` has no say.
  setup: (options, _starter, ctx) => ({
    target: Number(options.target),
    multiply: options.gammon !== 'no',
    wins: [0, 0],
    game: 0,
    ...newGame(ctx.random),
  }),

  active: (state) => {
    if (state.phase === 'over') return [];
    return state.phase === 'gameOver' ? SEATS : [state.turn];
  },

  move: (state, seat, move, ctx) => {
    const wrong = { ok: false, error: 'INVALID_MOVE' } as const;
    switch (move.type) {
      case 'roll': {
        if (state.phase !== 'roll') return wrong;
        const [a, b] = [rollDie(ctx.random), rollDie(ctx.random)];
        const dice = a === b ? [a, a, a, a] : [Math.max(a, b), Math.min(a, b)];
        return {
          ok: true,
          state: { ...state, phase: 'move', dice, left: dice, history: [] },
        };
      }

      case 'move': {
        if (state.phase !== 'move') return wrong;
        let { position, left } = state;
        let at = move.from;
        let hits = false;
        for (const die of move.dice) {
          const legal = legalSteps(position, seat, left);
          if (!legal.some((option) => option.from === at && option.die === die)) {
            if (position.bar[seat] > 0 && at !== BAR) return { ok: false, error: 'barFirst' };
            return { ok: false, error: 'notAllowed' };
          }
          const next = step(position, seat, at, die);
          position = next.position;
          left = without(left, die);
          at = next.to;
          hits ||= next.hit;
        }
        const own = state.history.length > 0 ? (state.trail?.moves ?? []) : [];
        const next: BackgammonState = {
          ...state,
          position,
          left,
          history: [...state.history, { position: state.position, left: state.left }],
          trail: {
            seat,
            dice: state.dice,
            moves: [...own, { from: move.from, to: at, hit: hits }],
          },
        };
        if (position.off[seat] < CHECKERS) return { ok: true, state: next };

        const kind = winKind(position, seat);
        const points = state.multiply ? WIN_POINTS[kind] : 1;
        const wins: BackgammonState['wins'] = [...state.wins];
        wins[seat] += points;
        return {
          ok: true,
          state: {
            ...next,
            history: [],
            wins,
            won: { seat, kind, points },
            phase: wins[seat] >= state.target ? 'over' : 'gameOver',
          },
        };
      }

      case 'undo': {
        const before = state.history[state.history.length - 1];
        if (state.phase !== 'move' || !before) return wrong;
        const moves = state.trail?.moves.slice(0, -1) ?? [];
        return {
          ok: true,
          state: {
            ...state,
            ...before,
            history: state.history.slice(0, -1),
            trail: moves.length > 0 && state.trail ? { ...state.trail, moves } : null,
          },
        };
      }

      case 'confirm':
        if (state.phase !== 'move') return wrong;
        if (legalSteps(state.position, seat, state.left).length > 0) {
          return { ok: false, error: 'mustMove' };
        }
        return {
          ok: true,
          state: {
            ...state,
            phase: 'roll',
            turn: otherSeat(seat),
            dice: [],
            left: [],
            history: [],
            trail: state.history.length > 0 ? state.trail : { seat, dice: state.dice, moves: [] },
          },
        };

      case 'next':
        if (state.phase !== 'gameOver') return wrong;
        return { ok: true, state: { ...state, game: state.game + 1, ...newGame(ctx.random) } };
    }
  },

  view: (state) => state,

  result: (state) =>
    state.phase === 'over' && state.won
      ? { winner: state.won.seat, ...(state.target > 1 ? { score: state.wins } : {}) }
      : null,
};

export default engine;
