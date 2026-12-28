import { describe, expect, test } from 'vitest';

import { pick, randomInt, shuffled } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import { otherSeat } from '../../types';
import { type Category, CATEGORY_IDS } from './categories';
import engine, { isSame, scoreRound, startsWith, type Vote } from './engine';

const FIELDS: Category[] = ['city', 'country', 'river'];
const no = (...at: number[]) => FIELDS.map((_, i) => at.includes(i));
const vote = (first: boolean[] = no(), second: boolean[] = no()): Vote => [first, second];

const started = (options = {}) =>
  startGame(engine, { options }).play(0, { type: 'choose', categories: FIELDS });

describe('comparing', () => {
  test('first letter: umlauts count as their base letter', () => {
    expect(startsWith('Österreich', 'O')).toBe(true);
    expect(startsWith(' ägypten', 'A')).toBe(true);
    expect(startsWith('Ulm', 'O')).toBe(false);
    expect(startsWith('', 'O')).toBe(false);
  });

  test('the same answer in another spelling', () => {
    expect(isSame('Köln', ' koln')).toBe(true);
    expect(isSame('St. Gallen', 'st gallen')).toBe(true);
    expect(isSame('Gießen', 'Giessen')).toBe(true);
    expect(isSame('Bonn', 'Berlin')).toBe(false);
    expect(isSame('', '')).toBe(false);
  });
});

describe('points', () => {
  test('20 alone, 10 different, 5 the same, 0 for the wrong letter', () => {
    const round = scoreRound(
      'B',
      [
        ['Bonn', 'Belgien', 'Rhein'],
        ['Berlin', 'belgien', 'Bode'],
      ],
      [vote(), vote()],
    );
    expect(round.points).toEqual([
      [10, 5, 0],
      [10, 5, 20],
    ]);
    expect(round.verdicts[0]).toEqual(['ok', 'ok', 'letter']);
  });

  test('both against: nothing, and the other answer stands alone', () => {
    const round = scoreRound(
      'B',
      [
        ['Bla', '', ''],
        ['Bonn', '', ''],
      ],
      [vote(no(0)), vote(no(0))],
    );
    expect(round.points).toEqual([
      [0, 0, 0],
      [20, 0, 0],
    ]);
    expect(round.verdicts[0]).toEqual(['rejected', 'missing', 'missing']);
  });

  test('no agreement: 5 points, and the other answer gets 10', () => {
    const round = scoreRound(
      'B',
      [
        ['Bla', '', ''],
        ['Bonn', '', ''],
      ],
      [vote(), vote(no(0))],
    );
    expect(round.points).toEqual([
      [5, 0, 0],
      [10, 0, 0],
    ]);
  });

  test('a vote against a shared answer hits both', () => {
    const round = scoreRound(
      'B',
      [
        ['Bla', '', ''],
        ['bla', '', ''],
      ],
      [vote(no(0)), vote(no(), no(0))],
    );
    expect(round.points).toEqual([
      [0, 0, 0],
      [0, 0, 0],
    ]);
  });
});

describe('course', () => {
  test('fields: three to eight, no doubles', () => {
    const game = startGame(engine);
    expect(game.active()).toEqual([0]);
    expect(game.refuse(0, { type: 'choose', categories: ['city', 'river'] })).toBe('INVALID_MOVE');
    expect(game.refuse(0, { type: 'choose', categories: ['city', 'city', 'river'] })).toBe(
      'INVALID_MOVE',
    );
    expect(game.refuse(0, { type: 'choose', categories: ['city', 'river', 'foo'] })).toBe(
      'INVALID_MOVE',
    );
  });

  test('everyone has their own time, the letter shows with it', () => {
    const game = started({ seconds: '60' });
    expect(game.active()).toEqual([0, 1]);
    expect(game.view(0).letter).toBeNull();
    game.play(0, { type: 'start' });
    expect(game.view(0).letter).toMatch(/^[A-Z]$/);
    expect(game.view(1).letter).toBeNull();
    expect(engine.deadline!(game.state)).toBe(game.ctx.now + 60_000);
    game.play(0, { type: 'draft', answers: ['Halb', '', ''] });
    game.ctx.now += 60_000;
    const expired = engine.expire!(game.state, game.ctx);
    expect(engine.active(expired)).toEqual([1]);
    expect(engine.view(expired, 0).answers[0]).toBe('Halb');
    expect(JSON.stringify(engine.view(expired, 1))).not.toContain('Halb');
    expect(engine.deadline!(expired)).toBeNull();
  });

  test('a whole round, then the next one without a time running', () => {
    const game = started();
    const letter = (game.play(0, { type: 'start' }).view(0).letter ?? '') as string;
    game.play(0, { type: 'done', answers: [` ${letter}a  b `, '', ''] });
    expect(game.refuse(1, { type: 'done', answers: ['x', '', ''] })).toBe('INVALID_MOVE');
    game.play(1, { type: 'start' }).play(1, { type: 'done', answers: ['', `${letter}c`, ''] });
    expect(game.view(1).sheets).toEqual([
      [`${letter}a b`, '', ''],
      ['', `${letter}c`, ''],
    ]);
    expect(game.active()).toEqual([0, 1]);
    game.play(1, { type: 'draft', answers: ['late', '', ''] });
    expect(game.view(1).sheets?.[1][0]).toBe('');
    game.play(1, { type: 'vote', rejected: [no(), no()] });
    game.play(0, { type: 'vote', rejected: [no(), no(1)] });
    expect(game.view(0)).toMatchObject({ phase: 'write', round: 1, points: [20, 5], letter: null });
    expect(game.view(0).last?.verdicts[1][1]).toBe('disputed');
  });

  test('no letter twice, never Q, X or Y', () => {
    for (let seed = 1; seed < 60; seed++) {
      const { letters } = startGame(engine, { seed, options: { rounds: '7' } }).state;
      expect(new Set(letters).size).toBe(7);
      expect(letters.join('')).not.toMatch(/[QXY]/);
    }
  });
});

test('random games end and hide what the other person writes', () => {
  let count = 0;
  const summary = playRandomGames(engine, {
    move: ({ state, seat, random }) => {
      if (state.phase === 'choose') {
        const size = 3 + randomInt(random, 6);
        return { type: 'choose', categories: shuffled(random, CATEGORY_IDS).slice(0, size) };
      }
      if (state.phase === 'vote') {
        const flags = () => state.categories.map(() => random() < 0.2);
        return { type: 'vote', rejected: [flags(), flags()] };
      }
      if (state.sheets[seat].deadline === null) return { type: 'start' };
      const letter = state.letters[state.round]!;
      const answers = state.categories.map(() =>
        pick(random, ['', `${letter}same`, `${letter}word${count++}x`, `Q${count++}x`]),
      );
      return { type: pick(random, ['draft', 'done'] as const), answers };
    },
    secrets: (state, seat) =>
      state.phase === 'write'
        ? state.sheets[otherSeat(seat)].answers.filter((answer) => /\d/.test(answer))
        : [],
    scramble: (state, seat, random) => {
      if (state.phase !== 'write' || state.sheets[seat].deadline !== null) return null;
      const letters = [...state.letters];
      letters[state.round] = pick(random, [...'ABCDE']);
      return { ...state, letters };
    },
  });
  expect(summary.results['0']).toBeGreaterThan(0);
  expect(summary.results['1']).toBeGreaterThan(0);
});
