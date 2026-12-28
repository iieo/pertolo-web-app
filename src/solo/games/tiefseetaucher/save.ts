import { z } from 'zod';

import {
  addDay,
  dayKeySchema,
  dayNumber,
  NO_STREAK,
  shiftDay,
  streakSchema,
} from '../../kit/daily';
import { createRandom, seedOf, seedSchema } from '../../kit/random';
import type { SaveRules } from '../../kit/save';
import type { DayKey } from '../../types';
import { CHART_LONG, NO_CHART } from './chart';
import {
  ANIMALS,
  type AnimalId,
  DEPTH,
  FINDS,
  type FindId,
  GEAR,
  type GearId,
  HORN_PAY,
  HORNS,
  type Levels,
  openWishes,
  PRICE,
  type RelicId,
  RELICS,
  SEEN_PAY,
  type TreasureId,
  TREASURES,
  WIDTH,
  WISHES,
} from './data';
import { type DiveSave, type DiveStart, POCKET_AIR, rescued, valueOf } from './engine';
import { buildSea, type Sea } from './world';

const list = (max: number, most: number) => z.array(z.number().int().min(0).max(max)).max(most);
const whole = (max: number) => z.number().int().min(0).max(max);
const treasure = z.enum(TREASURES.map((t) => t.id) as [TreasureId, ...TreasureId[]]);
const find = z.enum(FINDS as unknown as [FindId, ...FindId[]]);
const levels = z.object(
  Object.fromEntries(GEAR.map((g) => [g, whole(PRICE[g].length)])) as Record<
    GearId,
    ReturnType<typeof whole>
  >,
);

export const LESSONS = [
  'steer',
  'collect',
  'air',
  'home',
  'zone1',
  'zone2',
  'zone3',
  'zone4',
  'flash',
  'pressure',
  'pocket',
  'clam',
  'chest',
  'full',
  'sonar',
  'intro',
] as const;
export type Lesson = (typeof LESSONS)[number];

const progressSchema = z.object({
  /** Number of the own sea, chosen with the first game. */
  sea: seedSchema.nullable(),
  coins: whole(99_999_999),
  levels,
  known: z.array(find).max(FINDS.length),
  relics: list(RELICS.length - 1, RELICS.length),
  horns: list(HORNS - 1, HORNS),
  doors: list(39, 40),
  rung: z.boolean(),
  /** Requests: the done ones, and how much was brought for the open ones. */
  wishes: list(WISHES.length - 1, WISHES.length),
  brought: list(999, WISHES.length),
  dives: whole(999_999),
  deepest: z.number().min(0).max(DEPTH),
  chart: z.string().length(CHART_LONG),
  taught: z.array(z.enum(LESSONS)).max(LESSONS.length),
  /** How much of the story Runa has told. */
  told: whole(HORNS + 2),
  daily: z.object({ day: dayKeySchema, best: whole(9_999_999) }).nullable(),
  streak: streakSchema,
});
export type Progress = z.infer<typeof progressSchema>;

const diveSchema = z.object({
  x: z.number().min(0).max(WIDTH),
  y: z.number().min(0).max(DEPTH),
  air: z.number().min(0).max(999),
  time: z.number().min(0).max(99_999),
  flashes: whole(20),
  deepest: z.number().min(0).max(DEPTH),
  hits: whole(9999),
  left: z.boolean(),
  cargo: z.array(treasure).max(60),
  taken: list(999, 400),
  loose: z
    .array(
      z.object({
        kind: treasure,
        x: z.number().min(0).max(WIDTH),
        y: z.number().min(0).max(DEPTH),
      }),
    )
    .max(200),
  pockets: z.array(z.number().min(0).max(POCKET_AIR)).max(30),
  doors: list(39, 40).optional(),
}) satisfies z.ZodType<DiveSave>;

const reportSchema = z.object({
  safe: z.boolean(),
  value: whole(9_999_999),
  cargo: z.array(treasure).max(60),
  /** New in the book, brought up horns and done requests. */
  finds: z.array(find).max(FINDS.length),
  horns: list(HORNS - 1, HORNS),
  wishes: list(WISHES.length - 1, WISHES.length),
  extra: whole(9_999_999),
  deepest: z.number().min(0).max(DEPTH),
});
export type Report = z.infer<typeof reportSchema>;

const runSchema = z.object({
  /** Numbers of the sea and of what lies in it this time. */
  sea: seedSchema,
  seed: seedSchema,
  day: dayKeySchema.nullable(),
  place: z.enum(['boat', 'dive']),
  dive: diveSchema.nullable(),
  /** Collected on this dive so far, it is safe in any case. */
  finds: z.array(find).max(FINDS.length),
  horns: list(HORNS - 1, HORNS),
  extra: whole(9_999_999),
  report: reportSchema.nullable(),
});
export type Run = z.infer<typeof runSchema>;

export const noLevels = (): Levels => ({
  tank: 0,
  fins: 0,
  net: 0,
  suit: 0,
  lamp: 0,
  vest: 0,
  flash: 0,
  sonar: 0,
  tool: 0,
});

const save: SaveRules<Progress, Run> = {
  version: 1,
  progress: progressSchema,
  newProgress: () => ({
    sea: null,
    coins: 0,
    levels: noLevels(),
    known: [],
    relics: [],
    horns: [],
    doors: [],
    rung: false,
    wishes: [],
    brought: WISHES.map(() => 0),
    dives: 0,
    deepest: 0,
    chart: NO_CHART,
    taught: [],
    told: 0,
    daily: null,
    streak: NO_STREAK,
  }),
  run: runSchema,
  // The dive of the day never pushes the own sea aside.
  slotOf: (run) => (run.day === null ? 'sea' : `daily-${run.day}`),
  isBegun: (run) => run.place === 'dive' && run.dive !== null && run.dive.left,
};
export default save;

const empty = { dive: null, finds: [], horns: [], extra: 0, report: null } as const;

export function newRun({
  progress,
  seed,
}: {
  progress: Progress;
  seed: number;
  today: DayKey;
}): Run {
  return {
    ...empty,
    finds: [],
    horns: [],
    sea: progress.sea ?? seed,
    seed: nextSeed(seed),
    day: null,
    // The first time there is nothing to buy yet, so it starts in the water.
    place: progress.dives === 0 ? 'dive' : 'boat',
  };
}

export const nextSeed = (seed: number) =>
  Math.floor(createRandom(seed ^ 0x2c1b3c6d)() * 4294967296);

/** Leaves the boat. */
export const diveIn = (run: Run): Run => ({
  ...run,
  ...empty,
  finds: [],
  horns: [],
  place: 'dive',
  seed: nextSeed(run.seed),
});

// The dive of the day: everybody gets the same sea, the same equipment and one special thing.

export const DAY_RULES = ['calm', 'streams', 'dark', 'hunters', 'light', 'rich'] as const;
export type DayRule = (typeof DAY_RULES)[number];
export function dayRule(day: DayKey): DayRule {
  const n = dayNumber(day) % DAY_RULES.length;
  return DAY_RULES[(n + DAY_RULES.length) % DAY_RULES.length]!;
}
export function dayLevels(rule: DayRule): Levels {
  const base = { tank: 4, fins: 3, net: 3, suit: 4, lamp: 3, vest: 2, flash: 2, sonar: 1, tool: 2 };
  if (rule === 'dark') return { ...base, lamp: 1, flash: 3 };
  if (rule === 'light') return { ...base, tank: 2, fins: 5, net: 2 };
  if (rule === 'rich') return { ...base, net: 1, sonar: 2 };
  if (rule === 'hunters') return { ...base, flash: 3 };
  return base;
}
const DAY_AMOUNTS: Record<DayRule, NonNullable<DiveStart['daily']>> = {
  calm: { loot: 1, hunters: 0.6, push: 1 },
  streams: { loot: 1.1, hunters: 1, push: 1.5 },
  dark: { loot: 1.2, hunters: 1, push: 1 },
  hunters: { loot: 1.3, hunters: 1.8, push: 1 },
  light: { loot: 1.1, hunters: 1, push: 1 },
  rich: { loot: 1.8, hunters: 1, push: 1 },
};

export const dailyRun = (day: DayKey): Run => ({
  ...empty,
  finds: [],
  horns: [],
  sea: seedOf('tiefseetaucher', 'sea', day),
  seed: seedOf('tiefseetaucher', 'dive', day),
  day,
  place: 'dive',
});

const seas = new Map<number, Sea>();
export function seaOf(seed: number): Sea {
  let sea = seas.get(seed);
  if (!sea) {
    if (seas.size > 2) seas.clear();
    seas.set(seed, (sea = buildSea(seed)));
  }
  return sea;
}

export function startOf(progress: Progress, run: Run): DiveStart {
  const sea = seaOf(run.sea);
  if (run.day !== null) {
    const rule = dayRule(run.day);
    return {
      sea,
      seed: run.seed,
      levels: dayLevels(rule),
      // The book belongs to the own sea.
      known: FINDS,
      relics: [],
      horns: [],
      doors: [],
      rung: true,
      daily: DAY_AMOUNTS[rule],
    };
  }
  const { levels, known, relics, horns, doors, rung } = progress;
  return { sea, seed: run.seed, levels, known, relics, horns, doors, rung };
}

// Money. Everything here takes the old progress and returns the new one.

const isAnimal = (id: FindId): id is AnimalId => ANIMALS.some((a) => a.id === id);
export const payFor = (id: FindId): number =>
  isAnimal(id) ? SEEN_PAY[ANIMALS.find((a) => a.id === id)!.zone] : 0;
const relicPay = (id: RelicId | FindId) => RELICS.find((r) => r.id === id)?.value ?? 0;

/** Written into the book at once, also when the dive goes wrong. */
export function noteFind(progress: Progress, id: FindId): { progress: Progress; pay: number } {
  if (progress.known.includes(id)) return { progress, pay: 0 };
  const pay = payFor(id) + relicPay(id);
  const relic = RELICS.findIndex((r) => r.id === id);
  return {
    pay,
    progress: {
      ...progress,
      coins: progress.coins + pay,
      known: [...progress.known, id],
      relics:
        relic < 0 || progress.relics.includes(relic)
          ? progress.relics
          : [...progress.relics, relic],
    },
  };
}

export function noteHorn(progress: Progress, index: number): { progress: Progress; pay: number } {
  if (progress.horns.includes(index)) return { progress, pay: 0 };
  const pay = HORN_PAY[index as 0]!;
  return {
    pay,
    progress: {
      ...progress,
      coins: progress.coins + pay,
      horns: [...progress.horns, index],
    },
  };
}

/** The end of the story. Only after the ringing, or a reload in between would swallow it. */
export const rang = (progress: Progress): Progress => ({
  ...progress,
  rung: true,
  told: HORNS + 2,
});

export const noteDoor = (progress: Progress, index: number): Progress =>
  progress.doors.includes(index) ? progress : { ...progress, doors: [...progress.doors, index] };

export function wishState(progress: Progress, index: number): { now: number; goal: number } {
  const wish = WISHES[index]!;
  switch (wish.what) {
    case 'bring':
      return { now: Math.min(wish.count, progress.brought[index] ?? 0), goal: wish.count };
    case 'see':
      return { now: progress.known.includes(wish.animal) ? 1 : 0, goal: 1 };
    case 'depth':
      return { now: Math.min(wish.row, Math.floor(progress.deepest)), goal: wish.row };
    case 'book':
      return { now: Math.min(wish.count, progress.known.length), goal: wish.count };
  }
}

/** The end of a normal dive: sells the net and looks at the requests. */
export function settleDive(
  old: Progress,
  run: Run,
  dive: { safe: boolean; cargo: TreasureId[]; deepest: number },
): { progress: Progress; report: Report } {
  const brought = dive.safe ? dive.cargo : rescued(dive.cargo, dive.deepest);
  const value = valueOf(brought);
  let progress: Progress = {
    ...old,
    dives: old.dives + 1,
    coins: old.coins + value,
    deepest: Math.max(old.deepest, dive.deepest),
  };
  const done: number[] = [];
  // A done request opens the next one, which may be done already.
  for (let again = true, first = true; again; first = false) {
    again = false;
    for (const i of openWishes(progress.wishes)) {
      const wish = WISHES[i]!;
      if (first && wish.what === 'bring') {
        const more = brought.filter((c) => c === wish.item).length;
        progress = {
          ...progress,
          brought: progress.brought.map((n, k) => (k === i ? Math.min(999, n + more) : n)),
        };
      }
      const state = wishState(progress, i);
      if (state.now < state.goal) continue;
      progress = {
        ...progress,
        coins: progress.coins + wish.pay,
        wishes: [...progress.wishes, i],
      };
      done.push(i);
      again = true;
    }
  }
  const extra = run.extra + done.reduce((sum, i) => sum + WISHES[i]!.pay, 0);
  return {
    progress,
    report: {
      safe: dive.safe,
      value,
      cargo: brought,
      finds: run.finds,
      horns: run.horns,
      wishes: done,
      extra,
      deepest: dive.deepest,
    },
  };
}

export function settleDaily(old: Progress, day: DayKey, value: number): Progress {
  const streak = addDay(old.streak, day);
  // A dive from before midnight does not push the new day aside.
  if (old.daily?.day === shiftDay(day, 1)) return { ...old, streak };
  const best = old.daily?.day === day ? Math.max(old.daily.best, value) : value;
  return { ...old, daily: { day, best }, streak };
}

export const priceOf = (levels: Levels, gear: GearId): number | null =>
  PRICE[gear][levels[gear]] ?? null;

export function buy(progress: Progress, gear: GearId): Progress {
  const price = priceOf(progress.levels, gear);
  if (price === null || price > progress.coins) return progress;
  return {
    ...progress,
    coins: progress.coins - price,
    levels: { ...progress.levels, [gear]: progress.levels[gear] + 1 },
  };
}

export const teach = (progress: Progress, lesson: Lesson): Progress =>
  progress.taught.includes(lesson)
    ? progress
    : { ...progress, taught: [...progress.taught, lesson] };

/** Which part of the story Runa tells next: after the start, every horn and the bell. */
export const storyPart = (progress: Progress) =>
  progress.rung ? HORNS + 1 : progress.horns.length;
