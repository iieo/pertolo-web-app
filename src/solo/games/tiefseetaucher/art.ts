import { INK, R, type RampName } from '@/components/pixel/art/palette';
import {
  clamp,
  hash,
  hex,
  mixRgb,
  noise,
  Pixels,
  type Ramp,
  type RGB,
  SHINE,
  step,
} from '@/components/pixel/art/pixels';

import type { AnimalId, FindId, Levels, RelicId, TreasureId } from './data';

/** Everything in the sea, painted by code. All animals look to the right. */

const c = (name: RampName, tone: number): RGB => step(R[name], tone);
const DARK = hex('0d1526');

export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (v) => (v + 0.5) / 16,
);
export const dither = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)]!;

export interface Sheet {
  paint: () => Pixels;
  /** Pictures next to each other, all of the same width. */
  frames: number;
}

export function strip(w: number, h: number, frames: number, paint: (p: Pixels, i: number) => void) {
  const all = new Pixels(w * frames, h);
  for (let i = 0; i < frames; i++) {
    const p = new Pixels(w, h);
    paint(p, i);
    all.blit(p.outline(INK), i * w, 0);
  }
  return all;
}

// Fish

interface FishPlan {
  /** Body without the tail. */
  long: number;
  high: number;
  /** Where the body is highest, 0 nose to 1 tail, and how thick the stem before the tail is. */
  peak: number;
  stem: number;
  ramp: Ramp;
  belly?: Ramp;
  tail: number;
  tailShape?: 'fork' | 'round' | 'moon';
  fin?: RGB;
  /** Back fin: from, to (0 to 1 from the nose), height. */
  back?: readonly [number, number, number];
  under?: readonly [number, number, number];
  mark?: (u: number, v: number, x: number, y: number) => RGB | null;
  eye?: RGB;
  eyeAt?: readonly [number, number];
  eyeSize?: number;
}

const bodyAt = (plan: FishPlan, u: number) => {
  const { peak, stem } = plan;
  if (u <= peak) return Math.sqrt(Math.max(0, 1 - ((peak - u) / peak) ** 2));
  const t = (u - peak) / (1 - peak);
  return stem + (1 - stem) * (0.5 + 0.5 * Math.cos(t * Math.PI));
};

/** `sway` 0 to 1 is the beat of the tail. The nose ends at `nose`. */
function fish(p: Pixels, nose: number, cy: number, plan: FishPlan, sway: number) {
  const { long, high, ramp } = plan;
  const fin = plan.fin ?? step(ramp, 2);
  const half = high / 2;
  const end = nose - long;
  const wag = Math.max(1, Math.round(plan.tail * (0.55 + 0.45 * sway)));
  for (let i = 0; i < wag; i++) {
    const t = (i + 1) / wag;
    const spread =
      plan.tailShape === 'round'
        ? half * (0.35 + 0.35 * Math.sin(t * 2.4))
        : half * (plan.stem + (plan.tailShape === 'moon' ? 1.05 : 0.75) * t);
    const gap = plan.tailShape === 'round' ? -1 : (t - 0.45) * spread * 1.1;
    for (let y = -Math.round(spread); y <= Math.round(spread); y++)
      if (Math.abs(y) >= gap)
        p.set(end - i, cy + y, (i + Math.abs(y)) % 3 === 0 ? mixRgb(fin, INK, 0.2) : fin);
  }
  for (const [part, side] of [
    [plan.back, -1],
    [plan.under, 1],
  ] as const) {
    if (!part) continue;
    const [from, to, tall] = part;
    for (let x = Math.round(from * long); x <= to * long; x++) {
      const t = (x / long - from) / Math.max(0.01, to - from);
      const rise = tall * Math.sin(Math.min(1, t * 1.7 + 0.25) * Math.PI * 0.62) * (1 - t * 0.45);
      const edge = Math.round(half * bodyAt(plan, x / long));
      for (let k = 0; k <= Math.round(rise); k++)
        p.set(nose - x, cy + side * (edge + k), x % 3 === 0 ? mixRgb(fin, INK, 0.22) : fin);
    }
  }
  for (let x = 0; x <= long; x++) {
    const u = x / long;
    const hh = half * bodyAt(plan, u);
    for (let y = -Math.round(hh); y <= Math.round(hh); y++) {
      const v = hh < 0.5 ? 0 : y / hh;
      const tone = v < -0.55 ? 1.8 : v < -0.1 ? 2.8 : v < 0.4 ? 3.6 : 4.4;
      const under = plan.belly && v > 0.25;
      let color = under ? step(plan.belly!, 3 + v) : step(ramp, tone);
      const own = plan.mark?.(u, v, x, y);
      if (own) color = v < -0.55 ? mixRgb(own, INK, 0.22) : own;
      p.set(nose - x, cy + y, color);
    }
  }
  const [ex, ey] = plan.eyeAt ?? [0.16, -0.25];
  const size = plan.eyeSize ?? 1;
  const x = Math.round(nose - ex * long);
  const y = Math.round(cy + ey * half);
  p.rect(x - size, y - size, size + 1, size + 1, plan.eye ?? c('cream', 5));
  p.rect(x, y, 1, 1, DARK);
  if (size > 1) p.rect(x - 1, y - 1, 2, 2, DARK);
}

const SWAY = [1, 0.6, 0.2, 0.6] as const;
const swim =
  (
    w: number,
    h: number,
    nose: number,
    cy: number,
    plan: FishPlan,
    more?: (p: Pixels, i: number) => void,
  ) =>
  () =>
    strip(w, h, 4, (p, i) => {
      fish(p, nose, cy, plan, SWAY[i]!);
      more?.(p, i);
    });

const bands =
  (at: readonly (readonly [number, number])[], color: RGB) =>
  (u: number): RGB | null =>
    at.some(([a, b]) => u >= a && u <= b) ? color : null;

const spots =
  (size: number, share: number, color: RGB, seed: number) =>
  (_u: number, _v: number, x: number, y: number): RGB | null =>
    hash(Math.floor(x / size), Math.floor((y + 40) / size), seed) < share ? color : null;

function line(p: Pixels, points: readonly (readonly [number, number])[], color: RGB, width = 1) {
  for (let i = 1; i < points.length; i++)
    p.line(points[i - 1]![0], points[i - 1]![1], points[i]![0], points[i]![1], color, width);
}

const eelBody = (ramp: Ramp, dots: RGB | null, open: boolean) => () => {
  // Head and a long neck to the left. The painter shows as much as sticks out of the hole.
  const p = new Pixels(64, 16);
  for (let x = 0; x < 52; x++) {
    const wave = Math.round(Math.sin(x / 7) * 1.2);
    for (let y = -4; y <= 4; y++) {
      const spot = dots && hash(x >> 1, (y + 9) >> 1, 5) < 0.28;
      p.set(x, 8 + wave + y, spot ? dots : step(ramp, y < -2 ? 1.6 : y < 1 ? 2.8 : 3.8));
    }
  }
  const gape = open ? 3 : 1;
  for (let x = 0; x < 12; x++) {
    const h = 5 - Math.max(0, x - 6) * 0.55;
    for (let y = 1; y <= h; y++) {
      p.set(50 + x, 8 - gape + 1 - y, step(ramp, y > h - 2 ? 1.8 : 3));
      p.set(50 + x, 8 + gape - 2 + y, step(ramp, 3.6));
    }
  }
  if (open) {
    p.rect(52, 6, 8, 4, c('berry', 1));
    for (let x = 54; x < 62; x += 2) {
      p.set(x, 6, c('cream', 5));
      p.set(x, 10, c('cream', 5));
    }
  }
  p.rect(54, open ? 2 : 4, 2, 2, c('honey', 4));
  p.set(55, open ? 3 : 5, DARK);
  return p.outline(INK);
};

// Animals

const jellyfish = (ramp: Ramp, arms: number, shine: boolean) => () => {
  const p = strip(18, 26, 4, (q, i) => {
    const wide = [7, 6, 5, 6][i]!;
    const tall = [5, 6, 7, 6][i]!;
    q.ellipse(8.5, 8, wide, tall, (nx, ny) =>
      ny > 0.35 ? null : step(ramp, 4.4 - (ny + 0.9) * 1.4 + nx * -0.5),
    );
    for (let x = Math.round(8.5 - wide); x <= 8.5 + wide; x += 2) q.set(x, 11, step(ramp, 5));
    for (let a = 0; a < arms; a++) {
      const x0 = 8.5 - wide + 2 + (a * (wide * 2 - 4)) / Math.max(1, arms - 1);
      for (let y = 0; y < 11 - (a % 2) * 3; y++)
        q.set(x0 + Math.sin(y / 2 + i * 1.57 + a) * 1.2, 12 + y, step(ramp, y % 3 === 0 ? 4 : 3));
    }
  });
  if (shine) for (let i = 3; i < p.data.length; i += 4) if (p.data[i]) p.data[i] = SHINE;
  return p;
};

function tentacles(p: Pixels, x: number, y: number, ramp: Ramp, i: number, long: number) {
  for (let a = 0; a < 6; a++) {
    const side = a - 2.5;
    for (let k = 0; k < long; k++) {
      const px = x + side * 1.4 + (side * k) / 3.4 + Math.sin(k / 2.2 + i * 1.57 + a) * 0.9;
      p.rect(
        Math.round(px),
        y + k - Math.round((Math.abs(side) * k) / 6),
        k < 4 ? 2 : 1,
        1,
        step(ramp, a % 2 ? 2.4 : 3.2),
      );
    }
  }
}

const crab = (ramp: Ramp, hairy: boolean) => () =>
  strip(22, 13, 2, (p, i) => {
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++)
        line(
          p,
          [
            [10.5 + s * 4, 8],
            [10.5 + s * (7 + k), 7 + k],
            [10.5 + s * (6 + k * 1.4), 11 - ((k + i) % 2)],
          ],
          step(ramp, 2),
        );
      line(
        p,
        [
          [10.5 + s * 4, 6],
          [10.5 + s * 7, 3 + i],
        ],
        step(ramp, 3),
      );
      p.ellipse(10.5 + s * 8, 3 + i, 2, 1.6, step(ramp, 3.4));
      if (hairy)
        for (let k = 0; k < 7; k++)
          p.set(10.5 + s * (4 + (k % 4)), 5 + ((k * 3) % 5) + (k % 2), c('cream', 5));
    }
    p.ellipse(10.5, 7, 5, 3, (nx, ny) => step(ramp, 3.4 - ny * 1.2 - nx * 0.3));
    p.set(9, 5, DARK);
    p.set(12, 5, DARK);
  });

export const ANIMAL_ART: Record<AnimalId, Sheet> = {
  clown: {
    frames: 4,
    paint: swim(15, 11, 13, 5, {
      long: 9,
      high: 6,
      peak: 0.45,
      stem: 0.4,
      tail: 3,
      tailShape: 'round',
      ramp: R.rust,
      fin: c('rust', 3),
      back: [0.3, 0.8, 1],
      under: [0.5, 0.8, 1],
      mark: bands(
        [
          [0.26, 0.38],
          [0.58, 0.68],
        ],
        c('paper', 5),
      ),
    }),
  },
  butterfly: {
    frames: 4,
    paint: swim(16, 16, 14, 8, {
      long: 10,
      high: 9,
      peak: 0.55,
      stem: 0.25,
      tail: 3,
      tailShape: 'round',
      ramp: R.honey,
      fin: c('honey', 3),
      back: [0.35, 0.95, 2],
      under: [0.45, 0.95, 2],
      mark: (u) => (u > 0.12 && u < 0.24 ? INK : u > 0.88 ? c('paper', 5) : u > 0.76 ? INK : null),
      eye: INK,
    }),
  },
  turtle: {
    frames: 4,
    paint: () =>
      strip(34, 22, 4, (p, i) => {
        const flap = [-3, 0, 3, 0][i]!;
        p.ellipse(28, 10, 4, 3, (_, ny) => c('oak', 4 - ny));
        p.rect(29, 9, 2, 2, INK);
        for (let k = 0; k < 10; k++)
          p.rect(22 - k, 12 + Math.round((k * (3 + flap)) / 6), 2, 3, c('oak', k % 3 ? 3 : 2));
        for (let k = 0; k < 6; k++)
          p.rect(8 - k, 13 + Math.round((k * -flap) / 6), 2, 2, c('oak', 2));
        p.ellipse(16, 10, 10, 6, (nx, ny, x, y) => {
          if (ny > 0.55) return c('sand', 3);
          const seam = (x + (y >> 2) * 3) % 7 === 0 || y % 5 === 0;
          return seam ? c('bark', 1) : c('bark', 3.6 - ny * 1.4 - nx * 0.4);
        });
      }),
  },
  jelly: { frames: 4, paint: jellyfish(R.berry, 5, false) },
  puffer: {
    frames: 4,
    // The painter picks the frame: 0 slim to 3 round.
    paint: () =>
      strip(26, 26, 4, (p, i) => {
        const r = [5, 7, 9, 10][i]!;
        const long = [8, 9, 10, 10][i]!;
        for (let k = 0; k < 4; k++) p.rect(12 - long - k + 1, 13 - k, 1, k * 2 + 1, c('honey', 2));
        if (i > 0)
          for (let a = 0; a < 16; a++) {
            const w = (a / 16) * Math.PI * 2;
            const far = r + i;
            line(
              p,
              [
                [13, 13],
                [13 + Math.cos(w) * (far - r + long), 13 + Math.sin(w) * far],
              ],
              c('sand', 4),
            );
          }
        p.ellipse(13, 13, long, r, (nx, ny, x, y) =>
          ny > 0.3
            ? c('paper', 4.6 - ny * 0.6)
            : hash(x >> 1, y >> 1, 3) < 0.2
              ? c('bark', 2)
              : c('honey', 3.4 - ny),
        );
        p.rect(13 + long - 4, 10, 3, 3, c('paper', 5));
        p.rect(13 + long - 3, 11, 2, 2, INK);
        p.rect(13 + long - 1, 14, 2, 1, INK);
      }),
  },
  seahorse: {
    frames: 2,
    paint: () =>
      strip(12, 20, 2, (p, i) => {
        const ramp = R.honey;
        p.ellipse(6, 4, 2.6, 2.6, (_, ny) => step(ramp, 3.6 - ny));
        p.rect(8, 4, 3, 2, step(ramp, 3));
        p.rect(4, 0, 1, 2, step(ramp, 4));
        p.rect(6, 0, 1, 1, step(ramp, 4));
        p.ellipse(5, 9, 2.8, 4, (nx, ny, _x, y) =>
          step(ramp, (y % 2 ? 3.4 : 2.4) - nx * 0.6 - ny * 0.2),
        );
        line(
          p,
          [
            [4, 13],
            [4, 16],
            [6, 18],
            [8, 17],
            [7, 15],
          ],
          step(ramp, 2.6),
          1,
        );
        p.rect(1 + i, 8, 2, 3, c('cream', 4));
        p.set(7, 3, INK);
      }),
  },
  sardine: {
    frames: 4,
    paint: swim(15, 8, 13, 4, {
      long: 9,
      high: 4,
      peak: 0.35,
      stem: 0.3,
      tail: 3,
      ramp: R.ice,
      fin: c('sky', 3),
      mark: (_u, v) => (v < -0.3 ? c('sky', 2) : null),
    }),
  },
  ray: {
    frames: 4,
    paint: () =>
      strip(42, 18, 4, (p, i) => {
        const beat = [-5, -1, 4, 0][i]!;
        line(
          p,
          [
            [2, 10],
            [12, 9],
          ],
          c('fur', 2),
          1,
        );
        p.ellipse(24, 9, 12, 3.6, (_, ny) => (ny > 0.35 ? c('paper', 4) : c('fur', 3 - ny)));
        for (let k = 0; k < 12; k++) {
          const y = 9 + Math.round((beat * k * k) / 144);
          p.rect(
            20 - Math.round(k * 0.5),
            y - (k > 8 ? 0 : 1),
            9 - Math.round(k * 0.6),
            2,
            c('fur', k > 7 ? 2 : 3),
          );
          if (k % 3 === 0) p.set(22 - (k >> 1), y - 1, c('paper', 4));
        }
        p.rect(33, 7, 2, 2, c('paper', 5));
        p.set(34, 8, INK);
      }),
  },
  moray: { frames: 1, paint: eelBody(R.grass, c('bark', 1), false) },
  octopus: {
    frames: 4,
    paint: () =>
      strip(28, 26, 4, (p, i) => {
        tentacles(p, 14, 13, R.rust, i, 11);
        p.ellipse(13.5, 8, 7, 7, (nx, ny, x, y) =>
          hash(x >> 1, y >> 1, 8) < 0.12 ? c('rust', 5) : c('rust', 3.2 - ny * 1.1 - nx * 0.4),
        );
        for (const x of [11, 17]) {
          p.rect(x, 10, 3, 3, c('honey', 5));
          p.rect(x, 11, 3, 1, INK);
        }
      }),
  },
  grouper: {
    frames: 4,
    paint: swim(38, 24, 35, 12, {
      long: 25,
      high: 15,
      peak: 0.42,
      stem: 0.32,
      tail: 6,
      tailShape: 'round',
      ramp: R.bark,
      fin: c('bark', 2),
      back: [0.28, 0.9, 4],
      under: [0.55, 0.85, 4],
      mark: spots(2, 0.18, c('sand', 4), 4),
      eyeSize: 2,
    }),
  },
  lobster: {
    frames: 2,
    paint: () =>
      strip(28, 14, 2, (p, i) => {
        const ramp = R.berry;
        for (let k = 0; k < 4; k++)
          line(
            p,
            [
              [10 + k * 3, 9],
              [9 + k * 3 + ((k + i) % 2), 12],
            ],
            step(ramp, 2),
          );
        for (let k = 0; k < 5; k++)
          p.ellipse(4 + k * 2, 8 - k * 0.2, 2.2, 2.4, (_, ny) =>
            step(ramp, 3 - ny + (k % 2) * 0.6),
          );
        p.ellipse(16, 7, 5, 3, (_, ny) => step(ramp, 3.4 - ny));
        line(
          p,
          [
            [19, 5],
            [26, 1 + i],
          ],
          step(ramp, 4),
        );
        line(
          p,
          [
            [20, 8],
            [23, 8],
          ],
          step(ramp, 3),
        );
        p.ellipse(25, 8, 2, 2.4, step(ramp, 4));
        p.set(26, 8, INK);
        p.set(19, 6, INK);
      }),
  },
  sunfish: {
    frames: 4,
    paint: () =>
      strip(38, 50, 4, (p, i) => {
        const lean = [-2, 0, 2, 0][i]!;
        for (let k = 0; k < 13; k++) {
          p.rect(12 + lean * (k > 7 ? 1 : 0) - (k >> 2), 13 - k, 6 - (k >> 2), 1, c('stone', 2));
          p.rect(12 - lean * (k > 7 ? 1 : 0) - (k >> 2), 36 + k, 6 - (k >> 2), 1, c('stone', 2));
        }
        p.ellipse(19, 25, 14, 13, (nx, ny, x, y) => {
          if (nx < -0.75) return c('stone', y % 3 ? 2 : 3);
          return hash(x >> 1, y >> 1, 6) < 0.12
            ? c('stone', 5)
            : c('stone', 3.6 + ny * 0.8 + nx * 0.4);
        });
        p.rect(27, 20, 3, 3, c('paper', 5));
        p.rect(28, 21, 2, 2, INK);
        p.rect(32, 25, 2, 2, c('berry', 1));
        for (let k = 0; k < 4; k++) p.rect(17 - k, 24 - (k >> 1), 1, 3, c('stone', 2));
      }),
  },
  shark: {
    frames: 4,
    paint: swim(
      50,
      22,
      47,
      11,
      {
        long: 35,
        high: 10,
        peak: 0.36,
        stem: 0.16,
        tail: 9,
        tailShape: 'moon',
        ramp: R.fur,
        belly: R.paper,
        fin: c('fur', 2),
        back: [0.36, 0.54, 6],
        under: [0.34, 0.5, 5],
        mark: (u, v) =>
          u > 0.21 && u < 0.32 && Math.round(u * 35) % 2 === 0 && Math.abs(v) < 0.5
            ? c('fur', 1)
            : null,
        eyeAt: [0.1, -0.3],
      },
      (p) => p.rect(40, 14, 4, 1, INK),
    ),
  },
  conger: { frames: 1, paint: eelBody(R.fur, null, false) },
  lantern: {
    frames: 4,
    paint: swim(
      15,
      9,
      13,
      4,
      {
        long: 9,
        high: 5,
        peak: 0.3,
        stem: 0.25,
        tail: 3,
        ramp: R.sky,
        eyeSize: 2,
        eyeAt: [0.2, -0.1],
      },
      (p) => {
        for (let x = 5; x < 12; x += 2) p.set(x, 6, hex('9df5e2'), SHINE);
      },
    ),
  },
  vampire: {
    frames: 4,
    paint: () =>
      strip(22, 26, 4, (p, i) => {
        const wide = [8, 7, 6, 7][i]!;
        p.ellipse(10.5, 8, 6, 7, (_, ny) => c('berry', 2.6 - ny));
        for (let y = 0; y < 11; y++)
          for (let x = -wide; x <= wide; x++) {
            if (Math.abs(x) > wide - (y > 7 ? Math.abs(x) % 4 : 0)) continue;
            if (y > 7 && (x + 20) % 4 === 0) continue;
            p.set(10.5 + x, 12 + y, c('berry', (x + 20) % 4 === 0 ? 2.6 : 1.4));
          }
        for (const s of [-1, 1]) {
          p.rect(10 + s * 8 - (s < 0 ? 1 : 0), 4 + (i % 2), 3, 2, c('berry', 3));
          p.rect(10 + s * 3, 8, 3, 3, hex('8fd8ff'), SHINE);
          p.set(11 + s * 3, 9, INK);
        }
      }),
  },
  nautilus: {
    frames: 2,
    paint: () =>
      strip(24, 21, 2, (p, i) => {
        for (let k = 0; k < 6; k++)
          line(
            p,
            [
              [16, 13 + (k >> 1)],
              [21 + (k % 2), 12 + k + ((k + i) % 2)],
            ],
            c('cream', 3),
          );
        p.ellipse(10.5, 10, 9, 8.5, (nx, ny) => {
          const a = Math.atan2(ny, nx);
          const r = Math.hypot(nx, ny);
          return Math.sin(a * 5 + r * 7) > 0.35 && ny < 0.35
            ? c('rust', 2)
            : c('cream', 4.6 - ny * 0.6);
        });
        p.ellipse(9, 10, 2, 2, c('bark', 2));
        p.rect(16, 9, 3, 3, c('cream', 5));
        p.rect(17, 10, 1, 1, INK);
      }),
  },
  angler: {
    frames: 4,
    // 0 and 1 waiting, 2 warning, 3 biting
    paint: () =>
      strip(36, 32, 4, (p, i) => {
        const gape = [1, 1, 4, 6][i]!;
        for (let k = 0; k < 6; k++) p.rect(7 - k, 19 - k + (i % 2), 1, k * 2 + 1, c('plum', 1));
        p.ellipse(18, 19, 12, 10, (nx, ny, x, y) => {
          if (nx > 0.15 && Math.abs(y - 21) < gape * (nx + 0.35)) return c('berry', 0);
          return hash(x >> 1, y >> 1, 2) < 0.14 ? c('plum', 3) : c('plum', 1.9 - ny * 0.8);
        });
        for (let x = 20; x < 30; x += 2) {
          const g = Math.round(gape * ((x - 18) / 12 + 0.35));
          p.rect(x, 21 - g, 1, 2, c('cream', 5));
          p.rect(x, 20 + g, 1, 2, c('cream', 5));
        }
        p.rect(21, 13, 2, 2, c('honey', 5), SHINE);
        line(
          p,
          [
            [17, 10],
            [20, 4],
            [27, 3],
            [30, 6],
          ],
          c('plum', 3),
        );
        p.ellipse(30, 7, 1.6, 1.6, hex('fff3b0'));
        for (let y = 5; y < 10; y++)
          for (let x = 28; x < 33; x++)
            if (p.alpha(x, y) && p.at(x, y)[0] > 250) p.set(x, y, hex('fff3b0'), SHINE);
      }),
  },
  viper: {
    frames: 4,
    paint: swim(
      40,
      16,
      36,
      8,
      {
        long: 28,
        high: 7,
        peak: 0.16,
        stem: 0.2,
        tail: 5,
        ramp: R.sky,
        fin: c('sky', 1),
        back: [0.2, 0.34, 4],
        under: [0.78, 0.95, 2],
        mark: (_u, v) => (v > 0.5 ? c('sky', 1) : v < 0 ? c('sky', 1) : null),
        eye: hex('ffe28a'),
      },
      (p) => {
        for (let k = 0; k < 4; k++) p.rect(29 + k * 2, 8, 1, 4 - (k % 2), c('cream', 5));
        for (let x = 6; x < 30; x += 3) p.set(x, 10, hex('7ff0ff'), SHINE);
      },
    ),
  },
  dumbo: {
    frames: 4,
    paint: () =>
      strip(24, 22, 4, (p, i) => {
        const flap = [-2, 0, 2, 0][i]!;
        for (const s of [-1, 1])
          p.ellipse(11.5 + s * 8, 6 + flap, 3, 2.4, (_, ny) => c('rust', 4 - ny));
        tentacles(p, 11, 12, R.rust, i, 7);
        p.ellipse(11.5, 8, 6, 6, (nx, ny) => c('rust', 4 - ny * 0.8 - nx * 0.3));
        p.rect(8, 8, 2, 3, INK);
        p.rect(14, 8, 2, 3, INK);
      }),
  },
  yeti: { frames: 2, paint: crab(R.cream, true) },
  isopod: {
    frames: 2,
    paint: () =>
      strip(24, 11, 2, (p, i) => {
        for (let k = 0; k < 6; k++) p.rect(4 + k * 3 + ((k + i) % 2), 8, 1, 2, c('plum', 3));
        p.ellipse(11.5, 6, 9.5, 4.4, (_nx, ny, x) =>
          ny > 0.55 ? null : c('plum', (x % 3 === 0 ? 2 : 4) - ny * 0.6),
        );
        p.rect(18, 4, 2, 2, INK);
        line(
          p,
          [
            [20, 5],
            [23, 3 + i],
          ],
          c('plum', 4),
        );
      }),
  },
  gulper: {
    frames: 3,
    // 0 closed, 1 opening, 2 wide open
    paint: () =>
      strip(52, 28, 3, (p, i) => {
        const gape = [2, 6, 11][i]!;
        for (let x = 0; x < 30; x++) {
          const thick = 1 + x / 9;
          for (let y = -thick; y <= thick; y++)
            p.set(x, 14 + Math.sin(x / 5) * 2 + y, c('iron', 2.4 - y * 0.3));
        }
        p.set(1, 14, hex('ff9ad0'), SHINE);
        p.set(0, 14, hex('ff9ad0'), SHINE);
        p.ellipse(36, 14, 14, gape + 2, (nx, ny) =>
          Math.abs(ny) > 0.74 || nx < -0.6 ? c('iron', 3) : c('berry', 0),
        );
        p.rect(44, 14 - gape - 1, 2, 2, hex('bff7ff'), SHINE);
      }),
  },
  squid: {
    frames: 4,
    paint: () =>
      strip(78, 28, 4, (p, i) => {
        const ramp = R.berry;
        // It swims with the tip of the mantle first, so the arms trail behind.
        for (let a = 0; a < 8; a++)
          for (let k = 0; k < 30 - (a % 3) * 4; k++)
            p.rect(
              34 - k,
              9 + a * 1.4 + Math.sin(k / 4 + i * 1.57 + a) * (1 + k / 12),
              1,
              k < 14 ? 2 : 1,
              step(ramp, a % 2 ? 2.4 : 3.4),
            );
        p.ellipse(39, 14, 7, 6, (_, ny) => step(ramp, 3.4 - ny));
        for (let x = 0; x < 28; x++) {
          const h = 7 * Math.sqrt(1 - (x / 28) ** 1.7);
          for (let y = -h; y <= h; y++)
            p.set(45 + x, 14 + y, step(ramp, y < -h / 2 ? 2.6 : y < h / 2 ? 3.4 : 4.2));
        }
        for (let k = 0; k < 8; k++)
          for (const s of [-1, 1]) p.rect(63 + k, 14 + s * (10 - k), 1, 5, step(ramp, 2.6));
        p.ellipse(39, 13, 3, 3, c('honey', 5));
        p.rect(39, 11, 2, 4, INK);
      }),
  },
};

export const eelOpen = {
  moray: eelBody(R.grass, c('bark', 1), true),
  conger: eelBody(R.fur, null, true),
} as const;

// Treasure. Twelve by twelve texels, the chest is wider.

type Stamp = readonly string[];
const KEY: Record<string, RGB> = {
  k: INK,
  w: c('paper', 5),
  W: c('cream', 3),
  y: c('honey', 4),
  Y: c('honey', 3),
  o: c('honey', 2),
  O: c('rust', 2),
  r: c('berry', 3),
  R: c('berry', 2),
  p: c('berry', 5),
  g: c('oak', 4),
  G: c('oak', 3),
  D: c('oak', 1),
  b: c('sky', 4),
  B: c('sky', 3),
  n: c('sky', 1),
  s: c('stone', 4),
  S: c('stone', 3),
  d: c('stone', 1),
  v: c('plum', 4),
  V: c('plum', 3),
  u: c('plum', 1),
  t: c('timber', 4),
  T: c('timber', 3),
  m: c('timber', 1),
  i: c('ice', 5),
  I: c('ice', 3),
  a: c('brass', 4),
  A: c('brass', 2),
};
export function stamp(rows: Stamp, shine = ''): Pixels {
  const p = new Pixels(rows[0]!.length, rows.length);
  rows.forEach((row, y) =>
    [...row].forEach((sign, x) => {
      const color = KEY[sign];
      if (color) p.set(x, y, color, shine.includes(sign) ? SHINE : undefined);
    }),
  );
  return p;
}

const LOOT: Record<TreasureId, Stamp> = {
  shell: [
    '............',
    '....kkkk....',
    '..kkpppprkk.',
    '.kwprprprpwk',
    '.kprprprprpk',
    '.kprprprprpk',
    '..kprprprpk.',
    '...kprprpk..',
    '....kpppk...',
    '...kwwwwwk..',
    '...kkkkkkk..',
    '............',
  ],
  glass: [
    '.....kk.....',
    '.....kgk....',
    '....kgwk....',
    '....kggk....',
    '...kgwGGk...',
    '..kgwgGGGk..',
    '..kgwgGGDk..',
    '..kgggGGDk..',
    '..kgGGGDDk..',
    '..kkGGDDkk..',
    '...kkkkkk...',
    '............',
  ],
  silver: [
    '............',
    '...kkkkkk...',
    '..kwwsssSk..',
    '.kwsSSSssSk.',
    '.kwSswwSsSk.',
    '.ksSswsSsSk.',
    '.ksSsssSsSk.',
    '.ksSsSSSsSk.',
    '.kSssssssdk.',
    '..kSSSSSdk..',
    '...kkkkkk...',
    '............',
  ],
  pearl: [
    '............',
    '............',
    '....kkkk....',
    '...kwwwWk...',
    '..kwiwwwWk..',
    '..kwwwwwWk..',
    '..kwwwwWpk..',
    '..kWwwWppk..',
    '...kWpppk...',
    '....kkkk....',
    '............',
    '............',
  ],
  amber: [
    '............',
    '....kkkk....',
    '...kyyyYk...',
    '..kywyYYok..',
    '.kywyYYYook.',
    '.kyyYYkYooOk',
    '.kyYYkYkooOk',
    '..kYYYkooOk.',
    '..kYYoooOOk.',
    '...kkoOOkk..',
    '.....kkk....',
    '............',
  ],
  jug: [
    '...kkkkkk...',
    '...kOttOk...',
    '....kTTk.kk.',
    '...kttTTkkTk',
    '..kttTTTTkkT',
    '.kttTTTTTmkT',
    '.kOOOOOOOOkk',
    '.kttTTTTTmk.',
    '.ktTTTTTmmk.',
    '..kTTTTmmk..',
    '...kkkkkk...',
    '............',
  ],
  gold: [
    '............',
    '...kkkkkk...',
    '..kwyyyYYk..',
    '.kwyoooyYYk.',
    '.kyoyyYoYYk.',
    '.kyoyYYoYok.',
    '.kyoyYYoYok.',
    '.kyyoooYYok.',
    '.kYYYYYYook.',
    '..kYYYoook..',
    '...kkkkkk...',
    '............',
  ],
  ring: [
    '....kkkk....',
    '...kiIBBk...',
    '...kIBBnk...',
    '....kBnk....',
    '...kkkkkk...',
    '..kyykkYYk..',
    '.kyk....kYk.',
    '.kyk....kok.',
    '.kyk....kok.',
    '..kYkkkkok..',
    '...kYYook...',
    '....kkkk....',
  ],
  plate: [
    '............',
    '...kkkkkk...',
    '..kwwwwwwk..',
    '.kwwBBBBwwk.',
    'kwwBwwwwBwWk',
    'kwBwwBBwwBWk',
    'kwBwBBBBwBWk',
    'kwwBwwwwBwWk',
    '.kwwBBBBwWk.',
    '..kwwwwWWk..',
    '...kkkkkk...',
    '............',
  ],
  compass: [
    '.....kk.....',
    '....kaak....',
    '...kkkkkk...',
    '..kaawwAAk..',
    '.kawwwrwwAk.',
    '.kawwrrwwAk.',
    '.kwwwkkwwwk.',
    '.kawwbbwwAk.',
    '.kAwwbwwwAk.',
    '..kAAwwAAk..',
    '...kkkkkk...',
    '............',
  ],
  cup: [
    '..kkkkkkkk..',
    '..kwwssSdk..',
    '.kkwsssSdkk.',
    'kskwssSSdkSk',
    'k.kwssSSdk.k',
    '.kkwsrsSdkk.',
    '...kwsSdk...',
    '....ksSk....',
    '.....ks.....',
    '....kwsk....',
    '...kwssSk...',
    '...kkkkkk...',
  ],
  chest: [
    '................',
    '...kkkkkkkkkk...',
    '..kttTTTTTTTmk..',
    '.kttTTTTTTTTmmk.',
    '.kaTTTTaaTTTTAk.',
    '.kkkkkkkkkkkkkk.',
    '.kATTTTaaTTTTAk.',
    '.kttTTkaakTTTmk.',
    '.kttTTTkkTTTTmk.',
    '.kATTTTTTTTTTAk.',
    '.kkkkkkkkkkkkkk.',
    '................',
  ],
  amethyst: [
    '............',
    '.....kk.....',
    '....kwvk....',
    '....kvVk.k..',
    '..k.kvVkkvk.',
    '.kvkwvVkvVk.',
    '.kvVkvVuvVk.',
    '.kvVkvVuVuk.',
    '.kvVuVVuVuk.',
    '.kkvuVuuukk.',
    '..kkkkkkkk..',
    '............',
  ],
  crystal: [
    '.....k......',
    '....kik.....',
    '....kiIk....',
    '...kiiIk.k..',
    '...kiIIkkik.',
    '.kkiiIBkiIk.',
    '.kikiIBkIBk.',
    '.kiIkIBkIBk.',
    '.kiIkIBBIBk.',
    '.kIIBIBBBBk.',
    '..kkkkkkkk..',
    '............',
  ],
  urn: [
    '...kkkkkk...',
    '...kAaaAk...',
    '....knnk....',
    '..kkaaaakk..',
    '.kakbBBnkAk.',
    '.kkbBBBnnkk.',
    '..kayayayk..',
    '..kbBBBnnk..',
    '..kbBBnnnk..',
    '...kBnnnk...',
    '...kaaAAk...',
    '...kkkkkk...',
  ],
  black: [
    '............',
    '............',
    '....kkkk....',
    '...kvVuuk...',
    '..kvwVuuuk..',
    '..kvVVuuuk..',
    '..kVVuuudk..',
    '..kuuuuudk..',
    '...kuuuuk...',
    '....kkkk....',
    '............',
    '............',
  ],
  nodule: [
    '............',
    '....kkkkk...',
    '...kSddddk..',
    '..kSdaddudk.',
    '.kSddddaddk.',
    '.kddadddddk.',
    '.kdddddaduk.',
    '..kdadddduk.',
    '..kkdddduuk.',
    '....kkkkkk..',
    '............',
    '............',
  ],
  mask: [
    '..kkkkkkkk..',
    '.kyyyyyYYok.',
    '.kywyyyYYok.',
    '.kykkyykkok.',
    '.kybBkkbBok.',
    '.kyyyyYYYok.',
    '.kyyyoYYYok.',
    '..kyyoYYok..',
    '..kykkkkok..',
    '...kyrrok...',
    '....kook....',
    '.....kk.....',
  ],
  seal: [
    '....kkkk....',
    '...kyyYok...',
    '...kykkok...',
    '....kyok....',
    '...kyyYok...',
    '..kyyyYYok..',
    '.kkkkkkkkkk.',
    '.kRrrrrrRRk.',
    '.kRrwwwrRRk.',
    '.kRRRRRRRuk.',
    '..kkkkkkkk..',
    '............',
  ],
  sapphire: [
    '............',
    '..kkkkkkkk..',
    '.kiwIbbBBnk.',
    'kiiwIbbBBnnk',
    'kkkkkkkkkkkk',
    '.kiIbbbBnnk.',
    '..kIbbBBnk..',
    '...kIbBnk...',
    '....kbBk....',
    '.....kk.....',
    '............',
    '............',
  ],
};
const GLOWING: Partial<Record<TreasureId, string>> = {
  crystal: 'iI',
  amethyst: 'w',
  sapphire: 'iw',
};

const RELIC: Record<RelicId, Stamp> = {
  duck: [
    '............',
    '....kkkk....',
    '...kyyyyk...',
    '...kyykykk..',
    '...kyyyrrrk.',
    '....kyyykk..',
    'k..kyyyyk...',
    'kkkyyyyyyk..',
    'kyyyYYYyyk..',
    '.kyyYYYYyk..',
    '..kyyyyyk...',
    '...kkkkk....',
  ],
  bottle: [
    '.........kk.',
    '........kTmk',
    '.......kbkk.',
    '......kbbk..',
    '....kkbwbk..',
    '...kbbwwbk..',
    '..kbwwwbbk..',
    '.kbwwtwbk...',
    '.kbwtwbbk...',
    '.kbbwbbk....',
    '..kbbbk.....',
    '...kkk......',
  ],
  pipe: [
    '............',
    '.........kkk',
    '........ktTk',
    '.......ktTk.',
    '.kkkkk.kTk..',
    '.kttTk.kTk..',
    '.ktTmkkTk...',
    '.ktTmTTk....',
    '.kTTmmk.....',
    '..kkkk......',
    '............',
    '............',
  ],
  doll: [
    '....kkkk....',
    '...koooOk...',
    '..kowwwwOk..',
    '..kwkwwkwk..',
    '..kwwrrwwk..',
    '...kwwwwk...',
    '...krrrRk...',
    '..kwrrrRwk..',
    '.kwkrrrRkwk.',
    '..kkrrRRkk..',
    '...kwkkwk...',
    '...kk..kk...',
  ],
  sextant: [
    '.....kk.....',
    '....kaak....',
    '....kaAk....',
    '...kakkAk...',
    '...kak.kAk..',
    '..kakaakAk..',
    '..kak..kkAk.',
    '.kakkkkkkAk.',
    '.kaaaaaaAAk.',
    '.kkkkkkkkkk.',
    '..kiik......',
    '...kk.......',
  ],
  musicbox: [
    '............',
    '..kkkkkkkk..',
    '.kttTTTTmmk.',
    '.kttpwpTTmk.',
    '.kkkkkkkkkk.',
    '.kaakakakAk.',
    '.kkkkkkkkkkk',
    '.kttTTTTmmka',
    '.ktTTaaTTmkk',
    '.kttTTTTmmk.',
    '..kkkkkkkk..',
    '............',
  ],
  tooth: [
    '............',
    '...kkkkkk...',
    '..kmmTTmmk..',
    '.kwwwwwwWWk.',
    '.kwwwwwwWSk.',
    '..kwwwwWSk..',
    '..kwwwwWSk..',
    '...kwwwSk...',
    '...kwwWSk...',
    '....kwSk....',
    '.....kk.....',
    '............',
  ],
  meteor: [
    '............',
    '....kkkkk...',
    '..kkSdduuk..',
    '.kSdOdduuuk.',
    '.kdOyOduOuk.',
    '.kddOdduyOk.',
    '.kduddduOuk.',
    '..kudOduuuk.',
    '..kuOyOuuk..',
    '...kkOuukk..',
    '.....kkk....',
    '............',
  ],
  crown: [
    '............',
    '.k...kk...k.',
    'kykkkyykkkyk',
    'kyykkyyykyYk',
    'kyyykryYyYYk',
    'kyyyyyyYYYok',
    'kybyyryYYbok',
    'kyyyyyyYYYok',
    'kkkkkkkkkkkk',
    'kwWwWwWwWwWk',
    '.kkkkkkkkkk.',
    '............',
  ],
  clock: [
    '....kkkk....',
    '...kaaaAk...',
    '..kawwwwAk..',
    '.kawwkwwwAk.',
    '.kwwwkwwwwk.',
    '.kwwwkkkwwk.',
    '.kawwwwwwAk.',
    '..kawwwwAk..',
    '...kaaAAk...',
    '..kttTTmmk..',
    '..kkkkkkkk..',
    '............',
  ],
};

const HORN: Stamp = [
  '..............',
  '.kk.......kkk.',
  'kyokk...kkpppk',
  '.kowwkkkwwwppk',
  '..kkwwrwwrwppk',
  '....krwwrwwppk',
  '.....kwrwwrpk.',
  '......kwwrwk..',
  '.......kkkk...',
  '..............',
];
export const paintHorn = () => stamp(HORN, 'yp');
export const paintTreasure = (id: TreasureId) => stamp(LOOT[id], GLOWING[id] ?? '');
export const paintRelic = (id: RelicId) => stamp(RELIC[id], 'yw');

export function paintBell(): Pixels {
  const p = new Pixels(30, 32);
  p.rect(12, 0, 6, 4, c('iron', 2));
  for (let y = 0; y < 22; y++) {
    const half = y < 4 ? 4 + y * 1.4 : 9 + Math.max(0, y - 14) * 0.6;
    for (let x = -Math.round(half); x <= half; x++) {
      const t = x / half;
      p.set(
        15 + x,
        4 + y,
        c('brass', y === 15 || y === 17 ? 5 : 3.6 - Math.abs(t + 0.3) * 1.8),
        SHINE,
      );
    }
  }
  p.ellipse(15, 28, 2.5, 2.5, c('iron', 3));
  return p.outline(INK);
}

export function paintClam(open: boolean): Pixels {
  const p = new Pixels(20, 16);
  const shell = (cy: number, up: boolean) =>
    p.ellipse(9.5, cy, 8, 5, (nx, ny, x) =>
      up === ny < 0.05
        ? c('plum', (x % 3 === 0 ? 3 : 4) + (up ? -ny : ny) * 0.8 - Math.abs(nx) * 0.4)
        : null,
    );
  if (open) {
    p.ellipse(9.5, 10, 7, 3, c('berry', 4));
    shell(6, true);
  } else shell(10, true);
  shell(11, false);
  return p.outline(INK);
}

/** One picture of a strip. */
export function frame(all: Pixels, w: number, at = 0): Pixels {
  const p = new Pixels(w, all.h);
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < w; x++) {
      const alpha = all.alpha(x + at * w, y);
      if (alpha) p.set(x, y, all.at(x + at * w, y), alpha);
    }
  return p;
}

/** What the book shows for every find. */
export function paintFind(id: FindId): Pixels {
  if (id in LOOT) return paintTreasure(id as TreasureId);
  if (id in RELIC) return paintRelic(id as RelicId);
  if (id === 'moray' || id === 'conger') {
    const all = ANIMAL_ART[id].paint();
    const head = new Pixels(36, 16);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 36; x++) if (all.alpha(x + 28, y)) head.set(x, y, all.at(x + 28, y));
    return head;
  }
  const sheet = ANIMAL_ART[id as AnimalId];
  const all = sheet.paint();
  return frame(all, all.w / sheet.frames, id === 'puffer' ? 1 : 0);
}

// The diver. What was bought can be seen.

const SUITS: readonly RampName[] = ['berry', 'grass', 'plum', 'iron', 'honey'];
const FINS: readonly RampName[] = ['fur', 'honey', 'grass', 'berry', 'water', 'plum'];

export const DIVER_W = 24;
export function paintDiver(levels: Pick<Levels, 'suit' | 'fins' | 'tank' | 'lamp'>): Pixels {
  const suit = R[SUITS[levels.suit] ?? 'berry'];
  const fin = R[FINS[levels.fins] ?? 'fur'];
  return strip(DIVER_W, 16, 4, (p, i) => {
    const kick = [-2, 0, 2, 0][i]!;
    for (const s of [1, -1]) {
      const dy = kick * s;
      line(
        p,
        [
          [10, 9],
          [6, 9 + dy / 2],
          [4, 9 + dy],
        ],
        step(suit, s > 0 ? 2 : 3),
        2,
      );
      p.rect(0, 9 + dy, 4, 1, step(fin, 4));
      p.rect(0, 10 + dy, 5, 1, step(fin, 3));
    }
    p.ellipse(12, 9, 5, 2.6, (_, ny) => step(suit, 3.4 - ny));
    p.rect(8, 9, 8, 1, step(suit, 1));
    const tank = 5 + Math.min(4, levels.tank);
    p.rect(15 - tank, 4, tank, 3, c('honey', 3));
    p.rect(15 - tank, 4, tank, 1, c('honey', 5));
    p.rect(15, 5, 1, 1, c('iron', 3));
    line(
      p,
      [
        [14, 11],
        [17, 12],
      ],
      step(suit, 3),
      2,
    );
    p.ellipse(18, 8, 3.2, 3.2, (nx, ny) => c('brass', 4 - ny - nx * 0.4));
    p.rect(19, 7, 3, 3, c('ice', 4), SHINE);
    p.set(20, 7, c('ice', 5), SHINE);
    if (levels.lamp > 0) p.rect(20, 4, 2, 2, c('honey', 5), SHINE);
  });
}

// Ground

export interface Rock {
  ramp: Ramp;
  /** What grows on top. */
  crust: Ramp;
  inner: RGB;
}
export const ROCKS: readonly Rock[] = [
  { ramp: R.stone, crust: R.sand, inner: hex('1c2440') },
  { ramp: R.tileMoss, crust: R.oak, inner: hex('14263a') },
  { ramp: R.cobble, crust: R.dirt, inner: hex('1a1c34') },
  { ramp: R.plum, crust: R.fur, inner: hex('150f28') },
  { ramp: R.iron, crust: R.tileRed, inner: hex('0f0c1c') },
];

export function coral(seed: number, zone: number): Pixels {
  const kind = Math.floor(hash(seed, 1, 5) * 4);
  const p = new Pixels(20, 20);
  const pickRamp = (names: readonly RampName[]) =>
    R[names[Math.floor(hash(seed, 2, 5) * names.length)]!];
  const ramp = pickRamp(
    [
      ['berry', 'rust', 'honey', 'plum'],
      ['oak', 'grass', 'pine', 'reed'],
      ['plum', 'reed', 'tileBlue', 'berry'],
      ['sky', 'plum', 'ice', 'water'],
      ['berry', 'rust', 'cream', 'tileRed'],
    ][zone] as readonly RampName[],
  );
  const shine = zone === 3 && kind < 2 ? SHINE : undefined;
  if (kind === 0) {
    const grow = (x: number, y: number, a: number, long: number) => {
      if (long < 2) return;
      const nx = x + Math.sin(a) * long;
      const ny = y - Math.cos(a) * long;
      p.line(x, y, nx, ny, step(ramp, 2 + (long < 5 ? 2 : 1)), long > 5 ? 2 : 1);
      if (long < 4) p.set(nx, ny, step(ramp, 5), shine);
      grow(nx, ny, a - 0.5 - hash(seed, long, 7) * 0.3, long * 0.66);
      grow(nx, ny, a + 0.5 + hash(seed, long, 8) * 0.3, long * 0.66);
    };
    grow(10, 19, (hash(seed, 3) - 0.5) * 0.4, 6.4);
  } else if (kind === 1) {
    for (let k = 0; k < 5; k++) {
      const x = 3 + k * 3;
      const tall = 5 + hash(seed, k, 9) * 9;
      p.rect(x, 20 - tall, 3, tall, step(ramp, 2.6 + (k % 2)));
      p.rect(x, 20 - tall, 1, tall, step(ramp, 4));
      p.rect(x, 19 - tall, 3, 1, step(ramp, 5), shine);
    }
  } else if (kind === 2) {
    p.ellipse(9.5, 19, 8, 8, (nx, ny, x, y) =>
      ny > 0
        ? null
        : step(ramp, (Math.sin(x * 1.1 + Math.sin(y * 0.9) * 2) > 0.2 ? 4 : 2.6) - nx * 0.6),
    );
  } else {
    for (let k = 0; k < 7; k++) {
      const lean = (k - 3) * 0.7;
      const tall = 7 + hash(seed, k, 3) * 8;
      for (let y = 0; y < tall; y++)
        p.rect(
          9 + (lean * y) / 5 + Math.sin(y / 2.4 + k) * 0.8,
          19 - y,
          y < tall / 2 ? 2 : 1,
          1,
          step(ramp, 2 + (y / tall) * 2.4),
        );
    }
  }
  return p.outline(mixRgb(INK, step(ramp, 0), 0.4));
}

export function paintBoat(): Pixels {
  const p = new Pixels(84, 56);
  for (let y = 0; y < 14; y++) {
    const x0 = 6 + Math.round(y * 0.9);
    const x1 = 78 - Math.round(y * 0.7);
    for (let x = x0; x < x1; x++)
      p.set(x, 40 + y, y < 2 ? c('cream', 4) : c('tileRed', y > 9 ? 1 : y % 4 === 0 ? 2 : 3));
  }
  p.rect(24, 24, 26, 16, c('timber', 3));
  for (let y = 24; y < 40; y += 4) p.rect(24, y, 26, 1, c('timber', 2));
  p.rect(21, 20, 32, 4, c('tileBlue', 3));
  p.rect(21, 20, 32, 1, c('tileBlue', 5));
  for (const x of [28, 40]) {
    p.rect(x, 28, 7, 7, c('timber', 1));
    p.rect(x + 1, 29, 5, 5, c('honey', 4), SHINE);
    p.rect(x + 3, 29, 1, 5, c('timber', 1));
  }
  p.rect(60, 6, 2, 34, c('timber', 2));
  line(
    p,
    [
      [61, 7],
      [74, 40],
    ],
    c('cream', 2),
  );
  line(
    p,
    [
      [60, 7],
      [51, 20],
    ],
    c('cream', 2),
  );
  p.rect(58, 9, 6, 7, c('iron', 1));
  p.rect(59, 10, 4, 5, c('honey', 5), SHINE);
  return p.outline(INK);
}

/** Round light in hard, dithered steps, white with alpha. */
export function paintLight(
  radius: number,
  soft: number,
  color: RGB = [255, 255, 255],
  power = 1,
): Pixels {
  const size = radius * 2;
  const p = new Pixels(size, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - radius, y + 0.5 - radius) / radius;
      const v = clamp((1 - d) / soft) * 6 + (dither(x, y) - 0.5) * 1.1;
      const a = Math.round(clamp(Math.round(v) / 6) * 255 * power);
      if (a > 0 && d < 1) p.set(x, y, color, a);
    }
  return p;
}

/** One repeating piece of rocks far behind, `high` texels tall. */
export function paintFar(w: number, h: number, seed: number, color: RGB): Pixels {
  const p = new Pixels(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const near = Math.min(x, w - x) / w;
      const wave = (v: number) => noise(v / 26, seed, 3) * 0.7 + noise(v / 7, seed, 4) * 0.3;
      const edge = 10 + wave(Math.min(y, h - y) + seed * 70) * 46;
      if (near * w < edge) p.set(x, y, color, 255);
    }
  return p;
}
