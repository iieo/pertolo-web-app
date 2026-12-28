import { describe, expect, test } from 'vitest';

import { randomInt } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import type { Seat } from '../../types';
import engine, {
  isDecided,
  type Kick,
  type Outcome,
  outcomeOf,
  type PenaltyMove,
  type PenaltyState,
  type PenaltyView,
  shooterOf,
} from './engine';

const high = { col: 0, row: 0 };

function odds(shot: Parameters<typeof outcomeOf>[0], dive: Parameters<typeof outcomeOf>[1]) {
  const count: Record<Outcome, number> = { goal: 0, saved: 0, wide: 0 };
  for (let luck = 0; luck < 10; luck++) count[outcomeOf(shot, dive, luck)]++;
  return [count.goal, count.saved, count.wide];
}

/** G is a goal, x is not. The starter shoots first. */
const kicks = (marks: string): Kick[] =>
  [...marks].map((mark, i) => ({
    shooter: (i % 2) as Seat,
    shot: { ...high, risk: 'safe' },
    dive: high,
    outcome: mark === 'G' ? 'goal' : 'saved',
  }));
const decided = (marks: string, target = 5) => isDecided({ target, first: 0, kicks: kicks(marks) });

describe('odds', () => {
  test('are exactly the ones in the rules', () => {
    const safe = { ...high, risk: 'safe' } as const;
    const hard = { ...high, risk: 'hard' } as const;
    expect(odds(safe, { col: 2, row: 0 })).toEqual([10, 0, 0]);
    expect(odds(safe, { col: 0, row: 1 })).toEqual([6, 4, 0]);
    expect(odds(safe, high)).toEqual([0, 10, 0]);
    expect(odds(hard, { col: 1, row: 1 })).toEqual([9, 0, 1]);
    expect(odds(hard, { col: 0, row: 1 })).toEqual([7, 2, 1]);
    expect(odds(hard, high)).toEqual([4, 5, 1]);
  });
});

describe('the end', () => {
  test('comes early when nobody can catch up', () => {
    expect(decided('GxGxG')).toBe(false);
    expect(decided('GxGxGx')).toBe(true);
    expect(decided('GGGGGG')).toBe(false);
    expect(decided('xGxGxG')).toBe(true);
    // 4 to 3 with one kick left for each
    expect(decided('GGGGGGGx')).toBe(false);
    expect(decided('GGGGGGGxG')).toBe(true);
  });

  test('sudden death ends only after both had the same number of kicks', () => {
    expect(decided('GGGGGGGGGG')).toBe(false);
    expect(decided('GGGGGGGGGGG')).toBe(false);
    expect(decided('GGGGGGGGGGGG')).toBe(false);
    expect(decided('GGGGGGGGGGGx')).toBe(true);
    expect(decided('GGGGGG', 3)).toBe(false);
  });
});

describe('playing', () => {
  test('both choose in any order, then the roles change', () => {
    const game = startGame(engine);
    expect(game.active()).toEqual([0, 1]);
    game.play(1, { type: 'dive', col: 2, row: 1 });
    expect(game.active()).toEqual([0]);
    expect(game.refuse(1, { type: 'dive', col: 0, row: 1 })).toBeTruthy();
    game.play(0, { type: 'shoot', col: 0, row: 0, risk: 'safe' });
    expect(game.state.kicks).toHaveLength(1);
    expect(game.state.kicks[0]).toMatchObject({ shooter: 0, outcome: 'goal' });
    expect(game.view(0)).toMatchObject({ shooter: 1, goals: [1, 0], waiting: false });
    expect(game.refuse(0, { type: 'shoot', col: 0, row: 0, risk: 'safe' })).toBe('INVALID_MOVE');
  });

  test('nobody sees what the other one has chosen', () => {
    const shot = startGame(engine).play(0, { type: 'shoot', col: 2, row: 1, risk: 'hard' });
    expect(shot.view(1)).toMatchObject({ shot: null, dive: null, waiting: true });
    expect(shot.view(0)).toMatchObject({ shot: { col: 2, row: 1, risk: 'hard' }, waiting: false });
    const dive = startGame(engine).play(1, { type: 'dive', col: 2, row: 1 });
    expect(dive.view(0)).toMatchObject({ shot: null, dive: null, waiting: true });
  });

  test('refuses fields that do not exist and the end before the end', () => {
    const game = startGame(engine);
    for (const move of [
      { type: 'shoot', col: 3, row: 0, risk: 'safe' },
      { type: 'shoot', col: 0, row: 2, risk: 'safe' },
      { type: 'shoot', col: 0, row: 0, risk: 'wild' },
      { type: 'shoot', col: 0, row: 0 },
      { type: 'end' },
    ]) {
      expect(game.refuse(0, move)).toBe('INVALID_MOVE');
    }
  });

  test('the last kick is shown before the result', () => {
    const game = startGame(engine, { options: { kicks: '3' }, starter: 1 });
    while (game.state.phase === 'choose') {
      const shooter = shooterOf(game.state);
      const keeper = shooter === 0 ? 1 : 0;
      // Seat 1 always scores, seat 0 never does
      game.play(shooter, { type: 'shoot', col: 0, row: 0, risk: 'safe' });
      game.play(keeper, { type: 'dive', col: shooter === 1 ? 2 : 0, row: 0 });
    }
    expect(game.state.phase).toBe('finale');
    expect(game.state.kicks).toHaveLength(4);
    expect(game.result()).toBeNull();
    game.play(0, { type: 'end' });
    expect(game.result()).toEqual({ winner: 1, score: [0, 2] });
  });
});

test('random games end cleanly and are fair', () => {
  const summary = playRandomGames<PenaltyState, PenaltyMove, PenaltyView>(engine, {
    games: 150,
    move: ({ state, seat, random }) => {
      if (state.phase === 'finale') return { type: 'end' };
      const at = { col: randomInt(random, 3), row: randomInt(random, 2) };
      return seat === shooterOf(state)
        ? { type: 'shoot', ...at, risk: random() < 0.5 ? 'safe' : 'hard' }
        : { type: 'dive', ...at };
    },
    scramble: (state, seat) =>
      seat === shooterOf(state)
        ? state.dive && { ...state, dive: { col: 2 - state.dive.col, row: 1 - state.dive.row } }
        : state.shot && { ...state, shot: { col: 2 - state.shot.col, row: 0, risk: 'hard' } },
  });
  expect(summary.results['0']).toBeGreaterThan(summary.games * 0.35);
  expect(summary.results['1']).toBeGreaterThan(summary.games * 0.35);
});
