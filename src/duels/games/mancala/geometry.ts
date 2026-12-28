import { PITS, RING } from './engine';

/**
 * Pixels of the board itself. It lies along the longer side of the screen. The person at the near
 * edge (left when upright, bottom when wide) sows towards the end of the board: down or to the right.
 */
const FRAME = 9;
const STORE = 40;
const PIT = 38;
const GAP = 4;
/** Depth of a pit across the board. */
const DEPTH = 72;
export const LENGTH = FRAME * 2 + STORE * 2 + PITS * PIT + (PITS + 1) * GAP;
export const ACROSS = 200;
const INNER = FRAME + 2;

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const sizeOf = (wide: boolean) =>
  wide ? { width: LENGTH, height: ACROSS } : { width: ACROSS, height: LENGTH };

/** Place in the ring counted from the person at the near edge: 0 to 5 near, 6 near store. */
export const slotOf = (place: number, near: 0 | 1) => (place + near * (PITS + 1)) % RING;

function box(wide: boolean, along: number, length: number, across: number, depth: number): Box {
  return wide
    ? { x: along, y: ACROSS - across - depth, width: length, height: depth }
    : { x: across, y: along, width: depth, height: length };
}

const alongPit = (index: number) => FRAME + STORE + GAP + index * (PIT + GAP);

/** `slot` as given by slotOf. */
export function boxOf(wide: boolean, slot: number): Box {
  if (slot === PITS) return box(wide, LENGTH - FRAME - STORE, STORE, INNER, ACROSS - INNER * 2);
  if (slot === RING - 1) return box(wide, FRAME, STORE, INNER, ACROSS - INNER * 2);
  const near = slot < PITS;
  const index = near ? slot : RING - 2 - slot;
  return box(wide, alongPit(index), PIT, near ? INNER : ACROSS - INNER - DEPTH, DEPTH);
}

/** Middle of the number that belongs to a pit, on the wood between the two rows. */
export function numberAt(wide: boolean, slot: number): { x: number; y: number } {
  const near = slot < PITS;
  const index = near ? slot : RING - 2 - slot;
  const spot = box(wide, alongPit(index), PIT, near ? 91 : ACROSS - 91, 0);
  return wide ? { x: spot.x + PIT / 2, y: spot.y } : { x: spot.x, y: spot.y + PIT / 2 };
}

/** The number plate of a store sits at its start, the beads get the rest. */
const PLATE = 52;

export function plateAt(wide: boolean, area: Box): { x: number; y: number } {
  return wide
    ? { x: area.x + area.width / 2, y: area.y + 32 }
    : { x: area.x + 32, y: area.y + area.height / 2 };
}

export function beadArea(wide: boolean, slot: number): Box {
  const area = boxOf(wide, slot);
  if (slot !== PITS && slot !== RING - 1) return area;
  return wide
    ? { ...area, y: area.y + PLATE, height: area.height - PLATE }
    : { ...area, x: area.x + PLATE, width: area.width - PLATE };
}

const BEAD = 11;

/** Fixed, slightly untidy spots for beads: from the middle outwards, then a second layer. */
export function beadAt(area: Box, index: number): { x: number; y: number } {
  const cols = Math.floor((area.width - 4) / BEAD);
  const rows = Math.floor((area.height - 4) / BEAD);
  const spots = Array.from({ length: cols * rows }, (_, i) => ({
    col: i % cols,
    row: Math.floor(i / cols),
  }));
  const distance = ({ col, row }: { col: number; row: number }) =>
    Math.hypot(col - (cols - 1) / 2, row - (rows - 1) / 2) + ((col * 7 + row * 5) % 4) * 0.3;
  spots.sort((a, b) => distance(a) - distance(b));
  const layer = Math.floor(index / spots.length);
  const { col, row } = spots[index % spots.length]!;
  const left = area.x + Math.floor((area.width - cols * BEAD) / 2);
  const top = area.y + Math.floor((area.height - rows * BEAD) / 2);
  return {
    x: left + col * BEAD + ((row + col) % 2) + layer * 3,
    y: top + row * BEAD + ((col * 3 + row) % 2) - layer * 4,
  };
}
