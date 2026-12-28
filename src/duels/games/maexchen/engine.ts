import { z } from 'zod';

import { rollDie } from '../../kit/random';
import { otherSeat, type DuelEngine, type Seat } from '../../types';

/** All rolls from low to high. A roll or an announcement is an index in this list. */
export const RANKS: readonly string[] = [
  ...['31', '32', '41', '42', '43', '51', '52'],
  ...['53', '54', '61', '62', '63', '64', '65'],
  ...['11', '22', '33', '44', '55', '66', '21'],
];
export const MAX_RANK = RANKS.length - 1;
export const FIRST_DOUBLE = 14;

export type Dice = readonly [number, number];

export interface Reveal {
  /** Who made the last announcement. */
  roller: Seat;
  claim: number;
  /** null when the announcement was believed: then nobody looks under the cup. */
  dice: Dice | null;
  loser: Seat;
  lost: number;
}

export interface MaxState {
  startLives: number;
  lives: [number, number];
  phase: 'roll' | 'announce' | 'answer' | 'over';
  turn: Seat;
  /** Only the person who rolled may know this. */
  dice: Dice | null;
  /** The announcement that counts, null at the start of a round. */
  claim: number | null;
  /** The announcement before that one. */
  before: number | null;
  /** How the last round ended. */
  reveal: Reveal | null;
  /** Counts rolls, for the animation. */
  rolls: number;
}

export type MaxMove =
  | { type: 'roll' }
  | { type: 'announce'; rank: number }
  | { type: 'believe' }
  | { type: 'doubt' };

export interface MaxView extends Omit<MaxState, 'dice'> {
  /** The own roll as long as it lies under the cup. */
  dice: Dice | null;
}

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('roll') }),
  z.strictObject({ type: z.literal('announce'), rank: z.number().int().min(0).max(MAX_RANK) }),
  z.strictObject({ type: z.literal('believe') }),
  z.strictObject({ type: z.literal('doubt') }),
]);

export function rankOf([a, b]: Dice): number {
  return RANKS.indexOf(`${Math.max(a, b)}${Math.min(a, b)}`);
}

/** How many of the 36 possible rolls reach this rank. */
export function chances(rank: number): number {
  return RANKS.slice(rank).reduce((sum, name) => sum + (name[0] === name[1] ? 1 : 2), 0);
}

function roll(state: MaxState, seat: Seat, random: () => number): MaxState {
  return {
    ...state,
    phase: 'announce',
    turn: seat,
    dice: [rollDie(random), rollDie(random)],
    rolls: state.rolls + 1,
  };
}

/** The loser begins the next round. */
function endRound(state: MaxState, reveal: Reveal): MaxState {
  const lives: MaxState['lives'] = [...state.lives];
  lives[reveal.loser] = Math.max(0, lives[reveal.loser] - reveal.lost);
  return {
    ...state,
    lives,
    reveal,
    phase: lives[reveal.loser] === 0 ? 'over' : 'roll',
    turn: reveal.loser,
    dice: null,
    claim: null,
    before: null,
  };
}

const engine: DuelEngine<MaxState, MaxMove, MaxView> = {
  options: [{ key: 'lives', values: ['3', '5', '7'], default: '5' }],
  moveSchema,

  setup: (options, starter) => ({
    startLives: Number(options.lives),
    lives: [Number(options.lives), Number(options.lives)],
    phase: 'roll',
    turn: starter,
    dice: null,
    claim: null,
    before: null,
    reveal: null,
    rolls: 0,
  }),

  active: (state) => (state.phase === 'over' ? [] : [state.turn]),

  move: (state, seat, move, ctx) => {
    const wrong = { ok: false, error: 'INVALID_MOVE' } as const;
    switch (move.type) {
      case 'roll':
        if (state.phase !== 'roll') return wrong;
        return { ok: true, state: roll(state, seat, ctx.random) };

      case 'announce':
        if (state.phase !== 'announce') return wrong;
        if (state.claim !== null && move.rank <= state.claim) return { ok: false, error: 'tooLow' };
        return {
          ok: true,
          state: {
            ...state,
            phase: 'answer',
            turn: otherSeat(seat),
            claim: move.rank,
            before: state.claim,
            reveal: null,
          },
        };

      case 'believe':
        if (state.phase !== 'answer' || state.claim === null) return wrong;
        if (state.claim === MAX_RANK) {
          const roller = otherSeat(seat);
          const reveal = { roller, claim: state.claim, dice: null, loser: seat, lost: 1 };
          return { ok: true, state: endRound(state, reveal) };
        }
        return { ok: true, state: roll(state, seat, ctx.random) };

      case 'doubt': {
        if (state.phase !== 'answer' || state.claim === null || !state.dice) return wrong;
        const roller = otherSeat(seat);
        const honest = rankOf(state.dice) >= state.claim;
        return {
          ok: true,
          state: endRound(state, {
            roller,
            claim: state.claim,
            dice: state.dice,
            loser: honest ? seat : roller,
            lost: state.claim === MAX_RANK ? 2 : 1,
          }),
        };
      }
    }
  },

  view: (state, seat) => {
    const { dice, ...open } = state;
    const roller =
      state.phase === 'announce'
        ? state.turn
        : state.phase === 'answer'
          ? otherSeat(state.turn)
          : null;
    return { ...open, dice: roller === seat ? dice : null };
  },

  result: (state) =>
    state.phase === 'over' ? { winner: otherSeat(state.turn), score: state.lives } : null,
};

export default engine;
