import { z } from 'zod';

/** The sheet of paper. Points are whole numbers on this grid. */
export const SHEET = { width: 400, height: 300 };

export const COLOR_COUNT = 7;
export const ERASER = 6;
export const SIZE_COUNT = 3;

export interface Stroke {
  /** Number of the colour, `ERASER` rubs out. */
  c: number;
  /** Number of the pen size. */
  s: number;
  /** Points, four signs each: two for x and two for y, base 36. */
  d: string;
  /** Continues the stroke before it. Undo takes both. */
  j?: true;
}

const POINT_LENGTH = 4;
/** Longer strokes are split. */
export const MAX_STROKE = 1600;
/** All strokes of one drawing. Keeps the whole game below 60 KB. */
export const MAX_CHARS = 36_000;
export const MAX_STROKES = 350;
/** Strokes sent in one move, as characters. Moves must stay below 8,000. */
export const MAX_BATCH = 6_000;

export const strokeSchema = z.strictObject({
  c: z
    .number()
    .int()
    .min(0)
    .max(COLOR_COUNT - 1),
  s: z
    .number()
    .int()
    .min(0)
    .max(SIZE_COUNT - 1),
  d: z
    .string()
    .max(MAX_STROKE)
    .regex(/^(?:[0-9a-z]{4})+$/),
  j: z.literal(true).optional(),
});

export interface Point {
  x: number;
  y: number;
}

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, Math.round(value)));
const sign = (value: number) => value.toString(36).padStart(2, '0');

export function encodePoint({ x, y }: Point): string {
  return sign(clamp(x, SHEET.width)) + sign(clamp(y, SHEET.height));
}

export function decodePoints(data: string): Point[] {
  const points: Point[] = [];
  for (let i = 0; i + POINT_LENGTH <= data.length; i += POINT_LENGTH) {
    points.push({
      x: clamp(parseInt(data.slice(i, i + 2), 36), SHEET.width),
      y: clamp(parseInt(data.slice(i + 2, i + 4), 36), SHEET.height),
    });
  }
  return points;
}

export const sizeOf = (strokes: readonly Stroke[]): number =>
  strokes.reduce((sum, stroke) => sum + stroke.d.length, 0);

export function isFull(strokes: readonly Stroke[]): boolean {
  return sizeOf(strokes) >= MAX_CHARS - MAX_STROKE || strokes.length >= MAX_STROKES - 1;
}

/** A stroke while the finger is down. */
export interface Pen {
  /** Points that will not change any more. */
  done: string;
  last: Point;
  /** Points since `last` that lie on one line, the newest at the end. */
  line: readonly Point[];
}

const MIN_STEP = 2;
const MAX_OFF = 0.9;
const MAX_LINE = 70;

export const startPen = (point: Point): Pen => ({
  done: encodePoint(point),
  last: point,
  line: [],
});

function offLine(p: Point, a: Point, b: Point): number {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  return Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / length;
}

/** Adds a point and leaves out those that lie on a straight line anyway. */
export function movePen(pen: Pen, point: Point): Pen {
  const newest = pen.line.at(-1) ?? pen.last;
  if (Math.hypot(point.x - newest.x, point.y - newest.y) < MIN_STEP) return pen;
  const length = Math.hypot(point.x - pen.last.x, point.y - pen.last.y);
  const before = Math.hypot(newest.x - pen.last.x, newest.y - pen.last.y);
  const straight =
    length > before &&
    length <= MAX_LINE &&
    pen.line.every((p) => offLine(p, pen.last, point) <= MAX_OFF);
  if (straight || pen.line.length === 0) return { ...pen, line: [...pen.line, point] };
  return { done: pen.done + encodePoint(newest), last: newest, line: [point] };
}

/** All points of the pen as stroke data. */
export function penData(pen: Pen): string {
  const newest = pen.line.at(-1);
  return newest ? pen.done + encodePoint(newest) : pen.done;
}

const same = (a: Stroke, b: Stroke) => a.d === b.d && a.c === b.c && a.s === b.s && a.j === b.j;

/**
 * What to send so that the sheet of the other person becomes `mine`: keep the first `keep` strokes,
 * then add `add`. Null when nothing is missing. Large drawings go in several pieces.
 */
export function difference(
  theirs: readonly Stroke[],
  mine: readonly Stroke[],
): { keep: number; add: Stroke[] } | null {
  let keep = 0;
  while (keep < mine.length && keep < theirs.length && same(mine[keep]!, theirs[keep]!)) keep++;
  if (keep === mine.length && keep === theirs.length) return null;
  const add: Stroke[] = [];
  let size = 0;
  for (const stroke of mine.slice(keep)) {
    size += stroke.d.length + 40;
    if (size > MAX_BATCH) break;
    add.push(stroke);
  }
  return { keep, add };
}

/** Without the last stroke, including the pieces it was split into. */
export function withoutLast(strokes: readonly Stroke[]): Stroke[] {
  let end = strokes.length - 1;
  while (end > 0 && strokes[end]!.j) end--;
  return strokes.slice(0, Math.max(0, end));
}
