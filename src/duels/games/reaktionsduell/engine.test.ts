import { describe, expect, test } from 'vitest';

import { expireDue } from '../../core';
import { randomInt } from '../../kit/random';
import { playRandomGames, startGame, type TestGame } from '../../testing';
import type { AnyDuelEngine } from '../../types';
import engine, { type ReactionMove, type ReactionState, type ReactionView } from './engine';
import { DECOY_MS } from './signs';

type Game = TestGame<ReactionState, ReactionMove, ReactionView>;

function expire(game: Game) {
  game.ctx.now = Math.max(game.ctx.now, engine.deadline!(game.state)!);
  game.state = expireDue(engine as unknown as AnyDuelEngine, game.state, game.ctx) as ReactionState;
}
function begin(options = {}, seed = 1): Game {
  const game = startGame(engine, { options, seed });
  return ready(game);
}
const ready = (game: Game) => game.play(0, { type: 'ready' }).play(1, { type: 'ready' });
function toSignal(game: Game) {
  expire(game);
  expect(game.state.phase).toBe('go');
  return game;
}

test('starts only when both are ready', () => {
  const game = startGame(engine);
  game.play(1, { type: 'ready' });
  expect(game.active()).toEqual([0]);
  expect(game.refuse(1, { type: 'ready' })).toBe('NOT_YOUR_TURN');
  game.play(0, { type: 'ready' });
  expect(game.state.phase).toBe('wait');
  expect(game.active()).toEqual([0, 1]);
});

describe('one round', () => {
  test('the faster one wins, whoever is reported first', () => {
    const game = toSignal(begin());
    game.play(1, { type: 'tap', ms: 260 });
    expect(game.active()).toEqual([0]);
    expect(game.view(0).ownTime).toBeNull();
    expect(JSON.stringify(game.view(0))).not.toContain('260');
    game.play(0, { type: 'tap', ms: 231 });
    expect(game.state.last).toMatchObject({ winner: 0, reason: 'faster', times: [231, 260] });
    expect(game.state).toMatchObject({ wins: [1, 0], phase: 'ready', best: [231, 260] });
  });

  test('less than five ms apart is the same moment and counts for nobody', () => {
    const same = toSignal(begin())
      .play(0, { type: 'tap', ms: 250 })
      .play(1, { type: 'tap', ms: 254 });
    expect(same.state).toMatchObject({ wins: [0, 0], last: { winner: null, reason: 'same' } });
    const apart = toSignal(begin())
      .play(0, { type: 'tap', ms: 250 })
      .play(1, { type: 'tap', ms: 255 });
    expect(apart.state.wins).toEqual([1, 0]);
  });

  test('a false start loses the round', () => {
    const game = begin().play(0, { type: 'early' });
    expect(game.active()).toEqual([1]);
    expire(game);
    expect(game.state).toMatchObject({ wins: [0, 1], last: { winner: 1, reason: 'early' } });
  });

  test('two false starts in the same moment count for nobody', () => {
    const game = begin().play(0, { type: 'early' });
    game.ctx.now += 30;
    game.play(1, { type: 'early' });
    expect(game.state).toMatchObject({
      wins: [0, 0],
      last: { winner: null, reason: 'early', early: [true, true] },
    });
  });

  test('faster than any human is a guess', () => {
    const game = toSignal(begin()).play(1, { type: 'tap', ms: 99 });
    expire(game);
    expect(game.state).toMatchObject({ wins: [1, 0], last: { reason: 'early' } });
  });

  test('two guesses right after the signal count for nobody', () => {
    const game = toSignal(begin())
      .play(0, { type: 'tap', ms: 40 })
      .play(1, { type: 'tap', ms: 45 });
    expect(game.state).toMatchObject({
      wins: [0, 0],
      last: { winner: null, reason: 'early', early: [true, true] },
    });
  });

  test('a guess loses against a tap in time, even within the same short wait', () => {
    const game = toSignal(begin())
      .play(0, { type: 'tap', ms: 95 })
      .play(1, { type: 'tap', ms: 180 });
    expect(game.state).toMatchObject({
      wins: [0, 1],
      last: { winner: 1, reason: 'early', early: [true, false] },
    });
  });

  test('a phone that had not shown the signal yet reports a false start', () => {
    const game = toSignal(begin()).play(0, { type: 'tap', ms: 200 }).play(1, { type: 'early' });
    expect(game.state).toMatchObject({
      wins: [1, 0],
      last: { reason: 'early', early: [false, true] },
    });
  });

  test('too slow', () => {
    const one = toSignal(begin()).play(0, { type: 'slow' }).play(1, { type: 'tap', ms: 900 });
    expect(one.state).toMatchObject({ wins: [0, 1], last: { reason: 'slow' } });
    const both = toSignal(begin());
    expire(both);
    expect(both.state).toMatchObject({ wins: [0, 0], phase: 'ready', last: { reason: 'slow' } });
  });

  test('late moves of a finished round are refused', () => {
    const game = begin().play(0, { type: 'early' });
    expire(game);
    expect(game.refuse(1, { type: 'early' })).toBe('tooLate');
    expect(game.refuse(1, { type: 'tap', ms: 200 })).toBe('tooLate');
  });
});

test('refuses times out of bounds', () => {
  const game = toSignal(begin());
  for (const ms of [-1, 3001, 0.5, '200', null]) {
    expect(game.refuse(0, { type: 'tap', ms })).toBe('INVALID_MOVE');
  }
  expect(game.refuse(0, { type: 'ready' })).toBe('INVALID_MOVE');
});

test('the match ends at the chosen number of wins', () => {
  const game = begin({ target: '3' });
  for (let i = 0; i < 3; i++) {
    if (i > 0) ready(game);
    toSignal(game).play(0, { type: 'tap', ms: 300 }).play(1, { type: 'tap', ms: 200 });
  }
  expect(game.result()).toEqual({ winner: 1, score: [0, 3] });
  expect(game.active()).toEqual([]);
});

describe('the signal cannot be guessed', () => {
  test('it comes after 1.8 to 9 seconds, and waiting longer tells nothing', () => {
    const waits: number[] = [];
    for (let seed = 1; seed <= 3000; seed++) {
      const { state } = begin({}, seed);
      waits.push(state.signalAt - state.waitSince);
    }
    expect(Math.min(...waits)).toBeGreaterThanOrEqual(1800);
    expect(Math.max(...waits)).toBeLessThanOrEqual(9000);
    // Share of signals in the next second is about the same whenever one asks
    const next = (from: number) => {
      const open = waits.filter((wait) => wait >= from);
      return open.filter((wait) => wait < from + 1000).length / open.length;
    };
    for (const from of [2000, 3000, 4000, 5000]) expect(next(from)).toBeCloseTo(0.34, 1);
  });

  test('wrong signs are planned beyond the signal and are never the right one', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { state } = begin({}, seed);
      expect(state.decoys.at(-1)!.at).toBeGreaterThan(5000);
      state.decoys.forEach((decoy, i) => {
        expect(decoy.sign).not.toBe(state.sign);
        if (i > 0) expect(decoy.at - state.decoys[i - 1]!.at).toBeGreaterThan(DECOY_MS);
      });
      expect(begin({ signs: 'plain' }, seed).state.decoys).toEqual([]);
    }
  });
});

test('random games end cleanly and never show the moment of the signal', () => {
  const summary = playRandomGames(engine, {
    games: 40,
    move: ({ state, random }) => {
      if (state.phase === 'ready') return { type: 'ready' };
      if (state.phase === 'go') return { type: 'tap', ms: randomInt(random, 900) };
      return random() < 0.02 ? { type: 'early' } : null;
    },
    secrets: (state) => (state.phase === 'wait' ? [state.signalAt] : []),
    scramble: (state, _seat, random) =>
      state.phase === 'wait'
        ? { ...state, signalAt: state.waitSince + randomInt(random, 9000) }
        : null,
  });
  expect(summary.games).toBe(160);
  expect(summary.results['0']).toBeGreaterThan(20);
  expect(summary.results['1']).toBeGreaterThan(20);
});
