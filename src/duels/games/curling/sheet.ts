/** Sheet of ice seen from above: x to the right, y towards the player. The house lies far away. */

import type { Seat } from '../../types';

export const HALF_W = 3.9;
export const HALF_D = 7.8;
/** Where a stone is let go. */
export const START = { x: 0, y: 6.6 } as const;
/** A stone has to get past this line. */
export const HOG_Y = 1.2;
export const HOUSE = { x: 0, y: -4.3 } as const;
export const RINGS = [2.7, 1.8, 0.9, 0.32] as const;
/** Behind this line a stone is gone. */
export const BACK_Y = HOUSE.y - RINGS[0];
export const STONE_R = 0.38;
/** The largest ring is 1.83 m wide in real life. */
const CM_PER_UNIT = 183 / RINGS[0];
export const STONES_EACH = 8;

export interface Stone {
  /** Number of the throw in this end, 0 to 15. */
  id: number;
  seat: Seat;
  x: number;
  y: number;
}

export function distance({ x, y }: { x: number; y: number }): number {
  const dx = x - HOUSE.x;
  const dy = y - HOUSE.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export const centimetres = (stone: Stone) => Math.round(distance(stone) * CM_PER_UNIT);

/** Touches at least the edge of the house. */
export const inHouse = (stone: { x: number; y: number }) => distance(stone) <= RINGS[0] + STONE_R;

/** Lies before the house, between the line and the middle of the house. */
export const isGuard = (stone: { x: number; y: number }) =>
  !inHouse(stone) && stone.y < HOG_Y && stone.y > HOUSE.y;

/** The stones that would bring points now, nearest first. All belong to one person. */
export function counting(stones: readonly Stone[]): Stone[] {
  const near = stones.filter(inHouse).sort((a, b) => distance(a) - distance(b));
  const other = near.findIndex((stone) => stone.seat !== near[0]!.seat);
  return other < 0 ? near : near.slice(0, other);
}

export function nearest(stones: readonly Stone[], seat: Seat): Stone | null {
  const own = stones.filter((stone) => stone.seat === seat && inHouse(stone));
  return own.sort((a, b) => distance(a) - distance(b))[0] ?? null;
}
