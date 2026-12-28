import { describe, expect, test } from 'vitest';

import { type Card, createDeck, rankOf, SUITS } from '../../kit/deck';
import { pick, shuffled } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import { otherSeat, type Seat } from '../../types';
import engine, { type MauMove, type MauState } from './engine';

/** A game with these cards. Everything not named lies in the stock, `next` comes first. */
function table({
  hands,
  top,
  next = [],
  turn = 0,
  ...rest
}: {
  hands: [Card[], Card[]];
  top: Card;
  next?: Card[];
  turn?: Seat;
} & Partial<MauState>) {
  const { state } = startGame(engine, { options: { target: '1' } });
  const used = [...hands[0], ...hands[1], top, ...next];
  expect(new Set(used).size).toBe(used.length);
  const others = createDeck(32).filter((card) => !used.includes(card));
  return startGame(engine, {
    state: {
      ...state,
      hands,
      pile: [top],
      stock: [...others, ...next.toReversed()],
      turn,
      ...rest,
    },
  });
}

describe('dealing', () => {
  test.each([
    ['5', 5],
    ['7', 7],
  ])('%s cards each and a harmless first card', (cards, count) => {
    for (let seed = 1; seed < 40; seed++) {
      const { state } = startGame(engine, { options: { cards }, seed, starter: 1 });
      expect(state.hands.map((hand) => hand.length)).toEqual([count, count]);
      expect(['7', '8', 'J']).not.toContain(rankOf(state.pile[0]!));
      expect(state.turn).toBe(1);
      const all = [...state.hands.flat(), ...state.pile, ...state.stock];
      expect(new Set(all).size).toBe(32);
    }
  });
});

describe('playing a card', () => {
  test('suit or rank has to match', () => {
    const game = table({
      hands: [
        ['hearts-9', 'spades-K', 'clubs-A'],
        ['hearts-10', 'hearts-Q'],
      ],
      top: 'hearts-K',
    });
    expect(game.view(0).playable).toEqual(['hearts-9', 'spades-K']);
    expect(game.refuse(0, { type: 'play', card: 'clubs-A' })).toBe('noFit');
    expect(game.refuse(0, { type: 'play', card: 'hearts-10' })).toBe('INVALID_MOVE');
    expect(game.refuse(0, { type: 'play', card: 'hearts-2' })).toBe('INVALID_MOVE');
    expect(game.refuse(0, { type: 'keep' })).toBe('INVALID_MOVE');
    expect(game.refuse(1, { type: 'draw' })).toBe('NOT_YOUR_TURN');
    game.play(0, { type: 'play', card: 'spades-K' });
    expect(game.view(1)).toMatchObject({ top: 'spades-K', counts: [2, 2], turn: 1 });
    expect(game.view(1).playable).toEqual([]);
  });

  test('the last card wins, also an effect card', () => {
    for (const card of ['hearts-7', 'hearts-8', 'hearts-J', 'hearts-A'] as const) {
      const game = table({ hands: [[card], ['clubs-9']], top: 'hearts-K' });
      game.play(0, { type: 'play', card });
      expect(game.result()).toEqual({ winner: 0, score: [1, 0] });
      expect(game.view(0).otherHand).toEqual(['clubs-9']);
      expect(game.state.hands[1]).toHaveLength(1);
    }
  });
});

describe('drawing', () => {
  test('a card that fits may be played or kept', () => {
    const setup = () =>
      table({ hands: [['clubs-A'], ['clubs-9']], top: 'hearts-K', next: ['hearts-9'] });
    const game = setup().play(0, { type: 'draw' });
    expect(game.view(0)).toMatchObject({ drawn: 'hearts-9', playable: ['hearts-9'], turn: 0 });
    expect(game.view(1).drawn).toBeNull();
    expect(game.refuse(0, { type: 'draw' })).toBe('INVALID_MOVE');
    game.play(0, { type: 'play', card: 'hearts-9' });
    expect(game.state.turn).toBe(1);

    const kept = setup().play(0, { type: 'draw' }).play(0, { type: 'keep' });
    expect(kept.view(1)).toMatchObject({ turn: 1, counts: [2, 1] });
    expect(kept.view(0).fresh).toEqual(['hearts-9']);
  });

  test('after drawing only that card may be played', () => {
    const game = table({
      hands: [['hearts-A', 'clubs-A'], ['clubs-9']],
      top: 'hearts-K',
      next: ['hearts-9'],
    }).play(0, { type: 'draw' });
    expect(game.refuse(0, { type: 'play', card: 'hearts-A' })).toBe('onlyDrawn');
  });

  test('a card that does not fit ends the turn', () => {
    const game = table({
      hands: [['clubs-A'], ['clubs-9']],
      top: 'hearts-K',
      next: ['clubs-10'],
    }).play(0, { type: 'draw' });
    expect(game.state).toMatchObject({ turn: 1, drawn: null });
  });

  test('the pile is shuffled when the stock is empty', () => {
    const game = table({
      hands: [['clubs-A'], ['clubs-9']],
      top: 'hearts-K',
      stock: [],
      pile: ['spades-9', 'spades-10', 'hearts-10', 'hearts-K'],
    }).play(0, { type: 'draw' });
    expect(game.state.pile).toEqual(['hearts-K']);
    expect(game.state.stock).toHaveLength(2);
    expect(game.state.hands[0]).toHaveLength(2);
  });

  test('without any card left you pass, unless you can play', () => {
    const empty = { stock: [], pile: ['hearts-K'] as Card[] };
    const stuck = table({ hands: [['clubs-A'], ['hearts-9']], top: 'hearts-K', ...empty });
    expect(stuck.view(0).canDraw).toBe(false);
    stuck.play(0, { type: 'draw' });
    expect(stuck.state).toMatchObject({ turn: 1, log: [{ seat: 0, type: 'pass' }] });
    const free = table({
      hands: [['hearts-A', 'clubs-9'], ['clubs-A']],
      top: 'hearts-K',
      ...empty,
    });
    expect(free.refuse(0, { type: 'draw' })).toBe('nothingToDraw');
  });
});

describe('seven', () => {
  test('sevens add up to eight cards', () => {
    const game = table({
      hands: [
        ['hearts-7', 'spades-7', 'clubs-A'],
        ['clubs-7', 'diamonds-7', 'hearts-J', 'clubs-9'],
      ],
      top: 'hearts-K',
    });
    game.play(0, { type: 'play', card: 'hearts-7' });
    expect(game.view(1)).toMatchObject({ penalty: 2, playable: ['clubs-7', 'diamonds-7'] });
    expect(game.refuse(1, { type: 'play', card: 'hearts-J', wish: 'clubs' })).toBe('needSeven');
    game.play(1, { type: 'play', card: 'clubs-7' });
    game.play(0, { type: 'play', card: 'spades-7' });
    game.play(1, { type: 'play', card: 'diamonds-7' });
    expect(game.state.penalty).toBe(8);
    game.play(0, { type: 'draw' });
    expect(game.state.hands[0]).toHaveLength(9);
    expect(game.view(0).fresh).toHaveLength(8);
    // The normal turn follows.
    expect(game.state).toMatchObject({ turn: 0, penalty: 0 });
  });

  test('house rule: the turn is over after drawing', () => {
    const game = table({
      hands: [['hearts-7', 'clubs-A'], ['clubs-9']],
      top: 'hearts-K',
      afterSeven: 'skip',
    });
    game.play(0, { type: 'play', card: 'hearts-7' }).play(1, { type: 'draw' });
    expect(game.state).toMatchObject({ turn: 0, penalty: 0 });
    expect(game.state.hands[1]).toHaveLength(3);
  });

  test('with too few cards you draw what is left', () => {
    const game = table({
      hands: [['clubs-A'], ['clubs-9']],
      top: 'hearts-7',
      penalty: 4,
      stock: ['spades-9'],
    }).play(0, { type: 'draw' });
    expect(game.state.hands[0]).toHaveLength(2);
    expect(game.state.penalty).toBe(0);
  });
});

test('eight: the same person goes again', () => {
  const game = table({
    hands: [['hearts-8', 'spades-8', 'spades-9', 'clubs-A'], ['clubs-9']],
    top: 'hearts-K',
  });
  game.play(0, { type: 'play', card: 'hearts-8' });
  expect(game.active()).toEqual([0]);
  game.play(0, { type: 'play', card: 'spades-8' }).play(0, { type: 'play', card: 'spades-9' });
  expect(game.active()).toEqual([1]);
  expect(game.view(1).log).toHaveLength(3);
});

describe('jack', () => {
  test('wishes a suit, which must be followed', () => {
    const game = table({
      hands: [
        ['clubs-J', 'clubs-A', 'clubs-K'],
        ['hearts-J', 'hearts-9', 'spades-10', 'spades-A'],
      ],
      top: 'hearts-K',
    });
    expect(game.refuse(0, { type: 'play', card: 'clubs-J' })).toBe('wishMissing');
    expect(game.refuse(0, { type: 'play', card: 'clubs-A', wish: 'clubs' })).toBe('noFit');
    game.play(0, { type: 'play', card: 'clubs-J', wish: 'spades' });
    expect(game.view(1)).toMatchObject({ wish: 'spades', playable: ['spades-10', 'spades-A'] });
    expect(game.refuse(1, { type: 'play', card: 'hearts-J', wish: 'clubs' })).toBe('jackOnJack');
    game.play(1, { type: 'play', card: 'spades-10' });
    expect(game.state.wish).toBeNull();
  });

  test('a wish on another card is refused', () => {
    const game = table({ hands: [['hearts-9', 'clubs-A'], ['clubs-9']], top: 'hearts-K' });
    expect(game.refuse(0, { type: 'play', card: 'hearts-9', wish: 'clubs' })).toBe('INVALID_MOVE');
  });
});

test('several rounds: the loser goes first and two wins are enough', () => {
  const game = table({
    hands: [['hearts-9'], ['clubs-9', 'clubs-A']],
    top: 'hearts-K',
    target: 2,
  });
  game.play(0, { type: 'play', card: 'hearts-9' });
  expect(game.state).toMatchObject({ phase: 'roundOver', wins: [1, 0] });
  expect(game.active()).toEqual([0, 1]);
  expect(game.refuse(0, { type: 'draw' })).toBe('INVALID_MOVE');
  game.play(0, { type: 'next' });
  expect(game.state).toMatchObject({ phase: 'play', turn: 1, round: 1 });
});

test('random games end cleanly and hands stay secret', () => {
  const summary = playRandomGames(engine, {
    games: 12,
    move: ({ view, random }): MauMove => {
      if (view.phase === 'roundOver') return { type: 'next' };
      if (view.drawn && random() < 0.2) return { type: 'keep' };
      if (view.playable.length === 0 || random() < 0.05) return { type: 'draw' };
      const card = pick(random, view.playable);
      return rankOf(card) === 'J' && view.hand.length > 1
        ? { type: 'play', card, wish: pick(random, SUITS) }
        : { type: 'play', card };
    },
    secrets: (state, seat) =>
      state.phase === 'play'
        ? [
            ...state.hands[otherSeat(seat)].filter(
              (card) => !state.log.some((event) => event.type === 'play' && event.card === card),
            ),
            ...state.stock.filter(
              (card) => !state.log.some((event) => event.type === 'play' && event.card === card),
            ),
          ]
        : [],
    scramble: (state, seat, random) => {
      if (state.phase !== 'play') return null;
      const other = otherSeat(seat);
      const hidden = shuffled(random, [...state.hands[other], ...state.stock]);
      const hands: MauState['hands'] = [...state.hands];
      hands[other] = hidden.splice(0, hands[other].length);
      return {
        ...state,
        hands,
        stock: hidden,
        fresh: seat === 0 ? [state.fresh[0], []] : [[], state.fresh[1]],
        drawn: state.turn === seat ? state.drawn : null,
      };
    },
    check: (state) => {
      const all = [...state.hands.flat(), ...state.pile, ...state.stock];
      expect(new Set(all).size).toBe(32);
      expect(all).toHaveLength(32);
      if (state.wish) expect(rankOf(state.pile[state.pile.length - 1]!)).toBe('J');
    },
  });
  expect(summary.results['0']).toBeGreaterThan(10);
  expect(summary.results['1']).toBeGreaterThan(10);
});
