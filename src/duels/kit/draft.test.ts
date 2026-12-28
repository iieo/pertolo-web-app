import { beforeEach, expect, test, vi } from 'vitest';

import { dropDraft, readDraft, saveDraft } from './draft';

const SLUG = 'zwei-wahrheiten';
const LEO = ['Leo', 'Mia', 0, 0];
const MIA = ['Leo', 'Mia', 1, 0];
let saved: Map<string, string>;

beforeEach(() => {
  saved = new Map();
  vi.stubGlobal('location', { pathname: '/duels/zwei-wahrheiten' });
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  });
  return () => vi.unstubAllGlobals();
});

test('only the same person in the same round gets a draft back', () => {
  saveDraft(SLUG, LEO, ['eins', '', 'drei']);
  expect(readDraft(SLUG, LEO, 100)).toEqual(['eins', '', 'drei']);
  expect(readDraft(SLUG, LEO, 2)).toEqual(['ei', '', 'dr']);
  expect(readDraft(SLUG, MIA, 100)).toEqual([]);
  expect(readDraft(SLUG, ['Leo', 'Mia', 0, 1], 100)).toEqual([]);
  expect(readDraft('kennst-du-mich', LEO, 100)).toEqual([]);

  vi.stubGlobal('location', { pathname: '/duels/room/ABCD' });
  expect(readDraft(SLUG, LEO, 100)).toEqual([]);
});

test('a draft is gone after dropping it, but stays at its own place', () => {
  saveDraft(SLUG, LEO, ['eins']);
  dropDraft(SLUG, LEO);
  expect(readDraft(SLUG, LEO, 100)).toEqual(['eins']);
  dropDraft(SLUG, MIA);
  expect(saved.size).toBe(0);
  saveDraft(SLUG, LEO, ['eins']);
  dropDraft(SLUG);
  expect(saved.size).toBe(0);
});

test('broken storage counts as no draft', () => {
  for (const raw of ['{', '7', '{"id":1}', '{"id":"x","texts":[1]}']) {
    saved.set(`duel-draft-${SLUG}`, raw);
    expect(readDraft(SLUG, LEO, 100)).toEqual([]);
  }
  vi.unstubAllGlobals();
  expect(readDraft(SLUG, LEO, 100)).toEqual([]);
  expect(() => saveDraft(SLUG, LEO, ['eins'])).not.toThrow();
  expect(() => dropDraft(SLUG)).not.toThrow();
});
