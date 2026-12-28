import { createRandom, type SavableRandom, seedOf, shuffled } from '../../kit/random';
import type { DayKey } from '../../types';
import {
  type BaitId,
  CASTS,
  EFFECT,
  ELDER,
  type Fish,
  FISH,
  FISH_IDS,
  fishOf,
  type FishId,
  LEGENDS,
  type Levels,
  OPENS,
  type PlaceId,
  PLACES,
  type Reach,
  type Season,
  SEASON_DAYS,
  SKY,
  type Time,
  type Weather,
} from './data';

/** The clock of the lake, who bites, and the fight. No React, no real time. */

const PART = CASTS;
const DAY = PART * 4;
export const YEAR = DAY * SEASON_DAYS * 4;

export interface Moment {
  time: Time;
  season: Season;
  /** 1 to 4 inside of the season. */
  day: number;
  sky: Weather;
}

export function momentAt(seed: number, clock: number): Moment {
  const part = Math.floor(clock / PART);
  const season = (Math.floor(clock / (DAY * SEASON_DAYS)) % 4) as Season;
  return {
    time: (part % 4) as Time,
    season,
    day: (Math.floor(clock / DAY) % SEASON_DAYS) + 1,
    sky: skyAt(seed, part, season),
  };
}

function skyAt(seed: number, part: number, season: Season): Weather {
  let left = createRandom(seedOf('sky', String(seed), String(part)))() * 100;
  for (const [sky, share] of Object.entries(SKY[season]) as [Weather, number][])
    if ((left -= share) < 0) return sky;
  return 'clear';
}

/** The first cast of the next part of the day, and of the next season. */
export const nextPart = (clock: number) => (Math.floor(clock / PART) + 1) * PART;
export const nextSeason = (clock: number) =>
  (Math.floor(clock / (DAY * SEASON_DAYS)) + 1) * DAY * SEASON_DAYS;

export interface Spot {
  place: PlaceId;
  moment: Moment;
  bait: BaitId;
  reach: Reach;
  levels: Levels;
  known: readonly FishId[];
  /** Casts since the last new kind. A long wait makes new ones likelier. */
  dry: number;
}

export const rodLimit = (levels: Levels) => EFFECT.rod[levels.rod as 0]!;
export const maxReach = (levels: Levels): Reach => (levels.line > 0 ? 2 : 1);
export const isOpen = (place: PlaceId, known: number) => known >= OPENS[place];
export const openPlaces = (known: number) => PLACES.filter((p) => isOpen(p, known));

const elderComes = (known: readonly FishId[]) =>
  LEGENDS.every((id) => id === ELDER || known.includes(id));

/** Lives here now, whatever hangs on the hook. */
export function isAround(f: Fish, place: PlaceId, moment: Moment): boolean {
  return (
    f.places.includes(place) &&
    f.times.includes(moment.time) &&
    f.seasons.includes(moment.season) &&
    (!f.sky || f.sky.includes(moment.sky))
  );
}

/** With fewer kinds than this, new ones come quickly, even to somebody who never changes anything. */
const BEGINNER = 4;

/** Everything that can bite, with its share. */
export function chances(spot: Spot): { fish: Fish; share: number }[] {
  const limit = rodLimit(spot.levels);
  const all: { fish: Fish; share: number }[] = [];
  let sum = 0;
  for (const f of FISH as readonly Fish[]) {
    if (!isAround(f, spot.place, spot.moment) || f.size[0] > limit) continue;
    if (f.id === ELDER && !elderComes(spot.known)) continue;
    const fresh = !spot.known.includes(f.id as FishId);
    let share = f.legend ? 1 : f.often ** 1.25;
    share *= f.baits.includes(spot.bait) ? 1 : 0.07;
    share *= f.reach.includes(spot.reach) ? 1 : 0.15;
    if (f.likes?.includes(spot.moment.sky)) share *= 1.7;
    if (f.legend && spot.bait === 'dough') share *= 3;
    if (fresh)
      share *=
        spot.known.length < BEGINNER ? 1.5 + spot.dry * 4 : 0.6 + Math.min(3.4, spot.dry * 0.08);
    all.push({ fish: f, share });
    sum += share;
  }
  return all.map((one) => ({ ...one, share: one.share / sum }));
}

export interface Bite {
  fish: FishId;
  /** Centimetres with one decimal. */
  size: number;
  /** Seconds until it bites. */
  wait: number;
  seed: number;
}

export function bite(spot: Spot, random: SavableRandom): Bite {
  const all = chances(spot);
  let left = random();
  let { fish } = all.at(-1)!;
  for (const one of all)
    if ((left -= one.share) < 0) {
      fish = one.fish;
      break;
    }
  const [small, usual, big] = fish.size;
  const top = Math.min(big, rodLimit(spot.levels));
  const r = random();
  const middle = Math.min(usual, top);
  const size =
    r < 0.5 ? small + (middle - small) * r * 2 : middle + (top - middle) * ((r - 0.5) * 2) ** 2.1;
  return {
    fish: fish.id as FishId,
    size: Math.round(size * 10) / 10,
    wait: (2.4 + random() * 4.2) * EFFECT.float[spot.levels.float as 0]!,
    seed: Math.floor(random() * 4294967296),
  };
}

/**
 * The wish on the notice board, a kind that lives where people can get to already. The order is
 * fixed for the day, so a new place or rod rarely changes the wish.
 */
export function wishOfDay(day: DayKey, known: number, levels: Levels): FishId {
  const open = openPlaces(known);
  const fits = (id: FishId) => {
    const f = fishOf(id);
    return (
      !f.legend &&
      f.often > 1 &&
      f.size[1] <= rodLimit(levels) &&
      f.places.some((p) => open.includes(p))
    );
  };
  return shuffled(createRandom(seedOf('angelsee', 'board', day)), FISH_IDS).find(fits)!;
}

// The fight

export type Phase = 'rest' | 'warn' | 'run';
export interface Fight {
  fish: Fish;
  /** 1 far away, 0 at the shore. */
  left: number;
  /** 1 is what the first line bears. */
  tension: number;
  limit: number;
  speed: number;
  /** 0 to 1, at 1 the fish is off. */
  strain: number;
  phase: Phase;
  timer: number;
  runs: number;
  time: number;
  random: SavableRandom;
  over: 'landed' | 'gone' | null;
}

const RUN: Record<Fish['style'], { rest: number; run: number; power: number }> = {
  calm: { rest: 3.6, run: 1.1, power: 0.85 },
  darts: { rest: 2.5, run: 1.1, power: 1 },
  dives: { rest: 3.4, run: 2, power: 1.02 },
  jumps: { rest: 2.9, run: 1.3, power: 1.08 },
};
export const WARN = 0.9;

export function startFight(caught: Bite, levels: Levels): Fight {
  const random = createRandom(caught.seed);
  const fish = fishOf(caught.fish);
  return {
    fish,
    left: 1,
    tension: 0.3,
    limit: EFFECT.line[levels.line as 0]!,
    speed: EFFECT.reel[levels.reel as 0]!,
    strain: 0,
    phase: 'rest',
    timer: 2 + random(),
    runs: 0,
    time: 0,
    random,
    over: null,
  };
}

/** The line only slips when somebody keeps winding while the fish pulls. Waiting is always safe. */
export function stepFight(f: Fight, hold: boolean, dt: number): void {
  if (f.over) return;
  const { pull } = f.fish;
  const kind = RUN[f.fish.style];
  f.time += dt;
  f.timer -= dt;
  if (f.timer <= 0) {
    if (f.phase === 'rest') {
      f.phase = 'warn';
      f.timer = WARN;
    } else if (f.phase === 'warn') {
      f.phase = 'run';
      // It gets tired.
      f.timer = kind.run * (0.8 + f.random() * 0.4) * Math.max(0.55, 1 - f.runs * 0.1);
      f.runs++;
    } else {
      f.phase = 'rest';
      f.timer = kind.rest * (0.8 + f.random() * 0.5) + f.runs * 0.25;
    }
  }
  const run = f.phase === 'run';
  const goal = hold
    ? run
      ? (0.94 + pull * 0.13) * kind.power
      : 0.5 + pull * 0.04
    : run
      ? 0.4 + pull * 0.05
      : 0.12;
  f.tension += (goal - f.tension) * Math.min(1, dt * (run ? 2.6 : 3.2));
  if (hold && !run) f.left -= (dt * f.speed * (0.55 + f.tension * 0.6)) / (3.6 + pull * 1.7);
  else if (hold) f.left -= (dt * f.speed * 0.25) / (3.6 + pull * 1.7);
  else if (run) f.left += dt * 0.012 * pull;
  f.left = Math.min(1, f.left);
  const over = f.tension - f.limit;
  f.strain = Math.max(0, Math.min(1, f.strain + dt * (over > 0 ? 0.35 + over * 2.2 : -0.7)));
  if (f.strain >= 1) f.over = 'gone';
  else if (f.left <= 0) f.over = 'landed';
}

/** What a calm hand does. The relaxed way of playing uses it too. */
export const calmHand = (f: Fight) => f.phase === 'rest' || (f.phase === 'warn' && f.timer > 0.3);
