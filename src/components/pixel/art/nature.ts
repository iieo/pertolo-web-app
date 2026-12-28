import { INK, R, type RampName } from './palette';
import { clamp, hash, noise, Pixels, randomFrom, step, type Ramp, type RGB } from './pixels';

interface Clump {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

/** Leaves as overlapping clumps, lit from the upper left, with a dark seam under each clump. */
function foliage(
  p: Pixels,
  clumps: readonly Clump[],
  r: Ramp,
  seed: number,
  top: number,
  bottom: number,
): void {
  clumps.forEach((c, n) => {
    p.ellipse(c.x, c.y, c.rx, c.ry, (nx, ny, x, y) => {
      const d = nx * nx + ny * ny;
      if (d > 0.8 + hash(x >> 1, y >> 1, seed + n) * 0.3) return null;
      const height = clamp((y - top) / (bottom - top));
      let i = 2.95 - nx * 0.8 - ny * 1.45 - height * 0.95;
      const leaf = hash((x + ((y >> 1) & 1) * 2) >> 2, y >> 1, seed + 7);
      if (leaf > 0.72) i += 0.9;
      else if (leaf < 0.26) i -= 0.9;
      if (d > 0.66 && ny > -0.05) i -= 1.6;
      return step(r, clamp(i, 0, 5));
    });
  });
}

function trunk(
  p: Pixels,
  cx: number,
  top: number,
  bottom: number,
  half: number,
  r: Ramp,
  seed: number,
  birch: boolean,
): void {
  for (let y = top; y <= bottom; y++) {
    const flare = y > bottom - 5 ? (y - bottom + 5) * 0.55 : 0;
    const w = half + flare;
    for (let x = Math.round(cx - w); x <= cx + w; x++) {
      const side = (x - cx) / w;
      let i = 2.6 - side * 1.5;
      if (birch) {
        if (hash(x >> 2, y >> 1, seed) > 0.86) i = 0.4;
      } else if (noise(x / 1.4, y / 7, seed) > 0.62) i -= 1.2;
      if (y < top + 7) i -= 1.3;
      p.set(x, y, step(r, i));
    }
  }
}

export type TreeKind = 'oak' | 'birch' | 'pine' | 'rust';

/** The foot of the trunk stands at the middle of the lower edge. */
export function paintTree(kind: TreeKind, seed: number): Pixels {
  const next = randomFrom(seed);
  if (kind === 'pine') {
    const p = new Pixels(56, 104);
    trunk(p, 28, 84, 101, 3.2, R.bark, seed, false);
    const tiers = 7;
    for (let t = tiers - 1; t >= 0; t--) {
      const y0 = 2 + t * 11.5;
      const h = 21;
      const half = 6 + t * 3.1;
      for (let y = 0; y < h; y++) {
        const w = 1 + (half * (y + 1)) / h;
        for (let x = Math.round(-w); x <= w; x++) {
          const jag = hash((x + 90) >> 1, t, seed) * 6;
          if (y > h - jag) continue;
          const side = x / w;
          let i = 2.7 - side * 0.9 - (1 - y / h) * -0.4 - t * 0.12;
          if (y < 6 && t > 0) i -= 1.5;
          if (hash((x + 90 + (y >> 1)) >> 1, y >> 1, seed + t) > 0.7) i += 0.9;
          if (y > h - jag - 2) i -= 0.9;
          p.set(28 + x, Math.round(y0 + y), step(R.pine, i));
        }
      }
    }
    return p.outline(INK);
  }
  const birch = kind === 'birch';
  const w = birch ? 58 : 80;
  const h = birch ? 88 : 90;
  const p = new Pixels(w, h);
  const cx = w / 2;
  const crownH = birch ? 54 : 58;
  trunk(p, cx, crownH - 14, h - 3, birch ? 2.6 : 4.4, birch ? R.paper : R.bark, seed, birch);
  if (!birch) {
    p.line(cx - 2, crownH + 6, cx - 13, crownH - 8, step(R.bark, 1), 2);
    p.line(cx + 2, crownH + 4, cx + 12, crownH - 9, step(R.bark, 1), 2);
  }
  const clumps: Clump[] = [];
  const rows = birch ? 5 : 4;
  for (let row = 0; row < rows; row++) {
    const t = row / (rows - 1);
    const spread = birch
      ? 0.35 + Math.sin(t * Math.PI * 0.9 + 0.25) * 0.65
      : 0.55 + Math.sin(t * Math.PI) * 0.45;
    const n = birch ? 2 + (row & 1) : 3 + (row > 0 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const at = n === 1 ? 0 : (k / (n - 1)) * 2 - 1;
      const rx = (birch ? 9.5 : 13) + next() * 3.5;
      clumps.push({
        x: cx + at * spread * (w / 2 - rx - 2) + (next() - 0.5) * 4,
        y: 13 + t * (crownH - 26) + Math.abs(at) * 4 + (next() - 0.5) * 3,
        rx,
        ry: (birch ? 8 : 10) + next() * 2.5,
      });
    }
  }
  foliage(p, clumps, R[kind], seed, 2, crownH);
  return p.outline(INK);
}

export function paintBush(seed: number, color: RampName = 'oak', bloom?: RGB): Pixels {
  const next = randomFrom(seed);
  const p = new Pixels(36, 24);
  const clumps: Clump[] = [
    { x: 11, y: 11 + next() * 2, rx: 8.5, ry: 7 },
    { x: 24, y: 10 + next() * 2, rx: 9, ry: 7.5 },
    { x: 8, y: 16, rx: 6.5, ry: 5.5 },
    { x: 18, y: 15, rx: 9.5, ry: 6.5 },
    { x: 28, y: 16, rx: 6.5, ry: 5.5 },
  ];
  foliage(p, clumps, R[color], seed, 2, 24);
  if (bloom) {
    for (let i = 0; i < 9; i++) {
      const x = 5 + Math.floor(next() * 26);
      const y = 5 + Math.floor(next() * 13);
      if (!p.alpha(x, y) || !p.alpha(x + 1, y + 1)) continue;
      p.set(x, y, [255, 246, 226]);
      p.set(x + 1, y, bloom);
      p.set(x, y + 1, bloom);
      p.set(x + 1, y + 1, [bloom[0] * 0.62, bloom[1] * 0.5, bloom[2] * 0.66]);
    }
  }
  return p.outline(INK);
}

/** Grass blades without an outline, they should melt into the meadow. */
export function paintTuft(seed: number, color: 'grass' | 'reed' = 'grass', bloom?: RGB): Pixels {
  const next = randomFrom(seed);
  const tall = color === 'reed' ? 24 : 15;
  const p = new Pixels(20, tall + 4);
  const r = R[color];
  const blades = 11;
  for (let b = 0; b < blades; b++) {
    const x0 = 4 + (b / (blades - 1)) * 12;
    const lean = (x0 - 10) * 0.3 + (next() - 0.5) * 3;
    const h = tall * (0.45 + next() * 0.55) * (1 - Math.abs(x0 - 10) / 18);
    const base = 1 + next() * 1.4;
    for (let y = 0; y < h; y++) {
      const t = y / h;
      p.set(x0 + lean * t * t, tall + 2 - y, step(r, base + t * 2.6));
    }
    if (bloom && b % 3 === 1) {
      const x = Math.round(x0 + lean);
      const y = Math.round(tall + 2 - h);
      p.rect(x - 1, y - 1, 3, 2, bloom);
      p.set(x - 1, y - 1, [255, 246, 226]);
      p.set(x + 1, y, [bloom[0] * 0.65, bloom[1] * 0.55, bloom[2] * 0.7]);
    }
  }
  return p;
}

export function paintStones(seed: number): Pixels {
  const next = randomFrom(seed);
  const p = new Pixels(30, 17);
  const heap = [
    { x: 10 + next() * 2, y: 9, rx: 8, ry: 6 },
    { x: 21 + next() * 2, y: 11, rx: 6, ry: 4.5 },
  ];
  for (const s of heap) {
    p.ellipse(s.x, s.y, s.rx, s.ry, (nx, ny, x, y) => {
      if (nx * nx + ny * ny > 0.85 + hash(x >> 2, y >> 1, seed) * 0.2) return null;
      let i = ny < -0.35 ? 4 : nx < -0.15 ? 3 : nx > 0.45 ? 1 : 2;
      if (ny > 0.55) i -= 1;
      if (ny < -0.2 && hash(x >> 1, y >> 1, seed + 3) > 0.72)
        return step(R.grass, 2.4 + hash(x, y, seed));
      return step(R.stone, i);
    });
    p.line(s.x + 1, s.y - 3, s.x + 3, s.y + 2, step(R.stone, 0.8));
  }
  return p.outline(INK);
}
