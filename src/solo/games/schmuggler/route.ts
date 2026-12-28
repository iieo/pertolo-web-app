import { BOAT, fits, type Level } from './engine';

type Point = { x: number; y: number };
const CELL = 0.5;

const clear = (level: Level, a: Point, b: Point, open: boolean) => {
  const long = Math.hypot(b.x - a.x, b.y - a.y);
  const n = Math.ceil(long / 0.12);
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    if (!fits(level, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, open, BOAT + 0.03)) return false;
  }
  return true;
};

/**
 * Way over the water to a tapped point as a few corners. A point on land leads to the nearest water
 * that can be reached. Reeds count double, because they are slow.
 */
export function route(level: Level, from: Point, to: Point, open: boolean): Point[] {
  if (fits(level, to.x, to.y, open, BOAT + 0.03) && clear(level, from, to, open)) return [to];
  const w = Math.round(level.w / CELL) + 1;
  const h = Math.round(level.h / CELL) + 1;
  const at = (i: number): Point => ({ x: (i % w) * CELL, y: Math.floor(i / w) * CELL });
  const cost = new Float32Array(w * h).fill(Infinity);
  const before = new Int32Array(w * h).fill(-1);
  const done = new Uint8Array(w * h);
  const heap: number[] = [];
  // Few hundred cells, a sorted list is quick enough and simpler than a heap.
  const push = (i: number) => {
    let k = heap.length;
    while (k > 0 && cost[heap[k - 1]!]! < cost[i]!) k--;
    heap.splice(k, 0, i);
  };
  for (let i = 0; i < w * h; i++) {
    const p = at(i);
    const d = Math.hypot(p.x - from.x, p.y - from.y);
    if (d > 0.8 || !fits(level, p.x, p.y, open) || !clear(level, from, p, open)) continue;
    cost[i] = d;
    push(i);
  }
  while (heap.length > 0) {
    const i = heap.pop()!;
    if (done[i]) continue;
    done[i] = 1;
    const [cx, cy] = [i % w, Math.floor(i / w)];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const [nx, ny] = [cx + dx, cy + dy];
        const n = ny * w + nx;
        if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= w || ny >= h || done[n]) continue;
        const p = at(n);
        if (!fits(level, p.x, p.y, open, BOAT + 0.05)) continue;
        if (dx && dy && !clear(level, at(i), p, open)) continue;
        const slow =
          level.tiles[Math.min(level.h - 1, Math.floor(p.y)) * level.w + Math.floor(p.x)];
        const next = cost[i]! + Math.hypot(dx, dy) * CELL * (slow === '~' ? 1.7 : 1);
        if (next >= cost[n]!) continue;
        cost[n] = next;
        before[n] = i;
        push(n);
      }
  }
  let best = -1;
  let near = Infinity;
  for (let i = 0; i < w * h; i++) {
    if (!done[i]) continue;
    const p = at(i);
    const d = Math.hypot(p.x - to.x, p.y - to.y) + cost[i]! * 0.001;
    if (d < near) [near, best] = [d, i];
  }
  if (best < 0) return [];
  const points: Point[] = [];
  for (let i = best; i >= 0; i = before[i]!) points.unshift(at(i));
  if (clear(level, points.at(-1)!, to, open)) points.push(to);
  const corners: Point[] = [];
  let here: Point = from;
  for (let i = 0; i < points.length; ) {
    let far = i;
    for (let k = points.length - 1; k > i; k--)
      if (clear(level, here, points[k]!, open)) {
        far = k;
        break;
      }
    here = points[far]!;
    corners.push(here);
    i = far + 1;
  }
  return corners;
}
