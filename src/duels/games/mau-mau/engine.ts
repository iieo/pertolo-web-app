import { z } from 'zod';

import {
  type Card,
  createDeck,
  RANKS,
  rankOf,
  type Suit,
  suitOf,
  SUITS as ALL_SUITS,
} from '../../kit/deck';
import { shuffled } from '../../kit/random';
import { otherSeat, type DuelEngine, type EngineContext, type Seat } from '../../types';

/** Order in the hand: black and red take turns, so neighbours are easy to tell apart. */
export const SUITS: readonly Suit[] = ['clubs', 'hearts', 'spades', 'diamonds'];

export type MauEvent =
  | { seat: Seat; type: 'play'; card: Card; wish: Suit | null }
  | { seat: Seat; type: 'draw'; count: number; penalty: boolean }
  | { seat: Seat; type: 'pass' };

export interface MauState {
  handSize: number;
  /** After drawing for sevens: take the normal turn, or the turn is over. */
  afterSeven: 'play' | 'skip';
  /** Rounds somebody has to win. */
  target: number;
  round: number;
  wins: [number, number];
  hands: [Card[], Card[]];
  /** The next card is the last one. */
  stock: Card[];
  /** The open card is the last one. */
  pile: Card[];
  wish: Suit | null;
  /** Cards that have to be drawn because of sevens. */
  penalty: number;
  turn: Seat;
  /** A card that was just drawn and fits: play it or keep it. */
  drawn: Card | null;
  /** What each seat drew in its last turn. */
  fresh: [Card[], Card[]];
  /** Last turn of the other seat, then the running turn. Everybody at the table sees this. */
  log: MauEvent[];
  phase: 'play' | 'roundOver' | 'over';
  roundWinner: Seat | null;
}

export type MauMove =
  | { type: 'play'; card: Card; wish?: Suit }
  | { type: 'draw' }
  | { type: 'keep' }
  | { type: 'next' };

export interface MauView {
  afterSeven: MauState['afterSeven'];
  target: number;
  round: number;
  wins: [number, number];
  phase: MauState['phase'];
  roundWinner: Seat | null;
  turn: Seat;
  hand: Card[];
  playable: Card[];
  drawn: Card | null;
  fresh: Card[];
  counts: [number, number];
  /** Cards of the other person, only once the round is over. */
  otherHand: Card[] | null;
  top: Card;
  /** The card below the open one. */
  below: Card | null;
  stock: number;
  canDraw: boolean;
  wish: Suit | null;
  penalty: number;
  log: MauEvent[];
}

const DECK = createDeck(32);

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('play'),
    card: z.enum(DECK as [Card, ...Card[]]),
    wish: z.enum(ALL_SUITS).optional(),
  }),
  z.strictObject({ type: z.literal('draw') }),
  z.strictObject({ type: z.literal('keep') }),
  z.strictObject({ type: z.literal('next') }),
]);

const isSpecial = (card: Card) => ['7', '8', 'J'].includes(rankOf(card));

const topOf = (pile: readonly Card[]): Card => pile[pile.length - 1]!;

export function sortHand(cards: readonly Card[]): Card[] {
  const value = (card: Card) => SUITS.indexOf(suitOf(card)) * 20 + RANKS.indexOf(rankOf(card));
  return [...cards].sort((a, b) => value(a) - value(b));
}

type Table = Pick<MauState, 'pile' | 'wish' | 'penalty'>;

export function fits(card: Card, { pile, wish, penalty }: Table): boolean {
  const top = topOf(pile);
  if (penalty > 0) return rankOf(card) === '7';
  if (rankOf(card) === 'J') return rankOf(top) !== 'J';
  if (wish !== null) return suitOf(card) === wish;
  return suitOf(card) === suitOf(top) || rankOf(card) === rankOf(top);
}

/** Cards that can still be drawn, counting the pile that gets shuffled again. */
const available = (state: MauState) => state.stock.length + state.pile.length - 1;

function playableCards(state: MauState, seat: Seat): Card[] {
  if (state.phase !== 'play' || state.turn !== seat) return [];
  if (state.drawn !== null) return [state.drawn];
  return state.hands[seat].filter((card) => fits(card, state));
}

function takeCards(state: MauState, seat: Seat, count: number, ctx: EngineContext) {
  let { stock, pile } = state;
  const cards: Card[] = [];
  while (cards.length < count) {
    if (stock.length === 0) {
      if (pile.length <= 1) break;
      stock = shuffled(ctx.random, pile.slice(0, -1));
      pile = pile.slice(-1);
    }
    cards.push(topOf(stock));
    stock = stock.slice(0, -1);
  }
  const hands: MauState['hands'] = [...state.hands];
  hands[seat] = [...hands[seat], ...cards];
  const fresh: MauState['fresh'] = [...state.fresh];
  fresh[seat] = [...fresh[seat], ...cards];
  return { cards, state: { ...state, hands, stock, pile, fresh } };
}

function deal(
  base: Pick<MauState, 'handSize' | 'afterSeven' | 'target' | 'round' | 'wins'>,
  starter: Seat,
  ctx: EngineContext,
): MauState {
  const cards = shuffled(ctx.random, DECK);
  const hands: MauState['hands'] = [cards.splice(0, base.handSize), cards.splice(0, base.handSize)];
  // The round begins with a card that has no effect.
  const [first] = cards.splice(
    cards.findIndex((card) => !isSpecial(card)),
    1,
  );
  return {
    ...base,
    hands,
    stock: cards,
    pile: [first!],
    wish: null,
    penalty: 0,
    turn: starter,
    drawn: null,
    fresh: [[], []],
    log: [],
    phase: 'play',
    roundWinner: null,
  };
}

const engine: DuelEngine<MauState, MauMove, MauView> = {
  options: [
    { key: 'target', values: ['1', '2', '3'], default: '2' },
    { key: 'cards', values: ['5', '7'], default: '5' },
    { key: 'afterSeven', values: ['play', 'skip'], default: 'play' },
  ],
  moveSchema,

  setup: (options, starter, ctx) =>
    deal(
      {
        handSize: Number(options.cards),
        afterSeven: options.afterSeven === 'skip' ? 'skip' : 'play',
        target: Number(options.target),
        round: 0,
        wins: [0, 0],
      },
      starter,
      ctx,
    ),

  active: (state) => {
    if (state.phase === 'over') return [];
    return state.phase === 'roundOver' ? [0, 1] : [state.turn];
  },

  move: (state, seat, move, ctx) => {
    if (move.type === 'next') {
      if (state.phase !== 'roundOver' || state.roundWinner === null) {
        return { ok: false, error: 'INVALID_MOVE' };
      }
      const { handSize, afterSeven, target, wins } = state;
      const base = { handSize, afterSeven, target, wins, round: state.round + 1 };
      return { ok: true, state: deal(base, otherSeat(state.roundWinner), ctx) };
    }
    if (state.phase !== 'play') return { ok: false, error: 'INVALID_MOVE' };

    const other = otherSeat(seat);
    const begins = !state.log.some((event) => event.seat === seat) || lastSeat(state) === other;
    const fresh: MauState['fresh'] = [...state.fresh];
    if (begins) fresh[seat] = [];
    const log = begins ? state.log.filter((event) => event.seat === other) : state.log;
    const current: MauState = { ...state, log, fresh };
    const pass = (next: MauState): MauState => ({ ...next, turn: other, drawn: null });

    if (move.type === 'keep') {
      if (state.drawn === null) return { ok: false, error: 'INVALID_MOVE' };
      return { ok: true, state: pass(current) };
    }

    if (move.type === 'draw') {
      if (state.drawn !== null) return { ok: false, error: 'INVALID_MOVE' };
      if (state.penalty > 0) {
        const taken = takeCards(current, seat, state.penalty, ctx);
        const next: MauState = {
          ...taken.state,
          penalty: 0,
          log: [...log, { seat, type: 'draw', count: taken.cards.length, penalty: true }],
        };
        return { ok: true, state: state.afterSeven === 'skip' ? pass(next) : next };
      }
      if (available(state) === 0) {
        if (playableCards(state, seat).length > 0) return { ok: false, error: 'nothingToDraw' };
        return { ok: true, state: pass({ ...current, log: [...log, { seat, type: 'pass' }] }) };
      }
      const taken = takeCards(current, seat, 1, ctx);
      const next: MauState = {
        ...taken.state,
        log: [...log, { seat, type: 'draw', count: 1, penalty: false }],
      };
      const card = taken.cards[0]!;
      return { ok: true, state: fits(card, next) ? { ...next, drawn: card } : pass(next) };
    }

    const { card } = move;
    if (!state.hands[seat].includes(card)) return { ok: false, error: 'INVALID_MOVE' };
    if (state.drawn !== null && state.drawn !== card) return { ok: false, error: 'onlyDrawn' };
    if (!fits(card, state)) {
      const jacks = rankOf(card) === 'J' && rankOf(topOf(state.pile)) === 'J';
      const error = state.penalty > 0 ? 'needSeven' : jacks ? 'jackOnJack' : 'noFit';
      return { ok: false, error };
    }
    const isJack = rankOf(card) === 'J';
    if (!isJack && move.wish !== undefined) return { ok: false, error: 'INVALID_MOVE' };

    const hands: MauState['hands'] = [...state.hands];
    hands[seat] = hands[seat].filter((held) => held !== card);
    const won = hands[seat].length === 0;
    if (isJack && !won && move.wish === undefined) return { ok: false, error: 'wishMissing' };
    const wish = isJack && !won ? move.wish! : null;

    const next: MauState = {
      ...current,
      hands,
      pile: [...state.pile, card],
      wish,
      penalty: rankOf(card) === '7' && !won ? state.penalty + 2 : 0,
      drawn: null,
      log: [...log, { seat, type: 'play', card, wish }],
      turn: rankOf(card) === '8' ? seat : other,
    };
    if (!won) return { ok: true, state: next };

    const wins: MauState['wins'] = [...state.wins];
    wins[seat] += 1;
    return {
      ok: true,
      state: {
        ...next,
        wins,
        roundWinner: seat,
        phase: wins[seat] >= state.target ? 'over' : 'roundOver',
      },
    };
  },

  view: (state, seat) => ({
    afterSeven: state.afterSeven,
    target: state.target,
    round: state.round,
    wins: state.wins,
    phase: state.phase,
    roundWinner: state.roundWinner,
    turn: state.turn,
    hand: sortHand(state.hands[seat]),
    playable: playableCards(state, seat),
    drawn: state.turn === seat ? state.drawn : null,
    fresh: state.fresh[seat].filter((card) => state.hands[seat].includes(card)),
    counts: [state.hands[0].length, state.hands[1].length],
    otherHand: state.phase === 'play' ? null : sortHand(state.hands[otherSeat(seat)]),
    top: topOf(state.pile),
    below: state.pile[state.pile.length - 2] ?? null,
    stock: state.stock.length,
    canDraw: available(state) > 0,
    wish: state.wish,
    penalty: state.penalty,
    log: state.log,
  }),

  result: ({ phase, wins }) =>
    phase === 'over' ? { winner: wins[0] > wins[1] ? 0 : 1, score: wins } : null,
};

function lastSeat(state: MauState): Seat | null {
  return state.log[state.log.length - 1]?.seat ?? null;
}

export default engine;
