import type { Seat } from '../../types';

/** All sums about the tower, for engine, 3D and flat picture. Units of the 3D picture, y goes up. */

export const BLOCK_H = 0.75;
export const BASE = { w: 2.8, h: 0.5 };
export const MAX_BLOCKS = 30;

export interface Block {
  /** Middle while the tower does not sway. */
  x: number;
  w: number;
  seat: Seat;
}

export interface Balance {
  /** The joint below this block, 0 is the first block on the ground plate. */
  level: number;
  /** Where the weight of everything above pushes down. */
  mass: number;
  /** The part where both blocks touch. */
  from: number;
  to: number;
  /** 0 is exactly in the middle, above 1 it falls. */
  strain: number;
}

const round = (v: number) => Math.round(v * 1000) / 1000;

/** The joint that is closest to giving way. */
export function weakest(blocks: readonly Block[]): Balance | null {
  let worst: Balance | null = null;
  let weight = 0;
  let moment = 0;
  for (let level = blocks.length - 1; level >= 0; level--) {
    const block = blocks[level]!;
    const below = level === 0 ? { x: 0, w: BASE.w } : blocks[level - 1]!;
    weight += block.w;
    moment += block.w * block.x;
    const from = Math.max(block.x - block.w / 2, below.x - below.w / 2);
    const to = Math.min(block.x + block.w / 2, below.x + below.w / 2);
    const mass = moment / weight;
    const half = Math.max(0.001, (to - from) / 2);
    const strain = Math.abs(mass - (from + to) / 2) / half;
    if (!worst || strain > worst.strain) {
      worst = { level, mass: round(mass), from: round(from), to: round(to), strain: round(strain) };
    }
  }
  return worst;
}

const REACH = 2.7;
export const FALL_S = 0.4;

/** Seconds for one way there and back. The crane gets faster with every block. */
export const craneTime = (count: number) => Math.max(1.7, 3.2 - count * 0.09);

/** Where the hook is, `time` seconds after the turn began. `side` is where it starts. */
export const craneX = (count: number, side: -1 | 1, time: number) =>
  side * REACH * Math.cos((time / craneTime(count)) * Math.PI * 2);

/** How far the top moves to each side. A tower out of balance sways a lot more. */
export function swaySize(blocks: readonly Block[]): number {
  const strain = weakest(blocks)?.strain ?? 0;
  return Math.min(0.55, (blocks.length / 12) * (0.06 + 0.4 * strain ** 2));
}

export const swayAt = (size: number, time: number) => size * Math.sin((time / 2.3) * Math.PI * 2);

/** Offset of one block when the top is moved by `top`. */
export const bend = (level: number, count: number, top: number) =>
  count === 0 ? 0 : top * ((level + 1) / count) ** 1.6;

/** Widths get smaller on the way up, with some luck in it. Eighths, so pictures can be reused. */
export function nextWidth(count: number, luck: number): number {
  return Math.round(Math.max(1.25, 2.4 - count * 0.055 - luck * 0.5) * 8) / 8;
}

export type Landing =
  | { kind: 'placed' | 'toppled'; x: number; balance: Balance }
  | { kind: 'missed'; x: number; balance: null };

/** What happens to a block that is let go after `time` seconds. */
export function land(
  blocks: readonly Block[],
  next: { w: number; side: -1 | 1 },
  seat: Seat,
  time: number,
): Landing {
  const count = blocks.length;
  const top = count === 0 ? 0 : swayAt(swaySize(blocks), time + FALL_S);
  const x = round(craneX(count, next.side, time) - top);
  const below = blocks[count - 1] ?? { x: 0, w: BASE.w };
  if (Math.abs(x - below.x) >= (next.w + below.w) / 2) return { kind: 'missed', x, balance: null };
  const balance = weakest([...blocks, { x, w: next.w, seat }])!;
  return { kind: balance.strain > 1 ? 'toppled' : 'placed', x, balance };
}
