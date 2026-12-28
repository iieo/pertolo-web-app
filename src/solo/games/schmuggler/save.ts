import { z } from 'zod';

import { addDay, dayKeySchema, NO_STREAK, streakSchema } from '../../kit/daily';
import { createRandom, randomInt, seedOf } from '../../kit/random';
import type { SaveRules } from '../../kit/save';
import type { DayKey } from '../../types';
import type { Medals, World } from './engine';
import { CHAPTER_SIZE, SPECS } from './levels';

export const LEVELS = SPECS.length;

const progressSchema = z.object({
  /** Stars by level: 1 for time, 2 for unseen, 4 for all crates. 0 means only arrived. */
  stars: z.record(z.string().regex(/^\d{1,2}$/), z.number().int().min(0).max(7)),
  /** Best times in tenths of a second. */
  times: z.record(z.string().regex(/^\d{1,2}$/), z.number().int().min(1).max(1e6)),
  /** Best trip of the last day that was played. */
  trip: z.object({ day: dayKeySchema, best: z.number().int().min(1).max(1e7) }).nullable(),
  streak: streakSchema,
});
export type Progress = z.infer<typeof progressSchema>;

const real = z.number().min(-1e6).max(1e6);
const worldSchema = z.object({
  time: real,
  began: real.nullable(),
  x: real,
  y: real,
  vx: real,
  vy: real,
  bow: real,
  guards: z.array(z.object({ aim: real, notice: real })).max(8),
  crates: z.number().int().min(0).max(15),
  seen: z.boolean(),
  open: z.boolean(),
  call: z.object({ x: real, y: real, from: real, until: real, bell: real }).nullable(),
  decoys: z.number().int().min(0).max(3),
  state: z.enum(['play', 'won', 'caught']),
}) satisfies z.ZodType<World>;

const level = z.number().int().min(1).max(LEVELS);
const runSchema = z
  .object({
    level,
    /** Null at the start of a level. */
    world: worldSchema.nullable(),
    tries: z.number().int().min(1).max(1e6),
    /** Three levels in a row, the same for everyone on that day. */
    trip: z
      .object({
        day: dayKeySchema,
        levels: z.array(level).length(3),
        leg: z.number().int().min(0).max(2),
        /** Tenths of a second of the levels before and of all failed tries. */
        time: z.number().int().min(0).max(1e7),
      })
      .nullable(),
  })
  .refine((run) => !run.world || run.world.guards.length === SPECS[run.level - 1]!.guards.length);
export type Run = z.infer<typeof runSchema>;

const save: SaveRules<Progress, Run> = {
  version: 1,
  progress: progressSchema,
  newProgress: () => ({ stars: {}, times: {}, trip: null, streak: NO_STREAK }),
  run: runSchema,
  slotOf: (run) => (run.trip ? `daily-${run.trip.day}` : `level-${run.level}`),
  isBegun: ({ level, world, tries, trip }) =>
    tries > 1 ||
    (trip?.leg ?? 0) > 0 ||
    (world !== null && (world.began !== null || world.decoys < (SPECS[level - 1]!.decoys ?? 0))),
};

export default save;

export const startLevel = (n: number): Run => ({ level: n, world: null, tries: 1, trip: null });

export function startTrip(day: DayKey): Run {
  const random = createRandom(seedOf('schmuggler', day));
  // One easy night, one from the middle and one from the end.
  const pick = (from: number, chapters: number) =>
    1 + from * CHAPTER_SIZE + randomInt(random, chapters * CHAPTER_SIZE);
  const levels = [pick(0, 1) || 1, pick(1, 2), pick(3, 2)];
  if (levels[0] === 1) levels[0] = 4;
  return { level: levels[0]!, world: null, tries: 1, trip: { day, levels, leg: 0, time: 0 } };
}

export const isDone = (progress: Progress, n: number) => progress.stars[n] !== undefined;
export const starCount = (mask: number) => (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);

/** Two levels may stay open, so nobody gets stuck. */
const MAY_SKIP = 2;

export function isOpen(progress: Progress, n: number): boolean {
  let missing = 0;
  for (let k = 1; k < n; k++) if (!isDone(progress, k)) missing++;
  return missing <= MAY_SKIP;
}

/** The first level that is not done, then the first without all stars. */
export function nextLevel(progress: Progress): number {
  const numbers = SPECS.map((_, i) => i + 1);
  return (
    numbers.find((n) => !isDone(progress, n)) ?? numbers.find((n) => progress.stars[n]! < 7) ?? 1
  );
}

export const maskOf = (medals: Medals) =>
  (medals.time ? 1 : 0) | (medals.unseen ? 2 : 0) | (medals.cargo ? 4 : 0);

/** Stars add up over several tries, a time only gets better. */
export function addResult(old: Progress, n: number, medals: Medals, tenths: number): Progress {
  return {
    ...old,
    stars: { ...old.stars, [n]: (old.stars[n] ?? 0) | maskOf(medals) },
    times: { ...old.times, [n]: Math.max(1, Math.min(tenths, old.times[n] ?? tenths)) },
  };
}

export function addTrip(old: Progress, day: DayKey, tenths: number): Progress {
  const best = old.trip?.day === day ? Math.min(old.trip.best, tenths) : tenths;
  return { ...old, trip: { day, best: Math.max(1, best) }, streak: addDay(old.streak, day) };
}

export function newRun({ progress }: { progress: Progress; seed: number; today: DayKey }): Run {
  return startLevel(nextLevel(progress));
}
