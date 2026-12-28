import { INK } from '@/components/pixel/art/palette';
import { type Pixels, strip } from '@/components/pixel/art/pixels';
import type { FoeId } from '../data/foes';
import { Brush, shade } from './brush';

/** Width, height and one frame of the breathing. Everybody stands on the lowest row, `f` is 0 or 1. */
type Painter = readonly [w: number, h: number, paint: (p: Brush, f: number) => void];

const wings = (
  p: Brush,
  cx: number,
  y: number,
  w: number,
  up: number,
  name: 'cream' | 'fur' | 'plum',
) => {
  for (const side of [-1, 1]) {
    for (let i = 0; i < w; i++) {
      const high = Math.round(Math.sin((i / w) * Math.PI * 0.8 + 0.4) * w * 0.5);
      const top = y - Math.round((up * i) / 2) - high / 2;
      for (let j = 0; j < high; j++) {
        p.set(
          cx + side * (3 + i),
          top + j,
          shade(name, 4 - (i % 5 === 4 ? 2 : 0) - (j / high) * 1.6),
        );
      }
    }
  }
};
const legs = (
  p: Brush,
  xs: readonly number[],
  y: number,
  h: number,
  name: 'fur' | 'stone' | 'iron' | 'birch' | 'timber',
) => {
  for (const x of xs) p.block(x, y, 4, h, name, 2);
};
const teeth = (p: Brush, x: number, y: number, n: number) => {
  for (let i = 0; i < n; i++) p.set(x + i * 2, y, shade('paper', 5));
};

const rat = (p: Brush, f: number, s = 1) => {
  const y = p.h - 1;
  p.stroke([p.w - 7, y - 4, p.w - 3, y - 8, p.w - 4, y - 14], 'tileRed', 4, 1);
  p.ball(17 * s, y - 7 * s, 10 * s, 7 * s, 'fur', 1, 4);
  p.ball(8 * s, y - 11 * s + f, 6 * s, 5 * s, 'fur', 1, 5);
  p.ball(5 * s, y - 16 * s + f, 2.6 * s, 2.6 * s, 'tileRed', 2, 5);
  p.ball(12 * s, y - 16 * s + f, 2.6 * s, 2.6 * s, 'tileRed', 2, 5);
  p.eyes(7 * s, y - 12 * s + f, 2 * s, 2, 'berry');
  p.set(2 * s, y - 9 * s + f, shade('berry', 4));
  p.stroke([10 * s, y - 1, 13 * s, y - 1], 'tileRed', 4, 1);
  p.stroke([20 * s, y - 1, 24 * s, y - 1], 'tileRed', 4, 1);
};
const toad = (p: Brush, f: number) => {
  const y = p.h - 1;
  p.ball(18, y - 9 + f, 15, 10 - f, 'birch', 1, 4);
  p.ball(18, y - 6 + f, 10, 6, 'reed', 2, 5);
  p.ball(10, y - 20 + f, 5, 5, 'birch', 1, 4);
  p.ball(26, y - 20 + f, 5, 5, 'birch', 1, 4);
  p.eyes(18, y - 21 + f, 7, 3);
  p.rect(9, y - 12 + f, 19, 1, INK);
  p.ball(6, y - 2, 5, 3, 'birch', 0, 3);
  p.ball(30, y - 2, 5, 3, 'birch', 0, 3);
};
const mask = (p: Brush, cx: number, cy: number, mood: 1 | -1, name: 'cream' | 'honey' | 'sky') => {
  p.ball(cx, cy, 9, 11, name, 2, 5);
  p.rect(cx - 6, cy - 3, 4, 2, INK);
  p.rect(cx + 2, cy - 3, 4, 2, INK);
  for (let i = -4; i <= 4; i++)
    p.set(cx + i, cy + 5 - mood * Math.round((i * i) / 6) + (mood > 0 ? 1 : -1), INK);
  p.glow(cx - 5, cy - 3, 1, 1, 'berry', 4);
  p.glow(cx + 4, cy - 3, 1, 1, 'berry', 4);
};
const knight = (p: Brush, f: number, name: 'iron' | 'stone' | 'tileBlue') => {
  const y = p.h - 1;
  const cx = Math.floor(p.w / 2);
  legs(p, [cx - 6, cx + 3], y - 8, 9, 'iron');
  p.taper(cx, y - 24 + f, y - 8, 9, 7, name, 1, 4);
  p.ball(cx - 10, y - 22 + f, 4, 4, name, 2, 5);
  p.ball(cx + 10, y - 22 + f, 4, 4, name, 2, 5);
  p.taper(cx, y - 35 + f, y - 25 + f, 5, 6, name, 2, 5);
  p.rect(cx - 5, y - 31 + f, 11, 2, INK);
};

const PAINT: Record<FoeId, Painter> = {
  moth: [
    26,
    30,
    (p, f) => {
      wings(p, 13, 12 + f, 10, f ? 1 : -1, 'cream');
      p.ball(13, 13 + f, 3, 6, 'honey', 2, 5);
      p.stroke([12, 7 + f, 9, 3 + f], 'reed', 3, 1);
      p.stroke([14, 7 + f, 17, 3 + f], 'reed', 3, 1);
      p.glow(11, 10 + f, 2, 2).glow(14, 10 + f, 2, 2);
    },
  ],
  rat: [30, 24, (p, f) => rat(p, f)],
  slug: [
    34,
    26,
    (p, f) => {
      const y = p.h - 1;
      p.ball(19, y - 6, 14, 7, 'fur', 0, 3);
      p.ball(20, y - 10 + f, 8, 6, 'iron', 1, 4);
      p.ball(7, y - 9 + f, 5, 7, 'fur', 1, 4);
      p.stroke([5, y - 15 + f, 3, y - 20 + f], 'fur', 3, 1);
      p.stroke([9, y - 15 + f, 11, y - 20 + f], 'fur', 3, 1);
      p.glow(2, y - 22 + f, 2, 2, 'rust', 4).glow(11, y - 22 + f, 2, 2, 'rust', 4);
      p.rect(2, y, 30, 1, shade('iron', 1));
      p.glow(17, y - 12 + f, 1, 1, 'rust', 4).glow(23, y - 9 + f, 1, 1, 'rust', 4);
    },
  ],
  barrel: [
    32,
    40,
    (p, f) => {
      const y = p.h - 1;
      p.ball(16, y - 27 - f, 8, 9, 'ice', 1, 5);
      p.eyes(16, y - 29 - f, 2, 3, 'water');
      p.ball(4, y - 22 - f, 3, 3, 'ice', 1, 5);
      p.ball(28, y - 22 + f, 3, 3, 'ice', 1, 5);
      p.taper(16, y - 20, y - 10, 9, 12, 'timber', 1, 5);
      p.taper(16, y - 10, y, 12, 9, 'timber', 1, 4);
      p.rect(6, y - 17, 21, 2, shade('iron', 4));
      p.rect(6, y - 4, 21, 2, shade('iron', 3));
      for (const x of [10, 16, 22]) p.rect(x, y - 15, 1, 11, shade('timber', 1));
    },
  ],
  spider: [
    38,
    28,
    (p, f) => {
      const y = p.h - 1;
      for (const [i, x] of [2, 7, 30, 35].entries()) {
        const near = i < 2 ? 15 : 23;
        p.stroke([near, y - 9, (x + near) / 2, y - 17 + (i % 2) * 3 + f, x, y], 'plum', 2, 1);
      }
      p.ball(24, y - 11 + f, 9, 8, 'plum', 0, 3);
      p.ball(13, y - 9 + f, 6, 5, 'plum', 1, 4);
      p.stroke([22, y - 15 + f, 26, y - 11 + f, 22, y - 7 + f], 'berry', 4, 1);
      p.eyes(13, y - 11 + f, 1, 2, 'berry').eyes(13, y - 8 + f, 3, 1, 'berry');
    },
  ],
  bat: [
    40,
    34,
    (p, f) => {
      wings(p, 20, 15 + f * 2, 15, f ? 0.6 : -0.6, 'plum');
      p.ball(20, 15 + f * 2, 6, 7, 'fur', 1, 4);
      p.taper(16, 4 + f * 2, 9 + f * 2, 0, 2, 'fur').taper(24, 4 + f * 2, 9 + f * 2, 0, 2, 'fur');
      p.eyes(20, 13 + f * 2, 2, 2, 'berry');
      teeth(p, 19, 18 + f * 2, 2);
    },
  ],
  root: [
    36,
    40,
    (p, f) => {
      const y = p.h - 1;
      p.stroke([10, y - 14, 4, y - 6, 1, y], 'bark', 3, 3).stroke(
        [25, y - 14, 31, y - 6, 33, y],
        'bark',
        2,
        3,
      );
      p.taper(18, y - 28 + f, y, 5, 10, 'bark', 1, 4);
      p.stroke([15, y - 28 + f, 9, y - 36 + f], 'bark', 3).stroke(
        [21, y - 27 + f, 28, y - 36 + f],
        'bark',
        3,
      );
      p.stroke([8, y - 20 + f, 2, y - 26 + f], 'bark', 3).stroke(
        [26, y - 20 + f, 33, y - 25 + f],
        'bark',
        2,
      );
      p.ball(9, y - 36 + f, 3, 2, 'pine', 2, 5).ball(28, y - 36 + f, 3, 2, 'pine', 2, 5);
      p.eyes(18, y - 20 + f, 2, 2, 'pine');
      p.rect(15, y - 12 + f, 7, 2, INK);
    },
  ],
  cellarer: [
    46,
    54,
    (p, f) => {
      const y = p.h - 1;
      legs(p, [13, 28], y - 8, 9, 'fur');
      p.ball(23, y - 20 + f, 17, 15, 'tileMoss', 1, 4);
      p.taper(23, y - 28 + f, y - 7, 9, 11, 'cream', 2, 4);
      p.ball(23, y - 40 + f, 9, 9, 'plaster', 1, 4);
      p.ball(23, y - 48 + f, 11, 3, 'timber', 1, 4);
      p.stroke([15, y - 37 + f, 31, y - 37 + f], 'fur', 3, 4);
      p.eyes(23, y - 42 + f, 3, 2);
      p.ball(5, y - 18 + f, 4, 4, 'plaster', 2, 4);
      p.stroke([5, y - 14 + f, 5, y - 36 + f], 'brass', 4, 2);
      p.ball(5, y - 38 + f, 5, 4, 'brass', 2, 5);
      p.ball(41, y - 18 + f, 4, 4, 'plaster', 1, 3);
    },
  ],
  ratQueen: [
    44,
    40,
    (p, f) => {
      rat(p, f, 1.5);
      const y = p.h - 1;
      p.taper(12, y - 30 + f, y - 25 + f, 6, 5, 'brass', 3, 5);
      for (const x of [7, 12, 17]) p.glow(x, y - 33 + f, 1, 3);
      p.stroke([20, y - 13, 34, y - 9, 38, y - 1], 'berry', 3, 4);
    },
  ],
  oldWall: [
    72,
    66,
    (p, f) => {
      const y = p.h - 1;
      for (let row = 0; row < 7; row++) {
        const shift = row % 2 ? 6 : 0;
        const half = 30 - Math.max(0, row - 4) * 5;
        for (let x = -half; x < half; x += 13) {
          p.block(
            36 + x + shift - 3,
            y - row * 8 - 7 + (row > 3 ? f : 0),
            12,
            7,
            'stone',
            2 + ((row * 3 + x) % 2),
          );
        }
      }
      p.ball(24, y - 36 + f, 5, 4, 'iron', 0, 1).ball(47, y - 36 + f, 5, 4, 'iron', 0, 1);
      p.eyes(36, y - 37 + f, 10, 4, 'rust');
      p.rect(22, y - 22 + f, 28, 6, INK);
      for (const x of [24, 31, 38, 45]) p.block(x, y - 22 + f, 4, 4, 'paper', 3);
      p.block(1, y - 27 - f, 9, 18, 'stone', 2).block(62, y - 27 + f, 9, 18, 'stone', 1);
      p.ball(14, y - 51 + f, 6, 2, 'pine', 2, 4).ball(52, y - 43 + f, 5, 2, 'pine', 2, 4);
    },
  ],
  chest: [
    60,
    54,
    (p, f) => {
      const y = p.h - 1;
      p.block(6, y - 22, 48, 22, 'timber', 3);
      p.rect(8, y - 30 - f * 2, 44, 9 + f * 2, INK);
      p.ball(30, y - 40 - f * 2, 25, 9, 'timber', 1, 4);
      p.block(5, y - 38 - f * 2, 50, 5, 'timber', 3);
      for (const x of [10, 28, 46]) {
        p.block(x, y - 48 - f * 2 + Math.abs(x - 28) / 9, 5, 14, 'brass', 3);
        p.block(x, y - 22, 5, 22, 'brass', 3);
      }
      for (let i = 0; i < 9; i++) {
        p.taper(11 + i * 5, y - 32 - f * 2, y - 28 - f * 2, 1.6, 0, 'paper', 4, 5);
        p.taper(9 + i * 5, y - 26, y - 22, 0, 1.6, 'paper', 4, 5);
      }
      p.stroke([26, y - 24, 22, y - 14, 24 + f, y - 6], 'berry', 3, 6);
      p.eyes(30, y - 41 - f * 2, 8, 4);
    },
  ],
  toad: [36, 30, toad],
  eel: [
    34,
    36,
    (p, f) => {
      const y = p.h - 1;
      p.stroke(
        [28, y - 2, 16, y - 4, 8, y - 9, 12, y - 16, 21, y - 20 + f, 14, y - 28 + f],
        'water',
        2,
        5,
      );
      p.stroke(
        [28, y - 1, 16, y - 3, 9, y - 8, 14, y - 16, 23, y - 20 + f, 16, y - 28 + f],
        'water',
        4,
        1,
      );
      p.ball(12, y - 29 + f, 7, 5, 'water', 1, 4);
      p.eyes(11, y - 31 + f, 2, 2, 'ice');
      p.stroke([5, y - 26 + f, 14, y - 26 + f], 'ice', 5, 1);
      p.glow(24, y - 12, 1, 3, 'ice').glow(6, y - 17, 3, 1, 'ice');
    },
  ],
  capKeeper: [
    36,
    40,
    (p, f) => {
      const y = p.h - 1;
      p.ball(18, y - 22 + f, 17, 11, 'berry', 1, 4);
      for (let j = y - 19 + f; j < y - 8; j++) for (let x = 0; x < 36; x++) p.set(x, j, INK, 0);
      p.taper(18, y - 19 + f, y - 16 + f, 16, 11, 'cream', 1, 3);
      p.taper(18, y - 16 + f, y, 6, 8, 'cream', 1, 5);
      for (const [x, j] of [
        [9, 25],
        [18, 29],
        [27, 25],
      ] as const)
        p.ball(x, y - j + f, 2, 2, 'paper', 3, 5);
      p.eyes(18, y - 12 + f, 2, 2, 'pine').rect(16, y - 7 + f, 5, 1, INK);
    },
  ],
  drowned: [
    34,
    44,
    (p, f) => {
      const y = p.h - 1;
      legs(p, [11, 19], y - 9, 10, 'fur');
      p.taper(17, y - 26 + f, y - 9, 8, 9, 'tileBlue', 1, 4);
      p.stroke([8, y - 24 + f, 3, y - 12 + f], 'tileBlue', 2, 4).stroke(
        [24, y - 24 + f, 28, y - 12 - f],
        'tileBlue',
        1,
        4,
      );
      p.ball(17, y - 33 + f, 7, 7, 'birch', 2, 5);
      p.stroke([10, y - 39 + f, 9, y - 29 + f], 'pine', 2, 3).stroke(
        [15, y - 40 + f, 24, y - 38 + f, 24, y - 30 + f],
        'pine',
        2,
        3,
      );
      p.eyes(17, y - 34 + f, 2, 2, 'ice');
      p.rect(15, y - 29 + f, 4, 2, INK);
    },
  ],
  jelly: [
    32,
    38,
    (p, f) => {
      for (const x of [7, 12, 18, 23])
        p.stroke([x, 18 + f, x + (f ? 2 : -2), 26, x, 34 - f], 'sky', 4, 1);
      p.ball(16, 13 + f, 13, 10 - f, 'sky', 2, 5);
      p.rect(3, 20 + f, 26, 2, shade('sky', 3));
      p.glow(9, 8 + f, 4, 2, 'ice');
      p.eyes(16, 14 + f, 3, 3, 'plum');
    },
  ],
  crab: [
    42,
    28,
    (p, f) => {
      const y = p.h - 1;
      for (const x of [9, 14, 27, 32]) p.stroke([21 + (x - 21) / 2, y - 7, x, y], 'rust', 2, 2);
      p.ball(21, y - 11 + f, 14, 8, 'rust', 1, 4);
      p.ball(21, y - 14 + f, 11, 5, 'stone', 1, 4);
      p.stroke([9, y - 11, 5, y - 17 - f], 'rust', 2, 3).stroke(
        [32, y - 11, 35, y - 17 + f],
        'rust',
        2,
        3,
      );
      p.ball(5, y - 20 - f, 5, 5, 'rust', 2, 5).ball(37, y - 20 + f, 5, 5, 'rust', 2, 5);
      p.rect(4, y - 25 - f, 2, 5, shade('rust', 0), 0);
      p.rect(37, y - 25 + f, 2, 5, shade('rust', 0), 0);
      p.eyes(21, y - 9 + f, 3, 2);
    },
  ],
  sluice: [
    48,
    56,
    (p, f) => {
      const y = p.h - 1;
      p.block(11, y - 8, 8, 9, 'iron', 2).block(29, y - 8, 8, 9, 'iron', 2);
      p.taper(24, y - 36 + f, y - 8, 15, 13, 'iron', 2, 4);
      for (const j of [30, 22, 14]) p.rect(11, y - j + f, 26, 1, shade('rust', 2));
      p.ball(24, y - 22 + f, 7, 7, 'brass', 2, 5).ball(24, y - 22 + f, 4, 4, 'iron', 0, 1);
      p.stroke([24, y - 28 + f, 24, y - 16 + f], 'brass', 4, 1).stroke(
        [18, y - 22 + f, 30, y - 22 + f],
        'brass',
        4,
        1,
      );
      p.taper(24, y - 47 + f, y - 37 + f, 7, 9, 'iron', 2, 5);
      p.eyes(24, y - 43 + f, 2, 3, 'water');
      p.stroke([8, y - 34 + f, 3, y - 16 + f], 'iron', 3, 5).stroke(
        [37, y - 34 + f, 42, y - 16 - f],
        'iron',
        2,
        5,
      );
      p.glow(4, y - 10, 2, 6 + f * 2, 'water', 4).glow(43, y - 10, 2, 7 - f, 'water', 4);
    },
  ],
  pike: [
    58,
    42,
    (p, f) => {
      const y = p.h - 1;
      p.taper(53, y - 30 + f, y - 8 + f, 4, 4, 'tileMoss', 1, 4);
      p.ball(31, y - 19 + f, 23, 11, 'tileMoss', 1, 4);
      p.ball(30, y - 14 + f, 18, 6, 'reed', 3, 5);
      p.taper(36, y - 36 + f, y - 28 + f, 2, 7, 'pine', 2, 4);
      p.taper(12, y - 22 + f, y - 12 + f, 11, 9, 'tileMoss', 2, 4);
      p.rect(1, y - 17 + f, 19, 3, INK);
      teeth(p, 2, y - 17 + f, 9);
      teeth(p, 3, y - 15 + f, 8);
      p.glow(15, y - 24 + f, 4, 3);
      for (let i = 0; i < 6; i++) p.set(27 + i * 4, y - 22 + (i % 2) * 3 + f, shade('honey', 4));
      p.ball(30, y - 2, 22, 2, 'water', 2, 4);
    },
  ],
  mothMother: [
    76,
    62,
    (p, f) => {
      wings(p, 38, 25 + f, 32, f ? 0.5 : 0, 'cream');
      for (const x of [16, 59]) {
        p.ball(x, 22 + f, 6, 6, 'berry', 2, 4).ball(x, 22 + f, 3, 3, 'honey', 4, 5);
      }
      p.ball(38, 40 + f, 7, 15, 'honey', 1, 4);
      for (const j of [36, 42, 48]) p.rect(32, j + f, 13, 2, shade('timber', 2));
      p.ball(38, 24 + f, 7, 7, 'cream', 2, 5);
      p.stroke([35, 18 + f, 28, 7 + f], 'reed', 4, 1).stroke([41, 18 + f, 48, 7 + f], 'reed', 4, 1);
      p.eyes(38, 22 + f, 2, 4, 'berry');
    },
  ],
  undertow: [
    74,
    64,
    (p, f) => {
      const y = p.h - 1;
      for (const [x, h] of [
        [8, 34],
        [20, 24],
        [56, 26],
        [67, 36],
      ] as const) {
        const lean = x < 37 ? -1 : 1;
        p.stroke([x, y, x - lean * 4, y - h / 2, x + lean * (2 + f * 2), y - h], 'water', 2, 6);
        p.ball(x + 3 + lean * 2, y - h, 5, 4, 'water', 2, 4);
      }
      p.ball(37, y - 25 + f, 19, 24, 'water', 0, 3);
      p.ball(37, y - 32 + f, 12, 9, 'iron', 0, 1);
      p.eyes(37, y - 34 + f, 4, 4, 'ice');
      p.stroke([22, y - 12, 30, y - 9, 44, y - 9, 52, y - 12], 'ice', 3, 2);
      p.glow(28, y - 47 + f, 3, 2, 'water', 5).glow(46, y - 43 + f, 3, 2, 'water', 5);
    },
  ],
  slagHound: [
    42,
    34,
    (p, f) => {
      const y = p.h - 1;
      legs(p, [9, 15, 28, 33], y - 9, 10, 'iron');
      p.ball(24, y - 14 + f, 14, 8, 'iron', 0, 3);
      p.ball(9, y - 20 + f, 7, 6, 'iron', 1, 4);
      p.taper(6, y - 30 + f, y - 24 + f, 0, 2, 'iron').taper(
        13,
        y - 30 + f,
        y - 24 + f,
        0,
        2,
        'iron',
      );
      p.stroke([37, y - 17 + f, 40, y - 25 - f], 'iron', 2, 2);
      p.glow(18, y - 17 + f, 5, 1, 'rust', 3)
        .glow(24, y - 13 + f, 6, 1, 'rust', 4)
        .glow(29, y - 18 + f, 3, 1, 'rust', 3);
      p.eyes(8, y - 22 + f, 1, 2, 'rust');
      p.glow(3, y - 17 + f, 6, 2, 'rust', 4);
    },
  ],
  armour: [
    36,
    42,
    (p, f) => {
      knight(p, f, 'stone');
      p.glow(14, p.h - 32 + f, 2, 2, 'ice').glow(20, p.h - 32 + f, 2, 2, 'ice');
      p.stroke([32, p.h - 1, 32, p.h - 36 + f], 'timber', 3, 2);
      p.taper(33, p.h - 41 + f, p.h - 35 + f, 0, 3, 'ice', 2, 5);
    },
  ],
  monk: [
    34,
    42,
    (p, f) => {
      const y = p.h - 1;
      p.taper(17, y - 30 + f, y, 6, 12, 'plum', 0, 3);
      p.ball(17, y - 31 + f, 8, 8, 'plum', 1, 4);
      p.ball(17, y - 29 + f, 5, 5, 'iron', 0, 0);
      p.eyes(17, y - 31 + f, 1, 2, 'rust');
      p.ball(17, y - 15 + f, 5, 4, 'iron', 1, 4);
      p.glow(14, y - 17 + f, 7, 2, 'rust', 3 + f);
      p.set(15, y - 22 - f, shade('fur', 4));
      p.set(19, y - 25 + f, shade('fur', 4));
    },
  ],
  shade: [
    34,
    42,
    (p, f) => {
      const y = p.h - 1;
      p.taper(17, y - 32 + f, y - 6, 4, 11, 'fur', 0, 2);
      for (const x of [7, 13, 19, 25]) p.taper(x, y - 7, y - 1 - ((x + f) % 3), 3, 0, 'fur', 0, 1);
      p.ball(17, y - 32 + f, 7, 7, 'fur', 0, 2);
      p.stroke([8, y - 22 + f, 2, y - 14 - f, 4, y - 9], 'fur', 1, 2).stroke(
        [26, y - 22 + f, 31, y - 14 + f, 29, y - 9],
        'fur',
        1,
        2,
      );
      p.eyes(17, y - 33 + f, 2, 3, 'paper');
    },
  ],
  anvilImp: [
    34,
    36,
    (p, f) => {
      const y = p.h - 1;
      p.taper(18, y - 9, y, 6, 9, 'iron', 2, 4);
      p.block(6, y - 15, 25, 6, 'iron', 3);
      p.ball(18, y - 21 + f, 6, 6, 'rust', 1, 4);
      p.taper(13, y - 31 + f, y - 26 + f, 0, 2, 'paper', 3, 5).taper(
        23,
        y - 31 + f,
        y - 26 + f,
        0,
        2,
        'paper',
        3,
        5,
      );
      p.eyes(18, y - 23 + f, 1, 2);
      teeth(p, 16, y - 18 + f, 3);
      p.stroke([24, y - 19, 29, y - 26 - f * 2], 'rust', 2, 2);
      p.block(25, y - 32 - f * 2, 9, 5, 'iron', 4);
    },
  ],
  wallEye: [
    34,
    34,
    (p, f) => {
      p.ball(17, 17, 16, 15, 'stone', 1, 4);
      p.ball(17, 17, 11, 9 - f, 'paper', 3, 5);
      p.ball(15, 17, 5, 5, 'honey', 2, 5);
      p.ball(15, 17, 2, 4, 'iron', 0, 0);
      p.glow(13, 14, 2, 2, 'paper');
      p.stroke([24, 13, 27, 12], 'berry', 3, 1).stroke([24, 19, 27, 21], 'berry', 3, 1);
    },
  ],
  coldSmith: [
    54,
    58,
    (p, f) => {
      const y = p.h - 1;
      legs(p, [17, 30], y - 9, 10, 'iron');
      p.taper(26, y - 34 + f, y - 9, 16, 12, 'tileBlue', 1, 4);
      p.taper(26, y - 27 + f, y - 6, 8, 9, 'timber', 1, 3);
      p.ball(26, y - 41 + f, 9, 9, 'ice', 0, 3);
      p.stroke([19, y - 36 + f, 31, y - 36 + f], 'ice', 4, 6);
      p.eyes(26, y - 43 + f, 2, 3, 'ice');
      p.stroke([9, y - 31 + f, 5, y - 20 + f], 'ice', 1, 6);
      p.stroke([40, y - 31 + f, 45, y - 24 + f], 'ice', 1, 6);
      p.stroke([47, y - 14 + f, 47, y - 46 + f], 'timber', 3, 2);
      p.block(39, y - 56 + f, 15, 11, 'iron', 3);
      p.glow(40, y - 52 + f, 13, 1, 'ice', 4);
    },
  ],
  masks: [
    40,
    46,
    (p, f) => {
      p.taper(20, 20 + f, 45, 7, 15, 'berry', 0, 3);
      mask(p, 20, 15 + f, 1, 'honey');
      p.stroke([10, 28 + f, 3, 22 - f], 'berry', 3, 3).stroke(
        [29, 28 + f, 35, 22 + f],
        'berry',
        2,
        3,
      );
      for (const x of [11, 20, 29]) p.set(x, 42, shade('honey', 4));
    },
  ],
  sadMask: [
    40,
    46,
    (p, f) => {
      p.taper(20, 20 + f, 45, 7, 15, 'tileBlue', 0, 3);
      mask(p, 20, 15 + f, -1, 'sky');
      p.glow(14, 16 + f, 1, 4 + f, 'ice');
      p.stroke([10, 28 + f, 6, 37], 'tileBlue', 3, 3).stroke(
        [28, 28 + f, 32, 37],
        'tileBlue',
        2,
        3,
      );
    },
  ],
  lightEater: [
    72,
    68,
    (p, f) => {
      const y = p.h - 1;
      for (const [x, tip] of [
        [14, 3],
        [24, 14],
        [48, 57],
        [58, 68],
      ] as const) {
        p.stroke([x, y - 22, tip, y - 10, tip + (f ? 2 : -1), y], 'plum', 1, 4);
      }
      p.ball(36, y - 34 + f, 28, 25, 'plum', 0, 2);
      p.ball(36, y - 28 + f, 19, 13, 'iron', 0, 0);
      for (let i = 0; i < 9; i++) {
        p.taper(20 + i * 4, y - 40 + f + Math.abs(i - 4), y - 34 + f, 1.5, 0, 'paper', 3, 5);
        p.taper(20 + i * 4, y - 22 + f, y - 16 + f - Math.abs(i - 4), 0, 1.5, 'paper', 3, 5);
      }
      p.glow(33, y - 30 + f, 6, 5, 'honey', 4 + f);
      for (const [x, j, s] of [
        [17, 46, 3],
        [27, 52, 4],
        [42, 52, 4],
        [53, 46, 3],
      ] as const)
        p.glow(x, y - j + f, s, s - 1, 'berry', 4);
    },
  ],
  firstFlame: [
    64,
    72,
    (p, f) => {
      const y = p.h - 1;
      p.flame(18, y - 22, 9, 1 - f).flame(46, y - 22, 9, f);
      p.flame(32, y - 14, 19, f);
      p.taper(32, y - 14, y - 5, 24, 17, 'iron', 1, 4);
      p.block(10, y - 17, 45, 4, 'brass', 3);
      p.block(24, y - 5, 16, 6, 'iron', 2);
      p.rect(23, y - 33 + f, 6, 5, shade('rust', 0));
      p.rect(36, y - 33 + f, 6, 5, shade('rust', 0));
      p.glow(24, y - 32 + f, 2, 2, 'paper').glow(37, y - 32 + f, 2, 2, 'paper');
      p.rect(26, y - 24 + f, 13, 3, shade('rust', 0));
    },
  ],
};

export const FOE_FRAMES = 2;
export function paintFoe(id: FoeId): Pixels {
  const [w, h, paint] = PAINT[id]!;
  return strip(
    [0, 1].map((f) => {
      const p = new Brush(w + 2, h + 2);
      const inner = new Brush(w, h);
      paint(inner, f);
      p.blit(inner, 1, 1);
      return p.ink();
    }),
  );
}
export const foeSize = (id: FoeId) => ({ w: PAINT[id]![0] + 2, h: PAINT[id]![1] + 2 });
/** These hang or fly, so their shadow is far below them. */
export const FLOATS: ReadonlySet<FoeId> = new Set([
  'moth',
  'bat',
  'jelly',
  'wallEye',
  'mothMother',
  'shade',
]);
