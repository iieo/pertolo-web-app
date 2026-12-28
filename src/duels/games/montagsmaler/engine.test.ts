import { describe, expect, test } from 'vitest';

import { randomInt } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import { distance, isMatch } from './compare';
import engine, { type SketchMove } from './engine';
import {
  decodePoints,
  difference,
  encodePoint,
  MAX_CHARS,
  MAX_STROKE,
  movePen,
  penData,
  startPen,
  type Stroke,
  withoutLast,
} from './strokes';
import { WORDS } from './words';

const id = (de: string) => {
  const found = WORDS.findIndex((word) => word.de === de);
  if (found < 0) throw new Error(`${de} is not in the list`);
  return found;
};
const line = (n = 2, c = 0): Stroke => ({
  c,
  s: 1,
  d: Array.from({ length: n }, (_, i) => encodePoint({ x: i % 400, y: i % 300 })).join(''),
});

function drawing(options = {}) {
  const game = startGame(engine, { options });
  game.play(0, { type: 'start', round: 0, word: game.state.choices[0]! });
  return game;
}

describe('words', () => {
  test('at least 200, complete and never twice in a language', () => {
    expect(WORDS.length).toBeGreaterThanOrEqual(200);
    for (const locale of ['de', 'en'] as const) {
      const all = WORDS.map((word) => word[locale].toLowerCase());
      expect(all.every((word) => word.length > 1)).toBe(true);
      expect(all.filter((word, i) => all.indexOf(word) !== i)).toEqual([]);
    }
  });

  test('every name of a word is accepted for it', () => {
    WORDS.forEach((word, i) => {
      for (const name of [word.de, word.en, ...word.also])
        expect(isMatch(name, i), name).toBe(true);
    });
  });
});

describe('comparing guesses', () => {
  test.each([
    ['apfel', 'Apfel'],
    ['Ein APFEL!', 'Apfel'],
    ['the apple', 'Apfel'],
    ['baer', 'Bär'],
    ['Bar', 'Bär'],
    ['fuss', 'Fuß'],
    ['Schmeterling', 'Schmetterling'],
    ['Schmettrelnig', 'Schmetterling'],
    ['Giraffee', 'Giraffe'],
    ['u boot', 'U-Boot'],
    ['Heissluftballon', 'Heißluftballon'],
    ['krokodiel', 'Krokodil'],
  ])('%s is right for %s', (guess, word) => expect(isMatch(guess, id(word))).toBe(true));

  test.each([
    ['Nase', 'Hase'],
    ['Maus', 'Haus'],
    ['Hut', 'Huhn'],
    ['Hund', 'Hand'],
    ['Birne', 'Biene'],
    ['Haus', 'Burg'],
    ['', 'Apfel'],
    ['???', 'Apfel'],
    ['Schmetter', 'Schmetterling'],
  ])('%s is wrong for %s', (guess, word) => expect(isMatch(guess, id(word))).toBe(false));

  test('counts typing errors', () => {
    expect(distance('hund', 'hund', 2)).toBe(0);
    expect(distance('hnud', 'hund', 2)).toBe(1);
    expect(distance('hunde', 'hund', 2)).toBe(1);
    expect(distance('ab', 'abcdef', 2)).toBe(3);
  });
});

describe('strokes', () => {
  test('points survive and stay on the sheet', () => {
    expect(decodePoints(encodePoint({ x: 12.4, y: 299 }))).toEqual([{ x: 12, y: 299 }]);
    expect(decodePoints(encodePoint({ x: -5, y: 999 }))).toEqual([{ x: 0, y: 300 }]);
    expect(decodePoints('zzzz')).toEqual([{ x: 400, y: 300 }]);
  });

  test('a straight line needs few points, a circle keeps its shape', () => {
    let pen = startPen({ x: 0, y: 10 });
    for (let x = 1; x <= 300; x++) pen = movePen(pen, { x, y: 10 });
    expect(penData(pen).length).toBeLessThan(40);
    expect(decodePoints(penData(pen)).at(-1)!.x).toBeGreaterThanOrEqual(298);

    const on = (a: number) => ({ x: 200 + 80 * Math.cos(a), y: 150 + 80 * Math.sin(a) });
    pen = startPen(on(0));
    for (let a = 0; a <= Math.PI * 2; a += 0.02) pen = movePen(pen, on(a));
    const points = decodePoints(penData(pen));
    expect(points.length).toBeLessThan(60);
    points.forEach((p, i) => {
      const next = points[i + 1] ?? p;
      const middle = Math.hypot((p.x + next.x) / 2 - 200, (p.y + next.y) / 2 - 150);
      expect(Math.abs(middle - 80)).toBeLessThan(2.5);
    });
  });

  test('the difference brings the other sheet up to date, also in pieces', () => {
    const mine = Array.from({ length: 20 }, (_, i) => line(200, i % 6));
    let theirs: Stroke[] = [line(3), line(4)];
    let moves = 0;
    for (let d = difference(theirs, mine); d; d = difference(theirs, mine)) {
      expect(JSON.stringify(d).length).toBeLessThan(7500);
      theirs = [...theirs.slice(0, d.keep), ...d.add];
      if (++moves > 20) throw new Error('never done');
    }
    expect(theirs).toEqual(mine);
    expect(difference(mine, mine.slice(0, 5))).toEqual({ keep: 5, add: [] });
    expect(difference([...mine, line(2)], [...mine, line(5)])).toEqual({
      keep: 20,
      add: [line(5)],
    });
  });

  test('undo takes all pieces of a long stroke', () => {
    const strokes: Stroke[] = [line(), line(3), { ...line(4), j: true }, { ...line(5), j: true }];
    expect(withoutLast(strokes)).toEqual([line()]);
    expect(withoutLast([line()])).toEqual([]);
    expect(withoutLast([])).toEqual([]);
  });
});

describe('a round', () => {
  test('only the drawing person knows the words', () => {
    const game = startGame(engine);
    expect(game.active()).toEqual([0]);
    expect(game.view(0).choices).toHaveLength(3);
    expect(game.view(1).choices).toBeNull();
    const before = game.state.choices;
    game.play(0, { type: 'swap', round: 0, avoid: [] });
    expect(game.state.choices.some((word) => before.includes(word))).toBe(false);
    const outside = WORDS.findIndex((_, i) => !game.state.choices.includes(i));
    expect(game.refuse(0, { type: 'start', round: 0, word: outside })).toBe('INVALID_MOVE');
    game.play(0, { type: 'start', round: 0, word: game.state.choices[1]! });
    expect(game.view(0).word).toBe(game.state.word);
    expect(game.view(1).word).toBeNull();
    expect(game.active()).toEqual([0, 1]);
  });

  test('painting, undoing and clearing', () => {
    const game = drawing();
    game.play(0, { type: 'paint', round: 0, keep: 0, add: [line(), line(5)] });
    expect(game.view(1).strokes).toEqual([line(), line(5)]);
    game.play(0, { type: 'paint', round: 0, keep: 1, add: [] });
    expect(game.view(1).strokes).toEqual([line()]);
    const paint = (keep: number, add: unknown[]) => ({ type: 'paint', round: 0, keep, add });
    expect(game.refuse(0, paint(5, []))).toBe('INVALID_MOVE');
    expect(game.refuse(1, paint(0, []))).toBe('INVALID_MOVE');
    expect(game.refuse(0, paint(0, [{ ...line(), c: 9 }]))).toBe('INVALID_MOVE');
    expect(game.refuse(0, paint(0, [{ ...line(), d: '<b>x' }]))).toBe('INVALID_MOVE');
    expect(game.refuse(0, paint(0, [{ ...line(), d: 'abc' }]))).toBe('INVALID_MOVE');
    const long = line(MAX_STROKE / 4);
    const tooMuch = Array.from({ length: Math.ceil(MAX_CHARS / MAX_STROKE) + 1 }, () => long);
    expect(game.refuse(0, paint(0, tooMuch))).toBe('full');
  });

  test('guessing by typing', () => {
    const game = drawing();
    const right = WORDS[game.state.word!]!.en.toUpperCase();
    expect(game.refuse(0, { type: 'guess', round: 0, text: right })).toBe('INVALID_MOVE');
    expect(game.refuse(1, { type: 'guess', round: 0, text: '  ' })).toBe('empty');
    expect(game.refuse(1, { type: 'guessed', round: 0 })).toBe('INVALID_MOVE');
    game.play(1, { type: 'guess', round: 0, text: 'Quatsch' });
    game.play(1, { type: 'guess', round: 0, text: 'quatsch' });
    expect(game.view(0).guesses).toEqual(['quatsch']);
    game.play(1, { type: 'guess', round: 0, text: right });
    expect(game.view(1)).toMatchObject({ phase: 'reveal', deadline: null });
    expect(game.view(1).history).toEqual([{ word: game.state.word, drawer: 0, guessed: true }]);
    // Late strokes and guesses of the finished round do no harm.
    const before = game.state;
    game.play(0, { type: 'paint', round: 0, keep: 0, add: [line()] });
    game.play(1, { type: 'guess', round: 0, text: 'zu spät' });
    expect(game.state).toEqual(before);
  });

  test('the time runs out, then the other person draws', () => {
    const game = drawing({ time: '60' });
    const { state, ctx } = game;
    expect(state.deadline).toBe(ctx.now + 60_000);
    game.state = engine.expire!(state, ctx);
    expect(game.view(1).history[0]!.guessed).toBe(false);
    game.play(1, { type: 'next', round: 0, avoid: [] });
    expect(game.active()).toEqual([1]);
    expect(game.state.drawer).toBe(1);
  });
});

test.each([
  ['6', 4],
  ['10', 7],
])('with %s words %i right ones win', (rounds, needed) => {
  for (const hits of [needed, needed - 1]) {
    const game = startGame(engine, { options: { rounds } });
    for (let round = 0; round < Number(rounds); round++) {
      const { drawer, choices } = game.state;
      game.play(drawer, { type: 'start', round, word: choices[0]! });
      if (round < hits) game.play(drawer, { type: 'guessed', round });
      else game.state = engine.expire!(game.state, game.ctx);
      game.play(0, { type: 'next', round, avoid: [] });
    }
    expect(game.result()).toEqual({ team: hits === needed ? 'won' : 'lost' });
    expect(new Set(game.state.history.map((drawn) => drawn.word)).size).toBe(Number(rounds));
  }
});

test('random games stay small and never show the word', () => {
  const summary = playRandomGames(engine, {
    games: 8,
    move: ({ state, view, seat, random }): SketchMove => {
      const { round } = view;
      if (view.phase === 'reveal') return { type: 'next', round, avoid: [1, 2, 3] };
      if (view.phase === 'word') {
        if (random() < 0.3) return { type: 'swap', round, avoid: [] };
        return { type: 'start', round, word: view.choices![randomInt(random, 3)]! };
      }
      if (seat !== view.drawer) {
        const text = random() < 0.2 ? WORDS[state.word!]!.de : `Nein ${randomInt(random, 99)}`;
        return { type: 'guess', round, text };
      }
      const keep =
        random() < 0.9 ? view.strokes.length : randomInt(random, view.strokes.length + 1);
      return { type: 'paint', round, keep, add: [line(400), line(400), line(400)] };
    },
    scramble: (state, seat, random) => {
      if (seat === state.drawer || state.phase === 'reveal' || state.phase === 'over') return null;
      const word = state.word === null ? null : randomInt(random, WORDS.length);
      return { ...state, word, choices: [1, 2, 3], offered: [1, 2, 3] };
    },
  });
  expect(summary.results.won).toBeGreaterThan(0);
  expect(summary.results.lost).toBeGreaterThan(0);
});
