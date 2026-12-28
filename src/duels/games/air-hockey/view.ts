import type { ScreenPoint } from '@/components/pixel';

export interface Spot {
  x: number;
  y: number;
}

/**
 * Low, wide screens show the table lying on its side, with seat 0 on the left. The game itself only
 * knows the upright table.
 */
export const toView = ({ x, y }: Spot, wide: boolean) => (wide ? { x: -y, z: x } : { x, z: y });
export const fromView = ({ x, z }: { x: number; z: number }, wide: boolean): Spot =>
  wide ? { x: z, y: -x } : { x, y: z };

/** Perspective map as eight numbers. */
export type Mapping = readonly number[];

/** Finds the map that takes four points to four others. null: they lie on one line. */
export function mapping(from: readonly Spot[], to: readonly Spot[]): Mapping | null {
  const rows = from.flatMap(({ x, y }, i) => {
    const { x: u, y: v } = to[i]!;
    return [
      [x, y, 1, 0, 0, 0, -u * x, -u * y, u],
      [0, 0, 0, x, y, 1, -v * x, -v * y, v],
    ];
  });
  for (let c = 0; c < 8; c++) {
    let best = c;
    for (let r = c; r < 8; r++) if (Math.abs(rows[r]![c]!) > Math.abs(rows[best]![c]!)) best = r;
    [rows[c], rows[best]] = [rows[best]!, rows[c]!];
    const pivot = rows[c]![c]!;
    if (Math.abs(pivot) < 1e-9) return null;
    for (let k = c; k < 9; k++) rows[c]![k]! /= pivot;
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const factor = rows[r]![c]!;
      for (let k = c; k < 9; k++) rows[r]![k]! -= factor * rows[c]![k]!;
    }
  }
  return rows.map((row) => row[8]!);
}

export function apply(map: Mapping, { x, y }: Spot): Spot {
  const w = map[6]! * x + map[7]! * y + 1;
  return {
    x: (map[0]! * x + map[1]! * y + map[2]!) / w,
    y: (map[3]! * x + map[4]! * y + map[5]!) / w,
  };
}

export const samePoints = (a: readonly ScreenPoint[], b: readonly ScreenPoint[]) =>
  a.length === b.length &&
  a.every((p, i) => Math.abs(p.x - b[i]!.x) < 0.5 && Math.abs(p.y - b[i]!.y) < 0.5);
