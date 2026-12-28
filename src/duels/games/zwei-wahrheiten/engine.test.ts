import { describe, expect, test } from 'vitest';

import { randomInt } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import type { Seat } from '../../types';
import { cleanText } from '../../kit/text';
import engine, { type TruthMove } from './engine';
import { IDEAS } from './ideas';

const write = (name: string, round = 0): TruthMove => ({
  type: 'write',
  round,
  truths: [`${name} wahr eins`, `${name} wahr zwei`],
  lie: `${name} gelogen`,
});

function start(rounds = '1') {
  return startGame(engine, { options: { rounds } });
}

type Game = ReturnType<typeof start>;

const lieOf = (game: Game, author: Seat) => game.state.entries[author]!.lie;
const wrongFor = (game: Game, author: Seat) => (lieOf(game, author) + 1) % 3;

describe('writing', () => {
  test('both write at the same time and see nothing of each other', () => {
    const game = start();
    expect(game.active()).toEqual([0, 1]);
    game.play(1, write('Mia'));
    expect(game.active()).toEqual([0]);
    expect(game.view(0)).toMatchObject({ otherDone: true, texts: null, own: null });
    expect(JSON.stringify(game.view(0))).not.toContain('Mia');
    game.play(0, write('Leo'));
    expect(game.active()).toEqual([0, 1]);
    expect([...game.view(0).texts!].sort()).toEqual([
      'Mia gelogen',
      'Mia wahr eins',
      'Mia wahr zwei',
    ]);
    expect(game.view(0).guessed).toBeNull();
  });

  test('the order is mixed and the lie is not always at the same place', () => {
    const places = new Set<number>();
    for (let seed = 1; seed < 30; seed++) {
      const game = startGame(engine, { seed }).play(0, write('Leo'));
      const { texts, lie } = game.view(0).own!;
      expect(texts[lie]).toBe('Leo gelogen');
      places.add(lie);
    }
    expect(places.size).toBe(3);
  });

  test('refuses short, long, equal and empty sentences', () => {
    const game = start();
    const refuse = (a: string, b: string, lie: string) =>
      game.refuse(0, { type: 'write', round: 0, truths: [a, b], lie });
    expect(refuse('ab', 'gut genug', 'auch gut')).toBe('tooShort');
    expect(refuse('   \u200b\u200b\u200b  ', 'gut genug', 'auch gut')).toBe('tooShort');
    expect(refuse('x'.repeat(121), 'gut genug', 'auch gut')).toBe('tooLong');
    expect(refuse('Gut  genug', 'gut genug ', 'auch gut')).toBe('same');
    expect(refuse('x'.repeat(500), 'gut genug', 'auch gut')).toBe('INVALID_MOVE');
    expect(game.refuse(0, { type: 'write', round: 0, truths: ['nur eine'], lie: 'xyz' })).toBe(
      'INVALID_MOVE',
    );
  });

  test('text is cleaned but stays as it was typed otherwise', () => {
    expect(cleanText('  <b>Hallo</b>\n\u202eWelt\u0000 \ud800 & „so“ ')).toBe(
      '<b>Hallo</b> Welt & „so“',
    );
    expect(cleanText(`a${'\u0336'.repeat(30)}`)).toBe('a\u0336\u0336');
    expect(cleanText('Größe 😀')).toBe('Größe 😀');
  });
});

describe('guessing', () => {
  test('finding the lie gives a point, a wrong guess gives it to the author', () => {
    const game = start().play(0, write('Leo')).play(1, write('Mia'));
    game.play(0, { type: 'guess', round: 0, place: lieOf(game, 1) });
    expect(game.active()).toEqual([1]);
    expect(game.view(0).guessed).toMatchObject({ author: 1, pick: lieOf(game, 1) });
    expect(game.view(1).guessed).toBeNull();
    expect(game.view(1).score).toEqual([0, 0]);
    game.play(1, { type: 'guess', round: 0, place: wrongFor(game, 0) });
    expect(game.view(1).phase).toBe('reveal');
    expect(game.view(1).score).toEqual([2, 0]);
    expect(game.view(1).scoreBefore).toEqual([0, 0]);
    game.play(1, { type: 'next', round: 0 });
    expect(game.result()).toEqual({ winner: 0, score: [2, 0] });
  });

  test('both right is a draw, a late tap on next changes nothing', () => {
    const game = start('2').play(0, write('Leo')).play(1, write('Mia'));
    game.play(0, { type: 'guess', round: 0, place: lieOf(game, 1) });
    game.play(1, { type: 'guess', round: 0, place: lieOf(game, 0) });
    game.play(0, { type: 'next', round: 0 });
    const before = game.state;
    game.play(1, { type: 'next', round: 0 });
    expect(game.state).toEqual(before);
    expect(game.refuse(0, write('Leo', 0))).toBe('INVALID_MOVE');
    game.play(0, write('Leo', 1)).play(1, write('Mia', 1));
    game.play(0, { type: 'guess', round: 1, place: wrongFor(game, 1) });
    game.play(1, { type: 'guess', round: 1, place: wrongFor(game, 0) });
    game.play(1, { type: 'next', round: 1 });
    expect(game.result()).toEqual({ winner: 'draw', score: [2, 2] });
  });
});

test('ideas are there in both languages and never twice', () => {
  expect(IDEAS.length).toBeGreaterThanOrEqual(30);
  for (const locale of ['de', 'en'] as const) {
    expect(new Set(IDEAS.map((idea) => idea[locale])).size).toBe(IDEAS.length);
  }
});

test('random games end and never tell which sentence is the lie', () => {
  let n = 0;
  const summary = playRandomGames(engine, {
    move: ({ view, random, seat }): TruthMove => {
      const { round } = view;
      if (view.phase === 'reveal') return { type: 'next', round };
      if (view.phase === 'guess') return { type: 'guess', round, place: randomInt(random, 3) };
      return write(`Satz ${seat} ${n++}`, round);
    },
    scramble: (state, seat, random) => {
      const other = seat === 0 ? 1 : 0;
      const entry = state.entries[other];
      if (!entry || state.picks[seat] !== null) return null;
      const entries: typeof state.entries = [...state.entries];
      const texts = state.phase === 'write' ? ['neu eins', 'neu zwei', 'neu drei'] : entry.texts;
      entries[other] = { texts, lie: randomInt(random, 3) };
      return { ...state, entries };
    },
  });
  expect(summary.results['0']).toBeGreaterThan(0);
  expect(summary.results.draw).toBeGreaterThan(0);
});
