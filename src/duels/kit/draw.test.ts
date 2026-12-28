import { describe, expect, test } from 'vitest';

import type { DuelSlug } from '../catalog';
import { defaultOptions, normalizeOptions } from '../core';
import { loadEngine } from '../engines';
import { drawIds, MAX_SEEN, readAvoid } from './draw';
import { seededRandom } from './random';

const range = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);

describe('drawIds', () => {
  test('brings nothing that was seen as long as enough is left', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const ids = drawIds(seededRandom(seed), range(0, 40), 3, range(0, 30));
      expect(new Set(ids).size).toBe(3);
      expect(ids.every((id) => id >= 30)).toBe(true);
    }
  });

  test('a list from outside can never decide what comes up', () => {
    const drawn = range(1, 200).map(
      (seed) => drawIds(seededRandom(seed), range(0, 40), 1, range(0, 39))[0],
    );
    expect(new Set(drawn)).toEqual(new Set([0, 1, 39]));
  });

  test('ignores unknown ids and never uses the forbidden ones', () => {
    const ids = drawIds(seededRandom(1), range(0, 5), 5, [900, 2, 2], [0, 1]);
    expect(ids.sort()).toEqual([2, 3, 4]);
  });
});

test('a list from a phone is bounded', () => {
  expect(readAvoid([1, 2])).toEqual([1, 2]);
  expect(readAvoid(range(0, MAX_SEEN)).length).toBe(MAX_SEEN);
  for (const bad of [null, 'x', { 0: 1 }, [-1], [1.5], ['1'], [1000], range(0, MAX_SEEN + 1)]) {
    expect(readAvoid(bad)).toEqual([]);
  }
});

const REMEMBERING: [DuelSlug, (state: never) => number[], number][] = [
  ['schaetzduell', (state: { used: number[] }) => state.used, 60],
  ['montagsmaler', (state: { choices: number[] }) => state.choices, 60],
  ['kennst-du-mich', (state: { asked: number[] }) => state.asked, 12],
  [
    'stadt-land-fluss',
    (state: { letters: string[] }) =>
      state.letters.map((letter) => 'ABCDEFGHIJKLMNOPRSTUVWZ'.indexOf(letter)),
    12,
  ],
];

test.each(REMEMBERING)('%s begins with something new', async (slug, idsOf, amount) => {
  const engine = await loadEngine(slug);
  const options = normalizeOptions(engine, null);
  for (let seed = 1; seed <= 20; seed++) {
    const ctx = { random: seededRandom(seed), now: 0 };
    const seen = range(0, amount);
    const ids = idsOf(engine.setup(options, 0, ctx, seen) as never);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.filter((id) => seen.includes(id))).toEqual([]);
  }
});

test('the language of the words follows the texts', async () => {
  for (const slug of ['wortduell', 'galgenmaennchen'] as const) {
    const engine = await loadEngine(slug);
    expect(defaultOptions(engine, 'en').language).toBe('en');
    expect(defaultOptions(engine, 'de').language).toBe('de');
  }
});
