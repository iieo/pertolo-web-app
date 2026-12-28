import { describe, expect, it } from 'vitest';

import { CRIMES, PEOPLE, PLACES } from './cast';
import type { Claim } from './engine';
import type { Case } from './generate';
import { STORY } from './story';
import { claimText, crimeText, remarkText } from './tell';

const LOCALES = ['de', 'en'] as const;

function check(text: string) {
  expect(text).toMatch(/^[A-ZÄÖÜ]/);
  expect(text).toMatch(/[.!?]$/);
  expect(text).not.toMatch(/[{}]|undefined|null|\s{2}|\s[.,!?]|[–—]| - |[.,!?]{2}/);
  for (const sentence of text.split(/(?<=[.!?]) /)) expect(sentence).toMatch(/^[A-ZÄÖÜ]/);
}

const at = (locale: 'de' | 'en') => PLACES.map((place) => place.at[locale]);

describe.each(LOCALES)('%s', (locale) => {
  it('every claim sounds right with every place, hour, person and wording', () => {
    const seen = new Set<string>();
    const places = at(locale).join('|');
    for (let tone = 0; tone < 60; tone++) {
      for (let place = 0; place < PLACES.length; place++) {
        for (let from = 6; from <= 8; from++) {
          const told = { cast: [tone % 16, (tone + 5) % 16], scenes: [place], from, tone };
          const hour = tone % 3;
          const claims: Claim[] = [
            { by: 0, kind: 'at', hour, place: 0 },
            { by: 0, kind: 'with', hour, place: 0, who: 1 },
            { by: 0, kind: 'without', hour, place: 0, who: 1 },
            { by: 0, kind: 'alone', hour, place: 0 },
            { by: 0, kind: 'together', hour, who: 1 },
            { by: 0, kind: 'never', place: 0 },
            ...[0, 1, 2, 3, 4, 5].map(
              (count): Claim => ({ by: null, kind: 'count', hour, place: 0, count }),
            ),
            { by: null, kind: 'seen', hour, place: 0, who: 1 },
            { by: null, kind: 'trace', place: 0 },
          ];
          for (const claim of claims) {
            const text = claimText(claim, 0, told, locale);
            check(text);
            seen.add(text);
            if ('place' in claim) expect(text).toMatch(new RegExp(places, 'i'));
            if ('who' in claim) expect(text).toContain(PEOPLE[told.cast[1]!]!.name);
            if ('hour' in claim) {
              expect(text).toMatch(
                locale === 'de'
                  ? /\bum (sechs|sieben|acht|neun|zehn)\b/i
                  : /\bat (six|seven|eight|nine|ten)\b/i,
              );
            }
            // One is singular, everything else plural.
            if (claim.kind === 'count' && claim.count === 1)
              expect(text).not.toMatch(/\bwaren\b|\bwere\b/);
            if (claim.kind === 'count' && claim.count > 1)
              expect(text).not.toMatch(/\bwar\b|\bwas\b/);
          }
        }
      }
    }
    expect(seen.size).toBeGreaterThan(4000);
  });

  it('every deed works at every place', () => {
    for (let crime = 0; crime < CRIMES.length; crime++) {
      for (let place = 0; place < PLACES.length; place++) {
        const it = { crime, scenes: [place], place: 0, hour: 1, from: 7 } as unknown as Case;
        const { title, what, confession } = crimeText(it, locale);
        [what, confession].forEach(check);
        expect(title).toMatch(/^[A-ZÄÖÜ]/);
        expect(what).toContain(PLACES[place]!.at[locale]);
      }
    }
  });

  it('remarks never name a person, a place or an hour, so nobody takes them for a clue', () => {
    const all = [
      ...PEOPLE.flatMap((p) => p.quips[locale]),
      ...PLACES.flatMap((p) => p.remarks[locale]),
    ];
    expect(new Set(all).size).toBe(all.length);
    for (const text of all) {
      check(text);
      for (const place of at(locale)) expect(text).not.toContain(place);
      expect(text).not.toMatch(/\b(sieben|acht|neun|seven|eight|nine)\b(?=[.,]| Uhr)/);
    }
    const told = { cast: [0, 1], scenes: [0], from: 7, tone: 33 };
    check(remarkText(0, [{ by: 0, kind: 'at', hour: 0, place: 0 }], told, locale));
  });

  it('written cases are clean', () => {
    for (const story of STORY) {
      [story.what, story.lesson, story.confession].forEach((text) => check(text[locale]));
      story.said.forEach(([, de, en]) => check(locale === 'de' ? de : en));
    }
  });
});
