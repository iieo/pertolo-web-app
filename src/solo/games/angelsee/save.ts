import { z } from 'zod';

import { dayKeySchema } from '../../kit/daily';
import { seedSchema } from '../../kit/random';
import type { SaveRules } from '../../kit/save';
import type { DayKey } from '../../types';
import {
  BAIT_PRICE,
  type BaitId,
  BAITS,
  ELDER,
  FISH_IDS,
  fishOf,
  type FishId,
  GEAR,
  type GearId,
  LEGEND_PAY,
  type Letter,
  LETTERS,
  NEW_PAY,
  OPEN_LETTERS,
  OPENS,
  PAY,
  type PlaceId,
  PLACES,
  PRICE,
  RECORD_PAY,
} from './data';
import {
  chances,
  type Bite,
  isOpen,
  maxReach,
  type Moment,
  momentAt,
  nextPart,
  nextSeason,
  rodLimit,
  type Spot,
  wishOfDay,
} from './engine';

const whole = (max: number) => z.number().int().min(0).max(max);
const COINS = 9_999_999;

export const LESSONS = ['cast', 'strike', 'reel', 'letters', 'place', 'time', 'shop'] as const;
export type Lesson = (typeof LESSONS)[number];
/** Hold to wind, tap to begin and to stop, or without the part that needs a quick hand. */
export const HANDS = ['hold', 'tap', 'calm'] as const;
export type Hand = (typeof HANDS)[number];

const levelsSchema = z.object(
  Object.fromEntries(GEAR.map((g) => [g, whole(PRICE[g].length)])) as Record<
    GearId,
    ReturnType<typeof whole>
  >,
);
const caughtSchema = z.object({ n: whole(999_999), best: z.number().min(0).max(400) });
export type Caught = z.infer<typeof caughtSchema>;

const progressSchema = z.object({
  /** Decides the weather. Comes with the first cast. */
  seed: seedSchema.nullable(),
  clock: whole(9_999_999),
  place: z.enum(PLACES),
  bait: z.enum(BAITS),
  reach: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  coins: whole(COINS),
  levels: levelsSchema,
  baits: z.array(z.enum(BAITS)).max(BAITS.length),
  /** In the order in which they were found. */
  known: z.array(z.enum(FISH_IDS as [FishId, ...FishId[]])).max(FISH_IDS.length),
  caught: z.partialRecord(z.enum(FISH_IDS as [FishId, ...FishId[]]), caughtSchema),
  casts: whole(9_999_999),
  dry: whole(9_999),
  /** Fulfilled letters, and how far the open ones that count something are. */
  done: z.array(whole(LETTERS.length - 1)).max(LETTERS.length),
  counts: z.record(z.string().regex(/^\d{1,2}$/), whole(999)),
  read: z.array(whole(LETTERS.length - 1)).max(LETTERS.length),
  /** Places that were visited, the others are announced. */
  seen: z.array(z.enum(PLACES)).max(PLACES.length),
  hand: z.enum(HANDS),
  board: dayKeySchema.nullable(),
  lessons: z.array(z.enum(LESSONS)).max(LESSONS.length),
  ended: z.boolean(),
  full: z.boolean(),
});
export type Progress = z.infer<typeof progressSchema>;

const runSchema = z.object({ seed: seedSchema });
export type Run = z.infer<typeof runSchema>;

const save: SaveRules<Progress, Run> = {
  version: 1,
  progress: progressSchema,
  newProgress: () => ({
    seed: null,
    clock: 0,
    place: 'dock',
    bait: 'worm',
    reach: 0,
    coins: 0,
    levels: { rod: 0, reel: 0, line: 0, float: 0 },
    baits: ['worm', 'bread'],
    known: [],
    caught: {},
    casts: 0,
    dry: 0,
    done: [],
    counts: {},
    read: [],
    seen: ['dock'],
    hand: 'hold',
    board: null,
    lessons: [],
    ended: false,
    full: false,
  }),
  run: runSchema,
  // Everything that matters is in the progress, so no run is ever lost.
  isBegun: () => false,
};
export default save;

export const newRun = ({ progress, seed }: { progress: Progress; seed: number }): Run => ({
  seed: progress.seed ?? seed,
});

// Everything below takes the old progress and returns the new one.

export const momentOf = (p: Progress, seed: number): Moment => momentAt(p.seed ?? seed, p.clock);
export const spotOf = (p: Progress, seed: number): Spot => ({
  place: p.place,
  moment: momentOf(p, seed),
  bait: p.bait,
  reach: p.reach > maxReach(p.levels) ? maxReach(p.levels) : p.reach,
  levels: p.levels,
  known: p.known,
  dry: p.dry,
});

/** Now and then, after a row of known kinds: what would bring new ones here. */
export function tipOf(p: Progress, seed: number): 'reach' | 'bait' | null {
  if (p.dry % 4 !== 3) return null;
  const fresh = (change: Partial<Progress>) =>
    chances(spotOf({ ...p, ...change }, seed)).reduce(
      (sum, { fish, share }) => sum + (p.known.includes(fish.id as FishId) ? 0 : share),
      0,
    );
  const reach = Math.max(
    ...([0, 1, 2] as const).filter((r) => r <= maxReach(p.levels)).map((r) => fresh({ reach: r })),
  );
  const bait = Math.max(...p.baits.map((b) => fresh({ bait: b })));
  if (Math.max(reach, bait) < fresh({}) + 0.08) return null;
  return reach >= bait ? 'reach' : 'bait';
}

export const letterIsNew = (p: Progress, i: number) => !p.read.includes(i);
export const openLetters = (p: Progress): number[] =>
  LETTERS.map((_, i) => i)
    .filter((i) => !p.done.includes(i) && LETTERS[i]!.after <= p.known.length)
    .slice(0, OPEN_LETTERS);

const kindsAt = (known: readonly FishId[], place?: PlaceId) =>
  known.filter((id) => !place || fishOf(id).places.includes(place)).length;

/** How far a letter is: now and goal. */
export function letterState(p: Progress, i: number): { now: number; goal: number } {
  const { wish } = LETTERS[i]!;
  const goal = wish.what === 'fish' ? (wish.count ?? 1) : wish.count;
  let now = p.counts[i] ?? 0;
  if (wish.what === 'kinds') now = kindsAt(p.known, wish.place);
  // Nobody has to find a legend twice.
  else if (wish.what === 'fish' && fishOf(wish.fish).legend && p.known.includes(wish.fish))
    now = goal;
  return { now: Math.min(now, goal), goal };
}

const fits = ({ wish }: Letter, caught: Bite, at: Spot): boolean => {
  if (wish.what === 'kinds') return false;
  if (wish.what === 'fish')
    return (
      wish.fish === caught.fish &&
      caught.size >= (wish.size ?? 0) &&
      (wish.time === undefined || wish.time === at.moment.time) &&
      (wish.sky === undefined || wish.sky === at.moment.sky)
    );
  return (
    (wish.place === undefined || wish.place === at.place) &&
    (wish.time === undefined || wish.time === at.moment.time) &&
    (wish.sky === undefined || wish.sky === at.moment.sky) &&
    (wish.bait === undefined || wish.bait === at.bait)
  );
};

export interface Outcome {
  isNew: boolean;
  /** The old best, when it was beaten. */
  record: number | null;
  pay: number;
  letters: number[];
  gifts: BaitId[];
  places: PlaceId[];
  board: boolean;
}

export const payFor = (caught: Bite): number => {
  const f = fishOf(caught.fish);
  if (f.legend) return LEGEND_PAY;
  const part = (caught.size - f.size[0]) / (f.size[2] - f.size[0]);
  return Math.round(PAY[f.often] * (0.75 + part));
};

export const boardWish = (p: Progress, today: DayKey): FishId | null =>
  p.board === today ? null : wishOfDay(today, p.known.length, p.levels);
export const BOARD_PAY = 60;

/** The fish is measured, written down and swims home. */
export function land(
  p: Progress,
  seed: number,
  caught: Bite,
  today: DayKey | null,
): { progress: Progress; outcome: Outcome } {
  const at = spotOf(p, seed);
  const old = p.caught[caught.fish];
  const isNew = !old;
  const record = old && caught.size > old.best ? old.best : null;
  const known = isNew ? [...p.known, caught.fish] : p.known;
  let pay = payFor(caught) + (isNew ? NEW_PAY : 0) + (record === null ? 0 : RECORD_PAY);
  const board = today !== null && boardWish(p, today) === caught.fish;
  if (board) pay += BOARD_PAY;

  const counts = { ...p.counts };
  const open = openLetters(p);
  for (const i of open) if (fits(LETTERS[i]!, caught, at)) counts[i] = (counts[i] ?? 0) + 1;
  let progress: Progress = {
    ...p,
    seed: p.seed ?? seed,
    clock: p.clock + 1,
    dry: isNew ? 0 : Math.min(9_999, p.dry + 1),
    known,
    counts,
    caught: {
      ...p.caught,
      [caught.fish]: {
        n: Math.min(999_999, (old?.n ?? 0) + 1),
        best: Math.max(old?.best ?? 0, caught.size),
      },
    },
    board: board ? today : p.board,
  };
  const letters: number[] = [];
  const gifts: BaitId[] = [];
  // A new letter may ask for something that is in the notebook already, so it is thanked at once.
  for (;;) {
    const met = openLetters(progress).filter((i) => {
      const { now, goal } = letterState(progress, i);
      return now >= goal;
    });
    if (met.length === 0) break;
    for (const i of met) {
      const { pay: thanks, gift } = LETTERS[i]!;
      pay += thanks;
      if (gift && !p.baits.includes(gift)) gifts.push(gift);
      delete counts[i];
    }
    letters.push(...met);
    progress = { ...progress, done: [...progress.done, ...met] };
  }
  progress = {
    ...progress,
    coins: Math.min(COINS, p.coins + pay),
    baits: [...p.baits, ...gifts],
  };
  const places = PLACES.filter((x) => isOpen(x, known.length) && !isOpen(x, p.known.length));
  return {
    progress,
    outcome: { isNew, record, pay, letters, gifts, places, board },
  };
}

/** What nobody has told the player yet. It waits in the notebook, so a reload does not swallow it. */
export const untold = (p: Progress) => ({
  elder: !p.ended && p.known.includes(ELDER),
  full: !p.full && p.known.length === FISH_IDS.length,
});
export const told = (p: Progress): Progress => {
  const { elder, full } = untold(p);
  return { ...p, ended: p.ended || elder, full: p.full || full };
};

/** Counted at once, so nobody gets the same fish again by leaving in the middle. */
export const castOff = (p: Progress, seed: number): Progress => ({
  ...p,
  seed: p.seed ?? seed,
  casts: p.casts + 1,
});

/** It got away. Only a little time has passed. */
export const lose = (p: Progress, seed: number): Progress => ({
  ...p,
  seed: p.seed ?? seed,
  clock: p.clock + 1,
});

export const wait = (p: Progress): Progress => ({ ...p, clock: nextPart(p.clock) });
export const waitSeason = (p: Progress): Progress => ({ ...p, clock: nextSeason(p.clock) });

export const priceOf = (p: Progress, gear: GearId): number | null =>
  PRICE[gear][p.levels[gear]] ?? null;
export function buyGear(p: Progress, gear: GearId): Progress {
  const price = priceOf(p, gear);
  if (price === null || price > p.coins) return p;
  return {
    ...p,
    coins: p.coins - price,
    levels: { ...p.levels, [gear]: p.levels[gear] + 1 },
  };
}
export function buyBait(p: Progress, bait: BaitId): Progress {
  if (p.baits.includes(bait) || BAIT_PRICE[bait] > p.coins) return p;
  return { ...p, coins: p.coins - BAIT_PRICE[bait], baits: [...p.baits, bait], bait };
}

export const goTo = (p: Progress, place: PlaceId): Progress =>
  p.known.length < OPENS[place]
    ? p
    : { ...p, place, seen: p.seen.includes(place) ? p.seen : [...p.seen, place] };
export const readLetters = (p: Progress): Progress => {
  const fresh = openLetters(p).filter((i) => letterIsNew(p, i));
  return fresh.length === 0 ? p : { ...p, read: [...p.read, ...fresh] };
};
export const teach = (p: Progress, lesson: Lesson): Progress =>
  p.lessons.includes(lesson) ? p : { ...p, lessons: [...p.lessons, lesson] };
/** The rod is too weak for this kind. */
export const tooBig = (p: Progress, id: FishId) => fishOf(id).size[0] > rodLimit(p.levels);
