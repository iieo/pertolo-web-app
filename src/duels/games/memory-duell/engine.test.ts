import { describe, expect, test } from 'vitest';

import { randomInt, shuffled } from '../../kit/random';
import { playRandomGames, startGame, type TestGame } from '../../testing';
import { ANIMALS } from './animals';
import engine, { ANIMAL_COUNT, type MemoryMove, type MemoryState, type MemoryView } from './engine';
import { boardTexts } from './i18n';

type Game = TestGame<MemoryState, MemoryMove, MemoryView>;

/** Two animals on eight cards would be too easy to get wrong, so the order is fixed. */
function smallGame(deck: number[]): Game {
  const { state } = startGame(engine);
  return startGame(engine, { state: { ...state, deck, owner: deck.map(() => null) } });
}

const flip = (card: number) => ({ type: 'flip', card }) as const;

test('every size has each animal exactly twice', () => {
  for (const cards of ['16', '24', '36', '48']) {
    const { deck } = startGame(engine, { options: { cards } }).state;
    expect(deck).toHaveLength(Number(cards));
    const counts = deck.map((animal) => deck.filter((other) => other === animal).length);
    expect(counts.every((count) => count === 2)).toBe(true);
  }
});

test('there is a picture and a name for every animal', () => {
  expect(ANIMALS).toHaveLength(ANIMAL_COUNT);
  for (const { animals } of Object.values(boardTexts)) {
    expect(new Set(animals).size).toBe(ANIMAL_COUNT);
  }
});

describe('a turn', () => {
  test('a pair belongs to the finder, who goes on', () => {
    const game = smallGame([1, 2, 1, 2]).play(0, flip(0)).play(0, flip(2));
    expect(game.state.owner).toEqual([0, null, 0, null]);
    expect(game.active()).toEqual([0]);
    expect(game.view(1).cards).toEqual([1, null, 1, null]);
  });

  test('two wrong cards stay open for both, then the other person goes on', () => {
    const game = smallGame([1, 2, 1, 2]).play(0, flip(0)).play(0, flip(1));
    expect(game.active()).toEqual([1]);
    for (const seat of [0, 1] as const) {
      expect(game.view(seat).cards).toEqual([1, 2, null, null]);
    }
    game.play(1, flip(3));
    expect(game.view(0).cards).toEqual([null, null, null, 2]);
    game.play(1, flip(1));
    expect(game.state.owner).toEqual([null, 1, null, 1]);
  });

  test('wrong cards can be turned over without choosing a new one', () => {
    const game = smallGame([1, 2, 1, 2]).play(0, flip(0));
    expect(game.refuse(0, { type: 'close' })).toBe('INVALID_MOVE');
    game.play(0, flip(1));
    expect(game.refuse(1, flip(0))).toBe('openCard');
    game.play(1, { type: 'close' });
    expect(game.state).toMatchObject({ open: [], turn: 1 });
    expect(game.refuse(1, { type: 'close' })).toBe('INVALID_MOVE');
    game.play(1, flip(0));
  });

  test('refuses open, found and missing cards', () => {
    const game = smallGame([1, 2, 1, 2]).play(0, flip(0));
    expect(game.refuse(0, flip(0))).toBe('openCard');
    expect(game.refuse(0, flip(4))).toBe('openCard');
    expect(game.refuse(0, flip(48))).toBe('INVALID_MOVE');
    game.play(0, flip(2));
    expect(game.refuse(0, flip(2))).toBe('openCard');
  });
});

test('ends with the last pair', () => {
  const won = smallGame([1, 2, 1, 2]);
  [0, 2, 1, 3].forEach((card) => won.play(0, flip(card)));
  expect(won.result()).toEqual({ winner: 0, score: [2, 0] });
  const draw = smallGame([1, 2, 3, 1, 2, 3, 4, 4]);
  draw.play(0, flip(0)).play(0, flip(3)).play(0, flip(1)).play(0, flip(4));
  draw.play(0, flip(2)).play(0, flip(6));
  draw.play(1, flip(5)).play(1, flip(2)).play(1, flip(6)).play(1, flip(7));
  expect(draw.result()).toEqual({ winner: 'draw', score: [2, 2] });
});

test('random games end and never tell what lies under a card', () => {
  const summary = playRandomGames(engine, {
    games: 8,
    move: ({ state, random }) =>
      random() < 0.05
        ? { type: 'close' }
        : { type: 'flip', card: randomInt(random, state.deck.length) },
    // Deals everything that is still face down again. Nobody may notice.
    scramble: (state, _seat, random) => {
      const hidden = state.deck.flatMap((_, i) =>
        state.owner[i] === null && !state.open.includes(i) ? [i] : [],
      );
      const animals = shuffled(
        random,
        hidden.map((i) => state.deck[i]!),
      );
      const deck = [...state.deck];
      hidden.forEach((card, i) => (deck[card] = animals[i]!));
      return { ...state, deck };
    },
  });
  expect(summary.games).toBe(32);
  expect(summary.largestState).toBeLessThan(1_000);
});
