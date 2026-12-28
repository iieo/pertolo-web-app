import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

import { DUELS } from './catalog';
import { ENGINES, loadEngine } from './engines';
import type { DuelTexts } from './kit/define';
import type { Locale } from './types';

const root = new URL('../..', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const serviceWorker = read('public/sw.js');

test('there are 45 games with different addresses and titles', () => {
  expect(DUELS).toHaveLength(45);
  expect(new Set(DUELS.map((duel) => duel.slug)).size).toBe(45);
  for (const locale of ['de', 'en'] as const) {
    expect(new Set(DUELS.map((duel) => duel.title[locale])).size).toBe(45);
  }
  expect(Object.keys(ENGINES).sort()).toEqual(DUELS.map((duel) => duel.slug).sort());
});

test('only games on a shared screen can be without online mode', () => {
  expect(DUELS.filter((duel) => !duel.online).map((duel) => duel.slug)).toEqual(['air-hockey']);
});

describe.each(DUELS)('$slug', ({ slug }) => {
  test('has a page and is stored for offline use', () => {
    expect(existsSync(new URL(`src/app/(app)/duels/${slug}/page.tsx`, root))).toBe(true);
    expect(serviceWorker).toContain(`'/duels/${slug}'`);
  });

  test('has an engine without React or browser code', () => {
    const source = read(`src/duels/games/${slug}/engine.ts`);
    expect(source).not.toMatch(
      /from 'react'|Math\.random|Date\.now|new Date|window\.|localStorage/,
    );
  });

  test('explains itself in both languages', async () => {
    const { default: texts } = (await import(`./games/${slug}/i18n.ts`)) as {
      default: Record<Locale, DuelTexts>;
    };
    const engine = await loadEngine(slug);
    for (const locale of ['de', 'en'] as const) {
      const t = texts[locale];
      expect(t.steps.length).toBeGreaterThanOrEqual(3);
      expect(t.steps.length).toBeLessThanOrEqual(5);
      expect(t.goal.length).toBeGreaterThan(10);
      expect(t.win.length).toBeGreaterThan(5);
      expect(JSON.stringify(t)).not.toMatch(/[\u2013\u2014]| - /);
      for (const option of engine.options ?? []) {
        expect(option.values).toContain(option.default);
        expect(Object.keys(t.options?.[option.key]?.values ?? {}).sort()).toEqual(
          [...option.values].sort(),
        );
      }
    }
  });
});
