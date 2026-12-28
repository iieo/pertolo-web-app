import { describe, expect, test } from 'vitest';

import { addToSeries, distinctName, EMPTY_SERIES, normalizeName, normalizeOptions } from './core';
import { createDeck } from './kit/deck';
import { seededRandom, shuffled } from './kit/random';
import engine from './games/schiffe-versenken/engine';
import type { AnyDuelEngine } from './types';

describe('names', () => {
  test('are trimmed, cleaned and limited', () => {
    expect(normalizeName('  Leo \n B ')).toBe('Leo B');
    expect(normalizeName('\u202Eevil')).toBe('evil');
    expect(normalizeName('   ')).toBeNull();
    expect(normalizeName('x'.repeat(21))).toBeNull();
    expect(normalizeName({ name: 'x' })).toBeNull();
  });

  test('stay different', () => {
    expect(distinctName('leo', 'Leo')).toBe('leo 2');
    expect(distinctName('x'.repeat(20), 'x'.repeat(20))).toHaveLength(20);
    expect(distinctName('Ben', 'Leo')).toBe('Ben');
  });
});

test('options from outside only contain known values', () => {
  const any = engine as unknown as AnyDuelEngine;
  const defaults = { fleet: 'small', again: 'yes' };
  expect(normalizeOptions(any, null)).toEqual(defaults);
  expect(normalizeOptions(any, 'large')).toEqual(defaults);
  expect(normalizeOptions(any, { fleet: 'huge', again: 'no', admin: true })).toEqual({
    fleet: 'small',
    again: 'no',
  });
});

test('the series counts wins, draws and team games', () => {
  let series = addToSeries(EMPTY_SERIES, { winner: 1 });
  series = addToSeries(series, { winner: 'draw' });
  expect(series).toEqual({ wins: [0, 1], draws: 1 });
  expect(addToSeries(EMPTY_SERIES, { team: 'lost' }).wins).toEqual([0, 1]);
});

test('decks are complete and shuffling keeps every card', () => {
  for (const size of [32, 52] as const) {
    const deck = createDeck(size);
    expect(new Set(deck).size).toBe(size);
    const mixed = shuffled(seededRandom(5), deck);
    expect(mixed).not.toEqual(deck);
    expect([...mixed].sort()).toEqual([...deck].sort());
  }
});
