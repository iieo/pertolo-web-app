import { describe, expect, test } from 'vitest';

import { type Card, createDeck } from '../../kit/deck';
import { pick, shuffled } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import { otherSeat } from '../../types';
import engine, { handValue, type SwimMove, type SwimState } from './engine';

function table(
  hands: [Card[], Card[]],
  middle: Card[],
  { lives = [3, 3], stock, ...rest }: Partial<SwimState> = {},
) {
  const used = [...hands.flat(), ...middle];
  expect(new Set(used).size).toBe(9);
  let seed = 1;
  let { state } = startGame(engine, { seed });
  while (state.phase !== 'play') ({ state } = startGame(engine, { seed: ++seed }));
  return startGame(engine, {
    state: {
      ...state,
      hands,
      middle,
      lives,
      stock: stock ?? createDeck(32).filter((card) => !used.includes(card)),
      turn: 0,
      ...rest,
    },
  });
}

const LOW: Card[] = ['clubs-7', 'spades-8', 'hearts-9'];
const MIDDLE: Card[] = ['hearts-A', 'spades-K', 'diamonds-7'];

describe('value of a hand', () => {
  test.each<[string, Card[], number]>([
    ['one suit adds up', ['hearts-A', 'hearts-K', 'hearts-7'], 28],
    ['31', ['spades-A', 'spades-10', 'spades-J'], 31],
    ['30', ['spades-K', 'spades-10', 'spades-J'], 30],
    ['only the best suit counts', ['hearts-9', 'hearts-7', 'clubs-A'], 16],
    ['one card can beat nothing else', ['hearts-9', 'spades-7', 'clubs-A'], 11],
    ['three of a kind', ['hearts-7', 'spades-7', 'clubs-7'], 30.5],
    ['three aces', ['hearts-A', 'spades-A', 'clubs-A'], 30.5],
    ['a pair is nothing special', ['hearts-K', 'spades-K', 'clubs-9'], 10],
  ])('%s', (_name, cards, value) => {
    expect(handValue(cards).value).toBe(value);
  });
});

test('dealing gives three cards each and three in the middle', () => {
  for (let seed = 1; seed < 60; seed++) {
    const { state } = startGame(engine, { seed });
    expect([...state.hands[0], ...state.hands[1], ...state.middle]).toHaveLength(9);
    expect(state.stock).toHaveLength(23);
    if (state.hands.some((hand) => handValue(hand).value === 31)) {
      expect(state.phase).toBe('roundOver');
    } else expect(state.phase).toBe('play');
  }
});

describe('swapping', () => {
  test('one card', () => {
    const game = table([LOW, ['clubs-8', 'clubs-9', 'diamonds-Q']], MIDDLE);
    expect(game.refuse(0, { type: 'swap', hand: 'clubs-8', middle: 'hearts-A' })).toBe(
      'INVALID_MOVE',
    );
    expect(game.refuse(0, { type: 'swap', hand: 'clubs-7', middle: 'clubs-8' })).toBe(
      'INVALID_MOVE',
    );
    game.play(0, { type: 'swap', hand: 'clubs-7', middle: 'hearts-A' });
    expect(game.view(0).hand).toEqual(['hearts-A', 'spades-8', 'hearts-9']);
    expect(game.view(1).middle).toEqual(['clubs-7', 'spades-K', 'diamonds-7']);
    expect(game.view(1).otherHand).toBeNull();
    expect(game.active()).toEqual([1]);
  });

  test('all three', () => {
    const game = table([LOW, ['clubs-8', 'clubs-9', 'diamonds-Q']], MIDDLE);
    game.play(0, { type: 'swapAll' });
    expect(game.state.hands[0]).toEqual(MIDDLE);
    expect(game.state.middle).toEqual(LOW);
  });

  test('31 ends the round at once, without a last turn', () => {
    const game = table(
      [
        ['hearts-10', 'hearts-K', 'clubs-7'],
        ['clubs-8', 'clubs-9', 'diamonds-Q'],
      ],
      MIDDLE,
    );
    game.play(0, { type: 'swap', hand: 'clubs-7', middle: 'hearts-A' });
    expect(game.state).toMatchObject({
      phase: 'roundOver',
      lives: [3, 2],
      end: { values: [31, 17], loser: 1, fire: true },
    });
    expect(game.view(0).otherHand).toEqual(['clubs-8', 'clubs-9', 'diamonds-Q']);
  });
});

describe('knocking', () => {
  test('the other person gets exactly one more turn', () => {
    const game = table([LOW, ['clubs-8', 'clubs-9', 'diamonds-Q']], MIDDLE);
    game.play(0, { type: 'knock' });
    expect(game.state).toMatchObject({ phase: 'play', turn: 1, knocked: 0 });
    expect(game.refuse(1, { type: 'knock' })).toBe('alreadyKnocked');
    game.play(1, { type: 'pass' });
    expect(game.state).toMatchObject({ phase: 'roundOver', lives: [2, 3] });
    expect(game.state.end).toEqual({ values: [9, 17], loser: 0, fire: false });
  });

  test('nobody loses a life when both have the same', () => {
    const game = table([LOW, ['clubs-9', 'spades-7', 'diamonds-8']], MIDDLE);
    game.play(0, { type: 'knock' }).play(1, { type: 'pass' });
    expect(game.state).toMatchObject({ phase: 'roundOver', lives: [3, 3], end: { loser: null } });
  });
});

describe('passing', () => {
  test('two passes in a row bring three new cards', () => {
    const game = table([LOW, ['clubs-8', 'clubs-9', 'diamonds-Q']], MIDDLE);
    const next = game.state.stock.slice(0, 3);
    game.play(0, { type: 'pass' });
    expect(game.state.middle).toEqual(MIDDLE);
    game.play(1, { type: 'pass' });
    expect(game.state).toMatchObject({ middle: next, passes: 0, turn: 0, aside: MIDDLE });
    game.play(0, { type: 'pass' });
    expect(game.state.middle).toEqual(next);
  });

  test('a swap in between starts the count again', () => {
    const game = table([LOW, ['clubs-8', 'clubs-9', 'diamonds-Q']], MIDDLE);
    game
      .play(0, { type: 'pass' })
      .play(1, { type: 'swap', hand: 'diamonds-Q', middle: 'spades-K' })
      .play(0, { type: 'pass' });
    expect(game.state).toMatchObject({ passes: 1, aside: [] });
  });

  test('old middle cards come back when the stock runs out', () => {
    const game = table([LOW, ['clubs-8', 'clubs-9', 'diamonds-Q']], MIDDLE, {
      stock: ['hearts-7'],
      aside: ['hearts-8', 'hearts-10'],
    });
    game.play(0, { type: 'pass' }).play(1, { type: 'pass' });
    expect(game.state.middle).toHaveLength(3);
    expect(game.state.middle[0]).toBe('hearts-7');
    expect(game.state).toMatchObject({ aside: [] });
    expect(game.state.stock).toHaveLength(3);
  });
});

test('lives, swimming, out', () => {
  const hands: [Card[], Card[]] = [LOW, ['clubs-8', 'clubs-9', 'diamonds-Q']];
  const last = table(hands, MIDDLE, { lives: [1, 3] });
  last.play(0, { type: 'knock' }).play(1, { type: 'pass' });
  expect(last.state).toMatchObject({ lives: [0, 3], phase: 'roundOver' });
  expect(last.result()).toBeNull();
  last.play(1, { type: 'next' });
  expect(last.state).toMatchObject({ round: 1, starter: 1, lives: [0, 3] });

  const swimming = table(hands, MIDDLE, { lives: [0, 3] });
  swimming.play(0, { type: 'knock' }).play(1, { type: 'pass' });
  expect(swimming.result()).toEqual({ winner: 1 });
  expect(swimming.active()).toEqual([]);
});

test('random games end cleanly and hands stay secret', () => {
  const summary = playRandomGames(engine, {
    games: 15,
    move: ({ view, random }): SwimMove => {
      if (view.phase === 'roundOver') return { type: 'next' };
      const roll = random();
      if (roll < 0.1) return { type: 'knock' };
      if (roll < 0.4) return { type: 'pass' };
      if (roll < 0.5) return { type: 'swapAll' };
      return { type: 'swap', hand: pick(random, view.hand), middle: pick(random, view.middle) };
    },
    secrets: (state, seat) => {
      if (state.phase !== 'play') return [];
      const known = JSON.stringify(state.log);
      return [...state.hands[otherSeat(seat)], ...state.stock].filter(
        (card) => !known.includes(`"${card}"`),
      );
    },
    scramble: (state, seat, random) => {
      if (state.phase !== 'play') return null;
      const other = otherSeat(seat);
      const hidden = shuffled(random, [...state.hands[other], ...state.stock]);
      const hands: SwimState['hands'] = [...state.hands];
      hands[other] = hidden.splice(0, 3);
      return { ...state, hands, stock: hidden };
    },
    check: (state) => {
      const all = [...state.hands.flat(), ...state.middle, ...state.stock, ...state.aside];
      expect(all).toHaveLength(32);
      expect(new Set(all).size).toBe(32);
      expect(state.middle).toHaveLength(3);
    },
  });
  expect(summary.results['0']).toBeGreaterThan(10);
  expect(summary.results['1']).toBeGreaterThan(10);
});
