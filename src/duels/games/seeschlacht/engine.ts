import { z } from 'zod';

import { shuffled } from '../../kit/random';
import { otherSeat, type DuelEngine, type Seat, SEATS } from '../../types';
import {
  type Attack,
  BEAST_IDS,
  BEASTS,
  type BeastId,
  type BeastType,
  beats,
  type Status,
} from './beasts';

export const TEAM_SIZE = 3;
/** From this round on the storm hurts both animals in front, more every round. */
export const STORM_ROUND = 20;
export const STORM_STEP = 8;

export const STRONG = 1.5;
export const WEAK = 0.7;
export const GUARD = 0.4;
export const CHARGE = 1.6;
export const BLIND = 0.6;
export const CRACK = 1.3;
export const POISON = 9;
export const STATUS_ROUNDS = 3;

export interface Fighter {
  id: BeastId;
  life: number;
  /** Uses left per attack, -1 without limit. */
  uses: number[];
  status: { kind: Status; left: number } | null;
  charged: boolean;
}

export type Pair<T> = [T, T];

/** What the stage shows: who is in front, with how much life. */
export interface Snapshot {
  front: Pair<number>;
  life: Pair<number>;
  status: Pair<Status | null>;
}

export type Happening =
  | { type: 'enter'; seat: Seat; beast: BeastId; from: BeastId | null }
  | {
      type: 'attack';
      seat: Seat;
      beast: BeastId;
      slot: number;
      damage: number;
      effect: 'strong' | 'weak' | null;
      guarded: boolean;
    }
  | { type: 'self'; seat: Seat; beast: BeastId; slot: number; healed: number }
  | { type: 'status'; seat: Seat; beast: BeastId; status: Status }
  | { type: 'over'; seat: Seat; beast: BeastId; status: Status }
  | { type: 'hurt'; seat: Seat; beast: BeastId; by: 'poison' | 'recoil' | 'storm'; damage: number }
  | { type: 'faint'; seat: Seat; beast: BeastId };

export type Step = Happening & { after: Snapshot };

/** Everything one person has not seen yet. */
export interface News {
  /** Running number of the first step, so that a phone plays every step once. */
  from: number;
  start: Snapshot;
  steps: Step[];
}

export type Choice = { type: 'attack'; slot: number } | { type: 'switch'; to: number };
export type SeaMove = { type: 'team'; beasts: BeastId[] } | Choice;

type Phase = 'pick' | 'fight' | 'replace' | 'over';

export interface SeaState {
  phase: Phase;
  round: number;
  teams: Pair<Fighter[] | null>;
  front: Pair<number>;
  choices: Pair<Choice | null>;
  news: Pair<News | null>;
  steps: number;
  winner: Seat | 'draw' | null;
}

export interface SeaView {
  phase: Phase;
  round: number;
  ownSeat: Seat;
  own: Fighter[] | null;
  /** Empty while the teams are chosen. */
  enemy: Fighter[];
  front: Pair<number>;
  /** This seat has decided and waits. */
  chosen: Choice | null;
  /** The other seat has decided. What it chose stays secret. */
  otherReady: boolean;
  /** This seat has to send in another animal. */
  mustReplace: boolean;
  news: News | null;
  winner: Seat | 'draw' | null;
}

const slot = z.number().int().min(0).max(3);
const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('team'),
    beasts: z.array(z.enum(BEAST_IDS)).length(TEAM_SIZE),
  }),
  z.strictObject({ type: z.literal('attack'), slot }),
  z.strictObject({
    type: z.literal('switch'),
    to: z
      .number()
      .int()
      .min(0)
      .max(TEAM_SIZE - 1),
  }),
]);

function fighter(id: BeastId): Fighter {
  const beast = BEASTS[id];
  return {
    id,
    life: beast.life,
    uses: beast.attacks.map((attack) => attack.uses ?? -1),
    status: null,
    charged: false,
  };
}

export function effectOf(attack: BeastType, target: BeastType): 'strong' | 'weak' | null {
  if (beats(attack) === target) return 'strong';
  if (beats(target) === attack) return 'weak';
  return null;
}

/** Damage of an attack right now, without the guard nobody can foresee. */
export function damageOf(attack: Attack, from: Fighter, to: Fighter): number {
  if (attack.power === 0) return 0;
  const effect = effectOf(attack.type, BEASTS[to.id].type);
  let damage = attack.power;
  if (effect === 'strong') damage *= STRONG;
  if (effect === 'weak') damage *= WEAK;
  if (from.charged) damage *= CHARGE;
  if (from.status?.kind === 'blind') damage *= BLIND;
  if (to.status?.kind === 'crack') damage *= CRACK;
  return Math.round(damage);
}

/** The acting copy of a round. Only this class changes fighters. */
class Round {
  readonly teams: Pair<Fighter[]>;
  readonly front: Pair<number>;
  readonly steps: Step[] = [];

  constructor(state: SeaState) {
    this.teams = SEATS.map((seat) =>
      state.teams[seat]!.map((f) => ({
        ...f,
        uses: [...f.uses],
        status: f.status && { ...f.status },
      })),
    ) as Pair<Fighter[]>;
    this.front = [...state.front];
  }

  at(seat: Seat): Fighter {
    return this.teams[seat][this.front[seat]]!;
  }

  snapshot(): Snapshot {
    return snapshotOf(this.teams, this.front);
  }

  tell(step: Happening) {
    this.steps.push({ ...step, after: this.snapshot() } as Step);
  }

  /** Takes life and returns what was really lost. */
  hurt(seat: Seat, damage: number): number {
    const target = this.at(seat);
    const lost = Math.min(target.life, damage);
    target.life -= lost;
    return lost;
  }

  checkFaint(seat: Seat) {
    const target = this.at(seat);
    if (target.life > 0 || this.steps.some((s) => s.type === 'faint' && s.seat === seat)) return;
    target.status = null;
    target.charged = false;
    this.tell({ type: 'faint', seat, beast: target.id });
  }

  enter(seat: Seat, to: number) {
    const old = this.at(seat);
    old.status = null;
    old.charged = false;
    this.front[seat] = to;
    this.tell({
      type: 'enter',
      seat,
      beast: this.at(seat).id,
      from: old.life > 0 ? old.id : null,
    });
  }

  attack(seat: Seat, slotIndex: number, guarded: boolean) {
    const me = this.at(seat);
    const other = otherSeat(seat);
    const target = this.at(other);
    const attack = BEASTS[me.id].attacks[slotIndex]!;
    if (me.uses[slotIndex]! > 0) me.uses[slotIndex]! -= 1;

    if (attack.power === 0) {
      if (attack.charge) me.charged = true;
      let healed = 0;
      if (attack.heal) {
        healed = Math.min(attack.heal, BEASTS[me.id].life - me.life);
        me.life += healed;
        me.status = null;
      }
      this.tell({ type: 'self', seat, beast: me.id, slot: slotIndex, healed });
      return;
    }

    const full = damageOf(attack, me, target);
    me.charged = false;
    const damage = this.hurt(other, guarded ? Math.round(full * GUARD) : full);
    this.tell({
      type: 'attack',
      seat,
      beast: me.id,
      slot: slotIndex,
      damage,
      effect: effectOf(attack.type, BEASTS[target.id].type),
      guarded,
    });
    this.checkFaint(other);
    if (attack.status && target.life > 0 && !guarded) {
      // One more, because the end of this round already counts.
      target.status = { kind: attack.status, left: STATUS_ROUNDS + 1 };
      this.tell({ type: 'status', seat: other, beast: target.id, status: attack.status });
    }
    if (attack.recoil) {
      const lost = this.hurt(seat, attack.recoil);
      this.tell({ type: 'hurt', seat, beast: me.id, by: 'recoil', damage: lost });
      this.checkFaint(seat);
    }
  }

  /** Poison, storm, and effects that end. */
  finish(round: number) {
    for (const seat of SEATS) {
      const me = this.at(seat);
      if (me.life === 0) continue;
      if (me.status?.kind === 'poison') {
        const lost = this.hurt(seat, POISON);
        this.tell({ type: 'hurt', seat, beast: me.id, by: 'poison', damage: lost });
        this.checkFaint(seat);
      }
      if (me.status) {
        me.status.left -= 1;
        if (me.status.left === 0) {
          const { kind } = me.status;
          me.status = null;
          this.tell({ type: 'over', seat, beast: me.id, status: kind });
        }
      }
    }
    if (round < STORM_ROUND) return;
    // Both lose life at the same time, so nobody wins only because of the order.
    const damage = STORM_STEP * (round - STORM_ROUND + 1);
    const hit = SEATS.filter((seat) => this.at(seat).life > 0).map((seat) => ({
      seat,
      lost: this.hurt(seat, damage),
    }));
    for (const { seat, lost } of hit) {
      this.tell({ type: 'hurt', seat, beast: this.at(seat).id, by: 'storm', damage: lost });
    }
    for (const { seat } of hit) this.checkFaint(seat);
  }
}

function snapshotOf(teams: Pair<Fighter[]>, front: Pair<number>): Snapshot {
  const at = (seat: Seat) => teams[seat][front[seat]]!;
  return {
    front: [front[0], front[1]],
    life: [at(0).life, at(1).life],
    status: [at(0).status?.kind ?? null, at(1).status?.kind ?? null],
  };
}

function attackOf(state: SeaState, seat: Seat): Attack | null {
  const choice = state.choices[seat];
  if (choice?.type !== 'attack') return null;
  return BEASTS[state.teams[seat]![state.front[seat]]!.id].attacks[choice.slot]!;
}

function playRound(state: SeaState, random: () => number): SeaState {
  const round = new Round(state);
  const choices = state.choices;

  // Who moves first shall not depend on the seat.
  const coin: Seat = random() < 0.5 ? 0 : 1;
  const order = (rank: (seat: Seat) => number): Seat[] => {
    const a = rank(coin);
    const b = rank(otherSeat(coin));
    return b > a ? [otherSeat(coin), coin] : [coin, otherSeat(coin)];
  };
  const speed = (seat: Seat) => {
    const me = round.at(seat);
    return me.status?.kind === 'slow' ? 0 : BEASTS[me.id].speed;
  };

  for (const seat of order(speed)) {
    const choice = choices[seat];
    if (choice?.type === 'switch') round.enter(seat, choice.to);
  }

  const guard = SEATS.map((seat) => attackOf(state, seat)?.guard === true);
  const rank = (seat: Seat) => {
    const attack = attackOf(state, seat);
    return (attack?.guard ? 2000 : attack?.first ? 1000 : 0) + speed(seat);
  };
  for (const seat of order(rank)) {
    const choice = choices[seat];
    if (choice?.type !== 'attack' || round.at(seat).life === 0) continue;
    if (attackOf(state, seat)!.power > 0 && round.at(otherSeat(seat)).life === 0) continue;
    round.attack(seat, choice.slot, guard[otherSeat(seat)]!);
  }
  round.finish(state.round);

  const alive = round.teams.map((team) => team.filter((f) => f.life > 0).length);
  const lost = SEATS.filter((seat) => alive[seat] === 0);
  const next: SeaState = {
    ...state,
    round: state.round + 1,
    teams: round.teams,
    front: round.front,
    choices: [null, null],
  };
  if (lost.length > 0) {
    next.phase = 'over';
    next.winner = lost.length === 2 ? 'draw' : otherSeat(lost[0]!);
  } else {
    // With one animal left there is nothing to choose.
    for (const seat of SEATS) {
      if (round.at(seat).life === 0 && alive[seat] === 1) {
        round.enter(
          seat,
          round.teams[seat].findIndex((f) => f.life > 0),
        );
      }
    }
    next.phase = SEATS.some((seat) => round.at(seat).life === 0) ? 'replace' : 'fight';
  }
  return publish(next, round.steps);
}

function publish(state: SeaState, steps: Step[]): SeaState {
  const news = state.news.map((n) => n && { ...n, steps: [...n.steps, ...steps] });
  return { ...state, news: news as Pair<News | null>, steps: state.steps + steps.length };
}

/** Whoever makes a move has seen everything up to now. */
function markSeen(state: SeaState, seat: Seat): SeaState {
  const news: SeaState['news'] = [...state.news];
  news[seat] = {
    from: state.steps,
    start: snapshotOf(state.teams as Pair<Fighter[]>, state.front),
    steps: [],
  };
  return { ...state, news };
}

function needsReplacement(state: SeaState, seat: Seat): boolean {
  return (
    state.phase === 'replace' &&
    state.teams[seat]![state.front[seat]]!.life === 0 &&
    state.choices[seat] === null
  );
}

function begin(state: SeaState): SeaState {
  const ready: SeaState = { ...state, phase: 'fight', choices: [null, null] };
  return markSeen(markSeen(ready, 0), 1);
}

const engine: DuelEngine<SeaState, SeaMove, SeaView> = {
  options: [{ key: 'team', values: ['pick', 'random'], default: 'pick' }],
  moveSchema,

  setup: (options, _starter, ctx) => {
    const state: SeaState = {
      phase: 'pick',
      round: 1,
      teams: [null, null],
      front: [0, 0],
      choices: [null, null],
      news: [null, null],
      steps: 0,
      winner: null,
    };
    if (options.team !== 'random') return state;
    const ids = shuffled(ctx.random, BEAST_IDS);
    const team = (from: number) => ids.slice(from, from + TEAM_SIZE).map(fighter);
    return begin({ ...state, teams: [team(0), team(TEAM_SIZE)] });
  },

  active: (state) => {
    if (state.phase === 'over') return [];
    if (state.phase === 'pick') return SEATS.filter((seat) => state.teams[seat] === null);
    if (state.phase === 'replace') return SEATS.filter((seat) => needsReplacement(state, seat));
    return SEATS.filter((seat) => state.choices[seat] === null);
  },

  move: (state, seat, move, ctx) => {
    if (move.type === 'team') {
      if (state.phase !== 'pick') return { ok: false, error: 'INVALID_MOVE' };
      if (new Set(move.beasts).size !== TEAM_SIZE) return { ok: false, error: 'twice' };
      const teams: SeaState['teams'] = [...state.teams];
      teams[seat] = move.beasts.map(fighter);
      const next = { ...state, teams };
      return { ok: true, state: teams.every((team) => team !== null) ? begin(next) : next };
    }
    if (state.phase === 'pick') return { ok: false, error: 'INVALID_MOVE' };

    const team = state.teams[seat]!;
    if (move.type === 'switch') {
      const target = team[move.to]!;
      if (move.to === state.front[seat]) return { ok: false, error: 'alreadyIn' };
      if (target.life === 0) return { ok: false, error: 'fainted' };
    } else {
      if (state.phase === 'replace') return { ok: false, error: 'INVALID_MOVE' };
      if (team[state.front[seat]]!.uses[move.slot] === 0) return { ok: false, error: 'usedUp' };
    }

    const choices: SeaState['choices'] = [...state.choices];
    choices[seat] = move;
    const next = markSeen({ ...state, choices }, seat);

    if (state.phase === 'fight') {
      const ready = choices.every((choice) => choice !== null);
      return { ok: true, state: ready ? playRound(next, ctx.random) : next };
    }
    if (SEATS.some((s) => needsReplacement(next, s))) return { ok: true, state: next };
    const round = new Round(next);
    for (const s of SEATS) {
      const choice = choices[s];
      if (choice?.type === 'switch') round.enter(s, choice.to);
    }
    return {
      ok: true,
      state: publish(
        {
          ...next,
          teams: round.teams,
          front: round.front,
          choices: [null, null],
          phase: 'fight',
        },
        round.steps,
      ),
    };
  },

  view: (state, seat) => {
    const other = otherSeat(seat);
    return {
      phase: state.phase,
      round: state.round,
      ownSeat: seat,
      own: state.teams[seat],
      enemy: state.phase === 'pick' ? [] : state.teams[other]!,
      front: state.front,
      chosen: state.choices[seat],
      otherReady:
        state.phase === 'pick'
          ? state.teams[other] !== null
          : state.phase === 'replace'
            ? !needsReplacement(state, other)
            : state.choices[other] !== null,
      mustReplace: needsReplacement(state, seat),
      news: state.news[seat],
      winner: state.winner,
    };
  },

  result: (state) => {
    if (state.winner === null) return null;
    const left = (seat: Seat) => state.teams[seat]!.filter((f) => f.life > 0).length;
    return { winner: state.winner, score: [left(0), left(1)] };
  },
};

export default engine;
