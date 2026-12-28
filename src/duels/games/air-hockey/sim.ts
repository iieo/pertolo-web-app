/**
 * Puck and two paddles, seen from above. y runs along the table, seat 0 stands at the end with the
 * large y. Fixed small steps, everything is held inside by position and not by bouncing off walls,
 * so nothing can jump over an edge, however fast it is.
 */

import { otherSeat, type Seat } from '../../types';

export const HALF_W = 3.1;
export const HALF_D = 5.4;
export const CORNER = 1.1;
export const GOAL = 1.25;
export const PUCK_R = 0.36;
export const PADDLE_R = 0.6;
export const STEP = 1 / 240;
export const MAX_PUCK = 24;
const MAX_PADDLE = 34;
const SLIDE = 0.22;
const WALL_BOUNCE = 0.86;
const PADDLE_BOUNCE = 0.82;

interface Vec {
  x: number;
  y: number;
}
export interface Mover extends Vec {
  vx: number;
  vy: number;
}
export interface Paddle extends Mover {
  /** Where the finger wants it. */
  to: Vec;
}
export interface Rink {
  puck: Mover;
  paddles: [Paddle, Paddle];
}
export type RinkEvent = { type: 'wall' | 'paddle'; strength: number } | { type: 'goal'; by: Seat };

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Side of the table along y: 1 for seat 0, -1 for seat 1. */
export const sideOf = (seat: Seat) => (seat === 0 ? 1 : -1);

export function newRink(serve: Seat): Rink {
  const paddle = (seat: Seat): Paddle => {
    const y = sideOf(seat) * (HALF_D - 1.3);
    return { x: 0, y, vx: 0, vy: 0, to: { x: 0, y } };
  };
  return { puck: puckFor(serve), paddles: [paddle(0), paddle(1)] };
}

/** The puck lies in front of the person who serves. */
export const puckFor = (serve: Seat): Mover => ({ x: 0, y: sideOf(serve) * 1.5, vx: 0, vy: 0 });

/** Nearest place inside the table with its round corners. `n` points inwards when it had to move. */
function inside(at: Vec, r: number): { x: number; y: number; n: Vec | null } {
  const cx = HALF_W - CORNER;
  const cy = HALF_D - CORNER;
  const sx = at.x < 0 ? -1 : 1;
  const sy = at.y < 0 ? -1 : 1;
  const dx = Math.abs(at.x) - cx;
  const dy = Math.abs(at.y) - cy;
  if (dx > 0 && dy > 0) {
    const distance = Math.sqrt(dx * dx + dy * dy);
    const reach = CORNER - r;
    if (distance <= reach) return { ...at, n: null };
    const n = { x: (-sx * dx) / distance, y: (-sy * dy) / distance };
    return { x: sx * cx - n.x * reach, y: sy * cy - n.y * reach, n };
  }
  const x = clamp(at.x, r - HALF_W, HALF_W - r);
  const y = clamp(at.y, r - HALF_D, HALF_D - r);
  if (x !== at.x) return { x, y: at.y, n: { x: -sx, y: 0 } };
  if (y !== at.y) return { x: at.x, y, n: { x: 0, y: -sy } };
  return { ...at, n: null };
}

/** A paddle never leaves its own half. */
export function reachable(at: Vec, seat: Seat): Vec {
  const side = sideOf(seat);
  const own = { x: at.x, y: side * Math.max(PADDLE_R, side * at.y) };
  const { x, y } = inside(own, PADDLE_R);
  return { x, y: side * Math.max(PADDLE_R, side * y) };
}

function bounce(puck: Mover, n: Vec, share: number, wall: Vec = { x: 0, y: 0 }): number {
  const speed = (puck.vx - wall.x) * n.x + (puck.vy - wall.y) * n.y;
  if (speed >= 0) return 0;
  puck.vx -= (1 + share) * speed * n.x;
  puck.vy -= (1 + share) * speed * n.y;
  return -speed;
}

/** Holds the puck on the table, with the two openings of the goals. */
function holdPuck(puck: Mover): number {
  if (Math.abs(puck.x) < GOAL && Math.abs(puck.y) > HALF_D - PUCK_R) {
    let hit = 0;
    for (const x of [-GOAL, GOAL]) {
      const dx = puck.x - x;
      const dy = puck.y - (puck.y < 0 ? -HALF_D : HALF_D);
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance >= PUCK_R || distance === 0) continue;
      const n = { x: dx / distance, y: dy / distance };
      puck.x += n.x * (PUCK_R - distance);
      puck.y += n.y * (PUCK_R - distance);
      hit = Math.max(hit, bounce(puck, n, WALL_BOUNCE));
    }
    return hit;
  }
  const { x, y, n } = inside(puck, PUCK_R);
  puck.x = x;
  puck.y = y;
  return n ? bounce(puck, n, WALL_BOUNCE) : 0;
}

function limitSpeed(puck: Mover) {
  const speed = Math.sqrt(puck.vx * puck.vx + puck.vy * puck.vy);
  if (speed <= MAX_PUCK) return;
  puck.vx *= MAX_PUCK / speed;
  puck.vy *= MAX_PUCK / speed;
}

/** One step of 1/240 second for the paddles alone, while there is no puck on the table. */
export function stepPaddles({ paddles }: Rink) {
  ([0, 1] as const).forEach((seat) => {
    const paddle = paddles[seat];
    const to = reachable(paddle.to, seat);
    const dx = to.x - paddle.x;
    const dy = to.y - paddle.y;
    const way = Math.sqrt(dx * dx + dy * dy);
    const share = Math.min(1, (MAX_PADDLE * STEP) / (way || 1));
    // Fingers report less often than we step, so the speed is smoothed over a few steps
    paddle.vx += ((dx * share) / STEP - paddle.vx) * 0.25;
    paddle.vy += ((dy * share) / STEP - paddle.vy) * 0.25;
    paddle.x += dx * share;
    paddle.y += dy * share;
  });
}

/** One step of 1/240 second. Changes the rink. */
export function stepRink(rink: Rink, emit: (event: RinkEvent) => void) {
  const { puck, paddles } = rink;
  stepPaddles(rink);

  const slower = 1 - SLIDE * STEP;
  puck.vx *= slower;
  puck.vy *= slower;
  if (Math.abs(puck.vx) + Math.abs(puck.vy) < 0.02) puck.vx = puck.vy = 0;
  puck.x += puck.vx * STEP;
  puck.y += puck.vy * STEP;

  let wall = 0;
  let hit = 0;
  for (let round = 0; round < 3; round++) {
    for (const paddle of paddles) {
      const dx = puck.x - paddle.x;
      const dy = puck.y - paddle.y;
      const reach = PUCK_R + PADDLE_R;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance >= reach) continue;
      const n =
        distance === 0
          ? { x: 0, y: paddle.y > 0 ? -1 : 1 }
          : { x: dx / distance, y: dy / distance };
      puck.x = paddle.x + n.x * reach;
      puck.y = paddle.y + n.y * reach;
      hit = Math.max(hit, bounce(puck, n, PADDLE_BOUNCE, { x: paddle.vx, y: paddle.vy }));
    }
    wall = Math.max(wall, holdPuck(puck));
  }
  // The puck is pressed against an edge: now the paddle has to give way
  ([0, 1] as const).forEach((seat) => {
    const paddle = paddles[seat];
    const dx = paddle.x - puck.x;
    const dy = paddle.y - puck.y;
    const reach = PUCK_R + PADDLE_R;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance >= reach - 1e-6 || distance === 0) return;
    const back = reachable(
      { x: puck.x + (dx / distance) * reach, y: puck.y + (dy / distance) * reach },
      seat,
    );
    paddle.x = back.x;
    paddle.y = back.y;
  });
  limitSpeed(puck);

  if (hit > 0.6) emit({ type: 'paddle', strength: hit / 18 });
  if (wall > 0.8) emit({ type: 'wall', strength: wall / 18 });
  if (Math.abs(puck.y) > HALF_D + 0.05 && Math.abs(puck.x) < GOAL) {
    emit({ type: 'goal', by: otherSeat(puck.y > 0 ? 0 : 1) });
  }
}
