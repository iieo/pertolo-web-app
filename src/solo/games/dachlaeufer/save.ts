import { z } from 'zod';

import { addDay, dayKeySchema, NO_STREAK, streakSchema } from '../../kit/daily';
import { seedOf, seedSchema } from '../../kit/random';
import type { SaveRules } from '../../kit/save';
import type { DayKey } from '../../types';
import { DISTRICT, districtAt, DISTRICTS, metres, type Runner, type Skills } from './engine';
import {
  type Active,
  countsOf,
  FIRST_MISSIONS,
  type Mission,
  missionAt,
  rankOf,
  valueOf,
} from './missions';
import { CATS } from './pieces';
import { OUTFITS, SKILLS, type SkillId } from './wardrobe';

const count = z.number().int().min(0).max(1e9);
const skillIds = SKILLS.map((skill) => skill.id) as [SkillId, ...SkillId[]];

const progressSchema = z.object({
  lanterns: count,
  metres: count,
  skills: z.array(z.enum(skillIds)).max(SKILLS.length),
  outfits: z.array(z.string().max(20)).max(60),
  outfit: z.string().max(20),
  cats: z
    .array(
      z
        .number()
        .int()
        .min(0)
        .max(CATS - 1),
    )
    .max(CATS),
  missions: z.array(z.object({ n: count, value: count })).length(3),
  done: count,
  /** Things that were explained already. */
  seen: z.array(z.string().max(20)).max(40),
  /** The furthest district, starting at 0. */
  place: count,
  daily: z.object({ day: dayKeySchema, best: count, runs: count }).nullable(),
  streak: streakSchema,
});
export type Progress = z.infer<typeof progressSchema>;

const real = z.number().min(-1e7).max(1e7);
const runnerSchema = z.object({
  x: real,
  h: real,
  vy: real,
  ground: z.boolean(),
  air: real,
  coyote: real,
  buffer: real,
  rising: z.boolean(),
  doubled: z.boolean(),
  glide: real,
  slide: real,
  slid: real,
  diving: z.boolean(),
  loose: real,
  looseAt: real,
  rescue: real,
  safe: real,
  charm: z.boolean(),
  dead: z.enum(['fall', 'wall', 'hit']).nullable(),
  taken: z.array(count).max(80),
  lanterns: count,
  cats: z
    .array(
      z
        .number()
        .int()
        .min(0)
        .max(CATS - 1),
    )
    .max(400),
  jumps: count,
  slides: count,
  bounces: count,
  highs: count,
  lessons: z.number().int().min(0).max(9),
}) satisfies z.ZodType<Runner>;

const runSchema = z.object({
  seed: seedSchema,
  /** The day for the route of the day, otherwise null. */
  day: dayKeySchema.nullable(),
  /** District at the start. */
  from: z
    .number()
    .int()
    .min(0)
    .max(DISTRICTS - 1),
  welcome: z.boolean(),
  skills: z.object({
    double: z.boolean(),
    umbrella: z.boolean(),
    charm: z.boolean(),
    magnet: z.boolean(),
  }),
  runner: runnerSchema.nullable(),
});
export type Run = z.infer<typeof runSchema>;

const save: SaveRules<Progress, Run> = {
  version: 1,
  progress: progressSchema,
  newProgress: () => ({
    lanterns: 0,
    metres: 0,
    skills: [],
    outfits: ['start'],
    outfit: 'start',
    cats: [],
    missions: FIRST_MISSIONS.map((one) => ({ ...one })),
    done: 0,
    seen: [],
    place: 0,
    daily: null,
    streak: NO_STREAK,
  }),
  run: runSchema,
  slotOf: (run) => (run.day ? `daily-${run.day}` : 'free'),
  isBegun: (run) => run.runner !== null,
};

export default save;

export const skillsOf = (progress: Progress): Skills => ({
  double: progress.skills.includes('double'),
  umbrella: progress.skills.includes('umbrella'),
  charm: progress.skills.includes('charm'),
  magnet: progress.skills.includes('magnet'),
});

export function newRun({
  progress,
  seed,
}: {
  progress: Progress;
  seed: number;
  today: DayKey;
}): Run {
  return {
    seed,
    day: null,
    from: 0,
    welcome: !progress.seen.includes('welcome'),
    skills: skillsOf(progress),
    runner: null,
  };
}

/** The same roofs and the same skills for everyone. */
export const dailyRun = (day: DayKey): Run => ({
  seed: seedOf('dachlaeufer', day),
  day,
  from: 0,
  welcome: false,
  skills: { double: true, umbrella: false, charm: false, magnet: false },
  runner: null,
});

export const DAILY_BONUS = 20;

export interface Outcome {
  progress: Progress;
  metres: number;
  missions: Mission[];
  newCats: number[];
  bonus: number;
}

/** Books a finished run: lanterns, cats, missions and the route of the day. */
export function book(old: Progress, run: Run, runner: Runner): Outcome {
  const way = metres(runner, run.from * DISTRICT);
  const place = districtAt(runner.x);
  const counts = countsOf(runner, way, place, run.day !== null);
  const missions: Mission[] = [];
  let next = Math.max(...old.missions.map((active) => active.n)) + 1;
  const active = old.missions.map((one): Active => {
    const mission = missionAt(one.n);
    const value = valueOf(one, counts);
    if (value < mission.goal) return { n: one.n, value: mission.span === 'total' ? value : 0 };
    missions.push(mission);
    return { n: next++, value: 0 };
  });
  const newCats = [...new Set(runner.cats)].filter((cat) => !old.cats.includes(cat));
  const firstToday = run.day !== null && old.daily?.day !== run.day;
  const bonus =
    missions.reduce((sum, mission) => sum + mission.pay, 0) + (firstToday ? DAILY_BONUS : 0);
  const today = old.daily?.day === run.day ? old.daily : null;
  return {
    metres: way,
    missions,
    newCats,
    bonus,
    progress: {
      ...old,
      lanterns: old.lanterns + runner.lanterns + bonus,
      metres: old.metres + way,
      cats: [...old.cats, ...newCats],
      missions: active,
      done: old.done + missions.length,
      seen: run.welcome && !old.seen.includes('welcome') ? [...old.seen, 'welcome'] : old.seen,
      place: Math.max(old.place, place),
      daily:
        run.day === null
          ? old.daily
          : {
              day: run.day,
              best: Math.max(today?.best ?? 0, way),
              runs: (today?.runs ?? 0) + 1,
            },
      streak: run.day === null ? old.streak : addDay(old.streak, run.day),
    },
  };
}

/** Whether an outfit is there, waiting to be taken, or what is still missing. */
export function outfitState(progress: Progress, id: string): 'owned' | 'free' | 'price' | 'locked' {
  const outfit = OUTFITS.find((one) => one.id === id)!;
  if (progress.outfits.includes(id)) return 'owned';
  if (outfit.price !== undefined) return progress.lanterns >= outfit.price ? 'price' : 'locked';
  if (outfit.rank !== undefined) return rankOf(progress.done) >= outfit.rank ? 'free' : 'locked';
  if (outfit.cats !== undefined) return progress.cats.length >= outfit.cats ? 'free' : 'locked';
  return 'free';
}

/** Takes an outfit and puts it on. Returns the same progress when that is not possible. */
export function wear(progress: Progress, id: string): Progress {
  const state = outfitState(progress, id);
  if (state === 'locked') return progress;
  const price = state === 'price' ? (OUTFITS.find((one) => one.id === id)!.price ?? 0) : 0;
  return {
    ...progress,
    lanterns: progress.lanterns - price,
    outfits: state === 'owned' ? progress.outfits : [...progress.outfits, id],
    outfit: id,
  };
}

export function learn(progress: Progress, id: SkillId): Progress {
  const { price } = SKILLS.find((skill) => skill.id === id)!;
  if (progress.skills.includes(id) || progress.lanterns < price) return progress;
  return {
    ...progress,
    lanterns: progress.lanterns - price,
    skills: [...progress.skills, id],
  };
}
