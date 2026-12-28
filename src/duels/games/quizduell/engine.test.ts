import { describe, expect, test } from 'vitest';

import { pick, randomInt } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import type { Seat } from '../../types';
import engine, { type QuizMove, type QuizState, type QuizView } from './engine';
import { CATEGORIES, questionId, QUESTIONS } from './questions';
import { drawIds } from '../../kit/draw';

type Game = ReturnType<typeof startGame<QuizState, QuizMove, QuizView>>;

const choose = (game: Game, seat: Seat, avoid: number[] = []) =>
  game.play(seat, { type: 'choose', category: game.state.offer[0]!, avoid });

/** Answers one question right or wrong. */
function answer(game: Game, seat: Seat, right: boolean) {
  const question = game.state.picks[seat].length;
  const place = game.state.asked[question]!.order.indexOf(right ? 0 : 1);
  return game.play(seat, { type: 'answer', question, place });
}

function playRound(game: Game, chooser: Seat, right: [number, number]) {
  choose(game, chooser);
  for (const seat of [0, 1] as const) {
    for (let i = 0; i < 3; i++) answer(game, seat, i < right[seat]);
  }
}

describe('questions', () => {
  const all = CATEGORIES.flatMap((category) =>
    QUESTIONS[category].map((question) => ({ category, question })),
  );

  test('at least 240 in 8 categories, enough in each', () => {
    expect(CATEGORIES).toHaveLength(8);
    expect(all.length).toBeGreaterThanOrEqual(240);
    for (const category of CATEGORIES) {
      expect(QUESTIONS[category].length).toBeGreaterThanOrEqual(28);
      expect(QUESTIONS[category].length).toBeLessThan(100);
    }
  });

  test.each(['de', 'en'] as const)('are complete and without doubles in %s', (locale) => {
    expect(new Set(all.map(({ question }) => question[locale])).size).toBe(all.length);
    for (const { question } of all) {
      const answers = question.answers[locale];
      expect(new Set(answers.map((a) => a.toLowerCase())).size, question[locale]).toBe(4);
      expect(question[locale]).toMatch(/\?$/);
      expect(question[locale].length).toBeLessThanOrEqual(130);
      for (const text of [question[locale], ...answers]) {
        expect(text).toBe(text.trim());
        expect(text).not.toMatch(/[\u2013\u2014]| - |"/);
      }
      expect(Math.max(...answers.map((a) => a.length)), question[locale]).toBeLessThanOrEqual(32);
    }
  });

  test('the right answer is not usually the longest one', () => {
    for (const locale of ['de', 'en'] as const) {
      const longest = all.filter(({ question }) => {
        const [right, ...wrong] = question.answers[locale].map((a) => a.length);
        return right! > Math.max(...wrong);
      });
      expect(longest.length / all.length).toBeLessThan(0.35);
    }
  });
});

describe('a round', () => {
  test('one person chooses, both answer the same questions, then both see the solution', () => {
    const game = startGame(engine, { starter: 1 });
    expect(game.active()).toEqual([1]);
    expect(game.view(0).offer).toHaveLength(3);
    choose(game, 1);
    expect(game.active()).toEqual([0, 1]);
    expect(game.view(0).question).toEqual(game.view(1).question);
    answer(game, 1, true);
    answer(game, 1, true);
    answer(game, 1, false);
    expect(game.active()).toEqual([0]);
    expect(game.view(1).solution).toBeNull();
    expect(game.view(1).question).toBeNull();
    expect(game.view(0).otherDone).toBe(true);
    expect(game.view(0).score).toEqual([0, 0]);
    for (let i = 0; i < 3; i++) answer(game, 0, true);
    expect(game.view(0).phase).toBe('reveal');
    expect(game.view(0).score).toEqual([3, 2]);
    expect(game.view(0).scoreBefore).toEqual([0, 0]);
    expect(game.view(0).solution?.questions).toHaveLength(3);
    game.play(0, { type: 'next', round: 0 });
    expect(game.active()).toEqual([0]);
    expect(game.view(1).solution?.round).toBe(0);
  });

  test('a late tap on next changes nothing', () => {
    const game = startGame(engine);
    playRound(game, 0, [1, 1]);
    game.play(0, { type: 'next', round: 0 });
    const before = game.state;
    game.play(1, { type: 'next', round: 0 });
    expect(game.state).toEqual(before);
    expect(game.refuse(1, { type: 'next', round: 1 })).toBe('INVALID_MOVE');
  });

  test('refuses other topics, answers to old questions and answers that do not exist', () => {
    const game = startGame(engine);
    const closed = CATEGORIES.find((category) => !game.state.offer.includes(category))!;
    expect(game.refuse(0, { type: 'choose', category: closed, avoid: [] })).toBe('INVALID_MOVE');
    choose(game, 0);
    answer(game, 0, true);
    expect(game.refuse(0, { type: 'answer', question: 0, place: 1 })).toBe('tooLate');
    expect(game.refuse(0, { type: 'answer', question: 1, place: 4 })).toBe('INVALID_MOVE');
    expect(game.refuse(0, { type: 'begin' })).toBe('INVALID_MOVE');
  });

  test('no topic comes up twice in a game, also in the longest one', () => {
    const game = startGame(engine, { options: { rounds: '6' } });
    for (let round = 0; round < 6; round++) {
      expect(game.view(0).offer).toHaveLength(3);
      playRound(game, (round % 2) as Seat, [2, 2]);
      game.play(0, { type: 'next', round });
    }
    expect(new Set(game.state.history.map((r) => r.category)).size).toBe(6);
    expect(game.result()).toEqual({ winner: 'draw', score: [12, 12] });
  });

  test('more right answers win', () => {
    const game = startGame(engine, { options: { rounds: '2' } });
    playRound(game, 0, [1, 3]);
    game.play(1, { type: 'next', round: 0 });
    playRound(game, 1, [2, 1]);
    game.play(1, { type: 'next', round: 1 });
    expect(game.result()).toEqual({ winner: 1, score: [3, 4] });
  });
});

describe('questions people already had', () => {
  test('come up last, the oldest first, but a phone cannot choose the questions', () => {
    const game = startGame(engine);
    const category = game.state.offer[0]!;
    const ids = QUESTIONS[category].map((_, i) => questionId(category, i));
    const fresh = ids[5]!;
    const seen = ids.filter((id) => id !== fresh);
    choose(game, 0, seen);
    const asked = game.state.asked.map((a) => questionId(category, a.index));
    expect(new Set(asked).size).toBe(3);
    expect([fresh, ...seen.slice(0, 8)]).toEqual(expect.arrayContaining(asked));
  });

  test('drawIds never repeats an id', () => {
    expect(drawIds(() => 0.3, [1, 2, 3], 5, [2, 2, 9], [3]).sort()).toEqual([1, 2]);
  });
});

test('the time starts for each person alone and counts as wrong when it is up', () => {
  const game = startGame(engine, { options: { time: '20' } });
  choose(game, 0);
  expect(game.view(0).mustBegin).toBe(true);
  expect(game.view(0).question).toBeNull();
  expect(engine.deadline?.(game.state)).toBeNull();
  expect(game.refuse(0, { type: 'answer', question: 0, place: 0 })).toBe('INVALID_MOVE');
  game.play(0, { type: 'begin' });
  expect(game.view(0).question).not.toBeNull();
  expect(game.view(0).deadline).toBe(game.ctx.now + 20_000);
  expect(game.view(1).deadline).toBeNull();

  game.ctx.now += 20_000;
  const late = engine.expire!(game.state, game.ctx);
  expect(late.picks).toEqual([[-1], []]);
  expect(engine.view(late, 0).deadline).toBe(game.ctx.now + 20_000);
  expect(engine.view(late, 1).mustBegin).toBe(true);
});

test('random games end and never show the solution early', () => {
  const summary = playRandomGames(engine, {
    move: ({ state, view, seat, random }): QuizMove => {
      if (view.phase === 'choose') {
        return {
          type: 'choose',
          category: pick(random, view.offer),
          avoid: Array.from({ length: 20 }, () => randomInt(random, 800)),
        };
      }
      if (view.phase === 'reveal') return { type: 'next', round: state.round };
      if (view.mustBegin) return { type: 'begin' };
      return { type: 'answer', question: state.picks[seat].length, place: randomInt(random, 4) };
    },
    scramble: (state, seat) => {
      if (state.phase !== 'answer') return null;
      const other = seat === 0 ? 1 : 0;
      const picks: QuizState['picks'] = [...state.picks];
      picks[other] = picks[other].map((place) => (place + 1) % 4);
      return { ...state, picks };
    },
    check: (state) => {
      if (state.phase !== 'answer') return;
      for (const seat of [0, 1] as const) {
        const { solution, question } = engine.view(state, seat);
        if (solution && solution.round >= state.round) throw new Error('Solution shown');
        if (question && Object.keys(question).join() !== 'text,answers') {
          throw new Error('The question says too much');
        }
      }
    },
  });
  expect(summary.results['0']).toBeGreaterThan(0);
  expect(summary.results['1']).toBeGreaterThan(0);
});
