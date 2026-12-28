import { z } from 'zod';

import {
  addDay,
  dayKeySchema,
  dayNumber,
  NO_STREAK,
  onTimeSchema,
  streakSchema,
  weekdayOf,
} from '../../kit/daily';
import { seedOf, seedSchema } from '../../kit/random';
import type { SaveRules } from '../../kit/save';
import type { DayKey } from '../../types';
import { MAX_LEVEL } from './generate';
import { STORY } from './story';

export const LIVES = 3;
const MAX_DAYS = 400;

const small = z.number().int().min(0).max(40);
const person = z.number().int().min(0).max(5);

const runSchema = z.object({
  mode: z.enum(['story', 'daily', 'endless']),
  /** Written case, or number of the logic behind a generated one. */
  index: seedSchema,
  seed: seedSchema,
  level: z.number().int().min(1).max(MAX_LEVEL),
  crime: z.number().int().min(0),
  day: dayKeySchema.nullable(),
  onTime: onTimeSchema,
  /** Endless mode: cases behind you and badges left. */
  solved: z.number().int().min(0).max(100_000),
  lives: z.number().int().min(0).max(LIVES),
  /** Notebook, person by hour: `was` a place or null, `not` places that are crossed out. */
  cells: z
    .array(
      z.object({ was: z.number().int().min(0).max(4).nullable(), not: z.array(person).max(5) }),
    )
    .max(18),
  heard: z.array(person).max(6),
  /** Claims picked to compare. */
  picked: z.array(small).max(5),
  /** Contradictions found, as groups of claims. */
  found: z.array(z.array(small).max(8)).max(30),
  /** People ruled out with help, and by a wrong accusation. */
  hints: z.array(person).max(6),
  wrong: z.array(person).max(6),
});
export type Run = z.infer<typeof runSchema>;

const progressSchema = z.object({
  /** Stars of the written cases. */
  story: z.array(z.number().int().min(0).max(3)).max(100),
  days: z.record(dayKeySchema, z.number().int().min(1).max(3)),
  streak: streakSchema,
  cases: z.number().int().min(0),
  /** Night shift between two cases: the next one to open. */
  shift: z
    .object({
      seed: seedSchema,
      solved: z.number().int().min(1).max(100_000),
      lives: z.number().int().min(1).max(LIVES),
    })
    .optional(),
});
export type Progress = z.infer<typeof progressSchema>;

const save: SaveRules<Progress, Run> = {
  version: 1,
  progress: progressSchema,
  newProgress: () => ({ story: [], days: {}, streak: NO_STREAK, cases: 0 }),
  run: runSchema,
  slotOf: (run) =>
    run.mode === 'daily'
      ? `daily-${run.day}`
      : run.mode === 'story'
        ? `story-${run.index}`
        : 'endless',
  isBegun: (run) =>
    run.solved > 0 || run.heard.length > 0 || run.wrong.length > 0 || run.cells.length > 0,
};

export default save;

const fresh = {
  index: 0,
  seed: 0,
  level: 1,
  crime: 0,
  day: null,
  solved: 0,
  lives: LIVES,
  cells: [],
  heard: [],
  picked: [],
  found: [],
  hints: [],
  wrong: [],
};

export const storyRun = (index: number): Run => ({ ...fresh, mode: 'story', index });

export function dailyRun(day: DayKey): Run {
  const n = Math.max(0, dayNumber(day));
  const level = weekdayOf(day);
  return { ...fresh, mode: 'daily', day, level, seed: n, crime: n, index: Math.floor(n / 7) };
}

export const levelAfter = (solved: number): number =>
  solved < 12 ? 1 + Math.floor(solved / 2) : 5 + (solved % 3);

export function endlessRun(seed: number, solved = 0, lives = LIVES): Run {
  const own = seedOf('endless', seed, solved);
  return {
    ...fresh,
    mode: 'endless',
    seed: own,
    index: own,
    crime: (seed % 1000) + solved,
    level: levelAfter(solved),
    solved,
    lives,
  };
}

/** The night shift goes on where it was, also when you left after a solved case. */
export const shiftRun = ({ shift }: Progress, seed: number): Run =>
  shift ? endlessRun(shift.seed, shift.solved, shift.lives) : endlessRun(seed);

export const starsOf = (run: Run): number => Math.max(1, 3 - run.hints.length - run.wrong.length);

/** Hints would solve every case, so the night shift has one per case. */
export const mayHint = (run: Run): boolean => run.mode !== 'endless' || run.hints.length === 0;

/** After a case was solved. */
export function complete(progress: Progress, run: Run, today: DayKey): Progress {
  const stars = starsOf(run);
  const next: Progress = { ...progress, cases: progress.cases + 1 };
  if (run.mode === 'story') {
    next.story = Array.from({ length: Math.max(progress.story.length, run.index + 1) }, (_, i) =>
      Math.max(progress.story[i] ?? 0, i === run.index ? stars : 0),
    );
  }
  if (run.mode === 'endless')
    next.shift = { seed: run.seed, solved: run.solved + 1, lives: run.lives };
  if (run.mode === 'daily' && run.day) {
    const days = { ...progress.days, [run.day]: Math.max(progress.days[run.day] ?? 0, stars) };
    const kept = Object.keys(days).sort().slice(-MAX_DAYS);
    next.days = Object.fromEntries(kept.map((day) => [day, days[day]!]));
    if (run.day === today) next.streak = addDay(progress.streak, today);
  }
  return next;
}

/** First written case that is still open, null when all are solved. */
export function openStory(progress: Progress): number | null {
  const index = STORY.findIndex((_, i) => !progress.story[i]);
  return index < 0 ? null : index;
}

/** The first three written cases, then the case of the day, then the rest of the story. */
export function newRun({
  progress,
  seed,
  today,
}: {
  progress: Progress;
  seed: number;
  today: DayKey;
}): Run {
  const story = openStory(progress);
  if (story !== null && story < 3) return storyRun(story);
  if (!progress.days[today]) return dailyRun(today);
  return story !== null ? storyRun(story) : shiftRun(progress, seed);
}
