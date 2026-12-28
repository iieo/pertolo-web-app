import { R, type RampName } from '@/components/pixel/art/palette';
import { hash, Pixels, step } from '@/components/pixel/art/pixels';
import { tiles } from '@/components/pixel/art/textures';
import type { Solids } from '@/components/pixel/engine/solids';
import type { Stage } from '@/components/pixel/engine/stage';
import type { ThingPainter } from '@/components/pixel/props/things';
import { arenaScene } from '@/components/pixel/scenes/arena';

import { LIFT } from '../../kit/shot/away';
import { ARROWS, BACK_Y, BALL_R, FOUL_Y, FRONT_Y, GUTTER_W, LANE_W } from './lane';

const flat = (stage: Stage, color: RampName, tone: number) =>
  stage.art.add(`flat-${color}-${tone}`, () => tiles.flat(color, tone));

const lane: ThingPainter = (s, stage) => {
  s.move(0, -LIFT, 0);
  const boards = stage.art.add('bowling-boards', () =>
    new Pixels(48, 48).fill((x, y) => {
      if (x % 6 === 0) return step(R.timber, 3.6);
      const board = Math.floor(x / 6);
      const joint = (y + board * 17) % 48 === 0;
      return step(R.timber, joint ? 3.6 : 4.3 + hash(board, 2, 1) * 0.7);
    }),
  );
  const middle = (FRONT_Y + BACK_Y) / 2;
  const long = FRONT_Y - BACK_Y;
  const wood = stage.art.add('beam', () => tiles.beam());
  const gutter = flat(stage, 'iron', 2);
  const outer = LANE_W + GUTTER_W;
  s.box(0, 0, middle, LANE_W * 2, 0.12, long, { front: wood, top: boards });
  for (const side of [-1, 1]) {
    s.box(side * (LANE_W + GUTTER_W / 2), 0, middle, GUTTER_W, 0.02, long, { front: gutter });
    s.box(side * (outer + 0.2), 0, middle, 0.4, 0.34, long, { front: wood });
  }
  const dark = flat(stage, 'bark', 1);
  s.box(0, 0.12, FOUL_Y, LANE_W * 2, 0.01, 0.12, { front: dark });
  for (const { x, y } of ARROWS) {
    s.quad(
      [
        [x - 0.11, 0.135, y + 0.42],
        [x + 0.11, 0.135, y + 0.42],
        [x, 0.135, y],
        [x, 0.135, y],
      ],
      dark,
    );
  }
  // The pit behind the pins
  const cloth = flat(stage, 'berry', 1);
  s.box(0, 0, BACK_Y - 0.2, outer * 2 + 0.8, 1.3, 0.4, { front: cloth, top: wood });
};

function pin(s: Solids, stage: Stage) {
  const white = flat(stage, 'cream', 5);
  const red = flat(stage, 'berry', 3);
  const rings: [number, number][] = [
    [0, 0.13],
    [0.16, 0.2],
    [0.45, 0.245],
    [0.75, 0.2],
    [0.98, 0.11],
    [1.06, 0.1],
    [1.14, 0.11],
    [1.32, 0.14],
    [1.44, 0.1],
    [1.5, 0.02],
  ];
  for (let i = 0; i < rings.length - 1; i++) {
    const [y0, r0] = rings[i]!;
    const [y1, r1] = rings[i + 1]!;
    const art = i === 4 || i === 5 ? red : white;
    s.drum(0, y0, 0, r0, r1, y1 - y0, art, i === rings.length - 2 ? art : undefined, 9);
  }
}

const ball =
  (color: RampName, tone: number): ThingPainter =>
  (s, stage) => {
    s.ball(0, 0, 0, BALL_R, flat(stage, color, tone));
    const hole = flat(stage, 'iron', 0);
    for (const [x, z] of [
      [-0.08, 0.02],
      [0.08, 0.02],
      [0, 0.18],
    ] as const) {
      s.box(x, Math.sqrt(BALL_R ** 2 - x * x - z * z) - 0.05, z, 0.09, 0.07, 0.09, { front: hole });
    }
  };

export const createScene = arenaScene({
  lane,
  pin,
  'bowl-0': ball('honey', 3.4),
  'bowl-1': ball('sky', 2.6),
  dot(s, stage) {
    const art = flat(stage, 'cream', 5);
    const edge = flat(stage, 'bark', 1);
    s.drum(0, 0.14 - LIFT, 0, 0.13, 0.13, 0.01, edge, edge, 8);
    s.drum(0, 0.15 - LIFT, 0, 0.08, 0.08, 0.02, art, art, 8);
  },
});
