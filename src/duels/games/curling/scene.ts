import { R, type RampName } from '@/components/pixel/art/palette';
import { hash, Pixels, step } from '@/components/pixel/art/pixels';
import { tiles } from '@/components/pixel/art/textures';
import type { Stage } from '@/components/pixel/engine/stage';
import type { ThingPainter } from '@/components/pixel/props/things';
import { arenaScene } from '@/components/pixel/scenes/arena';

import { LIFT } from '../../kit/shot/away';
import { BACK_Y, HALF_D, HALF_W, HOG_Y, HOUSE, RINGS, START, STONE_R } from './sheet';

const flat = (stage: Stage, color: RampName, tone: number) =>
  stage.art.add(`flat-${color}-${tone}`, () => tiles.flat(color, tone));

const sheet: ThingPainter = (s, stage) => {
  s.move(0, -LIFT, 0);
  // Pebbled ice, calmer than the lake of the kit
  const ice = stage.art.add('curling-ice', () =>
    new Pixels(48, 48).fill((x, y) => step(R.ice, 3.4 + (hash(x, y, 5) > 0.93 ? 0.8 : 0))),
  );
  s.box(0, 0, 0, HALF_W * 2, 0.02, HALF_D * 2, { front: ice });
  const colors: [RampName, number][] = [
    ['sky', 2],
    ['ice', 5],
    ['berry', 3],
    ['ice', 5],
  ];
  RINGS.forEach((r, i) => {
    const art = flat(stage, ...colors[i]!);
    s.drum(HOUSE.x, 0.02, HOUSE.y, r, r, 0.006 * (i + 1), art, art, 28);
  });
  const blue = flat(stage, 'sky', 3);
  const red = flat(stage, 'berry', 3);
  const line = (x: number, y: number, w: number, d: number, art: typeof blue) =>
    s.box(x, 0.02, y, w, 0.03, d, { front: art });
  line(0, 0, 0.05, HALF_D * 2, blue);
  line(0, HOUSE.y, HALF_W * 2, 0.05, blue);
  line(0, BACK_Y, HALF_W * 2, 0.05, blue);
  line(0, HOG_Y, HALF_W * 2, 0.16, red);

  const wood = stage.art.add('beam', () => tiles.beam());
  for (const side of [-1, 1]) {
    s.box(side * (HALF_W + 0.18), 0, 0, 0.36, 0.34, HALF_D * 2 + 0.72, { front: wood });
    s.box(0, 0, side * (HALF_D + 0.18), HALF_W * 2, 0.34, 0.36, { front: wood });
  }
  const dark = flat(stage, 'iron', 1);
  for (const side of [-1, 1])
    s.box(side * 0.24, 0.02, START.y + 0.72, 0.22, 0.12, 0.36, { front: dark });
};

/** Granite with a coloured top: a disc or a diamond, as everywhere for these two people. */
function stone(seat: 0 | 1): ThingPainter {
  return (s, stage) => {
    const granite = stage.art.add('curling-granite', () =>
      new Pixels(24, 24).fill((x, y) => step(R.stone, 1.9 + (hash(x, y, 3) - 0.5) * 1.6)),
    );
    const light = flat(stage, 'stone', 3);
    s.drum(0, 0, 0, STONE_R * 0.86, STONE_R, 0.09, granite, undefined, 14);
    s.drum(0, 0.09, 0, STONE_R, STONE_R, 0.08, light, undefined, 14);
    s.drum(0, 0.17, 0, STONE_R, STONE_R * 0.82, 0.07, granite, granite, 14);
    const dark = flat(stage, 'iron', 1);
    const color: [RampName, number] = seat === 0 ? ['honey', 3.6] : ['sky', 3];
    const top = flat(stage, ...color);
    const [edge, face, sides] = seat === 0 ? [0.3, 0.245, 12] : [0.34, 0.27, 4];
    s.drum(0, 0.235, 0, edge, edge, 0.02, dark, dark, sides);
    s.drum(0, 0.25, 0, face, face, 0.03, top, top, sides);
    s.box(0, 0.28, 0.02, 0.09, 0.09, 0.3, { front: dark });
  };
}

export const createScene = arenaScene({
  sheet,
  'stone-0': stone(0),
  'stone-1': stone(1),
  dot(s, stage) {
    const art = flat(stage, 'plum', 0.6);
    s.drum(0, 0.06 - LIFT, 0, 0.1, 0.1, 0.02, art, art, 8);
  },
});
