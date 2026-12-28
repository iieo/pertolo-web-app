import { INK } from '@/components/pixel/art/palette';
import { Pixels, strip } from '@/components/pixel/art/pixels';

import { Brush, shade } from './brush';

type Paint = readonly [w: number, h: number, frames: number, paint: (p: Brush, f: number) => void];
const lamp = (bottom: (p: Brush, f: number) => void): Paint => [
  12,
  18,
  2,
  (p, f) => {
    p.block(5, 8, 2, 9, 'iron', 3).block(2, 8, 8, 2, 'iron', 3);
    bottom(p, f);
  },
];

const PROPS: Record<string, Paint> = {
  lamp0: lamp((p, f) => p.flame(5, 7, 2, f)),
  lamp1: lamp((p, f) => p.glow(3, 2 + f, 6, 5, 'water', 5).glow(4, 3, 3, 2, 'ice', 5)),
  lamp2: lamp((p, f) => p.glow(4, 1 + f, 4, 6, 'ice', 3).glow(5, 0, 2, 3, 'ice', 5)),
  pot: [14, 14, 1, (p) => p.ball(7, 8, 6, 5, 'tileRed', 1, 4).block(4, 1, 6, 3, 'tileRed', 3)],
  bones: [
    18,
    10,
    1,
    (p) =>
      p
        .stroke([2, 8, 11, 5], 'cream', 3, 2)
        .ball(14, 5, 3, 3, 'cream', 2, 4)
        .rect(13, 5, 1, 1, INK),
  ],
  crate: [
    18,
    16,
    1,
    (p) => p.block(1, 1, 16, 14, 'timber', 2).stroke([2, 2, 15, 13], 'timber', 3, 2),
  ],
  deco0: [
    22,
    24,
    1,
    (p) =>
      p
        .taper(11, 1, 12, 8, 10, 'timber', 1, 4)
        .taper(11, 12, 23, 10, 8, 'timber', 1, 3)
        .rect(2, 6, 19, 2, shade('iron', 3))
        .rect(2, 17, 19, 2, shade('iron', 3)),
  ],
  deco1: [
    20,
    18,
    1,
    (p) =>
      p
        .taper(6, 8, 17, 2, 3, 'cream', 2, 4)
        .ball(6, 7, 6, 4, 'tileBlue', 2, 4)
        .taper(14, 11, 17, 2, 2, 'cream', 2, 4)
        .ball(14, 10, 5, 3, 'tileBlue', 2, 5),
  ],
  deco2: [
    24,
    20,
    1,
    (p) =>
      p
        .block(2, 5, 20, 5, 'iron', 3)
        .taper(12, 10, 14, 5, 4, 'iron', 1, 3)
        .taper(12, 14, 19, 4, 8, 'iron', 1, 3),
  ],
  fire: [
    34,
    32,
    2,
    (p, f) =>
      p
        .stroke([4, 30, 28, 25], 'timber', 2, 3)
        .stroke([6, 25, 30, 30], 'timber', 3, 3)
        .flame(17, 26, 9, f),
  ],
  mouse: [
    46,
    42,
    2,
    (p, f) => {
      p.taper(23, 22 + f, 40, 7, 10, 'tileMoss', 1, 4);
      p.ball(14, 9 + f, 5, 5, 'bark', 2, 4).ball(32, 9 + f, 5, 5, 'bark', 2, 4);
      p.ball(23, 15 + f, 8, 8, 'bark', 1, 5);
      p.rect(19, 14 + f, 2, 2, INK)
        .rect(26, 14 + f, 2, 2, INK)
        .rect(22, 19 + f, 3, 2, shade('berry', 3));
      p.block(6, 28, 34, 5, 'timber', 3);
      p.block(10, 22, 5, 6, 'berry', 3)
        .ball(20, 25, 3, 3, 'honey', 3, 5)
        .block(27, 21, 4, 7, 'sky', 3)
        .ball(35, 25, 3, 3, 'pine', 3, 5);
    },
  ],
  // Encounters
  well: [
    40,
    46,
    1,
    (p) => {
      p.block(4, 10, 3, 26, 'timber', 3).block(33, 10, 3, 26, 'timber', 3);
      p.taper(20, 1, 11, 5, 19, 'tileRed', 1, 4).stroke([20, 12, 20, 26], 'dirt', 4, 1);
      p.block(16, 24, 9, 6, 'timber', 3).taper(20, 31, 45, 17, 15, 'stone', 1, 4);
      p.rect(5, 30, 31, 3, shade('stone', 4));
    },
  ],
  giant: [
    54,
    50,
    1,
    (p) => {
      p.ball(27, 32, 25, 22, 'stone', 0, 4).ball(27, 16, 14, 13, 'stone', 1, 4);
      p.stroke([19, 14, 24, 15], 'iron', 0, 2).stroke([30, 15, 35, 14], 'iron', 0, 2);
      p.ball(27, 19, 4, 4, 'stone', 2, 5).rect(22, 25, 11, 1, INK);
      p.ball(16, 5, 6, 3, 'grass', 2, 5).ball(8, 24, 6, 3, 'grass', 1, 4);
    },
  ],
  mushroom: [
    46,
    40,
    1,
    (p) => {
      for (const [x, y, r] of [
        [10, 22, 8],
        [35, 18, 10],
        [22, 8, 7],
      ] as const) {
        p.taper(x, y, 39, 2, 4, 'cream', 1, 4).ball(x, y, r, r * 0.6, 'sky', 2, 5);
        p.glow(x - 3, y - 2, 2, 2, 'ice', 5).glow(x + 2, y, 2, 1, 'ice', 5);
      }
    },
  ],
  rat: [
    32,
    30,
    1,
    (p) => {
      p.taper(16, 14, 29, 5, 8, 'tileBlue', 1, 4).ball(16, 10, 6, 6, 'fur', 2, 5);
      p.ball(10, 4, 3, 3, 'tileRed', 2, 5).ball(22, 4, 3, 3, 'tileRed', 2, 5);
      p.rect(13, 9, 2, 2, INK).rect(18, 9, 2, 2, INK).block(8, 18, 16, 6, 'paper', 4);
    },
  ],
  altar: [
    44,
    40,
    1,
    (p) => {
      p.block(4, 22, 36, 17, 'stone', 3).block(1, 18, 42, 5, 'stone', 4);
      p.glow(21, 27, 3, 8, 'berry', 4).ball(22, 14, 8, 4, 'brass', 2, 5).flame(22, 12, 3);
      p.block(5, 12, 3, 6, 'cream', 4)
        .flame(6, 11, 1)
        .block(36, 12, 3, 6, 'cream', 4)
        .flame(37, 11, 1);
    },
  ],
  dice: [
    44,
    36,
    1,
    (p) => {
      p.block(2, 20, 40, 4, 'timber', 4)
        .block(5, 24, 4, 12, 'timber', 2)
        .block(35, 24, 4, 12, 'timber', 2);
      p.block(10, 9, 11, 11, 'paper', 4).block(24, 9, 11, 11, 'paper', 4);
      p.rect(12, 11, 2, 2, INK).rect(17, 16, 2, 2, INK).rect(29, 14, 2, 2, INK);
    },
  ],
  book: [
    38,
    42,
    1,
    (p) => {
      p.block(16, 20, 6, 18, 'timber', 3).block(9, 37, 20, 5, 'timber', 3);
      p.block(2, 9, 16, 12, 'paper', 4)
        .block(19, 9, 16, 12, 'paper', 4)
        .rect(18, 8, 2, 14, shade('berry', 2));
      p.stroke([5, 13, 14, 13, 14, 16, 5, 16], 'plum', 2, 1).stroke(
        [22, 13, 31, 13, 31, 16, 22, 16],
        'plum',
        2,
        1,
      );
      p.glow(8, 3, 2, 2, 'plum', 5).glow(27, 1, 2, 2, 'plum', 5).glow(18, 4, 1, 1, 'plum', 5);
    },
  ],
  toad: [
    44,
    38,
    1,
    (p) => {
      p.ball(22, 27, 18, 11, 'birch', 1, 4).ball(22, 31, 12, 6, 'reed', 2, 5);
      p.ball(12, 14, 6, 6, 'birch', 1, 4).ball(32, 14, 6, 6, 'birch', 1, 4);
      p.rect(10, 13, 4, 3, INK).rect(30, 13, 4, 3, INK).rect(12, 23, 21, 1, INK);
      p.block(14, 3, 16, 6, 'plum', 2).block(10, 8, 24, 2, 'plum', 3);
    },
  ],
  rocks: [
    50,
    36,
    1,
    (p) =>
      p
        .ball(12, 26, 11, 9, 'stone', 1, 4)
        .ball(37, 25, 12, 10, 'stone', 0, 3)
        .ball(24, 16, 12, 10, 'stone', 1, 5)
        .ball(24, 30, 9, 6, 'stone', 1, 4),
  ],
  letter: [
    36,
    30,
    1,
    (p) => {
      p.block(3, 6, 30, 20, 'paper', 4).stroke([4, 7, 17, 17, 31, 7], 'cream', 1, 1);
      p.ball(18, 17, 4, 4, 'berry', 2, 5);
    },
  ],
  mirror: [
    32,
    50,
    1,
    (p) => {
      p.ball(16, 21, 15, 20, 'brass', 2, 5).ball(16, 21, 11, 16, 'ice', 1, 5);
      p.stroke([9, 24, 18, 11], 'paper', 5, 2).block(8, 41, 17, 7, 'brass', 3);
    },
  ],
  furnace: [
    46,
    48,
    2,
    (p, f) => {
      p.block(15, 1, 15, 14, 'stone', 2).taper(23, 14, 47, 17, 21, 'stone', 1, 4);
      p.rect(12, 25, 23, 19, INK);
      p.flame(23, 43, 7, f);
      p.block(11, 23, 25, 3, 'iron', 3);
    },
  ],
  treasure: [
    44,
    36,
    1,
    (p) => {
      p.ball(22, 9, 19, 7, 'timber', 1, 4).block(3, 18, 38, 17, 'timber', 3);
      p.ball(22, 17, 17, 5, 'brass', 3, 5).block(19, 20, 6, 7, 'brass', 4);
      p.glow(10, 13, 2, 2).glow(30, 14, 2, 2).glow(20, 12, 2, 2, 'ice', 5);
    },
  ],
  keeper: [
    40,
    46,
    2,
    (p, f) => {
      p.taper(16, 18 + f, 45, 6, 12, 'tileBlue', 1, 4).ball(16, 12 + f, 7, 7, 'plaster', 2, 5);
      p.ball(16, 5 + f, 8, 4, 'paper', 2, 5)
        .rect(12, 11 + f, 2, 2, INK)
        .rect(18, 11 + f, 2, 2, INK);
      p.stroke([24, 24 + f, 33, 21 + f], 'tileBlue', 3, 3).block(29, 23 + f, 8, 2, 'brass', 3);
      p.glow(30, 25 + f, 6, 6, 'honey', 4).block(29, 31 + f, 8, 2, 'brass', 3);
    },
  ],
};

export const propFrames = (name: string) => PROPS[name]?.[2] ?? 1;
export const isProp = (name: string) => Object.hasOwn(PROPS, name);
export function paintProp(name: string): Pixels {
  const [w, h, frames, paint] = PROPS[name]!;
  return strip(
    Array.from({ length: frames }, (_, f) => {
      const p = new Brush(w + 2, h + 2);
      const inner = new Brush(w, h);
      paint(inner, f);
      p.blit(inner, 1, 1);
      return p.ink();
    }),
  );
}
