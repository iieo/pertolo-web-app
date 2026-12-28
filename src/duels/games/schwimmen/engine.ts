import { z } from 'zod';

import { type Card, createDeck, rankOf, type Suit, suitOf, SUITS } from '../../kit/deck';
import { shuffled } from '../../kit/random';
import { otherSeat, type DuelEngine, type EngineContext, type Seat } from '../../types';

export type SwimEvent =
  | { seat: Seat; type: 'swap'; took: Card; gave: Card }
  | { seat: Seat; type: 'swapAll' }
  | { seat: Seat; type: 'pass'; renewed: boolean }
  | { seat: Seat; type: 'knock' };

export interface RoundEnd {
  values: [number, number];
  /** null when both have the same. */
  loser: Seat | null;
  /** Somebody had 31, which ends the round at once. */
  fire: boolean;
}

export interface SwimState {
  startLives: number;
  /** 0 means swimming: the next lost round is the end. */
  lives: [number, number];
  round: number;
  /** Who began this round. */
  starter: Seat;
  hands: [Card[], Card[]];
  middle: Card[];
  stock: Card[];
  /** Middle cards that were cleared away after two passes. */
  aside: Card[];
  turn: Seat;
  knocked: Seat | null;
  passes: number;
  /** The last turn of each seat, oldest first. Everybody at the table sees this. */
  log: SwimEvent[];
  phase: 'play' | 'roundOver' | 'over';
  end: RoundEnd | null;
}

export type SwimMove =
  | { type: 'swap'; hand: Card; middle: Card }
  | { type: 'swapAll' }
  | { type: 'pass' }
  | { type: 'knock' }
  | { type: 'next' };

export interface SwimView {
  startLives: number;
  lives: [number, number];
  round: number;
  hand: Card[];
  /** Only once the round is over. */
  otherHand: Card[] | null;
  middle: Card[];
  turn: Seat;
  knocked: Seat | null;
  passes: number;
  log: SwimEvent[];
  phase: SwimState['phase'];
  end: RoundEnd | null;
}

const DECK = createDeck(32);
const card = z.enum(DECK as [Card, ...Card[]]);

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('swap'), hand: card, middle: card }),
  z.strictObject({ type: z.literal('swapAll') }),
  z.strictObject({ type: z.literal('pass') }),
  z.strictObject({ type: z.literal('knock') }),
  z.strictObject({ type: z.literal('next') }),
]);

export function pointsOf(held: Card): number {
  const rank = rankOf(held);
  if (rank === 'A') return 11;
  return ['J', 'Q', 'K'].includes(rank) ? 10 : Number(rank);
}

export interface HandValue {
  value: number;
  /** The cards that count. */
  counting: Card[];
  /** null for three of a kind. */
  suit: Suit | null;
}

/** Best sum within one suit, or 30.5 for three of a kind. */
export function handValue(cards: readonly Card[]): HandValue {
  if (cards.length === 3 && new Set(cards.map(rankOf)).size === 1) {
    return { value: 30.5, counting: [...cards], suit: null };
  }
  let best: HandValue = { value: 0, counting: [], suit: null };
  for (const suit of SUITS) {
    const counting = cards.filter((held) => suitOf(held) === suit);
    const value = counting.reduce((sum, held) => sum + pointsOf(held), 0);
    if (value > best.value) best = { value, counting, suit };
  }
  return best;
}

function finishRound(state: SwimState): SwimState {
  const values: [number, number] = [
    handValue(state.hands[0]).value,
    handValue(state.hands[1]).value,
  ];
  const loser: Seat | null = values[0] === values[1] ? null : values[0] < values[1] ? 0 : 1;
  const lives: SwimState['lives'] = [...state.lives];
  const out = loser !== null && lives[loser] === 0;
  if (loser !== null && !out) lives[loser] -= 1;
  return {
    ...state,
    lives,
    end: { values, loser, fire: values.includes(31) },
    phase: out ? 'over' : 'roundOver',
  };
}

function deal(
  base: Pick<SwimState, 'startLives' | 'lives' | 'round' | 'starter'>,
  ctx: EngineContext,
): SwimState {
  const cards = shuffled(ctx.random, DECK);
  const state: SwimState = {
    ...base,
    hands: [cards.splice(0, 3), cards.splice(0, 3)],
    middle: cards.splice(0, 3),
    stock: cards,
    aside: [],
    turn: base.starter,
    knocked: null,
    passes: 0,
    log: [],
    phase: 'play',
    end: null,
  };
  return state.hands.some((hand) => handValue(hand).value === 31) ? finishRound(state) : state;
}

/** Three new cards for the middle. The old ones come back once the stock runs out. */
function renewMiddle(state: SwimState, ctx: EngineContext): SwimState {
  let { stock } = state;
  let aside = [...state.aside, ...state.middle];
  if (stock.length < 3) {
    stock = [...stock, ...shuffled(ctx.random, aside)];
    aside = [];
  }
  return { ...state, middle: stock.slice(0, 3), stock: stock.slice(3), aside, passes: 0 };
}

const engine: DuelEngine<SwimState, SwimMove, SwimView> = {
  options: [{ key: 'lives', values: ['1', '2', '3'], default: '3' }],
  moveSchema,

  setup: (options, starter, ctx) => {
    const startLives = Number(options.lives);
    return deal({ startLives, lives: [startLives, startLives], round: 0, starter }, ctx);
  },

  active: (state) => {
    if (state.phase === 'over') return [];
    return state.phase === 'roundOver' ? [0, 1] : [state.turn];
  },

  move: (state, seat, move, ctx) => {
    if (move.type === 'next') {
      if (state.phase !== 'roundOver') return { ok: false, error: 'INVALID_MOVE' };
      const { startLives, lives, round, starter } = state;
      return {
        ok: true,
        state: deal({ startLives, lives, round: round + 1, starter: otherSeat(starter) }, ctx),
      };
    }
    if (state.phase !== 'play') return { ok: false, error: 'INVALID_MOVE' };

    const other = otherSeat(seat);
    const isLast = state.knocked === other;
    const done = (
      changes: Partial<SwimState>,
      event: SwimEvent,
    ): { ok: true; state: SwimState } => {
      const next: SwimState = {
        ...state,
        turn: other,
        passes: 0,
        ...changes,
        log: [...state.log.filter((old) => old.seat === other), event],
      };
      const fire = handValue(next.hands[seat]).value === 31;
      return { ok: true, state: isLast || fire ? finishRound(next) : next };
    };
    const withHand = (hand: Card[]): SwimState['hands'] =>
      seat === 0 ? [hand, state.hands[1]] : [state.hands[0], hand];

    if (move.type === 'knock') {
      if (state.knocked !== null) return { ok: false, error: 'alreadyKnocked' };
      return done({ knocked: seat }, { seat, type: 'knock' });
    }

    if (move.type === 'pass') {
      const renewed = !isLast && state.passes === 1;
      const changes = renewed ? renewMiddle(state, ctx) : { passes: state.passes + 1 };
      return done({ ...changes, turn: other }, { seat, type: 'pass', renewed });
    }

    if (move.type === 'swapAll') {
      return done(
        { hands: withHand(state.middle), middle: state.hands[seat] },
        { seat, type: 'swapAll' },
      );
    }

    const { hand: gave, middle: took } = move;
    if (!state.hands[seat].includes(gave) || !state.middle.includes(took)) {
      return { ok: false, error: 'INVALID_MOVE' };
    }
    return done(
      {
        hands: withHand(state.hands[seat].map((held) => (held === gave ? took : held))),
        middle: state.middle.map((held) => (held === took ? gave : held)),
      },
      { seat, type: 'swap', took, gave },
    );
  },

  view: (state, seat) => ({
    startLives: state.startLives,
    lives: state.lives,
    round: state.round,
    hand: state.hands[seat],
    otherHand: state.phase === 'play' ? null : state.hands[otherSeat(seat)],
    middle: state.middle,
    turn: state.turn,
    knocked: state.knocked,
    passes: state.passes,
    log: state.log,
    phase: state.phase,
    end: state.end,
  }),

  result: ({ phase, end }) =>
    phase === 'over' && end && end.loser !== null ? { winner: otherSeat(end.loser) } : null,
};

export default engine;
