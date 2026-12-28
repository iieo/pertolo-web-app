import { z } from 'zod';

import { rollDie } from '../../kit/random';
import { otherSeat, type DuelEngine, type Seat } from '../../types';

/** Fields 0 to 5 are the numbers one to six. */
export const THREE_KIND = 6;
export const FOUR_KIND = 7;
export const FULL_HOUSE = 8;
export const SMALL_STRAIGHT = 9;
export const LARGE_STRAIGHT = 10;
export const FIVE_KIND = 11;
export const CHANCE = 12;
export const FIELD_COUNT = 13;

export const DICE_COUNT = 5;
export const MAX_ROLLS = 3;
export const BONUS_FROM = 63;
export const BONUS = 35;
export const EXTRA_POINTS = 50;

export type Sheet = (number | null)[];

export interface KniffelState {
  /** Further fives of a kind bring 50 points and count as a joker. */
  extra: boolean;
  turn: Seat;
  sheets: [Sheet, Sheet];
  /** How many further fives of a kind brought 50 points. */
  extras: [number, number];
  /** Empty before the first roll of a turn. */
  dice: number[];
  rolls: number;
  /** Dice kept at the last roll. */
  kept: boolean[];
  /** Number of the roll in which each die was last thrown, for the animation. */
  thrownIn: number[];
  throws: number;
  last: { seat: Seat; field: number; points: number; extra: boolean } | null;
}

export type KniffelMove = { type: 'roll'; keep: boolean[] } | { type: 'score'; field: number };

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('roll'), keep: z.array(z.boolean()).length(DICE_COUNT) }),
  z.strictObject({
    type: z.literal('score'),
    field: z
      .number()
      .int()
      .min(0)
      .max(FIELD_COUNT - 1),
  }),
]);

const sum = (numbers: readonly number[]) => numbers.reduce((a, b) => a + b, 0);

function longestRun(dice: readonly number[]): number {
  let best = 0;
  let run = 0;
  for (let value = 1; value <= 6; value++) {
    run = dice.includes(value) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

export function isFiveKind(dice: readonly number[]): boolean {
  return dice.length === DICE_COUNT && dice.every((value) => value === dice[0]);
}

/** With `joker`, five of a kind also counts as full house and as both straights. */
export function pointsFor(field: number, dice: readonly number[], joker = false): number {
  if (field < 6) return sum(dice.filter((value) => value === field + 1));
  const counts = [1, 2, 3, 4, 5, 6].map((v) => dice.filter((value) => value === v).length);
  const most = Math.max(...counts);
  switch (field) {
    case THREE_KIND:
      return most >= 3 ? sum(dice) : 0;
    case FOUR_KIND:
      return most >= 4 ? sum(dice) : 0;
    case FULL_HOUSE:
      return joker || (counts.includes(3) && counts.includes(2)) ? 25 : 0;
    case SMALL_STRAIGHT:
      return joker || longestRun(dice) >= 4 ? 30 : 0;
    case LARGE_STRAIGHT:
      return joker || longestRun(dice) === 5 ? 40 : 0;
    case FIVE_KIND:
      return most === 5 ? 50 : 0;
    default:
      return sum(dice);
  }
}

/** What the current dice would bring in every field. null for fields that are taken. */
export function offers(state: KniffelState): (number | null)[] {
  const sheet = state.sheets[state.turn];
  const joker =
    state.extra &&
    isFiveKind(state.dice) &&
    sheet[FIVE_KIND] !== null &&
    sheet[state.dice[0]! - 1] !== null;
  return sheet.map((points, field) =>
    points !== null || state.dice.length === 0 ? null : pointsFor(field, state.dice, joker),
  );
}

/** These dice bring 50 points on top, whichever field is chosen. */
export function bringsExtra(state: KniffelState): boolean {
  return state.extra && isFiveKind(state.dice) && state.sheets[state.turn][FIVE_KIND] === 50;
}

export function upperSum(sheet: Sheet): number {
  return sum(sheet.slice(0, 6).map((points) => points ?? 0));
}

export function total(state: KniffelState, seat: Seat): number {
  const sheet = state.sheets[seat];
  return (
    sum(sheet.map((points) => points ?? 0)) +
    (upperSum(sheet) >= BONUS_FROM ? BONUS : 0) +
    state.extras[seat] * EXTRA_POINTS
  );
}

export function isOver(state: KniffelState): boolean {
  return state.sheets.every((sheet) => sheet.every((points) => points !== null));
}

const NONE = Array.from({ length: DICE_COUNT }, () => false);
const emptySheet = (): Sheet => Array.from({ length: FIELD_COUNT }, () => null);

const engine: DuelEngine<KniffelState, KniffelMove, KniffelState> = {
  options: [{ key: 'extra', values: ['yes', 'no'], default: 'yes' }],
  moveSchema,

  setup: (options, starter) => ({
    extra: options.extra !== 'no',
    turn: starter,
    sheets: [emptySheet(), emptySheet()],
    extras: [0, 0],
    dice: [],
    rolls: 0,
    kept: NONE,
    thrownIn: [0, 0, 0, 0, 0],
    throws: 0,
    last: null,
  }),

  active: (state) => (isOver(state) ? [] : [state.turn]),

  move: (state, seat, move, ctx) => {
    if (move.type === 'roll') {
      if (state.rolls >= MAX_ROLLS) return { ok: false, error: 'noRolls' };
      const keep = state.rolls === 0 ? NONE : move.keep;
      if (keep.every(Boolean)) return { ok: false, error: 'keepAll' };
      const throws = state.throws + 1;
      return {
        ok: true,
        state: {
          ...state,
          dice: keep.map((held, i) => (held ? state.dice[i]! : rollDie(ctx.random))),
          thrownIn: keep.map((held, i) => (held ? state.thrownIn[i]! : throws)),
          kept: keep,
          rolls: state.rolls + 1,
          throws,
        },
      };
    }

    if (state.rolls === 0) return { ok: false, error: 'rollFirst' };
    const points = offers(state)[move.field] ?? null;
    if (points === null) return { ok: false, error: 'taken' };
    const extra = bringsExtra(state);
    const sheets: KniffelState['sheets'] = [...state.sheets];
    sheets[seat] = sheets[seat].map((old, field) => (field === move.field ? points : old));
    const extras: KniffelState['extras'] = [...state.extras];
    if (extra) extras[seat] += 1;
    return {
      ok: true,
      state: {
        ...state,
        sheets,
        extras,
        turn: otherSeat(seat),
        dice: [],
        rolls: 0,
        kept: NONE,
        last: { seat, field: move.field, points, extra },
      },
    };
  },

  view: (state) => state,

  result: (state) => {
    if (!isOver(state)) return null;
    const score = [total(state, 0), total(state, 1)] as const;
    return { winner: score[0] === score[1] ? 'draw' : score[0] > score[1] ? 0 : 1, score };
  },
};

export default engine;
