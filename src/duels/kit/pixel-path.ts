/**
 * Rows of text as one SVG path, a square of `unit` for every `sign`. Pixel art that stays sharp at
 * every size; give the path `shapeRendering="crispEdges"`.
 */
export function pixelPath(rows: readonly string[], sign: string, unit = 1, x = 0, y = 0): string {
  const parts: string[] = [];
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (row[i] !== sign) continue;
      let end = i;
      while (row[end + 1] === sign) end++;
      const w = (end - i + 1) * unit;
      parts.push(`M${x + i * unit} ${y + j * unit}h${w}v${unit}h${-w}z`);
      i = end;
    }
  });
  return parts.join('');
}

/** Stepped outline from the free squares at the start of each row, `r` around 0,0. */
export function steppedPath(insets: readonly number[], r: number): string {
  const n = insets.length;
  const unit = (2 * r) / n;
  const at = (v: number) => Math.round((v * unit - r) * 100) / 100;
  const left = insets.map(
    (inset, row) => `L ${at(inset)} ${at(row)} L ${at(inset)} ${at(row + 1)}`,
  );
  const right = insets
    .map((inset, row) => `L ${at(n - inset)} ${at(row + 1)} L ${at(n - inset)} ${at(row)}`)
    .reverse();
  return `M ${at(insets[0]!)} ${at(0)} ${left.join(' ')} ${right.join(' ')} Z`;
}

const ROUND = [5, 3, 2, 1, 1, 0, 0, 0, 0, 0, 1, 1, 2, 3, 5];

/** A coin with steps instead of a curve, centred on 0,0. Move it with a transform. */
export const coinPath = (r: number) => steppedPath(ROUND, r);

/** A box with two steps in each corner. */
export function boxPath(x: number, y: number, w: number, h: number, s: number): string {
  return `M${x + 2 * s} ${y}h${w - 4 * s}v${s}h${s}v${s}h${s}v${h - 4 * s}h${-s}v${s}h${-s}v${s}h${4 * s - w}v${-s}h${-s}v${-s}h${-s}v${4 * s - h}h${s}v${-s}h${s}z`;
}
