import { describe, expect, test } from 'vitest';

import { randomInt, rollDie } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import { otherSeat } from '../../types';
import engine, { chances, type Dice, MAX_RANK, type MaxState, rankOf, RANKS } from './engine';

/** Seat 0 has announced `claim` with `dice` under the cup, seat 1 has to answer. */
function answering(claim: string, dice: Dice, lives: [number, number] = [5, 5]) {
  const { state } = startGame(engine);
  const next: MaxState = {
    ...state,
    lives,
    phase: 'answer',
    turn: 1,
    dice,
    claim: RANKS.indexOf(claim),
  };
  return startGame(engine, { state: next });
}

describe('order of the rolls', () => {
  test('every roll has its place, the order of the dice does not matter', () => {
    for (let a = 1; a <= 6; a++) {
      for (let b = 1; b <= 6; b++) {
        expect(rankOf([a, b])).toBeGreaterThanOrEqual(0);
        expect(rankOf([a, b])).toBe(rankOf([b, a]));
      }
    }
    expect(RANKS).toHaveLength(21);
  });

  test('21 beats all, then doubles, then the rest', () => {
    expect(rankOf([1, 2])).toBe(MAX_RANK);
    expect(rankOf([6, 6])).toBe(MAX_RANK - 1);
    expect(rankOf([1, 1])).toBeGreaterThan(rankOf([6, 5]));
    expect(rankOf([6, 1])).toBeGreaterThan(rankOf([5, 4]));
    expect(rankOf([3, 1])).toBe(0);
  });

  test('chances', () => {
    expect(chances(0)).toBe(36);
    expect(chances(MAX_RANK)).toBe(2);
    expect(chances(RANKS.indexOf('11'))).toBe(8);
  });
});

test('roll, announce, believe, then something higher', () => {
  const game = startGame(engine);
  expect(game.refuse(0, { type: 'announce', rank: 3 })).toBe('INVALID_MOVE');
  game.play(0, { type: 'roll' });
  expect(game.view(0).dice).not.toBeNull();
  expect(game.view(1).dice).toBeNull();
  game.play(0, { type: 'announce', rank: 7 });
  expect(game.active()).toEqual([1]);
  expect(game.refuse(1, { type: 'roll' })).toBe('INVALID_MOVE');
  game.play(1, { type: 'believe' });
  expect(game.state).toMatchObject({ phase: 'announce', turn: 1, claim: 7, lives: [5, 5] });
  expect(game.view(0).dice).toBeNull();
  expect(game.refuse(1, { type: 'announce', rank: 7 })).toBe('tooLow');
  expect(game.refuse(1, { type: 'announce', rank: MAX_RANK + 1 })).toBe('INVALID_MOVE');
  game.play(1, { type: 'announce', rank: 8 });
  expect(game.state).toMatchObject({ claim: 8, before: 7, turn: 0 });
});

describe('doubt', () => {
  test('a lie costs the liar a life, and the loser begins', () => {
    const game = answering('62', [6, 1]).play(1, { type: 'doubt' });
    expect(game.state).toMatchObject({ lives: [4, 5], phase: 'roll', turn: 0, claim: null });
    expect(game.view(1).reveal).toMatchObject({ dice: [6, 1], loser: 0, lost: 1 });
  });

  test('the truth costs the doubter a life, also when the roll was even higher', () => {
    expect(answering('62', [2, 6]).play(1, { type: 'doubt' }).state.lives).toEqual([5, 4]);
    expect(answering('62', [3, 3]).play(1, { type: 'doubt' }).state.lives).toEqual([5, 4]);
  });
});

describe('21 announced', () => {
  test('believing costs one life and nobody looks', () => {
    const game = answering('21', [6, 1]).play(1, { type: 'believe' });
    expect(game.state).toMatchObject({ lives: [5, 4], phase: 'roll', turn: 1 });
    expect(game.view(0).reveal?.dice).toBeNull();
    expect(game.view(1).reveal?.dice).toBeNull();
  });

  test('doubting is about two lives', () => {
    expect(answering('21', [1, 2]).play(1, { type: 'doubt' }).state.lives).toEqual([5, 3]);
    expect(answering('21', [6, 6]).play(1, { type: 'doubt' }).state.lives).toEqual([3, 5]);
  });

  test('lives never go below zero', () => {
    const game = answering('21', [1, 2], [2, 1]).play(1, { type: 'doubt' });
    expect(game.result()).toEqual({ winner: 0, score: [2, 0] });
    expect(game.active()).toEqual([]);
  });
});

test('random games end and never show the hidden roll', () => {
  const summary = playRandomGames(engine, {
    games: 60,
    move: ({ view, random }) => {
      if (view.phase === 'roll') return { type: 'roll' };
      if (view.phase === 'announce') return { type: 'announce', rank: randomInt(random, 21) };
      return { type: random() < 0.5 ? 'believe' : 'doubt' };
    },
    // `secrets` would trip over equal pairs such as the lives, `scramble` does not.
    scramble: (state, seat, random) => {
      const roller = state.phase === 'announce' ? state.turn : otherSeat(state.turn);
      if (!state.dice || roller === seat) return null;
      return { ...state, dice: [rollDie(random), rollDie(random)] };
    },
  });
  expect(summary.games).toBe(180);
  expect(summary.results['0']).toBeGreaterThan(40);
  expect(summary.results['1']).toBeGreaterThan(40);
});
