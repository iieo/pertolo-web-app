import {
  isCalling,
  isHidden,
  isSheltered,
  type Level,
  lights,
  newWorld,
  poseOf,
  step,
  type Steer,
  tileAt,
  blocksBoat,
  HIDE_REACH,
  type World,
} from './engine';

/**
 * Proves levels, only for tests and tools. A way is a text with one letter for every fifth of a
 * second: 0 rests, 1 to 8 are directions from right on clockwise, D rests and drops a decoy.
 * The search runs the real engine, so replaying a way always gives the same result.
 */
export const BEAT = 12;
const DT = 1 / 60;
const D = Math.SQRT1_2;
const MOVES: Record<string, Steer> = {
  0: { x: 0, y: 0 },
  1: { x: 1, y: 0 },
  2: { x: D, y: D },
  3: { x: 0, y: 1 },
  4: { x: -D, y: D },
  5: { x: -1, y: 0 },
  6: { x: -D, y: -D },
  7: { x: 0, y: -1 },
  8: { x: D, y: -D },
  D: { x: 0, y: 0, decoy: true },
};

const beat = (level: Level, world: World, move: string) => {
  const steer = MOVES[move]!;
  for (let i = 0; i < BEAT && world.state === 'play'; i++)
    step(level, world, i === 0 ? steer : { x: steer.x, y: steer.y }, DT);
};

export function replayWay(level: Level, way: string): World {
  const world = newWorld(level);
  for (const move of way) beat(level, world, move);
  return world;
}

/** Whether a slightly late or clumsy hand would be seen here too. */
export function isTight(level: Level, world: World, slack: number): boolean {
  const { x, y, time } = world;
  if (isSheltered(level, x, y)) return false;
  const calling = isCalling(world);
  return level.guards.some((guard, i) => {
    const wide = { range: guard.range + slack * 0.6, half: guard.half + slack * 0.25 };
    return [-slack, 0, slack].some((late) => {
      const free = !calling && world.guards[i]!.notice === 0;
      const pose = free ? guard.pose(Math.max(0, time + late)) : poseOf(level, world, i);
      if (Math.hypot(pose.x - x, pose.y - y) > wide.range) return false;
      if (
        Math.hypot(pose.x - x, pose.y - y) > HIDE_REACH + 0.1 &&
        isHidden(level, x, y, time + late)
      )
        return false;
      return lights(level, wide, pose, x, y);
    });
  });
}

/** Steps to the goal from every tile, for the order of the search. */
function distances(level: Level, targets: { x: number; y: number }[], open: boolean): Float32Array {
  const far = new Float32Array(level.w * level.h).fill(Infinity);
  const queue = targets.map((at) => Math.floor(at.y) * level.w + Math.floor(at.x));
  queue.forEach((i) => (far[i] = 0));
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head]!;
    const [x, y] = [i % level.w, Math.floor(i / level.w)];
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ] as const) {
      const [nx, ny] = [x + dx, y + dy];
      if (blocksBoat(tileAt(level, nx, ny), open)) continue;
      const n = ny * level.w + nx;
      if (far[n]! <= far[i]! + 1) continue;
      far[n] = far[i]! + 1;
      queue.push(n);
    }
  }
  return far;
}

export interface Search {
  /** All crates have to be on board. */
  cargo?: boolean;
  /** Seconds a hand may be early or late. */
  slack?: number;
  /** Longest way in seconds. */
  most?: number;
  /** Tile for the decoy. Without it every place is tried, which can hide the good ones. */
  drop?: { x: number; y: number };
  /** States kept per beat. */
  width?: number;
}

interface Node {
  world: World;
  way: Link | null;
  score: number;
}
interface Link {
  move: string;
  before: Link | null;
}

const copy = (world: World): World => ({
  ...world,
  guards: world.guards.map((guard) => ({ ...guard })),
  call: world.call && { ...world.call },
});

/** Fastest unseen way, or null. */
export function solve(
  level: Level,
  { cargo = false, slack = 0.2, most = 60, width = 2500, drop }: Search = {},
): string | null {
  const all = (1 << level.crates.length) - 1;
  const toGoal = [false, true].map((open) => distances(level, [level.goal], open));
  const toCrate = level.crates.map((crate) => distances(level, [crate], true));
  const toWinch = level.winch && distances(level, [level.winch], false);
  const score = (world: World) => {
    const at = Math.floor(world.y) * level.w + Math.floor(world.x);
    let way = toGoal[world.open ? 1 : 0]![at]!;
    if (way === Infinity) way = 40 + (toWinch ? toWinch[at]! : 0);
    if (cargo)
      level.crates.forEach((_, i) => {
        if (!(world.crates & (1 << i))) way += 12 + toCrate[i]![at]!;
      });
    // Keeps the few states behind a fresh decoy alive among the many that still wait.
    if (drop && world.decoys < level.decoys) way -= 12;
    return way;
  };
  let layer: Node[] = [{ world: newWorld(level), way: null, score: 0 }];
  // A place reached again later is only of use while waiting, so old visits fade out.
  const visits = new Map<string, number>();
  for (let n = 0; n < (most * 60) / BEAT && layer.length > 0; n++) {
    const next = new Map<string, Node>();
    for (const node of layer) {
      for (const move of node.world.decoys > 0 ? '012345678D' : '012345678') {
        if (move === 'D' && node.world.call && node.world.time < node.world.call.until) continue;
        if (
          move === 'D' &&
          drop &&
          (Math.floor(node.world.x) !== drop.x || Math.floor(node.world.y) !== drop.y)
        )
          continue;
        const world = copy(node.world);
        const steer = MOVES[move]!;
        let bad = false;
        for (let i = 0; i < BEAT && world.state === 'play' && !bad; i++) {
          step(level, world, i === 0 ? steer : { x: steer.x, y: steer.y }, DT);
          if (world.guards.some((guard) => guard.notice > 0)) bad = true;
          else if (i % 4 === 3 && slack > 0 && isTight(level, world, slack)) bad = true;
        }
        if (bad || world.state === 'caught') continue;
        const way = { move, before: node.way };
        if (world.state === 'won') {
          if (cargo && world.crates !== all) continue;
          let text = '';
          for (let link: Link | null = way; link; link = link.before) text = link.move + text;
          return text;
        }
        const call = world.call && world.time < world.call.until ? world.call : null;
        const key = [
          Math.floor(world.x * 2.2),
          Math.floor(world.y * 2.2),
          // Without the speed a resting boat would keep the place from one that is just starting.
          Math.round(world.vx / 1.3),
          Math.round(world.vy / 1.3),
          cargo ? world.crates : 0,
          world.open ? 1 : 0,
          world.decoys,
          call ? `${Math.floor(call.x)},${Math.floor(call.y)},${Math.floor(call.until / 1.5)}` : '',
        ].join();
        if (next.has(key)) continue;
        const seen = visits.get(key) ?? 0;
        if (seen > 45) continue;
        visits.set(key, seen + 1);
        next.set(key, { world, way, score: score(world) });
      }
    }
    layer = [...next.values()];
    if (layer.length > width) layer = layer.sort((a, b) => a.score - b.score).slice(0, width);
  }
  return null;
}

export const secondsOf = (level: Level, way: string) => replayWay(level, way).time;

/** Seconds of the way when nobody watched, to see what the guards change. */
export const freeTime = (level: Level) => {
  const alone = { ...level, guards: [] };
  return secondsOf(alone, solve(alone, { slack: 0, width: 1500 })!);
};
