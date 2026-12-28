import { type Body, type Frame, simulate, speedOf, type World } from '../../kit/physics';
import type { Knock } from '../../kit/shot/sound';
import { BALL_R, type Balls, CUSHIONS, HALF_D, HALF_W, POCKETS, type Point } from './table';

export interface Strike {
  balls: Balls;
  dx: number;
  dy: number;
  /** 0 to 1. */
  power: number;
}

export interface Pot {
  ball: number;
  pocket: number;
  time: number;
}

export interface StrikeResult {
  /** First ball the white one touched. */
  first: number | null;
  /** In the order they fell. */
  pots: Pot[];
  balls: (Point | null)[];
  time: number;
  frames: Frame[];
  knocks: Knock[];
}

/** How fast the turning of a ball and its way over the cloth become one, per second. */
const GRIP = 2.4;

export const speedFor = (power: number) => 2 + 54 * power * (0.24 + 0.76 * power);

/** One whole shot. The engine and the replay both use it. */
export function strike({ balls, dx, dy, power }: Strike, record = false): StrikeResult {
  const length = Math.sqrt(dx * dx + dy * dy);
  const speed = speedFor(power);
  const bodies: Body[] = balls.map((ball, id) => ({
    id,
    x: ball?.x ?? 0,
    y: ball?.y ?? 0,
    vx: id === 0 ? (dx / length) * speed : 0,
    vy: id === 0 ? (dy / length) * speed : 0,
    r: BALL_R,
    mass: 1,
    out: ball === null,
  }));
  // Speed the ball would have from its turning alone. After a full hit the white ball stands still
  // for a moment and then rolls on, because it is still turning.
  const turning = bodies.map((body) => ({ x: body.vx, y: body.vy }));

  const pots: Pot[] = [];
  const knocks: Knock[] = [];
  let first: number | null = null;

  const world: World = {
    bodies,
    segments: CUSHIONS,
    friction: 1.7,
    drag: 0.27,
    bounce: 0.96,
    wallBounce: 0.8,
    stopSpeed: 0.12,
  };
  const end = simulate(world, {
    maxTime: 25,
    record,
    onEvent: (event) => {
      if (event.type === 'bodies') {
        if (first === null && (event.a.id === 0 || event.b.id === 0)) {
          first = event.a.id === 0 ? event.b.id : event.a.id;
        }
        if (event.speed > 0.8)
          knocks.push({ time: event.time, kind: 'ball', strength: event.speed / 26 });
      } else if (event.speed > 2) {
        knocks.push({ time: event.time, kind: 'wall', strength: event.speed / 34 });
      }
    },
    afterStep: ({ bodies: now }, time) => {
      const share = GRIP / 120;
      for (const body of now) {
        if (body.out) continue;
        const turn = turning[body.id]!;
        const gapX = turn.x - body.vx;
        const gapY = turn.y - body.vy;
        if (gapX !== 0 || gapY !== 0) {
          body.vx += gapX * share;
          body.vy += gapY * share;
          turn.x -= gapX * share * 2.5;
          turn.y -= gapY * share * 2.5;
          if (speedOf(body) < 0.12) {
            body.vx = body.vy = turn.x = turn.y = 0;
          }
        }
        const beyond = Math.abs(body.x) > HALF_W + 0.4 || Math.abs(body.y) > HALF_D + 0.4;
        const near = POCKETS.map((p) => (p.x - body.x) ** 2 + (p.y - body.y) ** 2);
        let pocket = 0;
        for (let i = 1; i < near.length; i++) if (near[i]! < near[pocket]!) pocket = i;
        const { r } = POCKETS[pocket]!;
        if (!beyond && near[pocket]! > r * r) continue;
        body.out = true;
        pots.push({ ball: body.id, pocket, time });
        knocks.push({ time, kind: 'cup', strength: 0.8 });
      }
    },
  });
  return {
    first,
    pots,
    balls: end.world.bodies.map((body) => (body.out ? null : { x: body.x, y: body.y })),
    time: end.time,
    frames: end.frames,
    knocks,
  };
}

/** What the white ball meets first on a straight line: for the aiming line. */
export function lookAhead(balls: Balls, dx: number, dy: number) {
  const from = balls[0];
  if (!from) return null;
  let distance = Infinity;
  let ball: number | null = null;
  balls.forEach((other, n) => {
    if (n === 0 || !other) return;
    const x = other.x - from.x;
    const y = other.y - from.y;
    const along = x * dx + y * dy;
    if (along <= 0) return;
    const side2 = x * x + y * y - along * along;
    const reach2 = 4 * BALL_R * BALL_R;
    if (side2 >= reach2) return;
    const hit = along - Math.sqrt(reach2 - side2);
    if (hit < distance) {
      distance = hit;
      ball = n;
    }
  });
  const wall = Math.min(
    dx === 0 ? Infinity : ((dx > 0 ? 1 : -1) * (HALF_W - BALL_R) - from.x) / dx,
    dy === 0 ? Infinity : ((dy > 0 ? 1 : -1) * (HALF_D - BALL_R) - from.y) / dy,
  );
  if (wall < distance) {
    distance = Math.max(0, wall);
    ball = null;
  }
  const at = { x: from.x + dx * distance, y: from.y + dy * distance };
  const target = ball === null ? null : balls[ball]!;
  return {
    at,
    distance,
    ball: ball as number | null,
    /** Where the ball that is hit starts to roll. */
    push: target && {
      x: (target.x - at.x) / (2 * BALL_R),
      y: (target.y - at.y) / (2 * BALL_R),
    },
  };
}
