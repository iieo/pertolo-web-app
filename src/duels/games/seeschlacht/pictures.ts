import { INK, R } from '@/components/pixel/art/palette';
import {
  clamp,
  hash,
  noise,
  Pixels,
  type Ramp,
  ramp,
  type RGB,
  step,
} from '@/components/pixel/art/pixels';

import type { BeastId } from './beasts';

/** All animals look to the right. The light comes from the upper left. */
export const PICTURE = { w: 64, h: 48 } as const;

type Point = readonly [number, number];

const SEA = {
  shark: ramp('1f2a44 35496a 53708f 7c9ab0 a9c3cc d6e6e2'),
  moray: ramp('2b2a24 4b4a2c 757035 a39a44 cdc163 ede59a'),
  orca: ramp('100f1d 1a1a2c 2a2c42 41465f 646c85 939db0'),
  crab: ramp('45152b 7a2331 b03a33 dc6240 f39358 fcc78a'),
  shell: ramp('2a2a2c 4a4231 72603a 9f8546 cbb066 ecd996'),
  skin: ramp('1f3a34 32604a 548859 83ad68 b4cd83 dfe8ad'),
  ray: ramp('3a2a33 5f4243 8a6150 b48863 d7b183 f0d9ae'),
  angler: ramp('20162c 3a2440 59364f 80505c a87468 d0a184'),
  squid: ramp('401a45 70295f a83f73 da6a86 f49e9d ffd3c0'),
  dolphin: ramp('22385c 33598a 4c80b2 73a7cd a4cce0 d8eef0'),
  whale: ramp('16264a 23406e 356194 5187b2 7eafca b4d6e0'),
  octopus: ramp('4a1a2a 80302f b8503a e27a4a f7a968 fdd59a'),
  jelly: ramp('3b2468 603a94 8e5bbd bb86d9 dcb4ec f6def8'),
  puffer: ramp('4c3324 80572c b78535 e2b349 f6d876 fff3b8'),
  lion: ramp('45182c 7a2a35 ad443d d2694c eb9a6d fbcf9f'),
} satisfies Record<string, Ramp>;

const PALE = R.cream;

/** Whole steps with a one texel chequer in between, that gives the hand-drawn look. */
function tone(r: Ramp, value: number, x: number, y: number): RGB {
  const low = Math.floor(value);
  const rest = value - low;
  const up = rest > 0.62 || (rest > 0.38 && (x + y) % 2 === 0);
  return step(r, clamp(low + (up ? 1 : 0), 0, 5));
}

function curve(points: readonly (readonly number[])[], at: number, column: number): number {
  let i = 0;
  while (i < points.length - 2 && at > points[i + 1]![0]!) i++;
  const a = points[i]!;
  const b = points[i + 1]!;
  const t = clamp((at - a[0]!) / (b[0]! - a[0]!));
  const before = points[i - 1] ?? a;
  const after = points[i + 2] ?? b;
  const m0 = (b[column]! - before[column]!) / 2;
  const m1 = (after[column]! - a[column]!) / 2;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * a[column]! +
    (t3 - 2 * t2 + t) * m0 +
    (3 * t2 - 2 * t3) * b[column]! +
    (t3 - t2) * m1
  );
}

/** A body between an upper and a lower line: points are x, top, bottom from left to right. */
function body(
  p: Pixels,
  points: readonly (readonly [number, number, number])[],
  r: Ramp,
  options: {
    belly?: Ramp;
    /** Where the belly begins, 0 back to 1 belly. */
    from?: number;
    pattern?: (x: number, y: number, v: number) => number;
  } = {},
) {
  const { belly, from = 0.68, pattern } = options;
  const x0 = points[0]![0];
  const x1 = points[points.length - 1]![0];
  for (let x = x0; x <= x1; x++) {
    const top = curve(points, x, 1);
    const bottom = curve(points, x, 2);
    for (let y = Math.round(top); y <= Math.round(bottom); y++) {
      const v = (y - top) / Math.max(1, bottom - top);
      const isBelly = belly !== undefined && v > from + (hash(x >> 1, 3) - 0.5) * 0.05;
      const light = v < 0.12 ? 3.4 : 4.4 - v * 3.6;
      const value = isBelly ? 4.6 - (v - from) * 5 : light + (pattern?.(x, y, v) ?? 0);
      p.set(x, y, tone(isBelly ? belly : r, value, x, y));
    }
  }
}

function inside(points: readonly Point[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i]!;
    const [bx, by] = points[j]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

/** Fin or any other flat piece, lighter towards the upper left. */
function fin(p: Pixels, points: readonly Point[], r: Ramp, base = 2.4, rays = 0) {
  const xs = points.map((q) => q[0]);
  const ys = points.map((q) => q[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  for (let y = Math.floor(y0); y <= y1; y++) {
    for (let x = Math.floor(x0); x <= x1; x++) {
      if (!inside(points, x + 0.5, y + 0.5)) continue;
      const shade = base + 1.1 - ((y - y0) / Math.max(1, y1 - y0)) * 1.8;
      p.set(x, y, tone(r, shade - (rays && x % rays === 0 ? 1 : 0), x, y));
    }
  }
}

/** Arms, tails and eels: a line with a thickness that changes along the way. */
function tube(
  p: Pixels,
  points: readonly Point[],
  r: Ramp,
  width: (t: number) => number,
  options: {
    belly?: Ramp;
    pattern?: (t: number, side: number, x: number, y: number) => number;
  } = {},
) {
  const line = points.map(([x, y], i) => [i, x, y] as const);
  const n = (points.length - 1) * 24;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const at = t * (points.length - 1);
    const cx = curve(line, at, 1);
    const cy = curve(line, at, 2);
    const half = width(t) / 2;
    for (let y = Math.floor(cy - half); y <= cy + half; y++) {
      for (let x = Math.floor(cx - half); x <= cx + half; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        if (dx * dx + dy * dy > half * half + 0.2) continue;
        const side = dy / Math.max(0.6, half);
        const low = options.belly && side > 0.35;
        const value = 2.7 - side * 1.5 - (dx / Math.max(1, half)) * 0.4;
        p.set(
          x,
          y,
          tone(
            low ? options.belly! : r,
            low ? 3.6 : value + (options.pattern?.(t, side, x, y) ?? 0),
            x,
            y,
          ),
        );
      }
    }
  }
}

function eye(p: Pixels, x: number, y: number, size: 2 | 3 | 4 = 3, white: RGB = PALE[5]) {
  if (size > 2)
    p.ellipse(x + size / 2 - 0.5, y + size / 2 - 0.5, size / 2 + 0.6, size / 2 + 0.6, white);
  p.rect(x + (size > 2 ? 1 : 0), y, size - 1, size, INK);
  p.set(x + (size > 2 ? 1 : 0), y, PALE[5]);
}

const spots =
  (size: number, limit: number, by: number, seed = 1) =>
  (x: number, y: number) =>
    noise(x / size, y / size, seed) > limit ? by : 0;

const PLATES: readonly Point[] = [13, 25, 37, 48].flatMap((x): Point[] => [
  [x - 6, 14],
  [x, 22],
  [x - 6, 30],
]);

const PAINT: Record<BeastId, (p: Pixels) => void> = {
  shark(p) {
    fin(
      p,
      [
        [13, 23],
        [2, 6],
        [8, 7],
        [17, 21],
      ],
      SEA.shark,
      2,
    );
    fin(
      p,
      [
        [13, 25],
        [4, 38],
        [9, 37],
        [17, 27],
      ],
      SEA.shark,
      1.4,
    );
    fin(
      p,
      [
        [29, 15],
        [31, 3],
        [35, 2],
        [40, 15],
      ],
      SEA.shark,
      2.2,
    );
    body(
      p,
      [
        [12, 22, 26],
        [20, 17, 28],
        [32, 13, 33],
        [44, 13, 33],
        [54, 18, 30],
        [61, 23, 26],
      ],
      SEA.shark,
      { belly: PALE, from: 0.6 },
    );
    fin(
      p,
      [
        [33, 29],
        [27, 43],
        [32, 43],
        [43, 31],
      ],
      SEA.shark,
      1.6,
    );
    for (let i = 0; i < 4; i++) p.line(41 - i * 2, 19 + (i % 2), 40 - i * 2, 25, SEA.shark[0]);
    p.line(49, 27, 58, 25, INK);
    p.line(48, 28, 57, 27, SEA.crab[1]);
    for (let x = 49; x < 58; x += 2) p.set(x, 27 - (x > 53 ? 1 : 0), PALE[5]);
    eye(p, 51, 18, 2);
  },
  moray(p) {
    const skin = (t: number, side: number, x: number, y: number) =>
      noise(x / 2.2, y / 2.2, 5) > 0.6 ? -1.3 : side < -0.5 ? 0.3 : 0;
    fin(
      p,
      [
        [8, 33],
        [12, 24],
        [22, 22],
        [31, 27],
        [36, 20],
        [42, 8],
        [37, 12],
        [31, 19],
        [22, 16],
        [10, 19],
      ],
      SEA.moray,
      1.2,
      3,
    );
    tube(
      p,
      [
        [5, 41],
        [10, 31],
        [21, 27],
        [30, 33],
        [38, 30],
        [42, 19],
        [50, 14],
      ],
      SEA.moray,
      (t) => 4 + Math.min(1, t * 3) * 8 - Math.max(0, t - 0.92) * 14,
      { pattern: skin },
    );
    body(
      p,
      [
        [43, 12, 22],
        [48, 9, 21],
        [54, 10, 17],
        [60, 13, 15],
      ],
      SEA.moray,
      { pattern: spots(2.2, 0.62, -1.2, 5) },
    );
    body(
      p,
      [
        [44, 19, 25],
        [50, 21, 26],
        [57, 22, 24],
      ],
      SEA.moray,
      { pattern: () => -0.6 },
    );
    fin(
      p,
      [
        [47, 18],
        [59, 16],
        [57, 21],
        [49, 22],
      ],
      R.berry,
      1,
    );
    for (const x of [50, 53, 56]) {
      p.set(x, 18 - (x > 52 ? 1 : 0), PALE[5]);
      p.set(x + 1, 21, PALE[5]);
    }
    eye(p, 51, 11, 2);
  },
  orca(p) {
    fin(
      p,
      [
        [11, 23],
        [1, 15],
        [3, 22],
        [1, 31],
        [12, 27],
      ],
      SEA.orca,
      2,
    );
    fin(
      p,
      [
        [27, 15],
        [28, 1],
        [32, 2],
        [37, 15],
      ],
      SEA.orca,
      2.2,
    );
    body(
      p,
      [
        [9, 22, 27],
        [18, 17, 30],
        [30, 13, 34],
        [44, 12, 34],
        [54, 16, 31],
        [60, 22, 28],
      ],
      SEA.orca,
      { belly: PALE, from: 0.7 },
    );
    p.ellipse(47, 18, 4.5, 2.4, (nx, ny, x, y) => tone(PALE, 4.4 - ny, x, y));
    p.ellipse(25, 18, 6, 2, (nx, ny, x, y) =>
      nx < 0.5 - ny * 0.4 ? tone(R.fur, 3.6, x, y) : null,
    );
    fin(
      p,
      [
        [37, 28],
        [33, 42],
        [39, 43],
        [45, 30],
      ],
      SEA.orca,
      1.6,
    );
    p.line(51, 27, 59, 25, INK);
    eye(p, 52, 20, 2);
  },
  crab(p) {
    for (const [x, k] of [
      [12, -1],
      [17, -1],
      [43, 1],
      [48, 1],
    ] as const) {
      tube(
        p,
        [
          [x + (k > 0 ? 0 : 6), 31],
          [x + k * 5, 34],
          [x + k * 7, 43],
        ],
        SEA.crab,
        (t) => 4 - t * 2,
        { pattern: () => -0.6 },
      );
    }
    tube(
      p,
      [
        [15, 26],
        [7, 23],
        [7, 16],
      ],
      SEA.crab,
      () => 5,
    );
    tube(
      p,
      [
        [47, 26],
        [56, 23],
        [56, 16],
      ],
      SEA.crab,
      () => 5,
    );
    p.ellipse(8, 11, 7.4, 7.6, (nx, ny, x, y) =>
      ny < -0.1 && Math.abs(nx + 0.1) < 0.24 + ny * -0.12
        ? null
        : tone(SEA.crab, 3.2 - ny * 1.6 - nx * 0.6, x, y),
    );
    p.ellipse(55, 11, 7.4, 8.4, (nx, ny, x, y) =>
      ny < -0.1 && Math.abs(nx - 0.1) < 0.24 + ny * -0.12
        ? null
        : tone(SEA.crab, 3.2 - ny * 1.6 - nx * 0.6, x, y),
    );
    p.ellipse(31, 28, 19.4, 11.4, (nx, ny, x, y) =>
      tone(SEA.crab, 3 - ny * 1.9 - nx * 0.5 + (noise(x / 3, y / 3, 2) > 0.66 ? 0.8 : 0), x, y),
    );
    p.ellipse(31, 34, 13, 4.6, (nx, ny, x, y) => tone(SEA.crab, 4.4 - ny, x, y));
    for (const x of [25, 37]) {
      p.rect(x, 14, 2, 6, SEA.crab[2]);
      eye(p, x - 1, 11, 4);
    }
    p.line(27, 31, 35, 31, INK);
    p.set(26, 30, INK);
    p.set(36, 30, INK);
  },
  turtle(p) {
    fin(
      p,
      [
        [16, 30],
        [3, 37],
        [4, 41],
        [20, 36],
      ],
      SEA.skin,
      1.6,
    );
    body(
      p,
      [
        [43, 19, 28],
        [49, 15, 27],
        [55, 16, 26],
        [60, 20, 24],
      ],
      SEA.skin,
      { pattern: spots(2, 0.66, -1, 4) },
    );
    p.ellipse(28, 24, 21.4, 14.4, (nx, ny, x, y) => {
      if (ny > 0.55) return tone(PALE, 3.6 - (ny - 0.5) * 3, x, y);
      // Horny plates: every texel belongs to the nearest of three staggered rows of centres
      let first = 99;
      let second = 99;
      for (const [px, py] of PLATES) {
        const d = Math.hypot((x - px) * 0.86, y - py);
        if (d < first) [first, second] = [d, first];
        else if (d < second) second = d;
      }
      const seam = second - first < 1.1;
      return tone(SEA.shell, 3.4 - ny * 1.6 - nx * 0.6 - (seam ? 1.9 : first < 2 ? -0.6 : 0), x, y);
    });
    fin(
      p,
      [
        [33, 31],
        [38, 46],
        [44, 45],
        [44, 30],
      ],
      SEA.skin,
      1.8,
    );
    fin(
      p,
      [
        [36, 32],
        [47, 40],
        [52, 37],
        [43, 28],
      ],
      SEA.skin,
      2.4,
    );
    eye(p, 53, 17, 3);
    p.line(55, 23, 60, 22, SEA.skin[0]);
  },
  nautilus(p) {
    for (const [y, l] of [
      [27, 60],
      [30, 62],
      [33, 59],
      [36, 56],
    ] as const) {
      tube(
        p,
        [
          [41, y - 1],
          [50, y + 1],
          [l, y - 3 + (y % 5)],
        ],
        R.honey,
        (t) => 3.4 - t * 1.6,
      );
    }
    p.ellipse(26, 23, 21.4, 20.4, (nx, ny, x, y) => {
      const angle = Math.atan2(ny + 0.05, nx + 0.12);
      const radius = Math.hypot(nx + 0.12, ny + 0.05);
      const stripe = Math.sin(angle * 9 + radius * 5) > 0.15 && ny < 0.35 && radius > 0.3;
      const seam = Math.abs(radius - (0.32 + ((angle + Math.PI) / 6.28) * 0.36)) < 0.035;
      return tone(
        stripe ? R.tileRed : PALE,
        (stripe ? 3.4 : 4.3) - ny * 1.5 - (seam ? 2.4 : 0),
        x,
        y,
      );
    });
    fin(
      p,
      [
        [36, 10],
        [48, 14],
        [50, 24],
        [44, 29],
        [40, 20],
      ],
      R.tileRed,
      2.6,
    );
    p.ellipse(42, 29, 5, 6, (nx, ny, x, y) => tone(R.honey, 3.2 - ny * 1.5, x, y));
    eye(p, 41, 25, 4);
  },
  ray(p) {
    tube(
      p,
      [
        [20, 27],
        [11, 30],
        [4, 26],
      ],
      SEA.ray,
      (t) => 7 - t * 4,
    );
    fin(
      p,
      [
        [7, 27],
        [0, 17],
        [2, 27],
        [1, 34],
        [8, 30],
      ],
      SEA.ray,
      2.2,
    );
    fin(
      p,
      [
        [14, 27],
        [11, 19],
        [16, 20],
        [20, 26],
      ],
      SEA.ray,
      2.6,
    );
    const disc: Point[] = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const wing = 1 + 0.16 * Math.abs(Math.sin(a)) ** 3;
      disc.push([
        37 + Math.cos(a) * 22 - Math.abs(Math.sin(a)) * 5,
        26 + Math.sin(a) * 15.5 * wing,
      ]);
    }
    for (let y = 6; y < 46; y++) {
      for (let x = 12; x < 62; x++) {
        if (!inside(disc, x + 0.5, y + 0.5)) continue;
        const v = (y - 26) / 18;
        const ridge = Math.abs(y - 26 - Math.sin(x / 7) * 1.2) < 1.2 && x < 44 ? 0.7 : 0;
        const mottled = noise(x / 3, y / 3, 3) > 0.64 ? -0.8 : 0;
        p.set(x, y, tone(SEA.ray, 3.1 - v * 1.5 + ridge + mottled, x, y));
      }
    }
    for (const [x, y] of [
      [26, 17],
      [38, 16],
      [24, 33],
      [37, 35],
      [31, 26],
    ] as const) {
      p.ellipse(x, y, 3.4, 2.5, SEA.ray[0]);
      p.ellipse(x, y, 2.3, 1.5, R.sky[4]);
      p.set(x - 1, y - 1, R.ice[5], 255);
    }
    eye(p, 48, 17, 3);
    eye(p, 49, 28, 3);
    p.line(56, 23, 57, 27, SEA.ray[0]);
    for (const [x, y, k] of [
      [49, 9, 1],
      [15, 12, -1],
    ] as const) {
      p.line(x, y, x + 3 * k, y - 3, R.honey[5]);
      p.line(x + 3 * k, y - 3, x + 2 * k, y - 4, R.honey[4]);
      p.line(x + 2 * k, y - 4, x + 5 * k, y - 7, R.honey[5]);
    }
  },
  angler(p) {
    fin(
      p,
      [
        [12, 24],
        [2, 14],
        [4, 24],
        [2, 34],
        [13, 28],
      ],
      SEA.angler,
      1.8,
      3,
    );
    fin(
      p,
      [
        [20, 14],
        [25, 6],
        [32, 11],
      ],
      SEA.angler,
      1.8,
      3,
    );
    body(
      p,
      [
        [10, 22, 29],
        [18, 14, 36],
        [30, 10, 41],
        [44, 12, 41],
        [52, 19, 38],
        [55, 24, 34],
      ],
      SEA.angler,
      { pattern: spots(2.6, 0.62, -0.9, 8) },
    );
    fin(
      p,
      [
        [35, 25],
        [58, 20],
        [59, 27],
        [55, 36],
        [42, 36],
      ],
      R.berry,
      0.2,
    );
    body(
      p,
      [
        [36, 34, 40],
        [46, 35, 42],
        [58, 31, 37],
      ],
      SEA.angler,
      { pattern: () => 0.3 },
    );
    for (let x = 39; x < 58; x += 4) {
      p.line(x, 24 - (x - 38) / 6, x + 1, 28 - (x - 38) / 7, PALE[5]);
      p.line(x + 1, 34 - (x - 38) / 7, x + 1, 31 - (x - 38) / 8, PALE[4]);
    }
    p.line(41, 11, 46, 4, SEA.angler[3]);
    p.line(46, 4, 55, 5, SEA.angler[3]);
    p.ellipse(57, 8, 3.4, 3.4, (nx, ny) => (nx * nx + ny * ny < 0.35 ? R.paper[5] : R.honey[4]));
    eye(p, 43, 16, 4, R.honey[5]);
    fin(
      p,
      [
        [24, 27],
        [16, 32],
        [25, 35],
      ],
      SEA.angler,
      2.4,
      2,
    );
  },
  squid(p) {
    fin(
      p,
      [
        [14, 17],
        [3, 11],
        [2, 23],
        [7, 31],
        [18, 28],
      ],
      SEA.squid,
      2.6,
    );
    for (const [y, end, bend] of [
      [20, 57, 13],
      [23, 61, 21],
      [27, 61, 31],
      [30, 55, 38],
      [25, 52, 27],
    ] as const) {
      tube(
        p,
        [
          [41, y],
          [49, (y + bend) / 2 + 1],
          [end, bend],
        ],
        SEA.squid,
        (t) => 4 - t * 2.4,
        { pattern: () => -0.3 },
      );
    }
    body(
      p,
      [
        [6, 22, 23],
        [14, 16, 30],
        [26, 14, 33],
        [36, 16, 32],
        [44, 18, 31],
      ],
      SEA.squid,
      { pattern: spots(2, 0.7, -0.8, 3) },
    );
    for (let i = 0; i < 16; i++) {
      p.set(11 + hash(i, 1, 4) * 24, 17 + hash(i, 2, 4) * 13, i % 2 ? R.ice[5] : R.water[4], 255);
    }
    for (const [x, y] of [
      [57, 13],
      [61, 21],
      [61, 31],
      [55, 38],
    ] as const)
      p.rect(x, y, 2, 2, R.water[5], 255);
    eye(p, 37, 21, 4);
  },
  dolphin(p) {
    fin(
      p,
      [
        [12, 32],
        [2, 28],
        [4, 34],
        [3, 43],
        [14, 36],
      ],
      SEA.dolphin,
      2.2,
    );
    fin(
      p,
      [
        [28, 15],
        [24, 5],
        [29, 5],
        [38, 14],
      ],
      SEA.dolphin,
      2.2,
    );
    body(
      p,
      [
        [10, 31, 36],
        [18, 22, 33],
        [28, 14, 30],
        [40, 11, 28],
        [49, 14, 28],
        [53, 19, 28],
      ],
      SEA.dolphin,
      { belly: PALE, from: 0.66 },
    );
    body(
      p,
      [
        [51, 20, 27],
        [56, 23, 27],
        [62, 25, 27],
      ],
      SEA.dolphin,
      { belly: PALE, from: 0.6 },
    );
    fin(
      p,
      [
        [36, 25],
        [31, 38],
        [36, 38],
        [43, 27],
      ],
      SEA.dolphin,
      1.6,
    );
    p.line(50, 26, 61, 26, SEA.dolphin[0]);
    p.set(49, 25, SEA.dolphin[0]);
    eye(p, 47, 18, 3);
  },
  whale(p) {
    fin(
      p,
      [
        [9, 21],
        [1, 7],
        [7, 9],
        [10, 14],
        [15, 7],
        [19, 9],
        [14, 22],
      ],
      SEA.whale,
      2.2,
    );
    body(
      p,
      [
        [8, 19, 26],
        [14, 19, 33],
        [24, 14, 40],
        [40, 10, 43],
        [54, 14, 41],
        [61, 22, 36],
        [63, 28, 32],
      ],
      SEA.whale,
      { belly: PALE, from: 0.62, pattern: spots(3, 0.68, 0.7, 6) },
    );
    for (let i = 0; i < 4; i++) {
      for (let x = 34 + i * 2; x < 61 - i * 3; x++)
        if (p.alpha(x, 33 + i * 3)) p.set(x, 33 + i * 3, PALE[2]);
    }
    p.line(45, 30, 62, 28, SEA.whale[0]);
    fin(
      p,
      [
        [33, 33],
        [23, 44],
        [29, 46],
        [42, 36],
      ],
      SEA.whale,
      1.8,
    );
    eye(p, 45, 24, 3);
    for (const [x, y] of [
      [42, 7],
      [41, 4],
      [44, 4],
      [39, 2],
      [46, 2],
      [42, 1],
    ] as const)
      p.rect(x, y, 2, 2, R.water[5]);
  },
  octopus(p) {
    const arms: readonly (readonly Point[])[] = [
      [
        [24, 29],
        [13, 32],
        [5, 28],
        [3, 34],
      ],
      [
        [26, 32],
        [18, 39],
        [9, 38],
        [6, 44],
      ],
      [
        [30, 33],
        [28, 42],
        [20, 44],
        [17, 40],
      ],
      [
        [36, 33],
        [38, 42],
        [46, 45],
        [50, 41],
      ],
      [
        [40, 32],
        [48, 39],
        [56, 39],
        [60, 44],
      ],
      [
        [41, 29],
        [51, 31],
        [58, 26],
        [61, 31],
      ],
    ];
    for (const arm of arms) {
      tube(p, arm, SEA.octopus, (t) => 7 - t * 4.6, { belly: SEA.squid, pattern: () => -0.2 });
    }
    p.ellipse(33, 17, 14.4, 15.4, (nx, ny, x, y) =>
      tone(
        SEA.octopus,
        3.3 - ny * 1.7 - nx * 0.7 + (noise(x / 2.5, y / 2.5, 9) > 0.68 ? 0.9 : 0),
        x,
        y,
      ),
    );
    p.ellipse(33, 28, 11, 6, (nx, ny, x, y) => tone(SEA.octopus, 2.6 - ny, x, y));
    eye(p, 30, 21, 4);
    eye(p, 40, 21, 4);
    p.line(36, 29, 40, 29, SEA.octopus[0]);
  },
  jelly(p) {
    for (const [x, sway, end] of [
      [20, -4, 45],
      [26, 3, 47],
      [32, -3, 46],
      [38, 4, 47],
      [44, -2, 44],
    ] as const) {
      tube(
        p,
        [
          [x, 23],
          [x + sway, 31],
          [x - sway, 38],
          [x + sway * 0.6, end],
        ],
        SEA.jelly,
        (t) => 3 - t * 1.4,
        { pattern: () => 0.6 },
      );
    }
    for (const x of [28, 35])
      tube(
        p,
        [
          [x, 22],
          [x + 3, 28],
          [x - 2, 34],
        ],
        R.berry,
        (t) => 5 - t * 3,
        { pattern: () => 1.4 },
      );
    p.ellipse(32, 17, 20.4, 15.4, (nx, ny, x, y) => {
      if (ny > 0.42 + Math.sin(x * 0.9) * 0.07) return null;
      const rib = Math.abs(((nx / Math.sqrt(1.05 - ny * ny)) * 4 + 20) % 1) < 0.14;
      return tone(SEA.jelly, 3.6 - ny * 1.4 - nx * 0.7 - (rib ? 0.9 : 0), x, y);
    });
    p.ellipse(25, 9, 5, 2.4, SEA.jelly[5]);
    eye(p, 34, 14, 3);
    eye(p, 42, 14, 3);
    p.line(38, 19, 41, 19, SEA.jelly[0]);
  },
  puffer(p) {
    fin(
      p,
      [
        [12, 24],
        [2, 17],
        [4, 25],
        [2, 33],
        [12, 28],
      ],
      SEA.puffer,
      2.2,
      3,
    );
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      if (Math.cos(a) > 0.93) continue;
      p.line(
        31 + Math.cos(a) * 18,
        25 + Math.sin(a) * 16,
        31 + Math.cos(a) * 23,
        25 + Math.sin(a) * 21,
        PALE[4],
      );
    }
    p.ellipse(31, 25, 20.4, 18.4, (nx, ny, x, y) => {
      if (ny > 0.3) return tone(PALE, 4.8 - (ny - 0.3) * 3, x, y);
      return tone(
        SEA.puffer,
        3.6 - ny * 1.2 - nx * 0.5 - (noise(x / 2.6, y / 2.6, 6) > 0.62 ? 1.7 : 0),
        x,
        y,
      );
    });
    for (let i = 0; i < 12; i++)
      p.rect(16 + hash(i, 1, 7) * 24, 13 + hash(i, 2, 7) * 25, 1, 2, SEA.puffer[1]);
    fin(
      p,
      [
        [24, 23],
        [15, 20],
        [14, 30],
        [24, 29],
      ],
      SEA.puffer,
      3,
      2,
    );
    p.ellipse(52, 27, 4.4, 3.4, (nx, ny, x, y) => tone(R.berry, 3.6 - ny * 1.4, x, y));
    p.line(51, 27, 55, 27, INK);
    eye(p, 40, 16, 4);
  },
  lionfish(p) {
    for (let i = 0; i < 9; i++) {
      const x = 18 + i * 4;
      const top = 2 + Math.abs(i - 4) * 1.4;
      tube(
        p,
        [
          [x + 3, 19],
          [x, 10],
          [x - 4, top],
        ],
        i % 2 ? SEA.lion : PALE,
        (t) => 2.6 - t * 1.4,
      );
      p.rect(x - 4, top, 2, 2, SEA.lion[4]);
    }
    fin(
      p,
      [
        [12, 25],
        [1, 17],
        [3, 26],
        [1, 36],
        [13, 30],
      ],
      SEA.lion,
      2.4,
      3,
    );
    body(
      p,
      [
        [10, 24, 30],
        [18, 19, 34],
        [30, 16, 36],
        [42, 16, 35],
        [52, 21, 32],
        [58, 25, 29],
      ],
      SEA.lion,
      {
        pattern: (x, y) => ((x + Math.round(Math.sin(y / 3) * 1.5)) % 7 < 2 ? 2.2 : 0),
      },
    );
    for (let i = 0; i < 6; i++) {
      tube(
        p,
        [
          [36 - i, 28],
          [31 - i * 3, 35 + i],
          [27 - i * 4.4, 45 - i * 2.2],
        ],
        i % 2 ? SEA.lion : PALE,
        (t) => 3 - t * 1.4,
      );
    }
    p.line(53, 28, 58, 27, SEA.lion[0]);
    eye(p, 48, 21, 3);
    p.line(50, 19, 53, 15, SEA.lion[3]);
  },
};

const cache = new Map<BeastId, Pixels>();

export function paintBeast(id: BeastId): Pixels {
  let picture = cache.get(id);
  if (!picture) {
    picture = new Pixels(PICTURE.w, PICTURE.h);
    PAINT[id](picture);
    picture.outline(INK);
    cache.set(id, picture);
  }
  return picture;
}
