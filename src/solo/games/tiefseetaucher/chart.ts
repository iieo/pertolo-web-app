import { DEPTH, WIDTH } from './data';

/** The part of the sea that people have seen, in blocks of four by four tiles. Six blocks a letter. */
export const BLOCK = 4;
export const CHART_W = WIDTH / BLOCK;
export const CHART_H = DEPTH / BLOCK;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export const CHART_LONG = Math.ceil((CHART_W * CHART_H) / 6);
export const NO_CHART = 'A'.repeat(CHART_LONG);

export function readChart(text: string): Uint8Array {
  const seen = new Uint8Array(CHART_W * CHART_H);
  for (let i = 0; i < seen.length; i++)
    seen[i] = (LETTERS.indexOf(text[Math.floor(i / 6)] ?? 'A') >> (i % 6)) & 1;
  return seen;
}

export function writeChart(seen: Uint8Array): string {
  let text = '';
  for (let i = 0; i < CHART_LONG; i++) {
    let bits = 0;
    for (let k = 0; k < 6; k++) bits |= (seen[i * 6 + k] ?? 0) << k;
    text += LETTERS[bits];
  }
  return text;
}

/** Marks what is visible from here. */
export function lookAround(seen: Uint8Array, x: number, y: number, reach: number) {
  const r = Math.max(1, Math.round(reach / BLOCK));
  const cx = Math.floor(x / BLOCK);
  const cy = Math.floor(y / BLOCK);
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r + 1) continue;
      const bx = cx + dx;
      const by = cy + dy;
      if (bx >= 0 && by >= 0 && bx < CHART_W && by < CHART_H) seen[by * CHART_W + bx] = 1;
    }
}

export const isSeen = (seen: Uint8Array, x: number, y: number) =>
  seen[Math.floor(y / BLOCK) * CHART_W + Math.floor(x / BLOCK)] === 1;
