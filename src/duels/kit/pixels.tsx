/**
 * Pixel art drawn by code, used by the classic board games (muehle, dame, schach, reversi,
 * mauerlauf). One SVG unit is one pixel. Everything is deterministic, so server and browser agree.
 */

export interface Layer {
  color: string;
  d: string;
}

/** Turns a colour per pixel into one path per colour. */
export function paint(
  width: number,
  height: number,
  colorAt: (x: number, y: number) => string | null | undefined,
): Layer[] {
  const paths = new Map<string, string>();
  for (let y = 0; y < height; y++) {
    let x = 0;
    while (x < width) {
      const color = colorAt(x, y);
      let end = x + 1;
      while (end < width && colorAt(end, y) === color) end++;
      if (color) {
        paths.set(color, `${paths.get(color) ?? ''}M${x} ${y}h${end - x}v1h${x - end}z`);
      }
      x = end;
    }
  }
  return [...paths].map(([color, d]) => ({ color, d }));
}

/** Rows of characters. Characters without a colour stay empty. */
export function sprite(rows: readonly string[], colors: Readonly<Record<string, string>>): Layer[] {
  const width = Math.max(...rows.map((row) => row.length));
  return paint(width, rows.length, (x, y) => colors[rows[y]?.[x] ?? ' ']);
}

export function Pixels({
  layers,
  ...props
}: { layers: readonly Layer[] } & React.SVGProps<SVGGElement>) {
  return (
    <g shapeRendering="crispEdges" {...props}>
      {layers.map(({ color, d }) => (
        <path key={color} fill={color} d={d} />
      ))}
    </g>
  );
}

/** Repeatable noise from 0 to 1. */
export function noise(x: number, y: number, seed = 0): number {
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263) ^ Math.imul(seed + 7, 9176);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Wood with horizontal grain. Picks one of three tones. */
export function grain(
  x: number,
  y: number,
  [base, dark, light]: readonly [string, string, string],
  seed = 0,
): string {
  const streak = Math.floor((x + noise(0, y, seed) * 40) / 11);
  const value = noise(streak, y, seed + 1);
  if (value < 0.16) return dark;
  return value > 0.93 ? light : base;
}

export interface DiscColors {
  main: string;
  light: string;
  dark: string;
  deep: string;
  outline: string;
}

/**
 * Thick round piece seen slightly from above, `size` wide and `size + 2` high. The mark in the
 * middle is the circle or the diamond of the seat.
 */
export function disc(size: number, seat: 0 | 1, c: DiscColors): Layer[] {
  const center = (size - 1) / 2;
  const radius = size / 2 - 0.1;
  const inFace = (x: number, y: number) => Math.hypot(x - center, y - center) <= radius;
  const inside = (x: number, y: number) => inFace(x, y) || inFace(x, y - 1) || inFace(x, y - 2);
  const mark = size * 0.21;
  const hasRim = size >= 12;
  return paint(size, size + 2, (x, y) => {
    if (!inside(x, y)) return null;
    if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) {
      return c.outline;
    }
    if (!inFace(x, y + 1)) return c.deep;
    const dx = x - center;
    const dy = y - center;
    const distance = Math.hypot(dx, dy);
    const inMark =
      seat === 0 ? distance <= mark : Math.abs(dx) + Math.abs(dy) <= mark + (size % 2 ? 0.6 : 0.9);
    if (inMark) return c.dark;
    if (hasRim && distance > radius - 2.1) return dx + dy < -radius * 0.45 ? c.light : c.dark;
    return dx + dy < -radius * 0.7 ? c.light : c.main;
  });
}

/** Four corners around a square of `size`, to point at a piece. */
export function corners(size: number, color: string, outline: string): Layer[] {
  return paint(size, size, (x, y) => {
    const ex = Math.min(x, size - 1 - x);
    const ey = Math.min(y, size - 1 - y);
    if (Math.min(ex, ey) > 1 || Math.max(ex, ey) > 5) return null;
    return Math.min(ex, ey) === 0 || Math.max(ex, ey) === 5 ? outline : color;
  });
}

/** Round dot for a possible move. */
export function dot(size: number, color: string, outline: string): Layer[] {
  const center = (size - 1) / 2;
  return paint(size, size, (x, y) => {
    const d = Math.hypot(x - center, y - center);
    if (d > size / 2 + 0.2) return null;
    return d > size / 2 - 1 ? outline : color;
  });
}

/** Thin frame inside a square, for the squares of the last move. */
export function frame(size: number, color: string): Layer[] {
  return paint(size, size, (x, y) =>
    Math.min(x, y, size - 1 - x, size - 1 - y) === 0 ? color : null,
  );
}
