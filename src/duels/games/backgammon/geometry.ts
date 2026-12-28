import { BAR, OFF } from './engine';

/**
 * The board in pixels of its own. It lies along the longer side of the screen: upright on a phone,
 * with both homes at the bottom, or wide, with both homes on the right. "Along" runs towards the
 * trays, "across" from the near edge (own home) to the far edge.
 */
export const FRAME = 9;
export const POINT = 20;
export const BAR_SIZE = 18;
export const TRAY = 24;
/** Half a checker. */
export const RADIUS = 9;
const HALF = POINT * 6;
export const LENGTH = FRAME + HALF * 2 + BAR_SIZE + TRAY + FRAME;
const MIN_ACROSS = 160;
const MAX_ACROSS = 236;
export const MOST_SHOWN = 5;

export interface Layout {
  wide: boolean;
  across: number;
  width: number;
  height: number;
}

export function layoutFor(width: number, height: number): Layout {
  const wide = width > height;
  const [long, short] = wide ? [width, height] : [height, width];
  // Whole and even, so that all shapes stay on the pixel grid.
  const wanted = Math.floor((LENGTH * short) / long / 2) * 2;
  const across = Math.min(MAX_ACROSS, Math.max(MIN_ACROSS, wanted));
  return { wide, across, width: wide ? LENGTH : across, height: wide ? across : LENGTH };
}

/** Start of a place along the board. Places are counted by the person at the near edge. */
function alongOf(place: number): number {
  if (place === BAR || place === OFF - 1) return FRAME + HALF;
  if (place === OFF || place === BAR + 1) return FRAME + HALF * 2 + BAR_SIZE;
  const slot = place <= 12 ? 12 - place : place - 13;
  return FRAME + slot * POINT + (slot >= 6 ? BAR_SIZE : 0);
}

/**
 * `place` 1 to 24 as in the engine. The person at the near edge has bar 25 and tray 0, the person at
 * the far edge has bar -1 and tray 26, which keeps every place different.
 */
export const FAR_BAR = OFF - 1;
export const FAR_TRAY = BAR + 1;

export function isNear(place: number): boolean {
  return place === FAR_BAR || (place >= OFF && place <= 12);
}

export function sizeOf(place: number): number {
  if (place === BAR || place === FAR_BAR) return BAR_SIZE;
  if (place === OFF || place === FAR_TRAY) return TRAY;
  return POINT;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Turns along/across into x/y. `from` and `to` are measured from the near or the far edge. */
export function boxOf(layout: Layout, place: number, from: number, to: number, inset = 0): Box {
  const along = alongOf(place) + inset;
  const size = sizeOf(place) - inset * 2;
  const { wide, across } = layout;
  // The near edge is at the bottom when wide and on the left when upright.
  const start = isNear(place) !== wide ? from : across - to;
  return wide
    ? { x: along, y: start, width: size, height: to - from }
    : { x: start, y: along, width: to - from, height: size };
}

/** Centre of checker number `index` (from 0) in a pile of `count`. */
export function checkerAt(layout: Layout, place: number, index: number, count: number) {
  const shown = Math.min(count, MOST_SHOWN);
  const room = layout.across / 2 - FRAME - 3 - RADIUS * 2;
  const step = shown > 1 ? Math.min(RADIUS * 2, Math.floor(room / (shown - 1))) : 0;
  const depth = FRAME + RADIUS + Math.min(index, shown - 1) * step;
  const box = boxOf(layout, place, depth, depth);
  return layout.wide
    ? { x: box.x + box.width / 2, y: box.y }
    : { x: box.x, y: box.y + box.height / 2 };
}
