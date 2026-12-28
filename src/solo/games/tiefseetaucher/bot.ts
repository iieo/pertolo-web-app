import { createRandom } from '../../kit/random';
import {
  EFFECT,
  type FindId,
  GEAR,
  type GearId,
  HORN_PAY,
  HORNS,
  type Levels,
  PRICE,
  RELICS,
  SEEN_PAY,
  TREASURE,
  WIDTH,
  openWishes,
  WISHES,
  zoneAt,
  ANIMALS,
} from './data';
import {
  deepOf,
  type Dive,
  type DiveEvent,
  type DiveStart,
  rescued,
  roomOf,
  startDive,
  step,
  stow,
  streamAt,
  tankOf,
  usedOf,
  valueOf,
} from './engine';
import { buildSea, cellOf, distances, NEVER, T } from './world';

/** Players made of rules, only for tests: they show that the prices fit the finds. */

const DT = 1 / 60;
const NEAR = [1, -1, WIDTH, -WIDTH];

interface Bot {
  dive: Dive;
  home: Uint16Array;
  /** How much air stays in reserve, 0 to 1, and how straight it swims. */
  care: number;
  pace: number;
}

/** The sea as this diver could open it. */
function reachable(d: Dive): Uint8Array {
  const tiles = d.tiles.slice();
  for (const door of d.sea.doors) {
    const can =
      door.kind === T.hatch
        ? d.levels.tool > 0
        : door.kind === T.boulder
          ? d.levels.tool > 1
          : d.daily !== null || d.horns.size === HORNS;
    if (can) for (const c of door.cells) tiles[c] = T.water;
  }
  return tiles;
}

/** Direction along the falling numbers of a distance field, a few tiles ahead. */
export function follow(d: Dive, far: Uint16Array): { x: number; y: number } {
  let c = cellOf(Math.floor(d.x), Math.max(0, Math.floor(d.y)));
  if (far[c] === NEVER) return { x: 0, y: -1 };
  for (let i = 0; i < 2; i++) {
    let best = c;
    for (const n of NEAR) if (c + n >= 0 && far[c + n]! < far[best]!) best = c + n;
    c = best;
  }
  return { x: (c % WIDTH) + 0.5 - d.x, y: Math.floor(c / WIDTH) + 0.5 - d.y };
}

export interface Trip {
  dive: Dive;
  events: DiveEvent[];
}

/** One dive. `goal` is a place it wants to see first, for example a horn. */
export function playDive(
  start: DiveStart,
  options: {
    care: number;
    pace: number;
    goal?: { x: number; y: number } | null;
    floor?: number;
    /** Sees only what lies this close, and wanders around otherwise. */
    sight?: number;
  },
): Trip {
  const dive = startDive(start);
  const bot: Bot = { dive, home: new Uint16Array(0), care: options.care, pace: options.pace };
  const events: DiveEvent[] = [];
  const map = reachable(dive);
  const field = (x: number, y: number) =>
    distances(map, Math.floor(x), Math.max(0, Math.floor(y)), false);
  bot.home = field(48, 0);
  const fins = EFFECT.fins[start.levels.fins as 0]!;
  const vest = EFFECT.vest[start.levels.vest as 0]!;
  const limit = deepOf(start.levels);
  const down = fins * bot.pace;
  const up = down * (1 + (vest - 1) * 0.7);
  let target: { x: number; y: number; map: Uint16Array; id: number | null } | null = null;
  let goal = options.goal ?? null;
  let goalTime = 0;
  let homeward = false;
  const bad = new Set<number>();
  const sight = options.sight ?? 999;
  const random = createRandom(start.seed ^ 0x5bd1);
  let stuck = 0;
  let last = { x: 0, y: 0 };

  const choose = () => {
    const from = field(dive.x, dive.y);
    const spare = dive.air * bot.care - 3;
    const time = (cell: number) => from[cell]! / down + bot.home[cell]! / up;
    if (goal) {
      const cell = cellOf(Math.floor(goal.x), Math.floor(goal.y));
      if (from[cell] !== NEVER && time(cell) < spare)
        return { x: goal.x, y: goal.y, map: field(goal.x, goal.y), id: null };
      goal = null;
    }
    let best: { x: number; y: number; id: number } | null = null;
    let score = 0;
    const offer = (x: number, y: number, value: number, id: number) => {
      const cell = cellOf(Math.floor(x), Math.floor(y));
      if (y > limit || from[cell] === NEVER || time(cell) > spare) return;
      if (y < (options.floor ?? 0)) return;
      if (Math.hypot(x - dive.x, y - dive.y) > sight) return;
      const s = value / (4 + from[cell]!);
      if (s > score) {
        score = s;
        best = { x, y, id };
      }
    };
    for (const l of dive.loot) {
      if (dive.gone.has(l.id) || bad.has(l.id)) continue;
      const fits = stow(dive.cargo, l.kind, roomOf(dive.levels));
      if (!fits) continue;
      const gain = TREASURE[l.kind].value - valueOf(fits.dropped);
      if (fits.dropped.length > 0 && gain < TREASURE[l.kind].value * 0.35) continue;
      offer(l.x, l.y, gain, l.id);
    }
    if (!dive.daily)
      dive.sea.relics.forEach((r, i) => {
        if (!dive.relics.has(i) && !bad.has(-i - 1))
          offer(r.x + 0.5, r.y + 0.5, RELICS[i]!.value, -i - 1);
      });
    const found = best as { x: number; y: number; id: number } | null;
    if (found) return { ...found, map: field(found.x, found.y) };
    if (sight > 99 || usedOf(dive.cargo) >= roomOf(dive.levels)) return null;
    for (let i = 0; i < 160; i++) {
      const spot = dive.sea.spots[Math.floor(random() * dive.sea.spots.length)]!;
      const cell = cellOf(spot.x, spot.y);
      if (spot.y > limit || spot.y < Math.max(dive.y - 8, i < 80 ? (options.floor ?? 0) : 0))
        continue;
      if (from[cell] === NEVER || time(cell) > spare || (i < 40 && from[cell]! > 90)) continue;
      return { x: spot.x + 0.5, y: spot.y + 0.5, map: field(spot.x, spot.y), id: 1e6 + i };
    }
    return null;
  };

  /** Something better came into view on the way, or the walk is over. */
  const seen = (now: NonNullable<typeof target>) => {
    const next = choose();
    const there = Math.hypot(now.x - dive.x, now.y - dive.y) < 2;
    return next && (there || (next.id !== null && next.id < 1e6)) ? next : there ? null : now;
  };

  for (let i = 0; i < 60 * 900 && !dive.over; i++) {
    if (i % 15 === 0) {
      const cell = cellOf(Math.floor(dive.x), Math.max(0, Math.floor(dive.y)));
      const back = bot.home[cell]! / up;
      if (!homeward && dive.air * bot.care - 2 < back) homeward = true;
      const pocket = dive.sea.pockets.findIndex(
        (p, n) =>
          dive.pockets[n]! > 5 && Math.abs(p.x - dive.x) < 2 && Math.abs(p.y + 0.8 - dive.y) < 2,
      );
      if (homeward && pocket >= 0 && dive.air < tankOf(dive.levels) * 0.5) homeward = false;
      const moved = Math.hypot(dive.x - last.x, dive.y - last.y);
      stuck = moved < 0.25 && !dive.hold ? stuck + 1 : 0;
      last = { x: dive.x, y: dive.y };
      if (stuck > 24) {
        if (target?.id !== undefined && target?.id !== null) bad.add(target.id);
        goal = target?.id === null ? null : goal;
        target = null;
        stuck = 0;
      }
      const gone =
        target?.id !== null &&
        target !== null &&
        (target.id < 0 ? dive.relics.has(-target.id - 1) : dive.gone.has(target.id));
      const strolled =
        target !== null &&
        target.id !== null &&
        target.id >= 1e6 &&
        (i % 60 === 0 || Math.hypot(target.x - dive.x, target.y - dive.y) < 2);
      if (gone || strolled) target = homeward ? null : seen(target!);
      if (gone || !target) target = homeward ? null : choose();
      if (!target) homeward = true;
    }
    let to = { x: 0, y: 0 };
    if (homeward) to = follow(dive, bot.home);
    else if (target) {
      const far = Math.hypot(target.x - dive.x, target.y - dive.y);
      if (far < 1.8) {
        to = { x: target.x - dive.x, y: target.y - dive.y };
        if (target.id === null) {
          goalTime += DT;
          if (goalTime > 2.4) {
            goal = null;
            target = null;
          }
        }
      } else to = follow(dive, target.map);
    }
    const long = Math.hypot(to.x, to.y);
    const k = long > 0.3 ? bot.pace / long : 0;
    const stream = streamAt(dive, dive.x, dive.y);
    const steer = { x: to.x * k - stream.x / fins, y: to.y * k - stream.y / fins, flash: false };
    step(dive, steer, DT, (e) => events.push(e));
  }
  return { dive, events };
}

export type Habit = 'cheapest' | 'balanced' | 'random' | 'greedy';

export interface Purse {
  coins: number;
  earned: number;
  levels: Levels;
  known: FindId[];
  relics: number[];
  horns: number[];
  doors: number[];
  /** Done requests, and how much was brought for the open ones. */
  wishes: number[];
  brought: Record<number, number>;
  deepest: number;
  rung: boolean;
}
export interface Diary {
  dive: number;
  zone: number;
  haul: number;
  other: number;
  coins: number;
  seconds: number;
  hits: number;
  lost: boolean;
  bought: string[];
  horns: number;
  known: number;
}

export const noLevels = (): Levels =>
  Object.fromEntries(GEAR.map((g) => [g, 0])) as unknown as Levels;

const open = (l: Levels) => GEAR.filter((g) => l[g] < PRICE[g].length);
const costOf = (l: Levels, g: GearId) => PRICE[g][l[g]]!;

function wishDone(p: Purse, i: number): boolean {
  const wish = WISHES[i]!;
  switch (wish.what) {
    case 'bring':
      return (p.brought[i] ?? 0) >= wish.count;
    case 'see':
      return p.known.includes(wish.animal);
    case 'depth':
      return p.deepest >= wish.row;
    case 'book':
      return p.known.length >= wish.count;
  }
}

/** A whole story from the first dive to the bell. */
export function playStory(
  seed: number,
  habit: Habit,
  { care = 0.74, pace = 0.8, most = 160, sight = 999 } = {},
): { diary: Diary[]; purse: Purse } {
  const random = createRandom(seed * 31 + 7);
  const sea = buildSea(seed);
  const purse: Purse = {
    coins: 0,
    earned: 0,
    levels: noLevels(),
    known: [],
    relics: [],
    horns: [],
    doors: [],
    wishes: [],
    brought: {},
    deepest: 0,
    rung: false,
  };
  const diary: Diary[] = [];
  while (diary.length < most && !purse.rung) {
    const { levels } = purse;
    const goal = goalOf(purse, sea);
    const { dive, events } = playDive(
      {
        sea,
        seed: Math.floor(random() * 4e9),
        levels,
        known: purse.known,
        relics: purse.relics,
        horns: purse.horns,
        doors: purse.doors,
        rung: false,
      },
      {
        care,
        pace,
        sight,
        goal: sight > 99 || diary.length % 2 === 1 ? goal : null,
        floor: Math.min(deepOf(levels), 400) * 0.45 * (diary.length % 3 === 2 ? 0 : 1),
      },
    );
    let other = 0;
    for (const e of events) {
      if (e.kind === 'find' && ANIMALS.some((a) => a.id === e.id))
        other += SEEN_PAY[ANIMALS.find((a) => a.id === e.id)!.zone];
      if (e.kind === 'relic') other += RELICS[e.index]!.value;
      if (e.kind === 'horn') other += HORN_PAY[e.index as 0];
    }
    purse.known = [...dive.known];
    purse.relics = [...dive.relics];
    purse.horns = [...dive.horns];
    purse.doors = [...dive.doors];
    purse.deepest = Math.max(purse.deepest, dive.deepest);
    purse.rung = dive.rung;
    const cargo = dive.over === 'drowned' ? rescued(dive.cargo, dive.deepest) : dive.cargo;
    const haul = valueOf(cargo);
    for (const i of openWishes(purse.wishes)) {
      const wish = WISHES[i]!;
      if (wish.what === 'bring')
        purse.brought[i] = (purse.brought[i] ?? 0) + cargo.filter((c) => c === wish.item).length;
      if (!wishDone(purse, i)) continue;
      other += wish.pay;
      purse.wishes.push(i);
    }
    purse.coins += haul + other;
    purse.earned += haul + other;
    const bought: string[] = [];
    for (;;) {
      const next = shop(purse, habit, random);
      if (!next) break;
      purse.coins -= costOf(purse.levels, next);
      purse.levels = { ...purse.levels, [next]: purse.levels[next] + 1 };
      bought.push(`${next}${purse.levels[next]}`);
    }
    diary.push({
      dive: diary.length + 1,
      zone: zoneAt(dive.deepest) + 1,
      haul,
      other,
      coins: purse.coins,
      seconds: Math.round(dive.time),
      hits: dive.hits,
      lost: dive.over === 'drowned',
      bought,
      horns: purse.horns.length,
      known: purse.known.length,
    });
  }
  return { diary, purse };
}

function goalOf(p: Purse, sea: ReturnType<typeof buildSea>) {
  const deep = deepOf(p.levels);
  if (p.horns.length === HORNS && deep > 400) return { x: sea.bell.x + 0.5, y: sea.bell.y + 0.5 };
  for (let i = 0; i < HORNS; i++) {
    const h = sea.horns[i]!;
    if (p.horns.includes(i) || h.y > deep) continue;
    if ((i === 2 && p.levels.tool < 1) || (i === 3 && p.levels.tool < 2)) continue;
    return { x: h.x + 0.5, y: h.y + 0.5 };
  }
  return null;
}

function shop(p: Purse, habit: Habit, random: () => number): GearId | null {
  const can = open(p.levels).filter((g) => costOf(p.levels, g) <= p.coins);
  if (can.length === 0) return null;
  if (habit === 'random') return can[Math.floor(random() * can.length)]!;
  const cost = (g: GearId) => costOf(p.levels, g);
  if (habit === 'cheapest') return can.sort((a, b) => cost(a) - cost(b))[0]!;
  if (habit === 'greedy') return can.sort((a, b) => cost(b) - cost(a))[0]!;
  // Balanced: what helps to get deeper first, and it saves up for that.
  const order: GearId[] = ['suit', 'tank', 'fins', 'net', 'tool', 'lamp', 'vest', 'sonar', 'flash'];
  const wish = open(p.levels).sort(
    (a, b) => cost(a) * (1 + order.indexOf(a) * 0.12) - cost(b) * (1 + order.indexOf(b) * 0.12),
  )[0]!;
  return cost(wish) <= p.coins ? wish : null;
}
