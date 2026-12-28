import { z } from 'zod';

import { shuffled } from '../../kit/random';
import { otherSeat, type DuelEngine, type Seat } from '../../types';

/** Number of different pictures, see animals.ts. */
export const ANIMAL_COUNT = 24;
const MOST_CARDS = ANIMAL_COUNT * 2;

export interface MemoryState {
  /** Animal under every card. Only the engine may read it, the view leaves it out. */
  deck: number[];
  /** Who found the card. */
  owner: (Seat | null)[];
  /** Cards that lie open right now: one, or two that do not match. */
  open: number[];
  turn: Seat;
  /** The last two cards that were compared. */
  last: { seat: Seat; animal: number; pair: boolean } | null;
}

export type MemoryMove = { type: 'flip'; card: number } | { type: 'close' };

export interface MemoryView {
  /** Animal of every card that lies open or was found, null for the others. */
  cards: (number | null)[];
  owner: MemoryState['owner'];
  open: number[];
  turn: Seat;
  last: MemoryState['last'];
}

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('flip'),
    card: z
      .number()
      .int()
      .min(0)
      .max(MOST_CARDS - 1),
  }),
  z.strictObject({ type: z.literal('close') }),
]);

export function pairsOf(owner: MemoryState['owner'], seat: Seat): number {
  return owner.filter((who) => who === seat).length / 2;
}

const isOver = (owner: MemoryState['owner']) => owner.every((who) => who !== null);

const engine: DuelEngine<MemoryState, MemoryMove, MemoryView> = {
  options: [{ key: 'cards', values: ['16', '24', '36', '48'], default: '24' }],
  moveSchema,

  setup: (options, starter, { random }) => {
    const count = Number(options.cards);
    const animals = shuffled(
      random,
      Array.from({ length: ANIMAL_COUNT }, (_, animal) => animal),
    ).slice(0, count / 2);
    return {
      deck: shuffled(random, [...animals, ...animals]),
      owner: Array.from({ length: count }, () => null),
      open: [],
      turn: starter,
      last: null,
    };
  },

  active: (state) => (isOver(state.owner) ? [] : [state.turn]),

  move: (state, seat, move) => {
    if (move.type === 'close') {
      if (state.open.length < 2) return { ok: false, error: 'INVALID_MOVE' };
      return { ok: true, state: { ...state, open: [] } };
    }
    const { card } = move;
    if (card >= state.deck.length || state.owner[card] !== null || state.open.includes(card)) {
      return { ok: false, error: 'openCard' };
    }
    // Two wrong cards stay open until somebody taps the next one.
    const [first] = state.open.length === 1 ? state.open : [];
    if (first === undefined) return { ok: true, state: { ...state, open: [card], last: null } };

    const animal = state.deck[card]!;
    const pair = state.deck[first] === animal;
    return {
      ok: true,
      state: {
        ...state,
        owner: pair
          ? state.owner.map((who, i) => (i === first || i === card ? seat : who))
          : state.owner,
        open: pair ? [] : [first, card],
        turn: pair ? seat : otherSeat(seat),
        last: { seat, animal, pair },
      },
    };
  },

  view: ({ deck, owner, open, turn, last }) => ({
    cards: deck.map((animal, i) => (owner[i] !== null || open.includes(i) ? animal : null)),
    owner,
    open,
    turn,
    last,
  }),

  result: ({ owner }) => {
    if (!isOver(owner)) return null;
    const score = [pairsOf(owner, 0), pairsOf(owner, 1)] as const;
    return { winner: score[0] === score[1] ? 'draw' : score[0] > score[1] ? 0 : 1, score };
  },
};

export default engine;
