/** Table seen from above: x to the right, y towards the player, the middle is 0, 0. */

import type { Segment } from '../../kit/physics';

export const HALF_W = 5;
export const HALF_D = 9;
export const BALL_R = 0.32;
/** Behind this line the white ball lies for the break. */
export const HEAD_Y = 4.5;
export const FOOT_Y = -4.5;

export interface Point {
  x: number;
  y: number;
}

const CORNER = 1.06;
const SIDE = 0.78;

/** Left to right, far to near: 0 1 at the far end, 2 3 in the middle, 4 5 near the player. */
export const POCKETS: readonly (Point & { r: number })[] = [-1, 0, 1].flatMap((v) =>
  [-1, 1].map((h) =>
    v === 0
      ? { x: h * (HALF_W + 0.45), y: 0, r: 0.56 }
      : { x: h * (HALF_W + 0.28), y: v * (HALF_D + 0.28), r: 0.64 },
  ),
);

/** Cushions between the pockets with short slanted ends. */
export const CUSHIONS: readonly Segment[] = [-1, 1].flatMap((s) => [
  // Short side
  { ax: -HALF_W + CORNER, ay: s * HALF_D, bx: HALF_W - CORNER, by: s * HALF_D },
  ...[-1, 1].map((h) => ({
    ax: h * (HALF_W - CORNER),
    ay: s * HALF_D,
    bx: h * (HALF_W - CORNER + 0.4),
    by: s * (HALF_D + 0.5),
    bounce: 0.4,
  })),
  // Long side, both halves
  ...[-1, 1].flatMap((v) => [
    { ax: s * HALF_W, ay: v * SIDE, bx: s * HALF_W, by: v * (HALF_D - CORNER) },
    {
      ax: s * HALF_W,
      ay: v * SIDE,
      bx: s * (HALF_W + 0.5),
      by: v * (SIDE - 0.14),
      bounce: 0.4,
    },
    {
      ax: s * HALF_W,
      ay: v * (HALF_D - CORNER),
      bx: s * (HALF_W + 0.5),
      by: v * (HALF_D - CORNER + 0.4),
      bounce: 0.4,
    },
  ]),
]);

export type Group = 'solid' | 'stripe';
export const EIGHT = 8;
export const groupOf = (ball: number): Group | null =>
  ball >= 1 && ball <= 7 ? 'solid' : ball >= 9 && ball <= 15 ? 'stripe' : null;

/** Position of every ball by number, 0 is the white one. null: in a pocket. */
export type Balls = readonly (Point | null)[];

export function onTable(balls: Balls, group: Group): number[] {
  return balls.flatMap((ball, n) => (ball && groupOf(n) === group ? [n] : []));
}

/** May the white ball lie here? */
export function canPlace(balls: Balls, at: Point, area: 'kitchen' | 'table'): boolean {
  const limitX = HALF_W - BALL_R;
  const limitY = HALF_D - BALL_R;
  if (Math.abs(at.x) > limitX || Math.abs(at.y) > limitY) return false;
  if (area === 'kitchen' && at.y < HEAD_Y) return false;
  return balls.every((ball, n) => {
    if (n === 0 || !ball) return true;
    const dx = ball.x - at.x;
    const dy = ball.y - at.y;
    return dx * dx + dy * dy >= (2 * BALL_R + 0.01) ** 2;
  });
}

/** The nearest free spot around `at`, looking in rings. */
export function freeSpot(balls: Balls, at: Point, area: 'kitchen' | 'table'): Point {
  const limit = (v: number, max: number) => Math.min(max, Math.max(-max, v));
  const x = limit(at.x, HALF_W - BALL_R);
  const y = Math.max(area === 'kitchen' ? HEAD_Y : -HALF_D + BALL_R, limit(at.y, HALF_D - BALL_R));
  const around = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
    [0.7, 0.7],
    [-0.7, 0.7],
    [0.7, -0.7],
    [-0.7, -0.7],
  ] as const;
  for (let ring = 0; ring < 200; ring++) {
    for (const [dx, dy] of around) {
      const spot = { x: x + dx * ring * 0.1, y: y + dy * ring * 0.1 };
      if (canPlace(balls, spot, area)) return spot;
    }
  }
  return { x, y };
}
