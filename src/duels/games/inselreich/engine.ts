import { z } from 'zod';

import { rollDie, shuffled } from '../../kit/random';
import {
  type DuelEngine,
  type EngineContext,
  type MoveResult,
  otherSeat,
  type Seat,
} from '../../types';
import { GROUPS, islandOf, NEIGHBOURS, REGIONS } from './map';
import { compare, MAX_ATTACK_DICE, MAX_DEFEND_DICE } from './odds';

/** Who holds this many regions wins at once. */
export const REGIONS_TO_WIN = 12;
export const ISLAND_BONUS = 2;
export const MIN_REINFORCEMENT = 3;
export const START_TROOPS = 3;
export const NEUTRAL_TROOPS = 2;
/**
 * Troops for the first turn: who goes first, who goes second. The one more makes up for the last
 * turn of the game, which nobody can answer. Measured in balance.test.ts.
 */
export const FIRST_TROOPS = [4, 3] as const;
const MAX_TROOPS = 999;

export interface AttackReport {
  seat: Seat;
  from: number;
  to: number;
  /** Dice of the last throw, highest first. */
  attack: number[];
  defend: number[];
  /** Added up over all throws of this order. */
  lost: { attack: number; defend: number };
  throws: number;
  conquered: boolean;
}

export interface RealmState {
  phase: 'place' | 'act' | 'occupy' | 'over';
  starter: Seat;
  /** Counts from 1. */
  round: number;
  rounds: number;
  turn: Seat;
  owners: (Seat | null)[];
  troops: number[];
  /** Troops still to place. */
  reserve: number;
  /** While troops move into a conquered region. */
  pending: { from: number; to: number } | null;
  last: AttackReport | null;
  winner: Seat | 'draw' | null;
}

export type RealmMove =
  | { type: 'place'; troops: { region: number; count: number }[] }
  | { type: 'attack'; from: number; to: number; toEnd: boolean }
  | { type: 'occupy'; count: number }
  | { type: 'move'; from: number; to: number; count: number }
  | { type: 'end' };

/** Everything is open. */
export type RealmView = RealmState;

const region = z
  .number()
  .int()
  .min(0)
  .max(REGIONS - 1);
const count = z.number().int().min(1).max(MAX_TROOPS);

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('place'),
    troops: z.array(z.strictObject({ region, count })).min(1).max(REGIONS),
  }),
  z.strictObject({ type: z.literal('attack'), from: region, to: region, toEnd: z.boolean() }),
  z.strictObject({ type: z.literal('occupy'), count }),
  z.strictObject({ type: z.literal('move'), from: region, to: region, count }),
  z.strictObject({ type: z.literal('end') }),
]);

type Owners = readonly (Seat | null)[];

export const regionsOf = (owners: Owners, seat: Seat) =>
  owners.filter((owner) => owner === seat).length;

export const troopsOf = (state: Pick<RealmState, 'owners' | 'troops'>, seat: Seat) =>
  state.troops.reduce((sum, troops, i) => (state.owners[i] === seat ? sum + troops : sum), 0);

/** Islands this seat holds completely. */
export const islandsOf = (owners: Owners, seat: Seat): number[] =>
  Array.from({ length: GROUPS }, (_, island) => island).filter((island) =>
    owners.every((owner, i) => islandOf(i) !== island || owner === seat),
  );

export const reinforcementOf = (owners: Owners, seat: Seat) =>
  Math.max(MIN_REINFORCEMENT, Math.floor(regionsOf(owners, seat) / 2)) +
  ISLAND_BONUS * islandsOf(owners, seat).length;

export const canAttack = (state: RealmState, seat: Seat, from: number, to: number) =>
  state.owners[from] === seat &&
  state.owners[to] !== seat &&
  state.troops[from]! > 1 &&
  NEIGHBOURS[from]!.includes(to);

/** Own regions that can be reached from this one without leaving the own realm. */
export function connected(owners: Owners, from: number): number[] {
  const seen = [from];
  for (const at of seen) {
    for (const next of NEIGHBOURS[at]!) {
      if (owners[next] === owners[from] && !seen.includes(next)) seen.push(next);
    }
  }
  return seen.slice(1);
}

function winnerAtEnd(state: RealmState): Seat | 'draw' {
  const [a, b] = [regionsOf(state.owners, 0), regionsOf(state.owners, 1)];
  if (a !== b) return a > b ? 0 : 1;
  const [x, y] = [troopsOf(state, 0), troopsOf(state, 1)];
  return x === y ? 'draw' : x > y ? 0 : 1;
}

function endTurn(state: RealmState): RealmState {
  const next = otherSeat(state.turn);
  const round = next === state.starter ? state.round + 1 : state.round;
  if (round > state.rounds) return { ...state, phase: 'over', winner: winnerAtEnd(state) };
  return {
    ...state,
    phase: 'place',
    turn: next,
    round,
    reserve: round === 1 ? FIRST_TROOPS[1] : reinforcementOf(state.owners, next),
  };
}

function attack(
  state: RealmState,
  seat: Seat,
  { from, to, toEnd }: Extract<RealmMove, { type: 'attack' }>,
  ctx: EngineContext,
): MoveResult<RealmState> {
  if (!canAttack(state, seat, from, to)) return { ok: false, error: 'attack' };
  const troops = [...state.troops];
  const report: AttackReport = {
    seat,
    from,
    to,
    attack: [],
    defend: [],
    lost: { attack: 0, defend: 0 },
    throws: 0,
    conquered: false,
  };
  const dice = (n: number) =>
    Array.from({ length: n }, () => rollDie(ctx.random)).sort((a, b) => b - a);
  do {
    report.attack = dice(Math.min(MAX_ATTACK_DICE, troops[from]! - 1));
    report.defend = dice(Math.min(MAX_DEFEND_DICE, troops[to]!));
    const losses = compare(report.attack, report.defend);
    troops[from]! -= losses.attack;
    troops[to]! -= losses.defend;
    report.lost.attack += losses.attack;
    report.lost.defend += losses.defend;
    report.throws++;
  } while (toEnd && troops[from]! > 1 && troops[to]! > 0);

  if (troops[to]! > 0) return { ok: true, state: { ...state, troops, last: report } };

  report.conquered = true;
  const owners = state.owners.with(to, seat);
  troops[from]! -= 1;
  troops[to] = 1;
  const next: RealmState = { ...state, owners, troops, last: report };
  if (regionsOf(owners, otherSeat(seat)) === 0 || regionsOf(owners, seat) >= REGIONS_TO_WIN) {
    return { ok: true, state: { ...next, phase: 'over', winner: seat } };
  }
  // One has moved in already. Only ask when there is a choice left.
  return {
    ok: true,
    state: troops[from]! > 1 ? { ...next, phase: 'occupy', pending: { from, to } } : next,
  };
}

const shift = (troops: readonly number[], from: number, to: number, n: number) =>
  troops.with(from, troops[from]! - n).with(to, troops[to]! + n);

const engine: DuelEngine<RealmState, RealmMove, RealmView> = {
  options: [{ key: 'rounds', values: ['6', '8', '10'], default: '8' }],
  moveSchema,

  setup: (options, starter, ctx) => {
    const owners: (Seat | null)[] = Array.from({ length: REGIONS }, () => null);
    for (let island = 0; island < GROUPS; island++) {
      const regions = shuffled(
        ctx.random,
        owners.map((_, i) => i).filter((i) => islandOf(i) === island),
      );
      owners[regions[0]!] = 0;
      owners[regions[1]!] = 1;
    }
    return {
      phase: 'place',
      starter,
      round: 1,
      rounds: Number(options.rounds),
      turn: starter,
      owners,
      troops: owners.map((owner) => (owner === null ? NEUTRAL_TROOPS : START_TROOPS)),
      reserve: FIRST_TROOPS[0],
      pending: null,
      last: null,
      winner: null,
    };
  },

  active: (state) => (state.phase === 'over' ? [] : [state.turn]),

  move: (state, seat, move, ctx) => {
    if (move.type === 'place') {
      if (state.phase !== 'place') return { ok: false, error: 'INVALID_MOVE' };
      const troops = [...state.troops];
      let placed = 0;
      for (const { region: at, count: n } of move.troops) {
        if (state.owners[at] !== seat) return { ok: false, error: 'notOwn' };
        troops[at]! += n;
        placed += n;
      }
      if (placed !== state.reserve) return { ok: false, error: 'placeAll' };
      return { ok: true, state: { ...state, phase: 'act', troops, reserve: 0, last: null } };
    }
    if (move.type === 'occupy') {
      if (state.phase !== 'occupy' || !state.pending) return { ok: false, error: 'INVALID_MOVE' };
      const { from, to } = state.pending;
      // `count` is what stands in the new region afterwards, one is there already.
      const n = move.count - 1;
      if (n >= state.troops[from]!) return { ok: false, error: 'count' };
      return {
        ok: true,
        state: { ...state, phase: 'act', pending: null, troops: shift(state.troops, from, to, n) },
      };
    }
    if (state.phase !== 'act') return { ok: false, error: 'INVALID_MOVE' };
    if (move.type === 'attack') return attack(state, seat, move, ctx);
    if (move.type === 'move') {
      const { from, to, count: n } = move;
      if (state.owners[from] !== seat || !connected(state.owners, from).includes(to)) {
        return { ok: false, error: 'path' };
      }
      if (n >= state.troops[from]!) return { ok: false, error: 'count' };
      return { ok: true, state: endTurn({ ...state, troops: shift(state.troops, from, to, n) }) };
    }
    return { ok: true, state: endTurn(state) };
  },

  view: (state) => state,

  result: (state) =>
    state.winner === null
      ? null
      : {
          winner: state.winner,
          score: [regionsOf(state.owners, 0), regionsOf(state.owners, 1)],
        },
};

export default engine;
