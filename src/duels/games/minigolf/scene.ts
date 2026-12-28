import { INK, R, type RampName } from '@/components/pixel/art/palette';
import { hash, noise, Pixels, step, TPU } from '@/components/pixel/art/pixels';
import { tiles } from '@/components/pixel/art/textures';
import type { Solids } from '@/components/pixel/engine/solids';
import type { Stage } from '@/components/pixel/engine/stage';
import { type ThingPainter, THINGS } from '@/components/pixel/props/things';
import { arenaScene } from '@/components/pixel/scenes/arena';

import { CUP_R, type Hole, HOLES, LANE_W, MOUTH, type Rect } from './course';
import { LIFT } from '../../kit/shot/away';

const flat = (stage: Stage, color: RampName, tone: number) =>
  stage.art.add(`flat-${color}-${tone}`, () => tiles.flat(color, tone));

const water = (stage: Stage) =>
  stage.art.add('golf-water', () =>
    new Pixels(48, 48).fill((x, y) => {
      const wave = noise(x / 9, y / 3, 4);
      return step(R.water, wave > 0.72 ? 4 : wave > 0.55 ? 3 : 2);
    }),
  );
const sand = (stage: Stage) =>
  stage.art.add('golf-sand', () =>
    new Pixels(32, 32).fill((x, y) => step(R.sand, 2.7 + (hash(x, y, 3) - 0.5) * 2)),
  );
const hedge = (stage: Stage) =>
  stage.art.add('golf-hedge', () =>
    new Pixels(32, 32).fill((x, y) => {
      if (hash(x >> 1, y >> 1, 12) > 0.975) return [240, 150, 160];
      return step(R.oak, 1.1 + noise(x / 3, y / 3, 8) * 2.2 + (hash(x, y, 2) > 0.8 ? 0.9 : 0));
    }),
  );
const masonry = (stage: Stage) => stage.art.add('masonry', () => tiles.masonry());
const beam = (stage: Stage) => stage.art.add('beam', () => tiles.beam());

/** Green with arrows that point where the ground pulls the ball, here downwards in the picture. */
const arrows = (stage: Stage) =>
  stage.art.add('golf-arrows', () =>
    new Pixels(24, 24).fill((x, y) => {
      const arm = Math.abs(x - 11.5);
      const tip = y - (17 - arm);
      if (arm < 7 && tip >= 0 && tip < 3) return step(R.grass, 5);
      return step(R.grass, 2 + (hash(x, y, 7) > 0.7 ? 0.8 : 0));
    }),
  );
const crater = (stage: Stage, tone: number) => flat(stage, 'grass', tone);

/** A level field. `turn` in quarters moves the arrows of its picture clockwise. */
function field(s: Solids, { x, y, w, d }: Rect, height: number, art: ReturnType<typeof flat>) {
  s.quad(
    [
      [x - w / 2, height, y + d / 2],
      [x + w / 2, height, y + d / 2],
      [x + w / 2, height, y - d / 2],
      [x - w / 2, height, y - d / 2],
    ],
    art,
  );
}

function paintHole(s: Solids, stage: Stage, hole: Hole) {
  s.move(0, -LIFT, 0);

  for (const pond of hole.water ?? []) {
    field(s, { ...pond, w: pond.w + 0.24, d: pond.d + 0.24 }, 0.015, flat(stage, 'sand', 1));
    field(s, pond, 0.03, water(stage));
  }
  for (const pit of hole.sand ?? []) {
    field(s, { ...pit, w: pit.w + 0.2, d: pit.d + 0.2 }, 0.015, flat(stage, 'grass', 1));
    field(s, pit, 0.03, sand(stage));
  }
  if (hole.ridge) {
    const { x, y, w, d, h } = hole.ridge;
    const art = arrows(stage);
    const l = x - w / 2;
    const r = x + w / 2;
    const slope = Math.sqrt((d / 2) ** 2 + h * h) * TPU;
    s.quad(
      [
        [l, 0.01, y + d / 2],
        [r, 0.01, y + d / 2],
        [r, h, y],
        [l, h, y],
      ],
      art,
    );
    s.quad(
      [
        [l, h, y],
        [r, h, y],
        [r, 0.01, y - d / 2],
        [l, 0.01, y - d / 2],
      ],
      art,
      [
        [0, 0],
        [w * TPU, 0],
        [w * TPU, slope],
        [0, slope],
      ],
    );
    s.box(x, h - 0.03, y, w, 0.05, 0.1, { front: flat(stage, 'grass', 5) });
  } else {
    for (const slope of hole.slopes ?? []) {
      const { x, y, w, d } = slope;
      const uv: [number, number][] =
        slope.ax > 0
          ? [
              [d * TPU, 0],
              [d * TPU, w * TPU],
              [0, w * TPU],
              [0, 0],
            ]
          : [
              [0, d * TPU],
              [w * TPU, d * TPU],
              [w * TPU, 0],
              [0, 0],
            ];
      s.quad(
        [
          [x - w / 2, 0.02, y + d / 2],
          [x + w / 2, 0.02, y + d / 2],
          [x + w / 2, 0.02, y - d / 2],
          [x - w / 2, 0.02, y - d / 2],
        ],
        arrows(stage),
        uv,
      );
    }
  }
  if (hole.bowl) {
    const { x, y, r } = hole.bowl;
    [3, 2, 1].forEach((tone, i) => {
      const ring = r * (1 - i * 0.27);
      s.drum(
        x,
        0.012 + i * 0.006,
        y,
        ring,
        ring,
        0.004,
        crater(stage, tone),
        crater(stage, tone),
        20,
      );
    });
  }

  for (const block of hole.blocks ?? []) {
    const { x, y, w, d, look } = block;
    if (look === 'hedge') s.box(x, 0, y, w, 0.8, d, { front: hedge(stage), top: hedge(stage) });
    else if (look === 'stone') {
      s.box(x, 0, y, w, 0.5, d, { front: masonry(stage), top: flat(stage, 'stone', 4) });
    } else {
      s.box(x, 0, y, w, 0.42, d, { front: beam(stage) });
      s.box(x, 0.42, y, w - 0.16, 0.03, d - 0.16, { front: flat(stage, 'timber', 4) });
    }
  }
  for (const { a, b } of hole.slants ?? []) {
    const from = [a.x, 0.16, a.y] as const;
    const to = [b.x, 0.16, b.y] as const;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.sqrt(dx * dx + dy * dy);
    // Behind the line the ball meets, away from the lane
    const nx = dy / length;
    const nz = -dx / length;
    const deep = 0.42;
    const up = 0.42;
    s.hexa(
      [
        [from[0], 0, from[2]],
        [to[0], 0, to[2]],
        [to[0] + nx * deep, 0, to[2] + nz * deep],
        [from[0] + nx * deep, 0, from[2] + nz * deep],
        [from[0], up, from[2]],
        [to[0], up, to[2]],
        [to[0] + nx * deep, up, to[2] + nz * deep],
        [from[0] + nx * deep, up, from[2] + nz * deep],
      ],
      beam(stage),
      flat(stage, 'timber', 4),
    );
  }
  for (const { x, y, r } of hole.bumpers ?? []) {
    s.drum(x, 0, y, r * 0.86, r * 0.86, 0.34, flat(stage, 'cream', 3.4), undefined, 12);
    s.drum(x, 0.12, y, r, r, 0.14, flat(stage, 'berry', 3), flat(stage, 'berry', 3), 12);
    s.drum(
      x,
      0.34,
      y,
      r * 0.9,
      r * 0.62,
      0.14,
      flat(stage, 'berry', 2),
      flat(stage, 'berry', 4),
      12,
    );
  }
  if (hole.pipes) {
    const { y, d, mouths } = hole.pipes;
    const high = 0.95;
    s.box(0, 0, y - 0.05, LANE_W, high, d - 0.1, {
      front: masonry(stage),
      top: flat(stage, 'stone', 3.6),
    });
    const dark = flat(stage, 'iron', 0);
    const copper = ['brass', 'tileBlue'] as const;
    mouths.forEach((mouth, i) => {
      const metal = flat(stage, copper[i % 2]!, 3);
      s.box(mouth.x, 0, y + d / 2 - 0.06, MOUTH + 0.3, 0.82, 0.1, { front: metal });
      s.box(mouth.x, 0, y + d / 2 + 0.0, MOUTH, 0.66, 0.02, { front: dark });
      s.box(mouth.exit, 0, y - d / 2 - 0.02, MOUTH + 0.3, 0.82, 0.12, { front: metal });
      // The pipes cross on top of the wall, so one can see where the ball comes out
      const lift = high + 0.14 + i * 0.3;
      const near = y + d / 2 - 0.2;
      const far = y - d / 2 + 0.1;
      s.bar([mouth.x, lift, near], [mouth.exit, lift, far], 0.13, metal, metal, 8);
      s.box(mouth.x, high, near, 0.42, 0.2 + i * 0.3, 0.36, { front: metal });
      s.box(mouth.exit, high, far, 0.42, 0.2 + i * 0.3, 0.36, { front: metal });
    });
  }

  const { cup, tee } = hole;
  s.drum(
    cup.x,
    0.034,
    cup.y,
    CUP_R * 1.16,
    CUP_R * 1.16,
    0.004,
    flat(stage, 'cream', 4),
    flat(stage, 'cream', 4),
    14,
  );
  s.drum(
    cup.x,
    0.04,
    cup.y,
    CUP_R,
    CUP_R,
    0.004,
    flat(stage, 'iron', 0),
    flat(stage, 'iron', 0),
    14,
  );
  field(s, { x: tee.x, y: tee.y, w: 1, d: 0.7 }, 0.014, flat(stage, 'grass', 1));
  field(s, { x: tee.x, y: tee.y, w: 0.86, d: 0.56 }, 0.018, flat(stage, 'grass', 4));
}

const kinds: Record<string, ThingPainter> = {
  dot(s, stage) {
    s.drum(
      0,
      0.06 - LIFT,
      0,
      0.11,
      0.11,
      0.02,
      flat(stage, 'cream', 5),
      flat(stage, 'cream', 5),
      8,
    );
  },
  golfFlag: (s, stage) => THINGS.flag(s, stage, { size: [1, 2.1, 1], color: 'berry' }),
  gate(s, stage, { size = [2, 0.6, 0.5] }) {
    const [w, h, d] = size;
    const stripes = stage.art.add('golf-stripes', () =>
      new Pixels(16, 16).fill((x, y) => {
        if (y < 1) return INK;
        return (x + y) % 16 < 8 ? step(R.berry, 3) : step(R.cream, 4);
      }),
    );
    s.box(0, 0, 0, w, h, d, { front: stripes, top: flat(stage, 'cream', 3.4) });
  },
};
for (const hole of HOLES) kinds[`hole-${hole.key}`] = (s, stage) => paintHole(s, stage, hole);

export const createScene = arenaScene(kinds);
