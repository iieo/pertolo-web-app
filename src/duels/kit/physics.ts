/**
 * Small deterministic 2D physics for circles, seen from above: balls, stones, pins. Fixed time
 * step, no randomness, only + - * / and sqrt, so every device gets the same result as long as the
 * input is the same. Give directions as vectors: Math.sin and Math.cos may differ in the last digit
 * between browsers.
 */

export interface Body {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  mass: number;
  /** Free for the game, for example the turn of a curling stone. Physics never reads it. */
  spin?: number;
  /** Removed from play, for example potted. Ignored by everything. */
  out?: boolean;
}

export interface Segment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  /** Overrides `wallBounce` of the world. */
  bounce?: number;
  id?: number;
}

/** Fixed round obstacle. */
export interface Post {
  x: number;
  y: number;
  r: number;
  bounce?: number;
  id?: number;
}

export interface World {
  bodies: Body[];
  segments: readonly Segment[];
  posts?: readonly Post[];
  /** Constant braking in units per second², like a rolling ball. */
  friction: number;
  /** Braking that grows with speed, share per second. Default 0. */
  drag?: number;
  /** 1 bounces without loss, 0 not at all. */
  bounce: number;
  wallBounce: number;
  /** Below this speed a body stands still. Default 0.5. */
  stopSpeed?: number;
  /** Extra acceleration, for example a slope, current or curl. Must be a pure function. */
  force?: (body: Body, time: number) => readonly [number, number];
}

export type PhysicsEvent =
  | { type: 'bodies'; a: Body; b: Body; speed: number; time: number }
  | { type: 'wall'; body: Body; id: number | undefined; speed: number; time: number }
  | { type: 'post'; body: Body; id: number | undefined; speed: number; time: number };

export const PHYSICS_STEP = 1 / 120;

export function speedOf(body: Body): number {
  return Math.sqrt(body.vx * body.vx + body.vy * body.vy);
}

export function isMoving(world: World): boolean {
  return world.bodies.some((body) => !body.out && (body.vx !== 0 || body.vy !== 0));
}

/** Pushes the body out of a contact and reflects its speed. Returns the impact speed or 0. */
function bounceOff(body: Body, nx: number, ny: number, depth: number, bounce: number): number {
  body.x += nx * depth;
  body.y += ny * depth;
  const normal = body.vx * nx + body.vy * ny;
  if (normal >= 0) return 0;
  body.vx -= (1 + bounce) * normal * nx;
  body.vy -= (1 + bounce) * normal * ny;
  return -normal;
}

function hitFixed(world: World, body: Body, time: number, emit: (event: PhysicsEvent) => void) {
  for (const segment of world.segments) {
    const dx = segment.bx - segment.ax;
    const dy = segment.by - segment.ay;
    const length2 = dx * dx + dy * dy;
    const raw =
      length2 === 0 ? 0 : ((body.x - segment.ax) * dx + (body.y - segment.ay) * dy) / length2;
    const t = Math.max(0, Math.min(1, raw));
    const px = body.x - (segment.ax + t * dx);
    const py = body.y - (segment.ay + t * dy);
    const distance2 = px * px + py * py;
    if (distance2 >= body.r * body.r || distance2 === 0) continue;
    const distance = Math.sqrt(distance2);
    const speed = bounceOff(
      body,
      px / distance,
      py / distance,
      body.r - distance,
      segment.bounce ?? world.wallBounce,
    );
    if (speed > 0) emit({ type: 'wall', body, id: segment.id, speed, time });
  }
  for (const post of world.posts ?? []) {
    const px = body.x - post.x;
    const py = body.y - post.y;
    const reach = body.r + post.r;
    const distance2 = px * px + py * py;
    if (distance2 >= reach * reach || distance2 === 0) continue;
    const distance = Math.sqrt(distance2);
    const speed = bounceOff(
      body,
      px / distance,
      py / distance,
      reach - distance,
      post.bounce ?? world.wallBounce,
    );
    if (speed > 0) emit({ type: 'post', body, id: post.id, speed, time });
  }
}

function hitBodies(world: World, time: number, emit: (event: PhysicsEvent) => void) {
  const { bodies } = world;
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i]!;
    if (a.out) continue;
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j]!;
      if (b.out) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const reach = a.r + b.r;
      const distance2 = dx * dx + dy * dy;
      if (distance2 >= reach * reach) continue;
      const distance = Math.sqrt(distance2);
      const nx = distance === 0 ? 1 : dx / distance;
      const ny = distance === 0 ? 0 : dy / distance;
      const total = a.mass + b.mass;
      const depth = reach - distance;
      a.x -= nx * depth * (b.mass / total);
      a.y -= ny * depth * (b.mass / total);
      b.x += nx * depth * (a.mass / total);
      b.y += ny * depth * (a.mass / total);
      const approach = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (approach <= 0) continue;
      const impulse = ((1 + world.bounce) * approach) / (1 / a.mass + 1 / b.mass);
      a.vx -= (impulse / a.mass) * nx;
      a.vy -= (impulse / a.mass) * ny;
      b.vx += (impulse / b.mass) * nx;
      b.vy += (impulse / b.mass) * ny;
      emit({ type: 'bodies', a, b, speed: approach, time });
    }
  }
}

/** Moves the world on by one fixed step. Mutates `world.bodies`. */
export function stepWorld(
  world: World,
  time: number,
  emit: (event: PhysicsEvent) => void = () => {},
  dt = PHYSICS_STEP,
): void {
  // Fast bodies are moved in smaller parts, so they never jump over a wall or another body.
  let parts = 1;
  for (const body of world.bodies) {
    if (body.out) continue;
    parts = Math.max(parts, Math.ceil((speedOf(body) * dt) / (body.r * 0.4)));
  }
  parts = Math.min(parts, 64);
  const h = dt / parts;

  for (const body of world.bodies) {
    if (body.out) continue;
    const speed = speedOf(body);
    if (speed === 0) continue;
    if (world.force) {
      const [fx, fy] = world.force(body, time);
      body.vx += fx * dt;
      body.vy += fy * dt;
    }
    const now = speedOf(body);
    const slower = Math.max(0, now - (world.friction + now * (world.drag ?? 0)) * dt);
    const factor = slower <= (world.stopSpeed ?? 0.5) ? 0 : slower / now;
    body.vx *= factor;
    body.vy *= factor;
  }

  for (let part = 0; part < parts; part++) {
    for (const body of world.bodies) {
      if (body.out) continue;
      body.x += body.vx * h;
      body.y += body.vy * h;
    }
    hitBodies(world, time, emit);
    for (const body of world.bodies) if (!body.out) hitFixed(world, body, time, emit);
  }
}

export interface Frame {
  time: number;
  /** x, y and out of every body, in the order of `world.bodies`. */
  bodies: { x: number; y: number; out: boolean }[];
}

/**
 * Runs until everything stands still. Works on a copy and returns the end state. Set `record` in the
 * board to get frames for the replay; the engine leaves it off.
 *
 * `afterStep` may change bodies, for example set `out` for a potted ball. Return true to stop.
 */
export function simulate(
  start: World,
  {
    maxTime = 20,
    record = false,
    onEvent,
    afterStep,
  }: {
    maxTime?: number;
    record?: boolean;
    onEvent?: (event: PhysicsEvent) => void;
    afterStep?: (world: World, time: number) => boolean | void;
  } = {},
): { world: World; time: number; frames: Frame[] } {
  const world: World = { ...start, bodies: start.bodies.map((body) => ({ ...body })) };
  const frames: Frame[] = [];
  const capture = (time: number) => {
    if (!record) return;
    frames.push({
      time,
      bodies: world.bodies.map((body) => ({ x: body.x, y: body.y, out: body.out === true })),
    });
  };

  capture(0);
  const steps = Math.round(maxTime / PHYSICS_STEP);
  let time = 0;
  for (let i = 1; i <= steps && isMoving(world); i++) {
    time = i * PHYSICS_STEP;
    stepWorld(world, time, onEvent);
    const stop = afterStep?.(world, time);
    if (i % 2 === 0) capture(time);
    if (stop) break;
  }
  for (const body of world.bodies) {
    body.vx = 0;
    body.vy = 0;
  }
  capture(time);
  return { world, time, frames };
}

/** Positions at a point in time, blended between two recorded frames. */
export function frameAt(frames: readonly Frame[], time: number): Frame['bodies'] {
  const last = frames[frames.length - 1];
  if (!last) return [];
  if (time >= last.time) return last.bodies;
  let low = 0;
  let high = frames.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (frames[middle]!.time <= time) low = middle;
    else high = middle;
  }
  const a = frames[low]!;
  const b = frames[high]!;
  const share = b.time === a.time ? 0 : Math.max(0, (time - a.time) / (b.time - a.time));
  return a.bodies.map((from, i) => {
    const to = b.bodies[i]!;
    return {
      x: from.x + (to.x - from.x) * share,
      y: from.y + (to.y - from.y) * share,
      out: from.out,
    };
  });
}
