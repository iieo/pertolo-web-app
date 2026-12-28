import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

import { SOLOS } from './catalog';
import type { SoloTexts } from './kit/define';
import { paintPicture } from './kit/pictures';
import type { SaveRules } from './kit/save';
import { checkSave, testSeeds } from './testing';
import type { Locale } from './types';

const root = new URL('../..', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');
const serviceWorker = read('public/sw.js');
const LOCALES = ['de', 'en'] as const;
const DASHES = /[\u2013\u2014]| - /;

test('there are ten games with different addresses and titles', () => {
  expect(SOLOS).toHaveLength(10);
  expect(new Set(SOLOS.map((solo) => solo.slug)).size).toBe(10);
  for (const locale of LOCALES) {
    expect(new Set(SOLOS.map((solo) => solo.title[locale])).size).toBe(10);
  }
  expect(serviceWorker).toContain("'/solo'");
});

describe.each(SOLOS)('$slug', ({ slug, title, description }) => {
  test('has a page, a picture and is stored for offline use', () => {
    expect(existsSync(new URL(`src/app/(app)/solo/${slug}/page.tsx`, root))).toBe(true);
    expect(serviceWorker).toContain(`'/solo/${slug}'`);
    expect(paintPicture(slug).alpha(12, 12)).toBeGreaterThan(0);
  });

  test('explains itself in both languages', async () => {
    const { default: texts } = (await import(`./games/${slug}/i18n.ts`)) as {
      default: Record<Locale, SoloTexts>;
    };
    for (const locale of LOCALES) {
      const t = texts[locale];
      expect(t.steps.length).toBeGreaterThanOrEqual(3);
      expect(t.steps.length).toBeLessThanOrEqual(5);
      expect(t.goal.length).toBeGreaterThan(10);
      expect(t.controls.length).toBeGreaterThan(10);
      expect(JSON.stringify([t, title, description])).not.toMatch(DASHES);
    }
  });

  test('saves a new run of every seed', async () => {
    const { default: rules, newRun } = (await import(`./games/${slug}/save.ts`)) as {
      default: SaveRules<unknown, unknown>;
      newRun: (args: { progress: unknown; seed: number; today: string; locale: Locale }) => unknown;
    };
    const progress = rules.newProgress();
    for (const seed of testSeeds()) {
      const run = newRun({ progress, seed, today: '2026-05-01', locale: 'de' });
      checkSave(rules, { progress, run });
    }
  });
});
