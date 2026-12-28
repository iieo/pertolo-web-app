/** Rules of the smuggler. Lengths are tiles, angles are radians, 0 is right and a quarter is down. */

export const BOAT = 0.3;
export const SPEED = 2.3;
export const REED_SPEED = 0.6;
export const FLOW = 0.9;
const AGILITY = 7;
export const GOAL_REACH = 0.75;
export const CRATE_REACH = 0.62;
const BELL_REACH = 0.6;
const WINCH_REACH = 0.8;
/** Reeds and fog hide the boat from everyone who is not right beside it. */
export const HIDE_REACH = 1.1;
export const BELL_TIME = 5;
export const DECOY_FUSE = 1.2;
export const DECOY_TIME = 6;
export const CALL_REACH = 7.5;
const TURN = 2.6;
/** Slow enough that a boat gets out of the light by itself, even far away from the guard. */
const FOLLOW = 0.16;
const CALM_DOWN = 0.55;
/** Below this nobody has really seen anything. */
export const SEEN = 0.25;

export interface Pose {
  x: number;
  y: number;
  aim: number;
}

export interface Guard {
  kind: 'lamp' | 'boat';
  range: number;
  /** Half of the opening angle. */
  half: number;
  /** Where the guard is and looks when nothing disturbs him. */
  pose: (time: number) => Pose;
  /** After this time everything repeats. */
  period: number;
  /** Corners of the way, for the dotted line on the water. */
  way: readonly (readonly [number, number])[];
  closed: boolean;
}

export interface Fog {
  range: number;
  at: (time: number) => { x: number; y: number };
  period: number;
}

export interface LevelSpec {
  map: readonly string[];
  /** See `parseGuard`. */
  guards: readonly string[];
  /** For example "4,6>9,6 p12 r2". */
  fog?: readonly string[];
  decoys?: number;
}

export interface Level {
  w: number;
  h: number;
  /** One character per tile. */
  tiles: string;
  start: { x: number; y: number };
  goal: { x: number; y: number };
  crates: readonly { x: number; y: number }[];
  bells: readonly { x: number; y: number }[];
  winch: { x: number; y: number } | null;
  guards: readonly Guard[];
  fogs: readonly Fog[];
  decoys: number;
}

const FLOWS: Record<string, readonly [number, number]> = {
  '>': [1, 0],
  v: [0, 1],
  '<': [-1, 0],
  '^': [0, -1],
};
export const flowOf = (tile: string) => FLOWS[tile];

const rad = (degrees: number) => (degrees * Math.PI) / 180;
export const wrap = (angle: number) => {
  const a = (angle + Math.PI) % (2 * Math.PI);
  return a < 0 ? a + Math.PI : a - Math.PI;
};

const points = (text: string) =>
  text.split('>').map((pair) => {
    const [x, y] = pair.split(',').map(Number) as [number, number];
    return [x + 0.5, y + 0.5] as const;
  });

/**
 * "lamp 3,4 90 r5 w24" looks one way, "lamp 3,4 30:150 p6" swings between two angles,
 * "lamp 3,4 spin p-8" turns around (minus is against the clock).
 * "boat 2,3>8,3 s1.2 r4" goes there and back, with "loop" it goes in circles. "p0.5" as part of the
 * whole is never needed: `d` delays a guard by seconds.
 */
export function parseGuard(text: string): Guard {
  const [kind, place, ...rest] = text.split(' ') as [string, string, ...string[]];
  const value = (key: string, normal: number) => {
    const found = rest.find((part) => new RegExp(`^${key}-?[\\d.]+$`).test(part));
    return found ? Number(found.slice(1)) : normal;
  };
  const range = value('r', kind === 'boat' ? 3.6 : 4.6);
  const half = rad(value('w', 24));
  const delay = value('d', 0);
  const way = points(place);
  if (kind === 'lamp') {
    const [x, y] = way[0]!;
    const angle = rest.find((part) => /^-?\d+(:-?\d+)?$/.test(part));
    const p = value('p', 6);
    const period = Math.abs(p);
    let aim: (time: number) => number;
    if (rest.includes('spin')) aim = (time) => wrap(((time + delay) / p) * 2 * Math.PI);
    else {
      const [a, b = a] = angle!.split(':').map((one) => rad(Number(one))) as [number, number?];
      // A moment of rest at both ends, so there is something to wait for.
      aim = (time) => {
        const t = (((time + delay) / period) % 1) * 2;
        const back = t < 1 ? t : 2 - t;
        const s = Math.min(1, Math.max(0, (back - 0.12) / 0.76));
        return wrap(a + (b - a) * s * s * (3 - 2 * s));
      };
    }
    return {
      kind: 'lamp',
      range,
      half,
      period,
      way: [],
      closed: false,
      pose: (t) => ({ x, y, aim: aim(t) }),
    };
  }
  const closed = rest.includes('loop');
  const speed = value('s', 1.1);
  const stops = closed ? [...way, way[0]!] : [...way, ...way.slice(0, -1).reverse()];
  const TURN_TIME = 0.7;
  const legs: {
    from: number;
    long: number;
    a: readonly [number, number];
    b: readonly [number, number];
    aim: number;
  }[] = [];
  let time = 0;
  for (let i = 0; i + 1 < stops.length; i++) {
    const [a, b] = [stops[i]!, stops[i + 1]!];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) / speed;
    legs.push({ from: time, long, a, b, aim: Math.atan2(b[1] - a[1], b[0] - a[0]) });
    time += long + TURN_TIME;
  }
  const period = time;
  return {
    kind: 'boat',
    range,
    half,
    period,
    way,
    closed,
    pose: (now) => {
      const t = (((now + delay) % period) + period) % period;
      const i = legs.findLastIndex((leg) => leg.from <= t);
      const leg = legs[i]!;
      const s = Math.min(1, (t - leg.from) / leg.long);
      const next = legs[(i + 1) % legs.length]!;
      const turn = Math.max(0, t - leg.from - leg.long) / TURN_TIME;
      return {
        x: leg.a[0] + (leg.b[0] - leg.a[0]) * s,
        y: leg.a[1] + (leg.b[1] - leg.a[1]) * s,
        aim: wrap(leg.aim + wrap(next.aim - leg.aim) * turn),
      };
    },
  };
}

function parseFog(text: string): Fog {
  const [place, ...rest] = text.split(' ') as [string, ...string[]];
  const value = (key: string, normal: number) =>
    Number(rest.find((part) => part.startsWith(key))?.slice(1) ?? normal);
  const [a, b = a] = points(place) as [readonly [number, number], (readonly [number, number])?];
  const period = value('p', 14);
  const delay = value('d', 0);
  return {
    range: value('r', 1.9),
    period,
    at: (time) => {
      const s = 0.5 - 0.5 * Math.cos(((time + delay) / period) * 2 * Math.PI);
      return { x: a[0] + (b![0] - a[0]) * s, y: a[1] + (b![1] - a[1]) * s };
    },
  };
}

export function parseLevel(spec: LevelSpec): Level {
  const w = spec.map[0]!.length;
  const h = spec.map.length;
  const guards = spec.guards.map(parseGuard);
  const grid = [...spec.map.join('')];
  // A lamp in the water stands on a base of its own.
  for (const guard of guards) {
    const at = guard.pose(0);
    const i = Math.floor(at.y) * w + Math.floor(at.x);
    if (guard.kind === 'lamp' && !blocksBoat(grid[i]!, false)) grid[i] = 'L';
  }
  const tiles = grid.join('');
  const all = (letter: string) =>
    [...tiles].flatMap((tile, i) =>
      tile === letter ? [{ x: (i % w) + 0.5, y: Math.floor(i / w) + 0.5 }] : [],
    );
  return {
    w,
    h,
    tiles,
    start: all('S')[0]!,
    goal: all('G')[0]!,
    crates: all('c'),
    bells: all('b'),
    winch: all('w')[0] ?? null,
    guards,
    fogs: (spec.fog ?? []).map(parseFog),
    decoys: spec.decoys ?? 0,
  };
}

export const tileAt = (level: Level, x: number, y: number): string => {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  return i < 0 || j < 0 || i >= level.w || j >= level.h ? '#' : level.tiles[j * level.w + i]!;
};

/** `#` rock, `H` house, `=` low pier, `L` base of a lamp, `|` chain. The last three let light through. */
export const blocksBoat = (tile: string, open: boolean) =>
  tile === '#' || tile === 'H' || tile === '=' || tile === 'L' || (tile === '|' && !open);
export const blocksLight = (tile: string) => tile === '#' || tile === 'H';

/** Whether a boat of radius `r` fits at this place. */
export function fits(level: Level, x: number, y: number, open: boolean, r = BOAT): boolean {
  if (x < r || y < r || x > level.w - r || y > level.h - r) return false;
  for (let j = Math.floor(y - r); j <= Math.floor(y + r); j++)
    for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) {
      if (!blocksBoat(tileAt(level, i, j), open)) continue;
      const dx = x - Math.min(i + 1, Math.max(i, x));
      const dy = y - Math.min(j + 1, Math.max(j, y));
      if (dx * dx + dy * dy < r * r) return false;
    }
  return true;
}

/** How far light gets in this direction, exact at the edges of the tiles. */
export function lightReach(
  level: Level,
  x: number,
  y: number,
  angle: number,
  range: number,
): number {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let i = Math.floor(x);
  let j = Math.floor(y);
  // A tower shines over the rock or roof it stands on.
  let high = blocksLight(tileAt(level, x, y));
  const si = dx > 0 ? 1 : -1;
  const sj = dy > 0 ? 1 : -1;
  const ti = dx === 0 ? Infinity : Math.abs(1 / dx);
  const tj = dy === 0 ? Infinity : Math.abs(1 / dy);
  let nextI = dx === 0 ? Infinity : (dx > 0 ? i + 1 - x : x - i) * ti;
  let nextJ = dy === 0 ? Infinity : (dy > 0 ? j + 1 - y : y - j) * tj;
  for (;;) {
    let at: number;
    if (nextI < nextJ) {
      at = nextI;
      i += si;
      nextI += ti;
    } else {
      at = nextJ;
      j += sj;
      nextJ += tj;
    }
    if (at >= range) return range;
    if (i < 0 || j < 0 || i >= level.w || j >= level.h) return at;
    const wall = blocksLight(level.tiles[j * level.w + i]!);
    if (wall && !high) return at;
    if (!wall) high = false;
  }
}

/** Whether light from this pose falls on a point. */
export function lights(
  level: Level,
  guard: Pick<Guard, 'range' | 'half'>,
  pose: Pose,
  x: number,
  y: number,
): boolean {
  const d = Math.hypot(x - pose.x, y - pose.y);
  if (d > guard.range) return false;
  if (d < 0.35) return true;
  const angle = Math.atan2(y - pose.y, x - pose.x);
  if (Math.abs(wrap(angle - pose.aim)) > guard.half) return false;
  return lightReach(level, pose.x, pose.y, angle, d) >= d - 1e-6;
}

/** Under the net at the start nobody sees the boat, so there is always time to look around. */
export const isSheltered = (level: Level, x: number, y: number) =>
  Math.hypot(level.start.x - x, level.start.y - y) < 0.6;

export function isHidden(level: Level, x: number, y: number, time: number): boolean {
  if (isSheltered(level, x, y)) return true;
  if (tileAt(level, x, y) === '~') return true;
  return level.fogs.some((fog) => {
    const at = fog.at(time);
    return Math.hypot(at.x - x, at.y - y) < fog.range - 0.25;
  });
}

/** Everything that changes. Plain data, so it can be saved as it is. */
export interface World {
  time: number;
  /** When the boat first moved. Watching the guards before that costs nothing. */
  began: number | null;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Where the bow points. */
  bow: number;
  guards: { aim: number; notice: number }[];
  /** Bits of the crates on board. */
  crates: number;
  seen: boolean;
  open: boolean;
  /** Something that draws all looks, `from` lies ahead while a decoy still burns down its fuse. */
  call: { x: number; y: number; from: number; until: number; bell: number } | null;
  decoys: number;
  state: 'play' | 'won' | 'caught';
}

export interface Steer {
  x: number;
  y: number;
  /** Drop a decoy in this step. */
  decoy?: boolean;
}

export type GameEvent =
  | 'crate'
  | 'bell'
  | 'winch'
  | 'decoy'
  | 'spotted'
  | 'lost'
  | 'caught'
  | 'won';

export function newWorld(level: Level): World {
  return {
    time: 0,
    began: null,
    x: level.start.x,
    y: level.start.y,
    vx: 0,
    vy: 0,
    bow: Math.atan2(level.goal.y - level.start.y, level.goal.x - level.start.x),
    guards: level.guards.map((guard) => ({ aim: guard.pose(0).aim, notice: 0 })),
    crates: 0,
    seen: false,
    open: false,
    call: null,
    decoys: level.decoys,
    state: 'play',
  };
}

export const flowAt = (level: Level, x: number, y: number) => {
  const flow = FLOWS[tileAt(level, x, y)];
  return flow ? { x: flow[0] * FLOW, y: flow[1] * FLOW } : { x: 0, y: 0 };
};

export const isCalling = (world: Pick<World, 'call' | 'time'>) =>
  world.call !== null && world.time >= world.call.from && world.time < world.call.until;

/** Real pose of a guard: his round, but his own aim. */
export function poseOf(level: Level, world: World, i: number): Pose {
  const pose = level.guards[i]!.pose(world.time);
  return { x: pose.x, y: pose.y, aim: world.guards[i]!.aim };
}

/** Strongest look at the boat, 0 to 1. At 1 the boat is caught. */
export const dangerOf = (world: World) =>
  world.guards.reduce((most, guard) => Math.max(most, guard.notice), 0);

export function step(
  level: Level,
  world: World,
  steer: Steer,
  dt: number,
  emit?: (event: GameEvent) => void,
): void {
  if (world.state !== 'play') return;
  if (world.began === null && (steer.x || steer.y)) world.began = world.time;
  world.time += dt;
  sail(level, world, steer, dt);

  level.crates.forEach((crate, i) => {
    if (world.crates & (1 << i) || Math.hypot(crate.x - world.x, crate.y - world.y) > CRATE_REACH)
      return;
    world.crates |= 1 << i;
    emit?.('crate');
  });
  if (
    level.winch &&
    !world.open &&
    Math.hypot(level.winch.x - world.x, level.winch.y - world.y) < WINCH_REACH
  ) {
    world.open = true;
    emit?.('winch');
  }
  level.bells.forEach((bell, i) => {
    const near = Math.hypot(bell.x - world.x, bell.y - world.y) < BELL_REACH;
    if (!near || (world.call?.bell === i && world.time < world.call.until + 0.5)) return;
    world.call = { x: bell.x, y: bell.y, from: world.time, until: world.time + BELL_TIME, bell: i };
    emit?.('bell');
  });
  if (steer.decoy && world.decoys > 0 && !(world.call && world.time < world.call.until)) {
    world.decoys--;
    const from = world.time + DECOY_FUSE;
    world.call = { x: world.x, y: world.y, from, until: from + DECOY_TIME, bell: -1 };
    emit?.('decoy');
  }

  watch(level, world, dt, emit);
  if (world.state !== 'play') return;
  if (Math.hypot(level.goal.x - world.x, level.goal.y - world.y) < GOAL_REACH) {
    world.state = 'won';
    emit?.('won');
  }
}

function sail(level: Level, world: World, steer: Steer, dt: number) {
  const force = Math.hypot(steer.x, steer.y);
  const scale = force > 1 ? 1 / force : 1;
  const top = SPEED * (tileAt(level, world.x, world.y) === '~' ? REED_SPEED : 1);
  const ease = Math.min(1, AGILITY * dt);
  world.vx += (steer.x * scale * top - world.vx) * ease;
  world.vy += (steer.y * scale * top - world.vy) * ease;
  if (force > 0.15) {
    const wanted = Math.atan2(steer.y, steer.x);
    world.bow = wrap(world.bow + wrap(wanted - world.bow) * Math.min(1, dt * 9));
  }
  const flow = flowAt(level, world.x, world.y);
  const x = world.x + (world.vx + flow.x) * dt;
  const y = world.y + (world.vy + flow.y) * dt;
  // Slides along rocks and round their corners instead of sticking.
  if (fits(level, x, y, world.open)) [world.x, world.y] = [x, y];
  else if (fits(level, x, world.y, world.open)) {
    world.x = x;
    world.vy *= 0.6;
    round(level, world, 0, dt, steer);
  } else if (fits(level, world.x, y, world.open)) {
    world.y = y;
    world.vx *= 0.6;
    round(level, world, 1, dt, steer);
  } else {
    world.vx *= 0.5;
    world.vy *= 0.5;
    round(level, world, Math.abs(steer.x) > Math.abs(steer.y) ? 1 : 0, dt, steer);
  }
}

/** Nudges the boat round a corner that it only touches with one side. */
function round(level: Level, world: World, axis: 0 | 1, dt: number, steer: Steer) {
  const push = axis === 0 ? steer.y : steer.x;
  if (Math.abs(push) < 0.3) return;
  const ahead = Math.sign(push) * 0.12;
  const free = (side: number) =>
    axis === 0
      ? fits(level, world.x + side * 0.2, world.y + ahead, world.open)
      : fits(level, world.x + ahead, world.y + side * 0.2, world.open);
  const side = (free(1) ? 1 : 0) - (free(-1) ? 1 : 0);
  if (side === 0) return;
  const x = world.x + (axis === 0 ? side * dt * 1.1 : 0);
  const y = world.y + (axis === 1 ? side * dt * 1.1 : 0);
  if (fits(level, x, y, world.open)) [world.x, world.y] = [x, y];
}

function watch(level: Level, world: World, dt: number, emit?: (event: GameEvent) => void) {
  const before = dangerOf(world);
  const hidden = isHidden(level, world.x, world.y, world.time);
  const sheltered = isSheltered(level, world.x, world.y);
  const calling = isCalling(world);
  level.guards.forEach((guard, i) => {
    const own = world.guards[i]!;
    const plan = guard.pose(world.time);
    const pose = { ...plan, aim: own.aim };
    const d = Math.hypot(world.x - plan.x, world.y - plan.y);
    const sees =
      !sheltered && (!hidden || d < HIDE_REACH) && lights(level, guard, pose, world.x, world.y);
    if (sees) {
      own.notice = Math.min(1, own.notice + dt / (0.75 + 0.95 * Math.min(1, d / guard.range)));
      const to = Math.atan2(world.y - plan.y, world.x - plan.x);
      own.aim = turn(own.aim, to, FOLLOW * dt);
    } else {
      own.notice = Math.max(0, own.notice - CALM_DOWN * dt);
      const call = world.call;
      const hears = calling && Math.hypot(call!.x - plan.x, call!.y - plan.y) < CALL_REACH;
      const goal = hears ? Math.atan2(call!.y - plan.y, call!.x - plan.x) : plan.aim;
      // On his round he follows it exactly, coming back to it takes a moment.
      own.aim = turn(own.aim, goal, TURN * dt);
    }
  });
  const now = dangerOf(world);
  if (now >= SEEN && before < SEEN) emit?.('spotted');
  if (now >= SEEN) world.seen = true;
  if (now < SEEN && before >= SEEN) emit?.('lost');
  if (now >= 1) {
    world.state = 'caught';
    emit?.('caught');
  }
}

export function turn(from: number, to: number, most: number): number {
  const way = wrap(to - from);
  return Math.abs(way) <= most ? to : wrap(from + Math.sign(way) * most);
}

export const wayTime = (world: World) => world.time - (world.began ?? world.time);

export interface Medals {
  time: boolean;
  unseen: boolean;
  cargo: boolean;
}

export const medalsOf = (level: Level, world: World, limit: number): Medals => ({
  time: wayTime(world) <= limit,
  unseen: !world.seen,
  cargo: world.crates === (1 << level.crates.length) - 1,
});

/** The same level seen in a mirror, for the trips of the day. */
export function mirrored(level: Level): Level {
  const { w, h } = level;
  const flip = <P extends { x: number; y: number }>(at: P): P => ({ ...at, x: w - at.x });
  const swap: Record<string, string> = { '<': '>', '>': '<' };
  return {
    ...level,
    tiles: Array.from({ length: h }, (_, j) =>
      [...level.tiles.slice(j * w, j * w + w)]
        .reverse()
        .map((tile) => swap[tile] ?? tile)
        .join(''),
    ).join(''),
    start: flip(level.start),
    goal: flip(level.goal),
    crates: level.crates.map(flip),
    bells: level.bells.map(flip),
    winch: level.winch && flip(level.winch),
    guards: level.guards.map((guard) => ({
      ...guard,
      way: guard.way.map(([x, y]) => [w - x, y] as const),
      pose: (time) => {
        const pose = guard.pose(time);
        return { x: w - pose.x, y: pose.y, aim: wrap(Math.PI - pose.aim) };
      },
    })),
    fogs: level.fogs.map((fog) => ({ ...fog, at: (time) => flip(fog.at(time)) })),
  };
}
