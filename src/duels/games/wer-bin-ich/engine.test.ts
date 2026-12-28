import { describe, expect, test } from 'vitest';

import { pick, randomInt } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import { otherSeat } from '../../types';
import engine from './engine';
import { answerFor, PEOPLE, QUESTIONS } from './people';
import { PORTRAITS } from './portrait';

const at = (name: string) => PEOPLE.findIndex((person) => person.name === name);

const picked = (options = {}) =>
  startGame(engine, { options })
    .play(1, { type: 'pick', person: at('Cleo') })
    .play(0, { type: 'pick', person: at('Harjit') });

describe('people', () => {
  test('24 different names and portraits', () => {
    expect(PEOPLE).toHaveLength(24);
    expect(new Set(PEOPLE.map(({ name }) => name)).size).toBe(24);
    expect(new Set(PORTRAITS.map((art) => JSON.stringify(art))).size).toBe(24);
  });

  test('any two people can be told apart by at least two questions', () => {
    PEOPLE.forEach((a, i) =>
      PEOPLE.slice(i + 1).forEach((b) => {
        const different = QUESTIONS.filter((q) => answerFor(a, q) !== answerFor(b, q));
        expect(different.length, `${a.name} and ${b.name}`).toBeGreaterThanOrEqual(2);
      }),
    );
  });

  test('every question sorts out a useful number of people', () => {
    for (const question of QUESTIONS) {
      const count = PEOPLE.filter((person) => answerFor(person, question)).length;
      expect(count, question).toBeGreaterThanOrEqual(3);
      expect(count, question).toBeLessThanOrEqual(12);
    }
  });
});

test('both pick at the same time and nobody sees the choice of the other', () => {
  const game = startGame(engine);
  expect(game.active()).toEqual([0, 1]);
  game.play(1, { type: 'pick', person: 3 });
  expect(game.active()).toEqual([0]);
  expect(game.view(0)).toMatchObject({ mine: null, theirs: null, phase: 'pick' });
  expect(game.view(1).mine).toBe(3);
  game.play(0, { type: 'pick', person: 3 });
  expect(game.active()).toEqual([0]);
  expect(game.view(0)).toMatchObject({ mine: 3, theirs: null, phase: 'ask' });
});

test('the answer is true and turns down everyone who does not fit', () => {
  const game = picked().play(0, { type: 'ask', question: 'glasses' });
  const view = game.view(0);
  expect(view.asked).toEqual([{ question: 'glasses', answer: true }]);
  expect(view.down).toEqual(PEOPLE.flatMap((p, i) => (p.traits.includes('glasses') ? [] : [i])));
  expect(game.view(1).askedByOther).toEqual(view.asked);
  expect(game.view(1).down).toEqual([]);
  expect(game.active()).toEqual([1]);
  game.play(1, { type: 'ask', question: 'black' });
  expect(game.view(1).asked[0]?.answer).toBe(false);
  expect(game.refuse(0, { type: 'ask', question: 'glasses' })).toBe('alreadyAsked');
  expect(game.refuse(0, { type: 'guess', person: at('Rosa') })).toBe('isDown');
});

test('by hand: the turn ends with the cards I turned down', () => {
  const game = picked({ flip: 'hand' }).play(0, { type: 'ask', question: 'beard' });
  expect(game.active()).toEqual([0]);
  expect(game.view(0)).toMatchObject({ phase: 'flip', down: [] });
  expect(game.refuse(0, { type: 'guess', person: 1 })).toBe('INVALID_MOVE');
  expect(game.refuse(0, { type: 'end', down: PEOPLE.map((_, i) => i) })).toBe('allDown');
  game.play(0, { type: 'end', down: [5, 3, 5] });
  expect(game.view(0).down).toEqual([3, 5]);
  expect(game.active()).toEqual([1]);
});

test('right guess wins, wrong guess loses', () => {
  expect(
    picked()
      .play(0, { type: 'guess', person: at('Cleo') })
      .result(),
  ).toEqual({ winner: 0 });
  const lost = picked().play(0, { type: 'guess', person: at('Uma') });
  expect(lost.result()).toEqual({ winner: 1 });
  expect(lost.view(0).theirs).toBe(at('Cleo'));
});

test('with the other option a wrong guess costs the next turn', () => {
  const game = picked({ wrong: 'skip' }).play(0, { type: 'guess', person: at('Uma') });
  expect(game.result()).toBeNull();
  expect(game.view(0).down).toEqual([at('Uma')]);
  game.play(1, { type: 'ask', question: 'long' });
  expect(game.active()).toEqual([1]);
  game.play(1, { type: 'ask', question: 'scarf' });
  expect(game.active()).toEqual([0]);

  const both = picked({ wrong: 'skip' })
    .play(0, { type: 'guess', person: at('Uma') })
    .play(1, { type: 'guess', person: at('Uma') });
  expect(both.active()).toEqual([0]);
  both.play(0, { type: 'ask', question: 'long' });
  expect(both.active()).toEqual([1]);
});

test('by hand: with every face down the game still goes on', () => {
  const game = picked({ flip: 'hand', wrong: 'skip' }).play(0, { type: 'ask', question: 'beard' });
  const others = PEOPLE.map((_, i) => i).filter((i) => i !== at('Uma'));
  game.play(0, { type: 'end', down: others });
  game.play(1, { type: 'ask', question: 'long' }).play(1, { type: 'end', down: [] });
  game.play(0, { type: 'guess', person: at('Uma') });
  expect(game.view(0).down).toHaveLength(PEOPLE.length);
  game.play(1, { type: 'ask', question: 'scarf' }).play(1, { type: 'end', down: [] });
  game.play(1, { type: 'ask', question: 'glasses' }).play(1, { type: 'end', down: [] });
  expect(game.active()).toEqual([0]);
  expect(game.play(0, { type: 'guess', person: at('Cleo') }).result()).toEqual({ winner: 0 });
});

test('random games end, the secret person stays secret', () => {
  const summary = playRandomGames(engine, {
    move: ({ state, seat, random }) => {
      if (state.phase === 'pick') return { type: 'pick', person: randomInt(random, 24) };
      const up = PEOPLE.map((_, i) => i).filter((i) => !state.down[seat].includes(i));
      if (state.phase === 'flip') {
        const { question, answer } = state.asked[seat].at(-1)!;
        const wrong = up.filter((i) => answerFor(PEOPLE[i]!, question) !== answer);
        return { type: 'end', down: [...state.down[seat], ...wrong] };
      }
      const open = QUESTIONS.filter((q) => !state.asked[seat].some((old) => old.question === q));
      if (up.length === 1 || open.length === 0 || random() < 0.05) {
        return { type: 'guess', person: pick(random, up) };
      }
      return { type: 'ask', question: pick(random, open) };
    },
    scramble: (state, seat, random) => {
      const other = otherSeat(seat);
      if (state.phase === 'over' || state.secrets[other] === null) return null;
      const fits = PEOPLE.flatMap((person, i) =>
        state.asked[seat].every((old) => answerFor(person, old.question) === old.answer) ? [i] : [],
      );
      const secrets: typeof state.secrets = [...state.secrets];
      secrets[other] = pick(random, fits);
      return { ...state, secrets };
    },
  });
  expect(summary.results['0']).toBeGreaterThan(0);
  expect(summary.results['1']).toBeGreaterThan(0);
});
