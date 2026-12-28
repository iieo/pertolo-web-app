import { z } from 'zod';

import { shuffled } from '../../kit/random';
import {
  type DuelEngine,
  type EngineContext,
  type MoveResult,
  otherSeat,
  type Seat,
} from '../../types';
import { type AnimalDef, cardDef, type CardId, OFFER_GROUPS } from './cards';

export const LANES = 4;
export const PICKS = 6;
export const COPIES = 2;
export const HAND_LIMIT = 7;
export const MAX_ENERGY = 8;
export const START_REEF = 18;
/** From this round on the storm takes one point more from each reef every round. */
export const STORM_ROUND = 8;
/** Cards on the first hand: who goes first, who goes second. */
export const FIRST_HANDS = [3, 5] as const;

export interface Unit {
  card: CardId;
  attack: number;
  health: number;
  maxHealth: number;
  /** Arrived this turn and does not attack yet. */
  resting: boolean;
  /** Skips its next attack. */
  stunned: boolean;
}

export type Lanes = (Unit | null)[];

interface Side {
  reef: number;
  energy: number;
  deck: CardId[];
  discard: CardId[];
  hand: CardId[];
  lanes: Lanes;
}

/** What happened, oldest first. `seat` is the side it happened to, except for `play` and `draw`. */
export type ClashEvent =
  | { type: 'play'; seat: Seat; card: CardId; lane: number | null }
  | { type: 'draw'; seat: Seat; count: number }
  | { type: 'hit'; seat: Seat; lane: number; damage: number; card: CardId; defeated: boolean }
  | { type: 'reef'; seat: Seat; damage: number; by: CardId | 'storm' }
  | { type: 'heal'; seat: Seat; amount: number; by: CardId }
  | { type: 'back'; seat: Seat; lane: number; card: CardId }
  | { type: 'stun'; seat: Seat; lane: number; card: CardId };

export interface ClashState {
  phase: 'draft' | 'battle' | 'over';
  starter: Seat;
  offers: CardId[][];
  picks: [CardId[], CardId[]];
  /** Counts from 1. */
  round: number;
  turn: Seat;
  sides: [Side, Side];
  /** Events of the running turn. */
  log: ClashEvent[];
  /** Events of the turn before, including what happened when the running turn began. */
  before: ClashEvent[];
  winner: Seat | null;
}

export type ClashMove =
  | { type: 'pick'; card: CardId }
  | { type: 'play'; index: number; lane?: number }
  | { type: 'end' };

export interface SideView {
  reef: number;
  energy: number;
  deck: number;
  discard: number;
  handCount: number;
  lanes: Lanes;
}

export interface ClashView {
  phase: ClashState['phase'];
  starter: Seat;
  /** The three cards to choose from, null once this seat is done. */
  offer: CardId[] | null;
  picks: CardId[];
  /** The deck of the other person, only once the game is over. */
  otherPicks: CardId[] | null;
  round: number;
  turn: Seat;
  hand: CardId[];
  sides: [SideView, SideView];
  log: ClashEvent[];
  before: ClashEvent[];
  winner: Seat | null;
}

const ALL_CARDS = OFFER_GROUPS.flat() as [CardId, ...CardId[]];

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('pick'), card: z.enum(ALL_CARDS) }),
  z.strictObject({
    type: z.literal('play'),
    index: z
      .number()
      .int()
      .min(0)
      .max(HAND_LIMIT + 5),
    lane: z
      .number()
      .int()
      .min(0)
      .max(LANES - 1)
      .optional(),
  }),
  z.strictObject({ type: z.literal('end') }),
]);

const emptySide = (): Side => ({
  reef: START_REEF,
  energy: 0,
  deck: [],
  discard: [],
  hand: [],
  lanes: Array.from({ length: LANES }, () => null),
});

const animal = (unit: Unit) => cardDef(unit.card) as AnimalDef;

export const energyOf = (round: number) => Math.min(MAX_ENERGY, round + 1);

export const stormOf = (round: number) => Math.max(0, round - STORM_ROUND + 1);

/** Works on its own copy of the sides, so the helpers below may change them. */
class Turn {
  sides: [Side, Side];
  log: ClashEvent[] = [];

  constructor(
    state: ClashState,
    private ctx: EngineContext,
  ) {
    this.sides = structuredClone(state.sides);
  }

  draw(seat: Seat, count: number) {
    const side = this.sides[seat];
    let drawn = 0;
    while (drawn < count && side.hand.length < HAND_LIMIT) {
      if (side.deck.length === 0) {
        if (side.discard.length === 0) break;
        side.deck = shuffled(this.ctx.random, side.discard);
        side.discard = [];
      }
      side.hand.push(side.deck.pop()!);
      drawn++;
    }
    if (drawn > 0) this.log.push({ type: 'draw', seat, count: drawn });
  }

  heal(seat: Seat, amount: number, by: CardId) {
    const side = this.sides[seat];
    const healed = Math.min(amount, START_REEF - side.reef);
    if (healed <= 0) return;
    side.reef += healed;
    this.log.push({ type: 'heal', seat, amount: healed, by });
  }

  hitReef(seat: Seat, damage: number, by: CardId | 'storm') {
    if (damage <= 0) return;
    const side = this.sides[seat];
    side.reef = Math.max(0, side.reef - damage);
    this.log.push({ type: 'reef', seat, damage, by });
  }

  /** Returns the damage that was left over, or null when the animal survived. */
  hitUnit(seat: Seat, lane: number, amount: number, poison = false): number | null {
    const side = this.sides[seat];
    const unit = side.lanes[lane];
    if (!unit) return null;
    const damage = Math.max(0, amount - (animal(unit).shield ?? 0));
    const rest = damage - unit.health;
    unit.health = damage > 0 && poison ? 0 : Math.max(0, unit.health - damage);
    const defeated = unit.health === 0;
    this.log.push({ type: 'hit', seat, lane, damage, card: unit.card, defeated });
    if (!defeated) return null;
    side.lanes[lane] = null;
    side.discard.push(unit.card);
    const { lastHit } = animal(unit);
    if (lastHit) this.hitUnit(otherSeat(seat), lane, lastHit);
    return Math.max(0, rest);
  }

  attack(seat: Seat) {
    const enemy = otherSeat(seat);
    for (let lane = 0; lane < LANES; lane++) {
      const unit = this.sides[seat].lanes[lane];
      if (!unit || unit.resting) continue;
      if (unit.stunned) {
        unit.stunned = false;
        continue;
      }
      const traits = animal(unit);
      if (traits.attack === 0) continue;
      const targets = traits.sweep
        ? [lane, lane - 1, lane + 1].filter((i) => i >= 0 && i < LANES)
        : [lane];
      for (const target of targets) {
        // The animal opposite may have struck back when it was defeated.
        if (unit.health === 0) break;
        const blocked = !traits.leap && this.sides[enemy].lanes[target] !== null;
        if (!blocked) {
          // The side arms of a sweep only reach animals.
          if (target === lane) this.hitReef(enemy, unit.attack, unit.card);
          continue;
        }
        const rest = this.hitUnit(enemy, target, unit.attack, traits.poison);
        if (rest === null) continue;
        if (traits.spill) this.hitReef(enemy, rest, unit.card);
        if (traits.grow && unit.health > 0) {
          unit.attack += traits.grow;
          unit.health += traits.grow;
          unit.maxHealth += traits.grow;
        }
      }
    }
  }

  begin(seat: Seat, round: number) {
    const side = this.sides[seat];
    side.energy = energyOf(round);
    this.hitReef(seat, stormOf(round), 'storm');
    if (side.reef === 0) return;
    for (const unit of side.lanes) {
      if (!unit) continue;
      const traits = animal(unit);
      unit.resting = false;
      if (traits.regrow) unit.health = unit.maxHealth;
      if (traits.tend) this.heal(seat, traits.tend, unit.card);
    }
    this.draw(seat, 1);
  }

  loser(): Seat | null {
    if (this.sides[0].reef === 0) return 0;
    return this.sides[1].reef === 0 ? 1 : null;
  }
}

function startBattle(state: ClashState, ctx: EngineContext): ClashState {
  const turn = new Turn(state, ctx);
  for (const seat of [0, 1] as const) {
    const cards = state.picks[seat].flatMap((card) => Array.from({ length: COPIES }, () => card));
    turn.sides[seat].deck = shuffled(ctx.random, cards);
    turn.draw(seat, FIRST_HANDS[seat === state.starter ? 0 : 1]);
  }
  turn.begin(state.starter, 1);
  return { ...state, phase: 'battle', turn: state.starter, sides: turn.sides };
}

/** Legal lanes for a card, or null when it needs none. */
export function targetsOf(card: CardId, own: Lanes, enemy: Lanes): number[] | null {
  const def = cardDef(card);
  const lanes = Array.from({ length: LANES }, (_, lane) => lane);
  if (def.kind === 'animal') return lanes.filter((lane) => own[lane] === null);
  if (def.target === 'none') return null;
  const side = def.target === 'own' ? own : enemy;
  return lanes.filter((lane) => side[lane] !== null);
}

function playCard(
  state: ClashState,
  seat: Seat,
  move: Extract<ClashMove, { type: 'play' }>,
  ctx: EngineContext,
): MoveResult<ClashState> {
  const enemy = otherSeat(seat);
  const card = state.sides[seat].hand[move.index];
  if (card === undefined) return { ok: false, error: 'INVALID_MOVE' };
  const def = cardDef(card);
  if (def.cost > state.sides[seat].energy) return { ok: false, error: 'energy' };
  const targets = targetsOf(card, state.sides[seat].lanes, state.sides[enemy].lanes);
  if (targets === null ? move.lane !== undefined : !targets.includes(move.lane ?? -1)) {
    return { ok: false, error: def.kind === 'animal' ? 'laneTaken' : 'noTarget' };
  }

  const turn = new Turn(state, ctx);
  const side = turn.sides[seat];
  const lane = move.lane ?? 0;
  side.energy -= def.cost;
  side.hand.splice(move.index, 1);
  turn.log.push({ type: 'play', seat, card, lane: move.lane ?? null });

  if (def.kind === 'animal') {
    side.lanes[lane] = {
      card,
      attack: def.attack,
      health: def.health,
      maxHealth: def.health,
      resting: !def.quick,
      stunned: false,
    };
    const { arrive } = def;
    if (arrive?.draw) turn.draw(seat, arrive.draw);
    if (arrive?.heal) turn.heal(seat, arrive.heal, card);
    if (arrive?.hit) turn.hitUnit(enemy, lane, arrive.hit);
    const opposite = turn.sides[enemy].lanes[lane];
    if (arrive?.stun && opposite) {
      opposite.stunned = true;
      turn.log.push({ type: 'stun', seat: enemy, lane, card: opposite.card });
    }
  } else {
    if (def.target === 'none') {
      if (def.draw) turn.draw(seat, def.draw);
      if (def.hitAll) for (let i = 0; i < LANES; i++) turn.hitUnit(enemy, i, def.hitAll);
    } else if (def.target === 'enemy') {
      if (def.hit) turn.hitUnit(enemy, lane, def.hit);
      const unit = turn.sides[enemy].lanes[lane];
      if (def.back && unit) {
        turn.sides[enemy].lanes[lane] = null;
        const other = turn.sides[enemy];
        if (other.hand.length < HAND_LIMIT) other.hand.push(unit.card);
        else other.discard.push(unit.card);
        turn.log.push({ type: 'back', seat: enemy, lane, card: unit.card });
      }
    } else {
      const unit = side.lanes[lane]!;
      // Whoever does not attack at all never will.
      if (animal(unit).attack > 0) unit.attack += def.attack;
      unit.health += def.health;
      unit.maxHealth += def.health;
    }
    // Only now, so a card can never draw itself.
    side.discard.push(card);
  }
  return { ok: true, state: { ...state, sides: turn.sides, log: [...state.log, ...turn.log] } };
}

function endTurn(state: ClashState, seat: Seat, ctx: EngineContext): ClashState {
  const next = otherSeat(seat);
  const turn = new Turn(state, ctx);
  turn.attack(seat);
  const round = next === state.starter ? state.round + 1 : state.round;
  if (turn.loser() === null) turn.begin(next, round);
  const loser = turn.loser();
  return {
    ...state,
    round,
    turn: next,
    sides: turn.sides,
    before: [...state.log, ...turn.log],
    log: [],
    phase: loser === null ? 'battle' : 'over',
    winner: loser === null ? null : otherSeat(loser),
  };
}

const engine: DuelEngine<ClashState, ClashMove, ClashView> = {
  moveSchema,

  setup: (_options, starter, ctx) => {
    const groups = OFFER_GROUPS.map((group) => shuffled(ctx.random, group));
    return {
      phase: 'draft',
      starter,
      offers: Array.from({ length: PICKS }, (_, i) => groups.map((group) => group[i]!)),
      picks: [[], []],
      round: 1,
      turn: starter,
      sides: [emptySide(), emptySide()],
      log: [],
      before: [],
      winner: null,
    };
  },

  active: (state) => {
    if (state.phase === 'over') return [];
    if (state.phase === 'battle') return [state.turn];
    return ([0, 1] as const).filter((seat) => state.picks[seat].length < PICKS);
  },

  move: (state, seat, move, ctx) => {
    if (move.type === 'pick') {
      if (state.phase !== 'draft') return { ok: false, error: 'INVALID_MOVE' };
      const offer = state.offers[state.picks[seat].length];
      if (!offer?.includes(move.card)) return { ok: false, error: 'INVALID_MOVE' };
      const picks: ClashState['picks'] = [...state.picks];
      picks[seat] = [...picks[seat], move.card];
      const next = { ...state, picks };
      const ready = picks.every((cards) => cards.length === PICKS);
      return { ok: true, state: ready ? startBattle(next, ctx) : next };
    }
    if (state.phase !== 'battle') return { ok: false, error: 'INVALID_MOVE' };
    if (move.type === 'end') return { ok: true, state: endTurn(state, seat, ctx) };
    return playCard(state, seat, move, ctx);
  },

  view: (state, seat) => {
    const sideView = ({ reef, energy, deck, discard, hand, lanes }: Side): SideView => ({
      reef,
      energy,
      deck: deck.length,
      discard: discard.length,
      handCount: hand.length,
      lanes,
    });
    const over = state.phase === 'over';
    return {
      phase: state.phase,
      starter: state.starter,
      offer: state.phase === 'draft' ? (state.offers[state.picks[seat].length] ?? null) : null,
      picks: state.picks[seat],
      otherPicks: over ? state.picks[otherSeat(seat)] : null,
      round: state.round,
      turn: state.turn,
      hand: state.sides[seat].hand,
      sides: [sideView(state.sides[0]), sideView(state.sides[1])],
      log: state.log,
      before: state.before,
      winner: state.winner,
    };
  },

  result: (state) =>
    state.winner === null
      ? null
      : { winner: state.winner, score: [state.sides[0].reef, state.sides[1].reef] },
};

export default engine;
