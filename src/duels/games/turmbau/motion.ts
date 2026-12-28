import type { Drop, TowerState } from './engine';
import {
  BASE,
  bend,
  type Block,
  BLOCK_H,
  craneX,
  FALL_S,
  swayAt,
  swaySize,
  weakest,
} from './tower';

/** How far above the tower a block hangs. */
const HANG = 1.7;
const GRAVITY = (2 * HANG) / FALL_S ** 2;
const SETTLE_S = 0.4;

export interface Piece extends Block {
  /** Lower side. */
  y: number;
  lean: number;
}
export interface Picture {
  blocks: Piece[];
  /** The block on the hook, null while the last one is falling. */
  hanging: Piece | null;
  hook: { x: number; y: number };
  /** The joint under the most strain. */
  joint: { x: number; y: number; from: number; to: number; strain: number } | null;
  /** How far the camera has risen. */
  rise: number;
}

export const topOf = (count: number) => BASE.h + count * BLOCK_H;
export const riseFor = (count: number) => Math.max(0, topOf(count) - 2.3);

export const lengthOf = (drop: Drop) =>
  FALL_S + (drop.kind === 'placed' || drop.kind === 'full' ? SETTLE_S : 1.5);

function standing(blocks: readonly Block[], top: number): Piece[] {
  return blocks.map((block, level) => {
    const here = bend(level, blocks.length, top);
    const below = level === 0 ? 0 : bend(level - 1, blocks.length, top);
    return {
      ...block,
      x: block.x + here,
      y: BASE.h + level * BLOCK_H,
      lean: -((here - below) / BLOCK_H) * 0.6,
    };
  });
}

function jointOf(blocks: readonly Block[], top: number): Picture['joint'] {
  const found = weakest(blocks);
  if (!found) return null;
  const move = bend(found.level, blocks.length, top);
  return {
    x: found.mass + move,
    from: found.from + move,
    to: found.to + move,
    y: BASE.h + found.level * BLOCK_H,
    strain: found.strain,
  };
}

/** The tower while someone waits for the right moment. */
export function waiting(
  state: Pick<TowerState, 'blocks' | 'next' | 'turn'>,
  time: number,
): Picture {
  const { blocks, next, turn } = state;
  const count = blocks.length;
  const top = swayAt(swaySize(blocks), time);
  const y = topOf(count) + HANG;
  const x = craneX(count, next.side, time);
  return {
    blocks: standing(blocks, top),
    hanging: { x, y, w: next.w, seat: turn, lean: 0 },
    hook: { x, y: y + BLOCK_H },
    joint: jointOf(blocks, top),
    rise: riseFor(count),
  };
}

/** The last drop, `time` seconds after the block was let go. */
export function dropping(drop: Drop, time: number): Picture {
  const { before, block, balance, kind } = drop;
  const count = before.length;
  const from = craneX(count, drop.side, drop.time);
  const size = swaySize(before);
  const hook = { x: from, y: topOf(count) + HANG + BLOCK_H };
  const rise = riseFor(count);
  const falling = time < FALL_S || kind === 'missed';
  if (falling) {
    const top = swayAt(size, drop.time + Math.min(time, FALL_S));
    const y = Math.max(0, topOf(count) + HANG - (GRAVITY * time * time) / 2);
    const tower = standing(before, top * (1 - Math.min(1, Math.max(0, time - FALL_S))));
    return {
      blocks: [...tower, { ...block, x: from, y, lean: 0 }],
      hanging: null,
      hook,
      joint: null,
      rise,
    };
  }

  const after = time - FALL_S;
  const blocks = [...before, block];
  // The sway runs out, the next turn begins with a tower that stands still
  const top = swayAt(size, drop.time + FALL_S) * Math.max(0, 1 - after / SETTLE_S);
  const pieces = standing(blocks, top);
  if (kind !== 'toppled' || !balance) {
    const part = Math.min(1, after / SETTLE_S);
    return {
      blocks: pieces,
      hanging: null,
      hook,
      joint: jointOf(blocks, top),
      rise: rise + (riseFor(count + 1) - rise) * part,
    };
  }

  const side = balance.mass > (balance.from + balance.to) / 2 ? 1 : -1;
  const edge = { x: side > 0 ? balance.to : balance.from, y: BASE.h + balance.level * BLOCK_H };
  const wait = Math.max(0, after - 0.25);
  const angle = Math.min(1.25, 1.7 * wait * wait);
  const loose = Math.max(0, wait - 0.6);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    blocks: pieces.map((piece, level) => {
      if (level < balance.level) return piece;
      const dx = piece.x - edge.x;
      const dy = piece.y - edge.y;
      const down = 7 * loose * loose;
      const spread = (level - balance.level) * 0.8 * loose;
      return {
        ...piece,
        x: edge.x + dx * cos + side * dy * sin + side * spread,
        y: Math.max(0, edge.y - side * dx * sin + dy * cos - down),
        lean: -side * angle,
      };
    }),
    hanging: null,
    hook,
    joint: {
      x: balance.mass,
      from: balance.from,
      to: balance.to,
      y: edge.y,
      strain: balance.strain,
    },
    // Goes down to the joint that gave way
    rise: rise + (Math.max(0, Math.min(rise, edge.y - 1.6)) - rise) * Math.min(1, loose / 0.6),
  };
}
