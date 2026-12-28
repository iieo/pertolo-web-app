import type { Locale } from '../../types';
import { PEOPLE, type Person, type Place, PLACES } from './cast';
import type { Setup } from './engine';
import { makeCase } from './generate';
import type { Run } from './save';
import { solveStory, STORY } from './story';
import { atHour, claimText, crimeText, hourName, remarkText } from './tell';

/** Everything the screen needs to know about a case, written or generated. */
export interface Dossier extends Setup {
  culprit: number;
  evening: readonly (readonly number[])[];
  suspects: readonly Person[];
  spots: readonly Place[];
  title: string;
  what: string;
  lesson: string | null;
  confession: string;
  /** One text for every claim. */
  words: readonly string[];
  /** One harmless remark for every suspect. */
  remarks: readonly (string | null)[];
  /** "acht", "um acht" */
  hourName: (hour: number) => string;
  atHour: (hour: number) => string;
}

export function dossierOf(run: Run, locale: Locale): Dossier {
  const hours = (from: number) => ({
    hourName: (hour: number) => hourName(from, hour, locale),
    atHour: (hour: number) => atHour(from, hour, locale),
  });
  if (run.mode === 'story') {
    const story = STORY[run.index]!;
    return {
      ...solveStory(run.index),
      suspects: story.cast.map((i) => PEOPLE[i]!),
      spots: story.scenes.map((i) => PLACES[i]!),
      title: story.title[locale],
      what: story.what[locale],
      lesson: story.lesson[locale],
      confession: story.confession[locale],
      words: story.said.map(([, de, en]) => (locale === 'de' ? de : en)),
      remarks: story.cast.map(() => null),
      ...hours(story.from),
    };
  }
  const found = makeCase(run.seed, run.level, run.index, run.crime);
  const { cast, scenes, from, claims } = found;
  return {
    ...found,
    suspects: cast.map((i) => PEOPLE[i]!),
    spots: scenes.map((i) => PLACES[i]!),
    ...crimeText(found, locale),
    lesson: null,
    words: claims.map((claim, i) => claimText(claim, i, found, locale)),
    remarks: cast.map((_, by) => remarkText(by, claims, found, locale)),
    ...hours(from),
  };
}
