import { type Frame, type Segment, simulate, speedOf, type World } from '../../kit/physics';
import {
  BALL_R,
  CUP_R,
  gateX,
  type Hole,
  inRect,
  LANE_D,
  LANE_W,
  MOUTH,
  type Point,
  type Rect,
} from './course';
import type { Knock } from '../../kit/shot/sound';

const FRICTION = 2.6;
const SAND_BRAKE = 22;
/** Faster balls jump over the cup. */
const CUP_SPEED = 6.8;
const REST = 0.3;

export interface Putt {
  /** Where the ball starts. */
  from: Point;
  /** Seconds the gate has been running on this hole. */
  clock: number;
  dx: number;
  dy: number;
  /** 0 to 1. */
  power: number;
}

export interface PuttResult {
  outcome: 'rest' | 'cup' | 'water';
  ball: Point;
  clock: number;
  time: number;
  frames: Frame[];
  knocks: Knock[];
}

const line = (ax: number, ay: number, bx: number, by: number, bounce?: number): Segment => ({
  ax,
  ay,
  bx,
  by,
  bounce,
});

function around({ x, y, w, d }: Rect): Segment[] {
  const l = x - w / 2;
  const r = x + w / 2;
  const t = y - d / 2;
  const b = y + d / 2;
  return [line(l, t, r, t), line(r, t, r, b), line(r, b, l, b), line(l, b, l, t)];
}

function wallsOf(hole: Hole): Segment[] {
  const walls = around({ x: 0, y: 0, w: LANE_W, d: LANE_D });
  for (const block of hole.blocks ?? []) walls.push(...around(block));
  for (const { a, b } of hole.slants ?? []) walls.push(line(a.x, a.y, b.x, b.y));
  if (hole.pipes) {
    const { y, d, mouths } = hole.pipes;
    const near = y + d / 2;
    const far = y - d / 2;
    walls.push(line(-LANE_W / 2, far, LANE_W / 2, far));
    let x = -LANE_W / 2;
    for (const mouth of [...mouths].sort((a, b) => a.x - b.x)) {
      const left = mouth.x - MOUTH / 2;
      const right = mouth.x + MOUTH / 2;
      walls.push(line(x, near, left, near), line(left, near, left, far));
      walls.push(line(right, near, right, far));
      x = right;
    }
    walls.push(line(x, near, LANE_W / 2, near));
  }
  return walls;
}

/** The whole way of one shot. Used by the engine, the replay and the solver of the tests. */
export function putt(hole: Hole, shot: Putt, record = false): PuttResult {
  const length = Math.sqrt(shot.dx * shot.dx + shot.dy * shot.dy);
  const speed = 1.2 + 14 * shot.power * (0.45 + 0.55 * shot.power);
  const knocks: Knock[] = [];
  const segments = wallsOf(hole);

  const { gate } = hole;
  const gateRect = gate && { x: gateX(gate, shot.clock), y: gate.y, w: gate.w, d: gate.d };
  const gateWalls = gateRect ? around(gateRect) : [];
  segments.push(...gateWalls);

  let outcome: PuttResult['outcome'] = 'rest';
  const world: World = {
    bodies: [
      {
        id: 0,
        x: shot.from.x,
        y: shot.from.y,
        vx: (shot.dx / length) * speed,
        vy: (shot.dy / length) * speed,
        r: BALL_R,
        mass: 1,
      },
    ],
    segments,
    posts: (hole.bumpers ?? []).map(({ x, y, r }) => ({ x, y, r, bounce: 1.05 })),
    friction: FRICTION,
    drag: 0.24,
    bounce: 1,
    wallBounce: 0.72,
    stopSpeed: REST,
    force: (ball) => {
      let ax = 0;
      let ay = 0;
      for (const slope of hole.slopes ?? []) {
        if (!inRect(ball, slope)) continue;
        ax += slope.ax;
        ay += slope.ay;
      }
      if (hole.bowl) {
        const { x, y, r, pull } = hole.bowl;
        const dx = x - ball.x;
        const dy = y - ball.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < r && distance > 0.01) {
          ax += (dx / distance) * pull;
          ay += (dy / distance) * pull;
        }
      }
      if (hole.sand?.some((sand) => inRect(ball, sand))) {
        const v = speedOf(ball);
        const brake = Math.min(SAND_BRAKE, v * 60);
        ax -= (ball.vx / v) * brake;
        ay -= (ball.vy / v) * brake;
      }
      return [ax, ay];
    },
  };

  const end = simulate(world, {
    maxTime: 16,
    record,
    onEvent: (event) => {
      if (event.speed < 0.6) return;
      const strength = Math.min(1, event.speed / 13);
      knocks.push({ time: event.time, kind: event.type === 'post' ? 'ball' : 'wall', strength });
    },
    afterStep: ({ bodies }, time) => {
      const ball = bodies[0]!;
      if (gate && gateRect) {
        gateRect.x = gateX(gate, shot.clock + time);
        around(gateRect).forEach((next, i) => Object.assign(gateWalls[i]!, next));
      }
      if (hole.pipes) {
        const { y, d, mouths } = hole.pipes;
        const mouth = mouths.find((m) => Math.abs(ball.x - m.x) < MOUTH / 2);
        if (mouth && ball.y < y + d / 2 - 0.1 && ball.y > y - d / 2) {
          const v = Math.max(3.2, speedOf(ball) * 0.92);
          ball.x = mouth.exit;
          ball.y = y - d / 2 - BALL_R - 0.02;
          ball.vx = 0;
          ball.vy = -v;
          knocks.push({ time, kind: 'cup', strength: 0.35 });
        }
      }
      if (hole.water?.some((water) => inRect(ball, water))) {
        outcome = 'water';
        knocks.push({ time, kind: 'splash', strength: 0.9 });
        return true;
      }
      const cx = ball.x - hole.cup.x;
      const cy = ball.y - hole.cup.y;
      if (cx * cx + cy * cy < CUP_R * CUP_R * 0.8) {
        if (speedOf(ball) < CUP_SPEED) {
          outcome = 'cup';
          ball.x = hole.cup.x;
          ball.y = hole.cup.y;
          knocks.push({ time, kind: 'cup', strength: 0.9 });
          return true;
        }
        ball.vx *= 0.97;
        ball.vy *= 0.97;
      }
      if (ball.vx === 0 && ball.vy === 0) {
        // Too steep to lie here: it starts to roll down again
        const slope = hole.slopes?.find((s) => inRect(ball, s));
        const pull = slope ? Math.sqrt(slope.ax * slope.ax + slope.ay * slope.ay) : 0;
        if (slope && pull > FRICTION + 0.5) {
          ball.vx = (slope.ax / pull) * REST * 1.5;
          ball.vy = (slope.ay / pull) * REST * 1.5;
        }
      }
      return false;
    },
  });
  const ball = end.world.bodies[0]!;
  return {
    outcome,
    ball: { x: ball.x, y: ball.y },
    clock: shot.clock + end.time,
    time: end.time,
    frames: end.frames,
    knocks,
  };
}
