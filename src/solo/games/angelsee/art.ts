import { INK, R, type RampName } from '@/components/pixel/art/palette';
import {
  clamp,
  hash,
  hex,
  mixRgb,
  Pixels,
  type Ramp,
  ramp,
  type RGB,
  SHINE,
  step,
} from '@/components/pixel/art/pixels';

import type { BaitId, FishId, GearId } from './data';

/** All fish and small things, painted by code. Fish look to the right. */

const c = (name: RampName, tone: number): RGB => step(R[name], tone);
const DARK = hex('0d1526');

export const FISH_W = 72;
export const FISH_H = 40;

type Tail = 'fork' | 'deep' | 'round' | 'cut' | 'eel';
type Pattern = (u: number, v: number, x: number, y: number) => RGB | null;
/** From, to (0 nose to 1 stem), height, and where it is highest. */
type Fin = readonly [from: number, to: number, high: number, peak?: number];

interface Plan {
  long: number;
  high: number;
  /** Where the body is highest, how thick the stem is, how far the back arches over the belly. */
  peak?: number;
  stem?: number;
  hump?: number;
  back: Ramp;
  side: Ramp;
  belly: Ramp;
  tail?: Tail;
  tailSize?: number;
  fin: Ramp;
  /** Colour of the belly fins, if it differs. */
  low?: Ramp;
  dorsal?: readonly Fin[];
  /** The small fat fin of salmon relatives. */
  adipose?: boolean;
  anal?: Fin;
  mark?: Pattern;
  /** Colour on the back fin. */
  finMark?: Pattern;
  scales?: number;
  lateral?: RGB;
  mouth?: 'up' | 'mid' | 'low' | 'beak' | 'wide';
  barbels?: number;
  longBarbels?: boolean;
  eye?: RGB;
  bigEye?: boolean;
  shine?: boolean;
  extra?: (p: Pixels, at: (u: number, v: number) => readonly [number, number]) => void;
}

const silver = ramp('3f4a5e 64738a 8ea0ae b4c3c6 d8e2dc f6f8ee');
const white = ramp('8c8f98 b6b7b6 d7d5cb ece8da f8f4e6 ffffff');
const cream = ramp('8f7a62 b89f7c d8c298 ecdcb2 f7ecc8 fffbe6');
const olive = ramp('1f2a28 35452f 53643a 768548 9ba65e c4c884');
const gold = ramp('4c3322 7a5226 a87a30 cfa23f e8c864 f8e9a4');
const brown = ramp('2a1f22 47332b 664a35 876745 a9885f ccb084');
const slate = ramp('1a2233 2b3a4c 435766 607884 87a0a4 b3c6c0');
const blue = ramp('17263f 25405c 3a617c 5a8798 86aeb4 b8d3cf');
const red = ramp('5a1c28 8c2c30 bd4438 dd6a48 ee9a70 f9c9a0');
const pinkish = ramp('5c3040 8d4c58 bb7272 d99a8e eec2ac fae2cc');
const night = ramp('141433 232354 39397c 5a5aa6 8c8ccc c8c8ee');

const bars =
  (count: number, width: number, color: RGB, from = 0.2, to = 0.95, deep = 0.45): Pattern =>
  (u, v) => {
    if (u < from || u > to || v > deep) return null;
    const t = ((u - from) / (to - from)) * count;
    return t - Math.floor(t) < width - Math.max(0, v) * 0.2 ? color : null;
  };
const dots =
  (size: number, share: number, color: RGB, seed: number, low = 0.5, from = 0.12): Pattern =>
  (u, v, x, y) =>
    u > from && v < low && hash(Math.floor(x / size), Math.floor((y + 60) / size), seed) < share
      ? color
      : null;
const ringed =
  (share: number, inner: RGB, outer: RGB, seed: number): Pattern =>
  (u, v, x, y) => {
    if (u < 0.2 || Math.abs(v) > 0.72) return null;
    const [cx, cy] = [Math.floor(x / 5), Math.floor((y + 60) / 4)];
    if (hash(cx, cy, seed) > share) return null;
    const [dx, dy] = [(x % 5) - 2, ((y + 60) % 4) - 1];
    if (dx === 0 && (dy === 0 || dy === 1)) return inner;
    return Math.abs(dx) <= 1 && dy >= -1 && dy <= 2 && Math.abs(dx) + Math.abs(dy - 0.5) < 2.2
      ? outer
      : null;
  };
const stripe =
  (at: number, thick: number, color: RGB, from = 0.18): Pattern =>
  (u, v) =>
    u > from && Math.abs(v - at) < thick ? color : null;
const blotch =
  (scale: number, share: number, color: RGB, seed: number): Pattern =>
  (u, v, x, y) => {
    if (v > 0.55 || u < 0.1) return null;
    const wave = Math.sin(x / scale + seed) + Math.sin((y * 1.7 + x * 0.4) / scale + seed * 2);
    return wave > share ? color : null;
  };
const both =
  (...all: readonly Pattern[]): Pattern =>
  (u, v, x, y) => {
    for (const one of all) {
      const color = one(u, v, x, y);
      if (color) return color;
    }
    return null;
  };

const carpish = { peak: 0.38, stem: 0.3, hump: 0.12, scales: 3 } as const;
const slim = { peak: 0.36, stem: 0.24 } as const;
const salmon = {
  peak: 0.42,
  stem: 0.28,
  adipose: true,
  tail: 'cut' as Tail,
  mouth: 'wide' as const,
};

const PLANS: Record<FishId, Plan> = {
  roach: {
    ...carpish,
    long: 42,
    high: 15,
    back: slate,
    side: silver,
    belly: white,
    fin: R.rust,
    low: red,
    dorsal: [[0.42, 0.6, 7]],
    eye: c('berry', 3),
  },
  perch: {
    long: 40,
    high: 16,
    peak: 0.36,
    stem: 0.24,
    hump: 0.2,
    back: olive,
    side: ramp('2f3b2c 4c5a34 758043 a3a553 cfcb78 ece7a8'),
    belly: cream,
    fin: olive,
    low: red,
    dorsal: [
      [0.26, 0.56, 8, 0.3],
      [0.6, 0.78, 5],
    ],
    mark: bars(5, 0.42, step(olive, 0)),
    mouth: 'wide',
    finMark: (u) => (u > 0.5 && u < 0.56 ? DARK : null),
  },
  bleak: {
    ...slim,
    long: 34,
    high: 7,
    back: ramp('1d3f4a 2f6168 4d8a86 7bb2a4 abd3c0 dcefdc'),
    side: white,
    belly: white,
    fin: silver,
    dorsal: [[0.58, 0.7, 4]],
    anal: [0.62, 0.86, 3],
    mouth: 'up',
    bigEye: true,
    tail: 'deep',
  },
  ruffe: {
    long: 32,
    high: 12,
    peak: 0.3,
    stem: 0.24,
    hump: 0.2,
    back: brown,
    side: ramp('3c3226 5b4c34 857248 ab9860 cdbe88 e8dfb4'),
    belly: cream,
    fin: brown,
    dorsal: [[0.26, 0.82, 7, 0.25]],
    mark: dots(2, 0.2, step(brown, 1), 4),
    finMark: dots(2, 0.35, step(brown, 0), 8, 9, 0),
    bigEye: true,
    mouth: 'mid',
  },
  bream: {
    long: 45,
    high: 25,
    peak: 0.4,
    stem: 0.2,
    hump: 0.28,
    back: ramp('28241f 45392c 68573d 8d7a55 b19f75 d2c49c'),
    side: ramp('4a4232 6d6146 95875f b9ab7c d6cb9f eee6c4'),
    belly: cream,
    fin: slate,
    dorsal: [[0.44, 0.58, 10, 0.12]],
    anal: [0.56, 0.9, 6, 0.1],
    scales: 3,
    mouth: 'low',
    tail: 'deep',
    tailSize: 12,
  },
  silverbream: {
    long: 38,
    high: 20,
    peak: 0.4,
    stem: 0.2,
    hump: 0.2,
    back: slate,
    side: silver,
    belly: white,
    fin: silver,
    low: pinkish,
    dorsal: [[0.44, 0.58, 9, 0.12]],
    anal: [0.6, 0.86, 5, 0.1],
    scales: 3,
    bigEye: true,
    mouth: 'mid',
    tail: 'deep',
  },
  stickleback: {
    ...slim,
    long: 27,
    high: 9,
    stem: 0.12,
    back: olive,
    side: ramp('34505a 4f7880 7ba6a4 a9c8bc cfe2d2 eff6e6'),
    belly: red,
    fin: silver,
    dorsal: [[0.68, 0.88, 4]],
    tail: 'cut',
    tailSize: 6,
    bigEye: true,
    extra: (p, at) => {
      for (const u of [0.3, 0.46, 0.6]) {
        const [x, y] = at(u, -1);
        p.line(x, y, x - 2, y - 5, c('cream', 4));
      }
    },
  },
  chub: {
    long: 48,
    high: 14,
    peak: 0.34,
    stem: 0.36,
    back: olive,
    side: ramp('403c34 65604e 928c70 b9b38f d9d5b0 f2efd2'),
    belly: cream,
    fin: slate,
    low: red,
    dorsal: [[0.44, 0.58, 7]],
    scales: 4,
    mouth: 'wide',
    tail: 'fork',
  },
  eel: {
    long: 60,
    high: 8,
    peak: 0.3,
    stem: 0.55,
    back: ramp('151d1f 24302a 3a4835 566446 78835d a0a67e'),
    side: olive,
    belly: cream,
    fin: olive,
    dorsal: [[0.34, 1, 3, 0.5]],
    anal: [0.48, 1, 3, 0.5],
    tail: 'eel',
    mouth: 'mid',
  },
  pumpkinseed: {
    long: 33,
    high: 22,
    peak: 0.42,
    stem: 0.24,
    hump: 0.08,
    back: ramp('17363e 24565c 36807c 5caa92 8fcba4 c9e8bc'),
    side: ramp('5a3a22 8a5e2a bb8a38 dfb44e f3d77c fff1b4'),
    belly: R.rust,
    fin: blue,
    dorsal: [[0.26, 0.82, 7, 0.3]],
    mark: both(
      (u, v) =>
        u > 0.24 && u < 0.3 && Math.abs(v) < 0.14
          ? DARK
          : u >= 0.3 && u < 0.33 && Math.abs(v) < 0.12
            ? c('berry', 3)
            : null,
      dots(3, 0.3, c('water', 3), 6, 0.6, 0),
    ),
    tail: 'cut',
    mouth: 'up',
  },
  carp: {
    ...carpish,
    long: 52,
    high: 21,
    hump: 0.24,
    back: brown,
    side: gold,
    belly: cream,
    fin: brown,
    low: R.rust,
    dorsal: [[0.34, 0.76, 7, 0.1]],
    scales: 3,
    barbels: 2,
    mouth: 'low',
    tail: 'fork',
    tailSize: 12,
  },
  rudd: {
    ...carpish,
    long: 40,
    high: 17,
    back: olive,
    side: gold,
    belly: cream,
    fin: red,
    low: red,
    dorsal: [[0.54, 0.7, 7]],
    mouth: 'up',
    eye: c('honey', 4),
  },
  tench: {
    long: 46,
    high: 18,
    peak: 0.42,
    stem: 0.46,
    hump: 0.08,
    back: ramp('14241f 21392b 345238 4f6e44 72895a 9ba87a'),
    side: ramp('24362a 3b5234 5a7040 7f8f50 a5ac68 cfcf90'),
    belly: ramp('5a4c2a 806c38 a68e48 c6ae62 ddcb88 f1e6b4'),
    fin: ramp('15201f 23322b 384a38 52664a 74855e 9ca480'),
    dorsal: [[0.44, 0.62, 8, 0.5]],
    tail: 'round',
    barbels: 1,
    eye: c('berry', 3),
    mouth: 'mid',
  },
  crucian: {
    ...carpish,
    long: 34,
    high: 23,
    hump: 0.18,
    back: brown,
    side: ramp('58391f 875b28 b88636 d9ab4a edcd78 fbeab0'),
    belly: gold,
    fin: R.rust,
    dorsal: [[0.3, 0.76, 8, 0.5]],
    tail: 'cut',
    mark: (u, v) => (u > 0.9 && Math.abs(v) < 0.6 ? DARK : null),
    mouth: 'up',
  },
  gibel: {
    ...carpish,
    long: 40,
    high: 18,
    back: slate,
    side: ramp('4a4a44 6e6f64 989a88 bcbea8 dadbc6 f2f2e2'),
    belly: white,
    fin: slate,
    dorsal: [[0.34, 0.74, 7, 0.1]],
    tail: 'fork',
    mouth: 'mid',
  },
  mirrorcarp: {
    ...carpish,
    scales: 0,
    long: 52,
    high: 22,
    hump: 0.28,
    back: ramp('2c2118 4a3522 6d4f2e 91703f b4935a d4b985'),
    side: ramp('4c3622 75552f a07b42 c49f5b dfc182 f3e1b2'),
    belly: cream,
    fin: brown,
    low: R.rust,
    dorsal: [[0.34, 0.76, 7, 0.1]],
    barbels: 2,
    mouth: 'low',
    tailSize: 12,
    mark: (u, v, x, y) => {
      const row =
        v < -0.42 ? 0 : v > 0.1 && v < 0.62 && hash(Math.floor(x / 6), 3, 9) < 0.5 ? 1 : -1;
      if (row < 0 || u < 0.24 || u > 0.94) return null;
      const [i, j] = [((x % 6) + 6) % 6, (((y + 60) % 5) + 5) % 5];
      return i === 0 || j === 0 ? c('timber', 1) : i < 3 && j < 3 ? c('cream', 4) : c('honey', 3);
    },
  },
  pike: {
    long: 60,
    high: 13,
    peak: 0.5,
    stem: 0.32,
    back: ramp('17281f 26402a 3e5c34 5c7a40 83985a afb87f'),
    side: ramp('2a4028 435f34 66803f 8a9c50 b2b970 d9d79c'),
    belly: cream,
    fin: R.rust,
    dorsal: [[0.76, 0.93, 7, 0.4]],
    anal: [0.78, 0.93, 6, 0.4],
    mark: dots(3, 0.34, c('cream', 3), 3, 0.62, 0.22),
    finMark: dots(2, 0.4, step(olive, 0), 7, 9, 0),
    mouth: 'beak',
    tail: 'fork',
  },
  bitterling: {
    long: 27,
    high: 14,
    peak: 0.4,
    stem: 0.26,
    hump: 0.15,
    back: ramp('24463f 38685a 559079 84b69a b4d5b8 dff0da'),
    side: pinkish,
    belly: white,
    fin: red,
    dorsal: [[0.4, 0.66, 6, 0.3]],
    anal: [0.56, 0.8, 5, 0.3],
    mark: (u, v) => (u > 0.5 && Math.abs(v) < 0.13 ? c('water', 3) : null),
    tail: 'fork',
    tailSize: 7,
  },
  sunbleak: {
    ...slim,
    long: 26,
    high: 7,
    back: ramp('3a5546 567a5e 7ca07a a4c096 c8dab4 e8f2d8'),
    side: silver,
    belly: white,
    fin: cream,
    dorsal: [[0.54, 0.68, 4]],
    mark: (u, v) => (u > 0.6 && Math.abs(v) < 0.2 ? c('sky', 3) : null),
    mouth: 'up',
    bigEye: true,
    tailSize: 7,
  },
  ninespine: {
    ...slim,
    long: 26,
    high: 7,
    stem: 0.1,
    back: ramp('12181c 1e2a2c 33443e 4e6252 74866e a0ad92'),
    side: ramp('1c2624 2e3d34 485a46 687a5a 909c78 bcc2a0'),
    belly: slate,
    fin: cream,
    dorsal: [[0.7, 0.88, 4]],
    tail: 'round',
    tailSize: 5,
    bigEye: true,
    extra: (p, at) => {
      for (let i = 0; i < 9; i++) {
        const [x, y] = at(0.2 + i * 0.056, -1);
        p.line(x, y, x - 1, y - 3, c('cream', 4));
      }
    },
  },
  weatherfish: {
    long: 56,
    high: 9,
    peak: 0.3,
    stem: 0.6,
    back: brown,
    side: gold,
    belly: R.rust,
    fin: brown,
    dorsal: [[0.6, 0.7, 4]],
    anal: [0.76, 0.84, 3],
    mark: both(stripe(-0.15, 0.2, step(brown, 0), 0.05), stripe(0.5, 0.12, step(brown, 1), 0.1)),
    tail: 'round',
    tailSize: 7,
    barbels: 5,
    mouth: 'low',
  },
  bullhead: {
    long: 42,
    high: 15,
    peak: 0.24,
    stem: 0.4,
    back: ramp('1a1a20 2c2a2c 443e38 625847 857860 aca184'),
    side: ramp('2c2828 48403a 6c5f4c 918165 b4a586 d4caae'),
    belly: cream,
    fin: ramp('1a1a20 2c2a2c 443e38 625847 857860 aca184'),
    dorsal: [[0.34, 0.46, 8, 0.3]],
    adipose: true,
    anal: [0.62, 0.86, 4],
    mark: blotch(4, 1, step(brown, 0), 2),
    tail: 'cut',
    barbels: 6,
    longBarbels: true,
    mouth: 'wide',
  },
  trout: {
    ...salmon,
    long: 48,
    high: 14,
    back: olive,
    side: gold,
    belly: cream,
    fin: brown,
    dorsal: [[0.42, 0.56, 7]],
    mark: both(ringed(0.6, c('berry', 3), c('cream', 5), 5), dots(2, 0.16, DARK, 8, -0.1)),
  },
  rainbow: {
    ...salmon,
    long: 48,
    high: 14,
    back: ramp('1e3a40 2f5a58 4d7f72 78a48c a7c6a6 d5e6c8'),
    side: silver,
    belly: white,
    fin: olive,
    dorsal: [[0.42, 0.56, 7]],
    mark: both(
      dots(2, 0.2, DARK, 3, -0.15),
      stripe(0.05, 0.24, c('berry', 4), 0.12),
      dots(2, 0.08, DARK, 6, 0.6),
    ),
    finMark: dots(2, 0.35, DARK, 2, 9, 0),
  },
  brooktrout: {
    ...salmon,
    long: 45,
    high: 14,
    back: ramp('17302c 264a40 3e6a50 60895e 8caa72 bccb94'),
    side: ramp('2c4450 45636c 6c8a88 98aea0 c0ccb4 e4e8d0'),
    belly: R.rust,
    fin: R.rust,
    low: R.berry,
    dorsal: [[0.42, 0.56, 7]],
    mark: both(blotch(2, 1.15, c('reed', 4), 3), ringed(0.2, c('berry', 4), c('sky', 4), 9)),
    extra: (p, at) => {
      for (const [u, len] of [
        [0.3, 6],
        [0.56, 5],
        [0.76, 5],
      ] as const) {
        const [x, y] = at(u, 1);
        p.line(x + 1, y, x - 3, y + len, c('paper', 5));
      }
    },
  },
  grayling: {
    ...salmon,
    tail: 'fork',
    long: 46,
    high: 14,
    back: slate,
    side: silver,
    belly: white,
    fin: plumFin(),
    low: R.rust,
    dorsal: [[0.26, 0.62, 14, 0.72]],
    finMark: both(dots(2, 0.3, c('berry', 3), 4, 9, 0), dots(2, 0.3, c('water', 3), 6, 9, 0)),
    mark: dots(3, 0.18, DARK, 7, 0.2),
    mouth: 'mid',
    scales: 4,
  },
  minnow: {
    ...slim,
    long: 28,
    high: 8,
    back: olive,
    side: gold,
    belly: red,
    fin: cream,
    dorsal: [[0.52, 0.64, 4]],
    mark: bars(9, 0.45, step(olive, 0), 0.2, 1, 0.1),
    tailSize: 7,
    bigEye: true,
  },
  loach: {
    long: 38,
    high: 8,
    peak: 0.24,
    stem: 0.6,
    back: brown,
    side: ramp('4a3e2c 6e5d3e 97835a bba67a d8c79c efe3c2'),
    belly: cream,
    fin: gold,
    dorsal: [[0.48, 0.6, 5]],
    mark: blotch(2.4, 0.5, step(brown, 1), 1),
    tail: 'cut',
    tailSize: 7,
    barbels: 4,
    mouth: 'low',
  },
  sculpin: {
    long: 32,
    high: 13,
    peak: 0.18,
    stem: 0.24,
    back: brown,
    side: brown,
    belly: cream,
    fin: gold,
    dorsal: [
      [0.34, 0.5, 5],
      [0.54, 0.9, 6],
    ],
    anal: [0.58, 0.88, 4],
    mark: bars(4, 0.4, step(brown, 0), 0.26, 1, 0.7),
    finMark: dots(2, 0.4, step(brown, 1), 5, 9, 0),
    tail: 'round',
    tailSize: 7,
    mouth: 'wide',
    extra: (p, at) => fan(p, at(0.32, 0.45), 11, gold, step(brown, 1)),
  },
  gudgeon: {
    ...slim,
    long: 36,
    high: 9,
    back: brown,
    side: ramp('3c4a58 5b6c78 849498 aab6b2 ced6cc eef0e4'),
    belly: white,
    fin: cream,
    dorsal: [[0.4, 0.54, 6]],
    mark: (u, v, x) =>
      u > 0.2 && Math.abs(v + 0.05) < 0.22 && ((x % 6) + 6) % 6 < 4 ? c('sky', 1) : null,
    finMark: dots(2, 0.35, step(brown, 1), 5, 9, 0),
    barbels: 1,
    mouth: 'low',
    bigEye: true,
  },
  dace: {
    ...slim,
    long: 40,
    high: 10,
    back: blue,
    side: silver,
    belly: white,
    fin: cream,
    dorsal: [[0.46, 0.6, 6]],
    tail: 'deep',
    mouth: 'low',
    eye: c('honey', 4),
    scales: 4,
  },
  spirlin: {
    ...slim,
    long: 34,
    high: 11,
    back: olive,
    side: silver,
    belly: white,
    fin: R.honey,
    dorsal: [[0.48, 0.62, 6]],
    mark: (u, v, x) =>
      u > 0.2 && Math.abs(Math.abs(v - 0.1) - 0.2) < 0.1 && x % 2 === 0
        ? DARK
        : u > 0.4 && Math.abs(v + 0.2) < 0.12
          ? c('sky', 2)
          : null,
  },
  nase: {
    long: 46,
    high: 12,
    peak: 0.36,
    stem: 0.3,
    back: slate,
    side: silver,
    belly: white,
    fin: slate,
    low: red,
    dorsal: [[0.42, 0.55, 7]],
    tail: 'deep',
    tailSize: 12,
    mouth: 'low',
    scales: 4,
    extra: (p, at) => {
      const [x, y] = at(0, 0);
      p.rect(x - 1, y - 2, 3, 3, step(slate, 3));
    },
  },
  barbel: {
    long: 54,
    high: 12,
    peak: 0.34,
    stem: 0.32,
    hump: 0.2,
    back: olive,
    side: gold,
    belly: cream,
    fin: brown,
    low: R.rust,
    dorsal: [[0.4, 0.52, 9, 0.1]],
    barbels: 3,
    mouth: 'low',
    scales: 4,
    tail: 'deep',
  },
  spinedloach: {
    long: 38,
    high: 6,
    peak: 0.24,
    stem: 0.6,
    back: cream,
    side: cream,
    belly: white,
    fin: cream,
    dorsal: [[0.48, 0.58, 4]],
    mark: (u, v, x) =>
      u > 0.12 &&
      ((v > -0.1 && v < 0.35 && ((x % 4) + 4) % 4 < 3) || (v < -0.55 && ((x % 5) + 5) % 5 < 3))
        ? step(brown, 1)
        : null,
    tail: 'cut',
    tailSize: 6,
    barbels: 3,
    mouth: 'low',
  },
  huchen: {
    ...salmon,
    tail: 'fork',
    long: 62,
    high: 13,
    back: ramp('24302f 3a4a42 596a56 80896c a8a888 cfcaa9'),
    side: ramp('5c4238 8a6450 b88a6a d4ac86 e8caa4 f7e6c6'),
    belly: cream,
    fin: brown,
    low: R.rust,
    dorsal: [[0.44, 0.55, 7]],
    mark: dots(2, 0.14, DARK, 11, 0.4),
    tailSize: 12,
  },
  char: {
    ...salmon,
    tail: 'fork',
    long: 46,
    high: 13,
    back: ramp('17363a 265654 3d7a6e 659f8a 97c2a6 cbe1c4'),
    side: ramp('2f5a62 4a7f82 76a49c a4c2b0 cbdac4 ebf0dc'),
    belly: red,
    fin: R.rust,
    dorsal: [[0.42, 0.55, 7]],
    mark: dots(3, 0.2, c('cream', 4), 5, 0.4),
  },
  whitefish: {
    long: 48,
    high: 13,
    peak: 0.4,
    stem: 0.24,
    adipose: true,
    tail: 'deep',
    back: blue,
    side: silver,
    belly: white,
    fin: slate,
    dorsal: [[0.42, 0.54, 8]],
    mouth: 'mid',
    scales: 4,
  },
  vendace: {
    ...slim,
    long: 36,
    high: 8,
    adipose: true,
    tail: 'deep',
    back: ramp('183f4c 296370 468c92 78b2ae abd1c4 dcefe0'),
    side: white,
    belly: white,
    fin: silver,
    dorsal: [[0.44, 0.56, 6]],
    mouth: 'up',
    bigEye: true,
  },
  zander: {
    long: 56,
    high: 13,
    peak: 0.36,
    stem: 0.26,
    back: slate,
    side: ramp('39464a 566668 7f8e88 a6b0a2 c9ceba e8ead6'),
    belly: white,
    fin: slate,
    dorsal: [
      [0.26, 0.52, 8, 0.4],
      [0.56, 0.78, 6],
    ],
    mark: bars(8, 0.4, step(slate, 0), 0.2, 1, 0.2),
    finMark: dots(2, 0.35, DARK, 3, 9, 0),
    mouth: 'wide',
    eye: c('ice', 4),
    bigEye: true,
    tail: 'fork',
  },
  burbot: {
    long: 54,
    high: 12,
    peak: 0.2,
    stem: 0.4,
    back: ramp('201d1a 38322a 574d38 7b6f4e a1946d c8bd94'),
    side: ramp('3a3424 5a5034 847848 aa9d64 ccc08c e8e0b8'),
    belly: cream,
    fin: brown,
    dorsal: [
      [0.34, 0.42, 4],
      [0.46, 1, 4, 0.5],
    ],
    anal: [0.52, 1, 4, 0.5],
    mark: blotch(3, 0.4, step(brown, 0), 4),
    tail: 'round',
    tailSize: 7,
    mouth: 'wide',
    extra: (p, at) => {
      const [x, y] = at(0.08, 0.9);
      p.line(x, y, x, y + 4, c('cream', 4));
    },
  },
  laketrout: {
    ...salmon,
    long: 58,
    high: 17,
    back: blue,
    side: silver,
    belly: white,
    fin: slate,
    dorsal: [[0.44, 0.56, 8]],
    mark: (u, v, x, y) =>
      u > 0.16 && v < 0.35 && (x + y) % 2 === 0 && hash(x >> 1, (y + 60) >> 1, 21) < 0.2
        ? DARK
        : null,
    tailSize: 12,
  },
  pearlfish: {
    long: 52,
    high: 13,
    peak: 0.38,
    stem: 0.3,
    back: olive,
    side: silver,
    belly: cream,
    fin: brown,
    low: pinkish,
    dorsal: [[0.42, 0.55, 7]],
    scales: 3,
    extra: (p, at) => {
      for (const [u, v] of [
        [0.05, -0.4],
        [0.09, -0.75],
        [0.12, -0.35],
        [0.16, -0.8],
        [0.2, -0.45],
        [0.27, -0.6],
        [0.34, -0.45],
      ] as const) {
        const [x, y] = at(u, v);
        p.set(x, y, c('paper', 5));
      }
    },
  },
  smelt: {
    ...slim,
    long: 34,
    high: 7,
    adipose: true,
    back: ramp('3c5a4e 5a7f6c 86a68c b0c6a8 d4e0c8 f0f4e4'),
    side: silver,
    belly: white,
    fin: cream,
    dorsal: [[0.46, 0.58, 5]],
    mark: (u, v) => (u > 0.18 && Math.abs(v) < 0.15 ? c('paper', 5) : null),
    mouth: 'wide',
    tail: 'deep',
    tailSize: 8,
  },
  asp: {
    long: 54,
    high: 13,
    peak: 0.38,
    stem: 0.24,
    back: blue,
    side: silver,
    belly: white,
    fin: slate,
    low: pinkish,
    dorsal: [[0.46, 0.58, 9, 0.1]],
    anal: [0.62, 0.8, 7, 0.1],
    tail: 'deep',
    tailSize: 13,
    mouth: 'wide',
    scales: 4,
  },
  ide: {
    long: 46,
    high: 16,
    peak: 0.36,
    stem: 0.32,
    hump: 0.12,
    back: ramp('6a3a1c 9a5a22 cc822c eaa840 f7ca70 ffeab4'),
    side: R.honey,
    belly: cream,
    fin: R.rust,
    dorsal: [[0.46, 0.6, 7]],
    scales: 4,
    mouth: 'mid',
  },
  wels: {
    long: 62,
    high: 17,
    peak: 0.17,
    stem: 0.24,
    back: ramp('14161f 232734 383d48 555a5e 7a7d78 a5a598'),
    side: ramp('24262e 3c3e44 5b5c5a 7f7e72 a3a08c c8c4ac'),
    belly: cream,
    fin: slate,
    dorsal: [[0.28, 0.33, 4]],
    anal: [0.46, 1, 5, 0.4],
    mark: blotch(4, 0.7, step(slate, 0), 6),
    tail: 'round',
    tailSize: 6,
    barbels: 4,
    longBarbels: true,
    mouth: 'wide',
  },
  sterlet: {
    long: 58,
    high: 11,
    peak: 0.34,
    stem: 0.2,
    back: ramp('221f1e 3a332d 594c40 7c6c57 a29073 c6b698'),
    side: brown,
    belly: white,
    fin: brown,
    dorsal: [[0.76, 0.88, 6, 0.2]],
    anal: [0.8, 0.9, 5, 0.2],
    tail: 'deep',
    tailSize: 11,
    barbels: 3,
    mouth: 'beak',
    mark: (u, v, x) =>
      u > 0.2 &&
      ((v < -0.7 && ((x % 5) + 5) % 5 < 2) || (Math.abs(v - 0.05) < 0.16 && ((x % 3) + 3) % 3 < 2))
        ? c('cream', 4)
        : null,
  },
  vimba: {
    long: 44,
    high: 14,
    peak: 0.36,
    stem: 0.24,
    hump: 0.15,
    back: ramp('0f1622 1b2734 2f3f4c 4c5e66 75878a a5b3b0'),
    side: ramp('2c3a48 45576a 6e8088 9caaa6 c5ccc0 e8eadc'),
    belly: R.rust,
    fin: slate,
    low: R.rust,
    dorsal: [[0.44, 0.56, 9, 0.1]],
    anal: [0.62, 0.86, 5, 0.1],
    mouth: 'low',
    tail: 'deep',
    extra: (p, at) => {
      const [x, y] = at(0, -0.1);
      p.rect(x - 2, y - 1, 4, 3, step(slate, 1));
    },
  },
  shemaya: {
    ...slim,
    long: 42,
    high: 9,
    back: ramp('17493e 25705a 3f9a78 73bd97 a9dab4 dcf2d4'),
    side: white,
    belly: white,
    fin: silver,
    dorsal: [[0.54, 0.66, 5]],
    anal: [0.62, 0.8, 4],
    mouth: 'up',
    tail: 'deep',
    tailSize: 11,
  },

  glimmer: {
    long: 40,
    high: 15,
    peak: 0.36,
    stem: 0.24,
    back: night,
    side: ramp('2c2450 473a78 6a5a9c 9684ba c2b2d6 ece0f0'),
    belly: R.honey,
    fin: R.honey,
    low: R.honey,
    dorsal: [[0.3, 0.64, 13, 0.8]],
    tail: 'deep',
    tailSize: 13,
    shine: true,
    extra: (p, at) => {
      const [x, y] = at(0.08, -0.9);
      p.line(x, y, x + 5, y - 8, c('honey', 1));
      p.line(x + 5, y - 8, x + 9, y - 6, c('honey', 1));
      p.rect(x + 7, y - 5, 5, 5, c('honey', 4), SHINE);
      p.rect(x + 8, y - 4, 3, 3, c('honey', 5), SHINE);
    },
  },
  mossback: {
    ...carpish,
    long: 50,
    high: 23,
    hump: 0.4,
    back: R.grass,
    side: ramp('2b3a2a 455536 6a7446 8f935c b5b27c d8d2a4'),
    belly: cream,
    fin: R.oak,
    dorsal: [[0.44, 0.74, 5, 0.3]],
    barbels: 2,
    mouth: 'low',
    mark: (u, v, x, y) =>
      v < -0.35 + hash(x, 1, 3) * 0.35 ? c('grass', 1 + hash(x, y + 60, 7) * 4) : null,
    extra: (p, at) => {
      const [x, y] = at(0.34, -1);
      p.line(x, y, x - 1, y - 7, c('grass', 2), 1);
      for (const [dx, dy] of [
        [-2, 0],
        [2, 0],
        [0, -2],
        [0, 2],
        [-1, -1],
        [1, 1],
        [-1, 1],
        [1, -1],
      ] as const)
        p.set(x - 1 + dx, y - 9 + dy, c('berry', 4));
      p.rect(x - 1, y - 9, 1, 1, c('honey', 4));
    },
  },
  ghost: {
    ...salmon,
    long: 48,
    high: 14,
    back: R.ice,
    side: R.ice,
    belly: white,
    fin: R.ice,
    dorsal: [[0.42, 0.56, 8]],
    tail: 'deep',
    tailSize: 14,
    eye: c('water', 1),
    shine: true,
    mark: (u, v, x, y) =>
      u > 0.3 && (Math.abs(v) < 0.09 || (((x % 5) + 5) % 5 === 0 && Math.abs(v) < 0.5 && y !== 0))
        ? c('sky', 3)
        : null,
  },
  thunder: {
    long: 60,
    high: 14,
    peak: 0.5,
    stem: 0.32,
    back: ramp('10122c 1c2048 2f3468 4d548c 7c84b0 b4bad4'),
    side: ramp('1f2348 343a68 545c8a 7c86a8 a9b2c6 d8dee4'),
    belly: silver,
    fin: night,
    dorsal: [[0.74, 0.93, 9, 0.4]],
    anal: [0.78, 0.93, 7, 0.4],
    mouth: 'beak',
    eye: c('honey', 5),
    shine: true,
    mark: (u, v, x) =>
      u > 0.2 &&
      Math.abs(
        v - (((((x % 8) + 8) % 8) - 4) / 4) * 0.45 * (Math.floor(x / 8) % 2 === 0 ? 1 : -1),
      ) < 0.12
        ? c('honey', 5)
        : null,
  },
  frost: {
    long: 42,
    high: 12,
    peak: 0.36,
    stem: 0.2,
    back: R.sky,
    side: R.ice,
    belly: white,
    fin: R.ice,
    dorsal: [
      [0.28, 0.4, 14, 0.7],
      [0.46, 0.56, 10, 0.7],
      [0.62, 0.7, 7, 0.7],
    ],
    anal: [0.56, 0.84, 8, 0.6],
    tail: 'deep',
    tailSize: 15,
    shine: true,
    finMark: (u, v, x, y) => ((x + y) % 3 === 0 ? c('paper', 5) : null),
  },
  golden: {
    ...carpish,
    long: 46,
    high: 20,
    hump: 0.1,
    back: R.rust,
    side: R.honey,
    belly: R.honey,
    fin: R.rust,
    low: R.berry,
    dorsal: [[0.3, 0.72, 11, 0.2]],
    tail: 'deep',
    tailSize: 17,
    shine: true,
    mouth: 'mid',
  },
  star: {
    ...carpish,
    scales: 0,
    long: 48,
    high: 20,
    hump: 0.18,
    back: night,
    side: ramp('181844 26265e 383880 5454a4 8080c4 b8b8e4'),
    belly: night,
    fin: R.plum,
    dorsal: [[0.34, 0.74, 8, 0.2]],
    tail: 'fork',
    tailSize: 13,
    barbels: 2,
    eye: c('honey', 5),
    shine: true,
    extra: (p, at) => {
      const at2 = (
        [
          [0.24, -0.3],
          [0.36, -0.62],
          [0.5, -0.36],
          [0.62, 0.1],
          [0.76, -0.1],
          [0.44, 0.34],
          [0.3, 0.3],
        ] as const
      ).map(([u, v]) => at(u, v));
      for (const [a, b] of [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [3, 5],
        [5, 6],
      ] as const)
        p.line(...at2[a]!, ...at2[b]!, c('sky', 3));
      for (const [x, y] of at2) {
        p.rect(x - 1, y, 3, 1, c('paper', 5), SHINE);
        p.rect(x, y - 1, 1, 3, c('paper', 5), SHINE);
      }
    },
  },
  elder: {
    long: 60,
    high: 27,
    peak: 0.36,
    stem: 0.3,
    hump: 0.2,
    back: ramp('121a22 1f2c34 34454a 53665e 7f8f7a b0b89c'),
    side: ramp('28343a 3f4e50 60706a 899484 b2b89f d8dac0'),
    belly: cream,
    fin: slate,
    low: brown,
    dorsal: [[0.3, 0.8, 7, 0.3]],
    scales: 5,
    barbels: 5,
    longBarbels: true,
    mouth: 'low',
    tail: 'round',
    tailSize: 10,
    eye: c('honey', 5),
    mark: both(dots(4, 0.12, c('grass', 2), 3, 0.1), (u, v) =>
      Math.abs(v - 0.2 - (u - 0.5) * 0.7) < 0.05 && u > 0.42 && u < 0.62 ? c('paper', 4) : null,
    ),
    extra: (p, at) => {
      const [x, y] = at(0.22, -1);
      p.line(x, y, x - 4, y - 4, c('bark', 3));
      p.line(x - 4, y - 4, x - 8, y - 3, c('bark', 3));
      p.rect(x - 10, y - 5, 3, 2, c('grass', 3));
    },
  },
};

function plumFin(): Ramp {
  return ramp('33203c 553354 7c4d6c a27084 c69ca0 e6cabe');
}
function fan(p: Pixels, [x, y]: readonly [number, number], size: number, colors: Ramp, rib: RGB) {
  for (let i = 0; i < size; i++)
    for (let j = -Math.round(i * 0.2); j <= Math.round(i * 0.75); j++)
      p.set(x - i, y + j, (i + j * 2) % 4 === 0 ? rib : step(colors, 4 - i / 5));
}

const heightAt = (plan: Plan, u: number): number => {
  const { peak = 0.4, stem = 0.28 } = plan;
  if (u <= peak) return Math.sqrt(Math.max(0, 1 - ((peak - u) / (peak * 1.04)) ** 2));
  const t = (u - peak) / (1 - peak);
  return stem + (1 - stem) * (0.5 + 0.5 * Math.cos(t * Math.PI));
};

/** `beat` -1 to 1 moves the tail. */
export function paintFish(id: FishId, beat = 0): Pixels {
  const plan = PLANS[id];
  const { long, high, hump = 0 } = plan;
  const p = new Pixels(FISH_W, FISH_H);
  const tail = plan.tail ?? 'fork';
  const tailSize = tail === 'eel' ? 0 : (plan.tailSize ?? 10);
  const nose = Math.round((FISH_W + long + tailSize) / 2) - 1;
  const cy = Math.round(FISH_H / 2 + (plan.dorsal?.[0]?.[2] ?? 4) * 0.25);
  const half = high / 2;
  const bend = (u: number) =>
    tail === 'eel' || plan.stem! > 0.5
      ? Math.round(Math.sin(u * 6 + beat) * 1.6 * u)
      : Math.round(beat * u * u * 0.8);
  const top = (u: number) =>
    half * heightAt(plan, u) * (1 + hump * Math.sin(Math.min(1, u / 0.7) * Math.PI));
  const low = (u: number) => half * heightAt(plan, u) * (1 - hump * 0.3);
  const at = (u: number, v: number): readonly [number, number] => [
    Math.round(nose - u * long),
    Math.round(cy + bend(u) + v * (v < 0 ? top(u) : low(u))),
  ];
  const alpha = plan.shine ? SHINE : undefined;
  const ray = (ramps: Ramp, x: number, k: number, all: number) =>
    step(ramps, (x % 3 === 0 ? 1.4 : 2.8) + (k / Math.max(1, all)) * 1.4);

  // Tail
  const end = nose - long;
  const wag = tailSize * (1 - Math.abs(beat) * 0.12);
  for (let i = -1; i < wag; i++) {
    const t = clamp(i / wag);
    const thick = half * (plan.stem ?? 0.28);
    const spread =
      tail === 'round'
        ? thick + half * 0.35 * Math.sin(t * 2.6)
        : thick + t * Math.min(12, half * (tail === 'cut' ? 0.75 : 0.95) + 2);
    const notch =
      tail === 'round'
        ? -1
        : (t - (tail === 'deep' ? 0.3 : tail === 'cut' ? 0.85 : 0.5)) * spread * 1.5;
    for (let y = -Math.round(spread); y <= Math.round(spread); y++)
      if (Math.abs(y) >= notch)
        p.set(end - i, cy + bend(1) + y, ray(plan.fin, i + Math.abs(y), i, wag), alpha);
  }
  // Fins above and below
  const fin = (f: Fin, side: -1 | 1, colors: Ramp, mark?: Pattern) => {
    const [from, to, tall, crest = 0.25] = f;
    for (let x = Math.round(from * long); x <= to * long; x++) {
      const t = (x / long - from) / Math.max(0.01, to - from);
      const rise =
        tall * (t < crest ? 0.45 + (0.55 * t) / crest : 1 - (0.6 * (t - crest)) / (1 - crest));
      const [px, py] = at(x / long, side);
      const lean = Math.round(tall * 0.25);
      for (let k = 0; k <= Math.round(rise); k++) {
        const dx = Math.round((k / Math.max(1, tall)) * lean);
        p.set(px - dx, py + side * k, mark?.(x / long, 0, x, k) ?? ray(colors, x, k, rise), alpha);
      }
    }
  };
  for (const d of plan.dorsal ?? []) fin(d, -1, plan.fin, plan.finMark);
  if (plan.adipose) fin([0.78, 0.84, 3, 0.8], -1, plan.fin);
  fin(plan.anal ?? [0.7, 0.8, 5], 1, plan.low ?? plan.fin);
  if (tail !== 'eel' && !(plan.stem! > 0.5)) fin([0.46, 0.54, 5], 1, plan.low ?? plan.fin);

  // Body
  for (let x = 0; x <= long; x++) {
    const u = x / long;
    const [a, b] = [Math.round(top(u)), Math.round(low(u))];
    for (let y = -a; y <= b; y++) {
      const v = y < 0 ? y / Math.max(0.6, top(u)) : y / Math.max(0.6, low(u));
      let color =
        v < -0.45
          ? step(plan.back, 1.4 + (v + 1) * 2.4)
          : v < 0.42
            ? step(plan.side, 3.6 - v * 0.9)
            : step(plan.belly, 4.4 - v * 1.6);
      const edge = Math.abs(v + 0.45) < 0.12 || Math.abs(v - 0.42) < 0.12;
      if (edge && (x + y) % 2 === 0)
        color = mixRgb(color, step(v < 0 ? plan.side : plan.belly, 3), 0.6);
      const size = plan.scales ?? 0;
      if (size > 0 && u > 0.22 && u < 0.97 && v < 0.7) {
        const row = Math.floor((y + 60) / 2);
        if ((x + (row % 2) * Math.floor(size / 2)) % size === 0 && (y + 60) % 2 === 0)
          color = mixRgb(color, step(plan.back, 1), 0.34);
      }
      const own = plan.mark?.(u, v, x, y);
      if (own) color = v < -0.7 ? mixRgb(own, INK, 0.18) : own;
      p.set(nose - x, cy + bend(u) + y, color, alpha);
    }
  }
  // Gill
  if (tail !== 'eel')
    for (let y = -Math.round(top(0.2) * 0.55); y <= low(0.2) * 0.7; y++)
      p.set(
        nose - Math.round(0.2 * long) - (Math.abs(y) < half * 0.3 ? 1 : 0),
        cy + y,
        mixRgb(step(plan.side, 1), INK, 0.15),
        alpha,
      );
  // Side fin
  const [fx, fy] = at(0.25, 0.42);
  const reach = Math.max(4, Math.round(high * 0.36));
  if (id !== 'sculpin')
    for (let i = 0; i < reach; i++)
      for (let j = 0; j <= Math.round((reach - i) * 0.45); j++)
        p.set(
          fx - i,
          fy + j + Math.round(i * 0.4),
          ray(plan.low ?? plan.fin, i + j, i, reach),
          alpha,
        );

  head(p, plan, at, nose, cy);
  plan.extra?.(p, at);
  return p.outline(INK);
}

function head(
  p: Pixels,
  plan: Plan,
  at: (u: number, v: number) => readonly [number, number],
  nose: number,
  cy: number,
) {
  const { mouth = 'mid', long } = plan;
  const dark = mixRgb(step(plan.back, 0), INK, 0.4);
  if (mouth === 'beak') {
    for (let i = 0; i < 6; i++) {
      p.rect(nose + i, cy - (i < 3 ? 2 : 1), 1, i < 4 ? 4 : 3, step(plan.side, i % 2 ? 2 : 3));
      p.set(nose + i, cy + 1, step(plan.belly, 4));
    }
    p.line(nose - 3, cy + 1, nose + 5, cy, dark);
  } else if (mouth === 'wide') p.line(nose, cy + 1, nose - Math.round(long * 0.12), cy + 3, dark);
  else if (mouth === 'up') p.line(nose, cy - 1, nose - 3, cy + 2, dark);
  else if (mouth === 'low') {
    const [x, y] = at(0.05, 0.55);
    p.line(x + 1, y, x - 3, y + 1, dark);
  } else p.line(nose, cy + 1, nose - 3, cy + 1, dark);
  const count = plan.barbels ?? 0;
  for (let i = 0; i < count; i++) {
    const far = plan.longBarbels ? 9 - i * 1.5 : 4;
    const [x, y] = at(0.02 + i * 0.025, 0.5 + i * 0.12);
    const color = step(plan.belly, 3 - (i % 2));
    if (plan.longBarbels && i === 0) p.line(x, y - 2, x + 4, y - 7, color);
    else p.line(x, y, x + (i % 2 ? -1 : 2), y + far, color);
  }
  const size = plan.bigEye ? 4 : 3;
  const [ex, ey] = at(mouth === 'beak' ? 0.1 : 0.115, -0.3);
  p.rect(ex - 1, ey - 1, size, size, plan.eye ?? c('cream', 5));
  p.rect(ex, ey, size - 2, size - 2, DARK);
  if (plan.bigEye) p.set(ex, ey, c('paper', 5));
}

/** Only the shape, for fish that nobody has seen yet. */
export function shadowOf(full: Pixels, color: RGB): Pixels {
  const p = new Pixels(full.w, full.h);
  for (let y = 0; y < full.h; y++)
    for (let x = 0; x < full.w; x++) if (full.alpha(x, y)) p.set(x, y, color);
  return p;
}
export const SHADOW: RGB = mixRgb(INK, R.fur[3], 0.75);

/** Cuts the empty border away and fits it into a frame. */
export function fit(full: Pixels, w: number, h: number): Pixels {
  let [x0, y0, x1, y1] = [full.w, full.h, 0, 0];
  for (let y = 0; y < full.h; y++)
    for (let x = 0; x < full.w; x++)
      if (full.alpha(x, y)) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  const k = Math.max(1, (x1 - x0 + 1) / w, (y1 - y0 + 1) / h);
  const p = new Pixels(w, h);
  const [cw, ch] = [Math.floor((x1 - x0 + 1) / k), Math.floor((y1 - y0 + 1) / k)];
  const [dx, dy] = [(w - cw) >> 1, (h - ch) >> 1];
  for (let y = 0; y < ch; y++)
    for (let x = 0; x < cw; x++) {
      const [sx, sy] = [x0 + Math.floor((x + 0.5) * k), y0 + Math.floor((y + 0.5) * k)];
      if (full.alpha(sx, sy)) p.set(dx + x, dy + y, full.at(sx, sy), full.alpha(sx, sy));
    }
  return p;
}

const LETTERS: Record<string, RGB> = {
  k: INK,
  w: c('paper', 5),
  W: c('paper', 3),
  s: c('stone', 4),
  S: c('stone', 2),
  y: c('honey', 4),
  Y: c('honey', 2),
  o: c('rust', 3),
  O: c('rust', 2),
  r: c('berry', 3),
  R: c('berry', 2),
  g: c('grass', 4),
  G: c('grass', 2),
  b: c('sky', 3),
  B: c('sky', 1),
  t: c('timber', 4),
  T: c('timber', 2),
  p: c('berry', 4),
  c: c('cream', 4),
  C: c('cream', 2),
};
function stamp(rows: readonly string[]): Pixels {
  const p = new Pixels(rows[0]!.length, rows.length);
  rows.forEach((row, y) =>
    [...row].forEach((sign, x) => {
      const color = LETTERS[sign];
      if (color) p.set(x, y, color);
    }),
  );
  return p;
}

export const BAIT_ART: Record<BaitId, readonly string[]> = {
  worm: [
    '................',
    '................',
    '....kkkk........',
    '...kpprrk.......',
    '..kprkkrrk......',
    '..kpk..krrk.....',
    '...k....krrk....',
    '........krrk....',
    '...kkkkkrrk.....',
    '..kprrrrrk......',
    '..kprkkkk.......',
    '..kprrk.........',
    '...kprrkkkk.....',
    '....kkprrrpk....',
    '......kkkkk.....',
    '................',
  ],
  bread: [
    '................',
    '................',
    '...kkkkkkkkk....',
    '..ktttttttttkk..',
    '.kttccccccttTTk.',
    '.ktccwcccccttTk.',
    '.kktccccwcctkkk.',
    '..ktccccccctTk..',
    '..ktcwccccctTk..',
    '..ktccccwcctTk..',
    '..ktccccccctTk..',
    '..ktcccwccctTk..',
    '..kttttttttTTk..',
    '...kkkkkkkkkk...',
    '................',
    '................',
  ],
  maggot: [
    '................',
    '................',
    '.....kkkk.......',
    '....kwwcck......',
    '...kwcCccck.....',
    '...kcCccCck.....',
    '....kkccCck.....',
    '......kkkk.kkk..',
    '..kkkk....kwck..',
    '.kwwcckk.kwcck..',
    '.kcCccCckkcCk...',
    '..kcccCcckcck...',
    '...kkccckkk.....',
    '.....kkk........',
    '................',
    '................',
  ],
  corn: [
    '................',
    '...kkk..........',
    '..kyyyk.........',
    '.kywyyYk.kkk....',
    '.kyyyyYkkyyyk...',
    '.kyyyYYkywyyYk..',
    '..kYYYkkyyyyYk..',
    '...kkkkkyyyYYk..',
    '..kyyykkkYYYk...',
    '.kywyyYk.kkk....',
    '.kyyyyYk.kgk....',
    '.kyyyYYkkgGk....',
    '..kYYYkkgGk.....',
    '...kkkkGGk......',
    '.....kkkk.......',
    '................',
  ],
  fly: [
    '................',
    '.........kkk....',
    '........kbbwk...',
    '...kk..kbbwk....',
    '..kwbkkbbwk.....',
    '..kbbkkbwk......',
    '...kbbkkkkk.....',
    '....kkRrRrRk....',
    '..kkkrRrRrRkss..',
    '.k.k.kkkkkkk..s.',
    '....k.k.k.....s.',
    '...k.k...k..s.s.',
    '............ssk.',
    '.............k..',
    '................',
    '................',
  ],
  spoon: [
    '......kk........',
    '.....k..k.......',
    '.....k..k.......',
    '......kkk.......',
    '.....kwwsk......',
    '....kwwssSk.....',
    '....kwsssSk.....',
    '....kwsrsSk.....',
    '....kwsrrSk.....',
    '....kssrrSk.....',
    '.....ksrSk......',
    '......kSk.......',
    '.......kk.......',
    '....s..sk..s....',
    '.....sssSss.....',
    '.......s........',
  ],
  cheese: [
    '................',
    '................',
    '.........kkkk...',
    '.......kkyyyyk..',
    '.....kkyyyyyYk..',
    '...kkyyyyyyyYk..',
    '.kkyyyyyyyyyYk..',
    '.kwwwwwwwwwwYk..',
    '.kyyyykkyyyyYk..',
    '.kyyykYYkyyyYk..',
    '.kyyyykkyyykYk..',
    '.kykkyyyyyyyYk..',
    '.kYYYYYYYYYYYk..',
    '..kkkkkkkkkkk...',
    '................',
    '................',
  ],
  dough: [
    '.........y......',
    '..y.............',
    '......kkkkk.....',
    '....kkwwwcckk...',
    '...kwwwwcccCCk..',
    '...kwwkkkccCCk..',
    '..kwwk...kkCCCk.',
    '..kwck.y...kCCk.',
    '..kwck......kkk.',
    '..kcccck...kk...',
    '..kccccckkkcCk..',
    '...kccccccCCk...',
    '...kkcccCCCkk...',
    '.y...kkkkkk.....',
    '.............y..',
    '................',
  ],
};
export const GEAR_ART: Record<GearId, readonly string[]> = {
  rod: [
    '.............kk.',
    '............kok.',
    '...........kokk.',
    '..........kok.s.',
    '.........kok..s.',
    '........kok...s.',
    '.......kok....s.',
    '......kok.....s.',
    '.....kok......s.',
    '....kok.......s.',
    '..kktk........s.',
    '.kstTk.......kk.',
    '.kSkk........rw.',
    '.ktk.........kk.',
    '.kk.............',
    '................',
  ],
  reel: [
    '................',
    '................',
    '...kkkkkkkk.....',
    '..kssssssssk....',
    '..kSkkkkkkSk....',
    '..kkwtwtwtkk....',
    '...kwtwtwtk.kkk.',
    '...kwtwtwtkkttk.',
    '...kwtwtwtk.kkk.',
    '..kkwtwtwtkksk..',
    '..kskkkkkksssk..',
    '..kSSSSSSSSkk...',
    '...kkkkkkkk.....',
    '.....kTk........',
    '....kkkkk.......',
    '................',
  ],
  line: [
    '................',
    '....kkkkkkk.....',
    '...ktttttttk....',
    '...kkkkkkkkk....',
    '....kbbwbbk.....',
    '....kbwbbwk.....',
    '....kwbbwbk.....',
    '....kbbwbbkkk...',
    '....kbwbbwk..k..',
    '....kwbbwbk..k..',
    '....kbbwbbk.k...',
    '...kkkkkkkkk....',
    '...kTTTTTTTk....',
    '....kkkkkkk.....',
    '................',
    '................',
  ],
  float: [
    '.......k........',
    '.......k........',
    '......krk.......',
    '......krk.......',
    '.....krrRk......',
    '....krrrRRk.....',
    '....kwrrRRk.....',
    '....kkkkkkk.....',
    '....kwwwWWk.....',
    '....kwwwWWk.....',
    '.....kwWWk......',
    '......kWk.......',
    '.......k........',
    '.......k........',
    '..bb...k..bbb...',
    '....bbbbbbb.....',
  ],
};
export const paintBait = (id: BaitId) => stamp(BAIT_ART[id]);
export const paintGear = (id: GearId) => stamp(GEAR_ART[id]);
