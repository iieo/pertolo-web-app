import { describe, expect, test } from 'vitest';

import { randomInt } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import { otherSeat, type Seat, SEATS } from '../../types';
import engine, { type Answer, type FriendMove, MAX_TEXT, PER_ROUND } from './engine';
import { KINDS, QUESTIONS, questionsFor } from './questions';

const start = (options = {}) => startGame(engine, { options: { rounds: '2', ...options } });
type Game = ReturnType<typeof start>;

const isOpen = (id: number) => !QUESTIONS[id]!.answers;

function answerAll(game: Game, seat: Seat, choice = 0, text = `Text ${seat}`) {
  const { round } = game.state;
  game.state.questions[seat].forEach((id, index) => {
    game.play(seat, { type: 'answer', round, index, value: isOpen(id) ? text : choice });
  });
}

function guessAll(game: Game, seat: Seat, choice = 0, text = `Text ${otherSeat(seat)}`) {
  const { round } = game.state;
  game.state.questions[otherSeat(seat)].forEach((id, index) => {
    game.play(seat, { type: 'guess', round, index, value: isOpen(id) ? text : choice });
  });
}

describe('questions', () => {
  test('at least 100, four different answers, nothing twice', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(100);
    for (const locale of ['de', 'en'] as const) {
      const texts = QUESTIONS.map((question) => question.text[locale]);
      expect(texts.filter((text, i) => texts.indexOf(text) !== i)).toEqual([]);
      for (const question of QUESTIONS) {
        if (question.answers) {
          expect(new Set(question.answers[locale]).size, question.text.de).toBe(4);
          for (const answer of question.answers[locale]) expect(answer.length).toBeLessThan(40);
        }
      }
    }
  });

  test('every kind has plenty for the longest game', () => {
    for (const kind of KINDS) {
      expect(questionsFor(kind, true).length).toBeGreaterThanOrEqual(40);
      expect(questionsFor(kind, false).length).toBeGreaterThanOrEqual(25);
      expect(QUESTIONS.filter((question) => question.kind === kind).length).toBeGreaterThan(12);
    }
  });
});

describe('a round', () => {
  test('both answer at the same time, then guess, then see it together', () => {
    const game = start();
    expect(game.active()).toEqual([0, 1]);
    answerAll(game, 0, 1);
    expect(game.active()).toEqual([1]);
    expect(game.view(0)).toMatchObject({ task: 'wait', question: null, otherTask: 'answer' });
    answerAll(game, 1, 2);
    expect(game.view(1)).toMatchObject({ task: 'guess', index: 0 });
    expect(game.view(1).question).toBe(game.state.questions[0][0]);
    expect(JSON.stringify(game.view(1))).not.toContain('Text 0');
    guessAll(game, 1, 1, 'TEXT 0!');
    guessAll(game, 0, 3, 'text 1');
    // Equal texts need no decision.
    expect(game.view(0)).toMatchObject({ phase: 'reveal', score: [1, 3], scoreBefore: [0, 0] });
    expect(game.view(0).solved[0]).toHaveLength(PER_ROUND * 2);
  });

  test('the person concerned decides about their own words', () => {
    const game = start();
    answerAll(game, 0);
    answerAll(game, 1);
    guessAll(game, 1, 0, 'fast richtig');
    expect(game.view(1)).toMatchObject({ task: 'wait' });
    const index = game.state.questions[0].findIndex(isOpen);
    expect(game.refuse(1, { type: 'judge', round: 0, index, right: true })).toBe('NOT_YOUR_TURN');
    guessAll(game, 0, 0, 'ganz falsch');
    expect(game.view(0)).toMatchObject({
      task: 'judge',
      judging: { answer: 'Text 0', guess: 'fast richtig' },
    });
    game.play(0, { type: 'judge', round: 0, index, right: true });
    const second = game.state.questions[1].findIndex(isOpen);
    expect(game.active()).toEqual([1]);
    game.play(1, { type: 'judge', round: 0, index: second, right: false });
    expect(game.view(0)).toMatchObject({ phase: 'reveal', score: [2, 3] });
  });

  test('going back and swapping while answering', () => {
    const game = start();
    expect(game.refuse(0, { type: 'back', round: 0 })).toBe('INVALID_MOVE');
    const [first, second] = game.state.questions[0];
    game.play(0, { type: 'answer', round: 0, index: 0, value: 3 });
    game.play(0, { type: 'swap', round: 0, index: 1, avoid: [] });
    expect(game.state.questions[0][0]).toBe(first);
    expect(game.state.questions[0][1]).not.toBe(second);
    expect(isOpen(game.state.questions[0][1]!)).toBe(false);
    game.play(0, { type: 'back', round: 0 });
    expect(game.view(0)).toMatchObject({ task: 'answer', index: 0 });
    answerAll(game, 0);
    expect(game.refuse(0, { type: 'back', round: 0 })).toBe('NOT_YOUR_TURN');
  });

  test('swapping without end still gives a question', () => {
    const game = start();
    for (let i = 0; i < 150; i++) {
      game.play(0, { type: 'swap', round: 0, index: 0, avoid: [] });
      expect(new Set(game.state.questions.flat()).size).toBe(PER_ROUND * 2);
    }
    answerAll(game, 0);
    answerAll(game, 1);
    guessAll(game, 0);
    guessAll(game, 1);
    game.play(0, { type: 'next', round: 0, avoid: [] });
    expect(game.state.questions.flat().every((id) => id !== undefined)).toBe(true);
  });

  test('refuses values that do not fit the question', () => {
    const game = start();
    const send = (value: Answer) =>
      game.refuse(0, { type: 'answer', round: 0, index: game.view(0).index, value });
    expect(send('Text')).toBe('INVALID_MOVE');
    expect(send(4)).toBe('INVALID_MOVE');
    game.play(0, { type: 'answer', round: 0, index: 0, value: 1 });
    game.play(0, { type: 'answer', round: 0, index: 1, value: 1 });
    expect(send(1)).toBe('INVALID_MOVE');
    expect(send(' \u200b ')).toBe('empty');
    expect(send('x'.repeat(MAX_TEXT + 1))).toBe('tooLong');
    expect(game.refuse(0, { type: 'answer', round: 0, index: 1, value: 1 })).toBe('INVALID_MOVE');
  });
});

test('the end counts all rounds, a late tap on next changes nothing', () => {
  const game = start();
  for (const round of [0, 1]) {
    answerAll(game, 0);
    answerAll(game, 1);
    guessAll(game, 0, round);
    guessAll(game, 1, 0);
    game.play(1, { type: 'next', round, avoid: [] });
    if (round === 0) {
      const before = game.state;
      game.play(0, { type: 'next', round, avoid: [] });
      expect(game.state).toEqual(before);
    }
  }
  expect(game.result()).toEqual({ winner: 1, score: [4, 6] });
  const ids = game.state.history.flat().map((solved) => solved.question);
  expect(new Set(ids).size).toBe(ids.length);
});

test('random games end and never show the answers of the other person', () => {
  const summary = playRandomGames(engine, {
    games: 12,
    move: ({ view, seat, random }): FriendMove | null => {
      const { round, index, question, task } = view;
      if (view.phase === 'reveal') return { type: 'next', round, avoid: [] };
      if (task === 'judge') return { type: 'judge', round, index, right: random() < 0.5 };
      if (question === null || task === 'wait') return null;
      if (task === 'answer' && random() < 0.1) return { type: 'swap', round, index, avoid: [1, 2] };
      if (task === 'answer' && index > 0 && random() < 0.1) return { type: 'back', round };
      const value = isOpen(question)
        ? `${task} ${seat} ${randomInt(random, 9999)}`
        : randomInt(random, 4);
      return { type: task, round, index, value };
    },
    scramble: (state, seat, random) => {
      if (state.phase !== 'play') return null;
      const other = otherSeat(seat);
      const answers: typeof state.answers = [...state.answers];
      answers[other] = answers[other].map((value) =>
        typeof value === 'number' ? randomInt(random, 4) : 'etwas anderes',
      );
      return { ...state, answers };
    },
    check: (state) => {
      for (const seat of SEATS) expect(state.questions[seat]).toHaveLength(PER_ROUND);
    },
  });
  expect(summary.results['0']).toBeGreaterThan(0);
  expect(summary.results['1']).toBeGreaterThan(0);
});
