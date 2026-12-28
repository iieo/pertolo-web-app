import { describe, expect, test } from 'vitest';

import { pick } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import engine, {
  bringsExtra,
  CHANCE,
  FIELD_COUNT,
  FIVE_KIND,
  FOUR_KIND,
  FULL_HOUSE,
  type KniffelState,
  LARGE_STRAIGHT,
  offers,
  pointsFor,
  SMALL_STRAIGHT,
  THREE_KIND,
  total,
} from './engine';

const NONE = [false, false, false, false, false];
const roll = { type: 'roll', keep: NONE } as const;

/** A running turn of seat 0 with these dice and these entries. */
function turnWith(dice: number[], entries: Record<number, number> = {}, extra = true) {
  const { state } = startGame(engine, { options: { extra: extra ? 'yes' : 'no' } });
  const sheet = state.sheets[0].map((_, field) => entries[field] ?? null);
  const next: KniffelState = { ...state, dice, rolls: 1, sheets: [sheet, state.sheets[1]] };
  return startGame(engine, { state: next });
}

describe('points', () => {
  test.each([
    ['ones', 0, [1, 1, 3, 1, 6], 3],
    ['sixes', 5, [6, 6, 3, 1, 6], 18],
    ['a number that is missing', 3, [1, 1, 3, 1, 6], 0],
    ['three of a kind adds all dice', THREE_KIND, [2, 2, 2, 5, 6], 17],
    ['three of a kind missed', THREE_KIND, [2, 2, 3, 5, 6], 0],
    ['four of a kind', FOUR_KIND, [4, 4, 4, 4, 1], 17],
    ['four of a kind missed', FOUR_KIND, [4, 4, 4, 2, 2], 0],
    ['five of a kind counts as four', FOUR_KIND, [4, 4, 4, 4, 4], 20],
    ['full house', FULL_HOUSE, [3, 3, 5, 5, 5], 25],
    ['two pairs are no full house', FULL_HOUSE, [3, 3, 5, 5, 1], 0],
    ['five of a kind is no full house', FULL_HOUSE, [3, 3, 3, 3, 3], 0],
    ['small straight', SMALL_STRAIGHT, [3, 1, 2, 4, 4], 30],
    ['small straight at the top', SMALL_STRAIGHT, [3, 6, 5, 4, 1], 30],
    ['large straight counts as small', SMALL_STRAIGHT, [2, 3, 4, 5, 6], 30],
    ['a gap breaks the straight', SMALL_STRAIGHT, [1, 2, 3, 5, 6], 0],
    ['large straight', LARGE_STRAIGHT, [5, 4, 3, 2, 1], 40],
    ['large straight missed', LARGE_STRAIGHT, [1, 2, 3, 4, 6], 0],
    ['five of a kind', FIVE_KIND, [6, 6, 6, 6, 6], 50],
    ['chance', CHANCE, [1, 2, 6, 6, 5], 20],
  ])('%s', (_name, field, dice, points) => {
    expect(pointsFor(field, dice)).toBe(points);
  });

  test('63 at the top bring 35 on top, 62 do not', () => {
    const at63 = { 0: 3, 1: 6, 2: 9, 3: 12, 4: 15, 5: 18 };
    expect(total(turnWith([], at63).state, 0)).toBe(98);
    expect(total(turnWith([], { ...at63, 0: 2 }).state, 0)).toBe(62);
  });
});

describe('a turn', () => {
  test('three rolls, kept dice stay, then a field must be chosen', () => {
    const game = startGame(engine);
    expect(game.refuse(0, { type: 'score', field: 0 })).toBe('rollFirst');
    game.play(0, roll);
    const first = game.state.dice;
    game.play(0, { type: 'roll', keep: [true, false, true, false, false] });
    expect([game.state.dice[0], game.state.dice[2]]).toEqual([first[0], first[2]]);
    expect(game.state.thrownIn).toEqual([1, 2, 1, 2, 2]);
    expect(game.refuse(0, { type: 'roll', keep: [true, true, true, true, true] })).toBe('keepAll');
    game.play(0, roll);
    expect(game.refuse(0, roll)).toBe('noRolls');
    game.play(0, { type: 'score', field: CHANCE });
    expect(game.active()).toEqual([1]);
    expect(game.state).toMatchObject({ dice: [], rolls: 0 });
  });

  test('a field counts only once, zero is allowed', () => {
    const game = turnWith([1, 1, 2, 3, 6], { [CHANCE]: 20 });
    expect(game.refuse(0, { type: 'score', field: CHANCE })).toBe('taken');
    expect(game.refuse(0, { type: 'score', field: FIELD_COUNT })).toBe('INVALID_MOVE');
    game.play(0, { type: 'score', field: FIVE_KIND });
    expect(game.state.sheets[0][FIVE_KIND]).toBe(0);
  });
});

describe('further fives of a kind', () => {
  const FOURS = [4, 4, 4, 4, 4];

  test('bring 50 points on top when the first one counted 50', () => {
    const game = turnWith(FOURS, { [FIVE_KIND]: 50 });
    expect(offers(game.state)[FULL_HOUSE]).toBe(0);
    game.play(0, { type: 'score', field: 3 });
    expect(game.state.last).toEqual({ seat: 0, field: 3, points: 20, extra: true });
    expect(total(game.state, 0)).toBe(120);
  });

  test('are a joker below once their number is taken', () => {
    const { state } = turnWith(FOURS, { [FIVE_KIND]: 50, 3: 12 });
    expect(offers(state).slice(FULL_HOUSE, FIVE_KIND)).toEqual([25, 30, 40]);
  });

  test('after a crossed out field they are a joker without extra points', () => {
    const { state } = turnWith(FOURS, { [FIVE_KIND]: 0, 3: 12 });
    expect(bringsExtra(state)).toBe(false);
    expect(offers(state)[LARGE_STRAIGHT]).toBe(40);
  });

  test('the first one is neither', () => {
    const { state } = turnWith(FOURS, { 3: 12 });
    expect(bringsExtra(state)).toBe(false);
    expect(offers(state)[LARGE_STRAIGHT]).toBe(0);
  });

  test('count like all other dice when the option is off', () => {
    const { state } = turnWith(FOURS, { [FIVE_KIND]: 50, 3: 12 }, false);
    expect(bringsExtra(state)).toBe(false);
    expect(offers(state)[LARGE_STRAIGHT]).toBe(0);
  });
});

test('random games end after 13 fields each', () => {
  const summary = playRandomGames(engine, {
    games: 40,
    move: ({ view, random }) => {
      if (view.rolls === 0 || (view.rolls < 3 && random() < 0.5)) {
        return { type: 'roll', keep: NONE.map(() => random() < 0.4) };
      }
      const free = view.sheets[view.turn].flatMap((points, field) =>
        points === null ? [field] : [],
      );
      return { type: 'score', field: pick(random, free) };
    },
    check: (state) => {
      const filled = state.sheets.map((sheet) => sheet.filter((p) => p !== null).length);
      expect(Math.abs(filled[0]! - filled[1]!)).toBeLessThanOrEqual(1);
    },
  });
  expect(summary.games).toBe(80);
  expect(summary.largestState).toBeLessThan(1_000);
});
