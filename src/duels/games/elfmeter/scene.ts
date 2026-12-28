import { INK, R, SKIN } from '@/components/pixel/art/palette';
import { type Look, paintPerson, PERSON_H, PERSON_W } from '@/components/pixel/art/people';
import { Pixels, TPU } from '@/components/pixel/art/pixels';
import { tiles } from '@/components/pixel/art/textures';
import type { Art } from '@/components/pixel/engine/atlas';
import type { Point, Solids } from '@/components/pixel/engine/solids';
import type { ThingPainter } from '@/components/pixel/props/things';
import { arenaScene } from '@/components/pixel/scenes/arena';

import type { Seat } from '../../types';
import { SHIRT } from './colors';
import { GOAL } from './flight';

const look = (seat: Seat): Look => ({
  skin: seat === 0 ? 0 : 2,
  hair: seat === 0 ? 0 : 3,
  style: seat === 0 ? 'short' : 'bun',
  hat: 'none',
  outfit: 'stripes',
  main: SHIRT[seat],
  second: seat === 0 ? 'berry' : 'tileBlue',
  beard: false,
  glasses: false,
});

/** Only the first of the two breathing frames, the figure moves as a whole. */
function figure(seat: Seat, view: 'front' | 'back', gloves: boolean): Pixels {
  const both = paintPerson(look(seat), view, 'stand');
  const side = gloves ? 9 : 0;
  const p = new Pixels(PERSON_W + side * 2, PERSON_H);
  if (gloves) {
    const sleeve = R[SHIRT[seat]];
    for (const dir of [-1, 1]) {
      const x = (v: number) => p.w / 2 - 1 + dir * v;
      p.line(x(6), 27, x(18), 14, sleeve[dir < 0 ? 3 : 2], 4);
      p.line(x(16), 16, x(19), 12, SKIN[look(seat).skin]![1], 3);
      p.ellipse(x(19) + 1, 10, 4.2, 4.2, R.cream[5]);
      p.ellipse(x(19) + 2, 11.5, 2.4, 2.4, R.cream[3]);
    }
    p.outline(INK);
  }
  for (let y = 0; y < PERSON_H; y++) {
    for (let x = 0; x < PERSON_W; x++) {
      const a = both.alpha(x, y);
      if (a) p.set(x + side, y, both.at(x, y), a);
    }
  }
  return p;
}

function cutOut(s: Solids, art: Art, scale: number) {
  const w = (art.w / TPU / 2) * scale;
  const h = (art.h / TPU) * scale;
  const corners: [Point, Point, Point, Point] = [
    [-w, 0, 0],
    [w, 0, 0],
    [w, h, 0],
    [-w, h, 0],
  ];
  s.quad(corners, art, [
    [0, art.h],
    [art.w, art.h],
    [art.w, 0],
    [0, 0],
  ]);
}

const person =
  (seat: Seat, role: 'keeper' | 'shooter'): ThingPainter =>
  (s, stage) => {
    const keeper = role === 'keeper';
    const art = stage.art.add(`penalty-${role}-${seat}`, () =>
      figure(seat, keeper ? 'front' : 'back', keeper),
    );
    cutOut(s, art, keeper ? 0.92 : 0.95);
  };

const goal: ThingPainter = (s, stage) => {
  const white = stage.art.add('flat-cream-5', () => tiles.flat('cream', 5));
  const net = stage.art.add('penalty-net', () =>
    new Pixels(16, 16).fill((x, y) =>
      (x + y) % 8 === 0 || (x - y + 16) % 8 === 0 ? R.cream[3] : null,
    ),
  );
  const { half, height } = GOAL;
  const t = 0.17;
  const back = -1.15;
  for (const side of [-1, 1])
    s.box(side * (half + t / 2), 0, 0, t, height + t, t, { front: white });
  s.box(0, height, 0, half * 2, t, t, { front: white });
  for (const side of [-1, 1]) {
    s.box(side * (half + t / 2), 0, back, 0.09, height * 0.8, 0.09, { front: white });
  }
  s.quad(
    [
      [-half, 0, back],
      [half, 0, back],
      [half, height * 0.8, back],
      [-half, height * 0.8, back],
    ],
    net,
  );
  s.quad(
    [
      [-half, height * 0.8, back],
      [half, height * 0.8, back],
      [half, height, 0],
      [-half, height, 0],
    ],
    net,
  );
  s.quad(
    [
      [-half, 0, 0],
      [-half, 0, back],
      [-half, height * 0.8, back],
      [-half, height, 0],
    ],
    net,
  );
  s.quad(
    [
      [half, 0, back],
      [half, 0, 0],
      [half, height, 0],
      [half, height * 0.8, back],
    ],
    net,
  );
};

/** Black patches on white, turned a little so that it looks like a football. */
const football: ThingPainter = (s, stage) => {
  const white = stage.art.add('flat-cream-5', () => tiles.flat('cream', 5));
  const dark = stage.art.add('flat-iron-1', () => tiles.flat('iron', 1));
  const r = 0.27;
  s.ball(0, r, 0, r, white, 1, 8, 12);
  for (const [x, y, size] of [
    [0, 0.05, 0.15],
    [-0.17, 0.13, 0.08],
    [0.17, 0.13, 0.08],
    [0.1, -0.15, 0.08],
    [-0.11, -0.15, 0.08],
  ] as const) {
    s.box(x, r + y - size / 2, Math.sqrt(r * r - x * x - y * y) - 0.02, size, size, 0.05, {
      front: dark,
    });
  }
};

export const createScene = arenaScene({
  goal,
  football,
  'keeper-0': person(0, 'keeper'),
  'keeper-1': person(1, 'keeper'),
  'shooter-0': person(0, 'shooter'),
  'shooter-1': person(1, 'shooter'),
});
