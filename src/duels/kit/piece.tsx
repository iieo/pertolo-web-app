import { SEAT_COLORS, SEAT_DARK } from './seats';
import type { Seat } from '../types';

/** Pixel art for the board games on a grid. One SVG unit is one pixel, so keep positions whole. */

const OUTLINE = '#221A2C';
const SHINE = '#FFF6DC';

/** One path for all pixels that pass `test`, runs of a row merged. */
export function pixelPath(
  width: number,
  height: number,
  test: (x: number, y: number) => boolean,
): string {
  let d = '';
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!test(x, y)) continue;
      const from = x;
      while (x + 1 < width && test(x + 1, y)) x++;
      d += `M${from} ${y}h${x - from + 1}v1H${from}z`;
    }
  }
  return d;
}

/** Paths of a sprite written as text, one letter per colour. */
export function spritePaths(rows: readonly string[]): [string, string][] {
  const letters = new Set(rows.join('').replace(/[. ]/g, ''));
  const width = Math.max(...rows.map((row) => row.length));
  return [...letters].map((letter) => [
    letter,
    pixelPath(width, rows.length, (x, y) => rows[y]?.[x] === letter),
  ]);
}

/** Same picture every time, looks random. 0 to 1. */
export function speckle(x: number, y: number, seed = 1): number {
  let h = Math.imul(x + 11, 374761393) ^ Math.imul(y + 7, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Streaks of wood grain, `length` pixels long. */
export function grainPath(width: number, height: number, seed = 1, amount = 0.18, length = 7) {
  return pixelPath(
    width,
    height,
    (x, y) => speckle(Math.floor((x + ((y * 5) % length)) / length), y, seed) < amount,
  );
}

interface PieceArt {
  body: string;
  fill: string;
  shade: string;
  shine: string;
  mark: string;
}

const ART = new Map<string, PieceArt>();

function pieceArt(seat: Seat, n: number): PieceArt {
  const key = `${seat}-${n}`;
  const known = ART.get(key);
  if (known) return known;
  const mid = (n - 1) / 2;
  const inside = (x: number, y: number, grow = 0) => {
    const dx = Math.abs(x - mid);
    const dy = Math.abs(y - mid);
    return seat === 0
      ? dx * dx + dy * dy <= (n / 2 + grow) * (n / 2 + grow)
      : dx + dy <= n / 2 + grow * 1.4;
  };
  const inner = (x: number, y: number) => inside(x, y, -1);
  const slope = (x: number, y: number) => x - mid + (y - mid);
  const isMark = (x: number, y: number) => inside(x, y, seat === 0 ? -n * 0.29 : -n * 0.22);
  const art = {
    body: pixelPath(n, n, (x, y) => inside(x, y)),
    fill: pixelPath(n, n, inner),
    shade: pixelPath(n, n, (x, y) => inner(x, y) && slope(x, y) > n * 0.33),
    shine: pixelPath(n, n, (x, y) => inner(x, y) && !inside(x, y, -2.2) && slope(x, y) < -n * 0.33),
    mark: pixelPath(n, n, isMark),
  };
  ART.set(key, art);
  return art;
}

/** Playing piece: a round one for seat 0, a diamond for seat 1. `n` is its size in pixels, even. */
export function Piece({
  seat,
  cx,
  cy,
  n = 14,
  scale = 1,
  opacity,
  className,
}: {
  seat: Seat;
  cx: number;
  cy: number;
  n?: number;
  scale?: number;
  opacity?: number;
  className?: string;
}) {
  const size = seat === 1 ? n + 2 : n;
  const art = pieceArt(seat, size);
  return (
    <g
      transform={`translate(${cx - (size * scale) / 2} ${cy - (size * scale) / 2}) scale(${scale})`}
      opacity={opacity}
    >
      <g className={className}>
        <path d={art.body} fill={OUTLINE} />
        <path d={art.fill} fill={SEAT_COLORS[seat]} />
        <path d={art.shade} fill={SEAT_DARK[seat]} />
        <path d={art.shine} fill={SHINE} />
        <path d={art.mark} fill={OUTLINE} />
      </g>
    </g>
  );
}

/** Four corner brackets around a square, for the last move and for a selection. */
export function Corners({
  cx,
  cy,
  size,
  arm = 4,
  width = 1,
  fill = SHINE,
  className,
}: {
  cx: number;
  cy: number;
  size: number;
  arm?: number;
  width?: number;
  fill?: string;
  className?: string;
}) {
  const a = -size / 2;
  const b = size / 2;
  const d = [
    `M${a} ${a}h${arm}v${width}H${a + width}V${a + arm}H${a}z`,
    `M${b} ${a}v${arm}h${-width}V${a + width}H${b - arm}V${a}z`,
    `M${b} ${b}h${-arm}v${-width}H${b - width}V${b - arm}H${b}z`,
    `M${a} ${b}v${-arm}h${width}V${b - width}H${a + arm}V${b}z`,
  ].join('');
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <path d={d} fill={fill} className={className} />
    </g>
  );
}
