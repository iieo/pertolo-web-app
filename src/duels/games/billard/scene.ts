import { R, type RampName } from '@/components/pixel/art/palette';
import { hash, Pixels, step } from '@/components/pixel/art/pixels';
import { tiles } from '@/components/pixel/art/textures';
import type { Art } from '@/components/pixel/engine/atlas';
import type { Point, Solids } from '@/components/pixel/engine/solids';
import type { Stage } from '@/components/pixel/engine/stage';
import type { ThingPainter } from '@/components/pixel/props/things';
import { arenaScene } from '@/components/pixel/scenes/arena';

import { LIFT } from '../../kit/shot/away';
import { BALL_RAMP } from './colors';
import { BALL_R, HALF_D, HALF_W, POCKETS } from './table';

const flat = (stage: Stage, color: RampName, tone: number) =>
  stage.art.add(`flat-${color}-${tone}`, () => tiles.flat(color, tone));

const RAIL = 0.95;

/** Ball around its middle with a band over the top, so that a stripe is seen from every side. */
function ball(s: Solids, cap: Art, band: Art) {
  const sides = 12;
  const steps = [-90, -58, -27, 27, 58, 90].map((deg) => (deg * Math.PI) / 180);
  const at = (i: number, j: number): Point => {
    const a = (i / sides) * Math.PI * 2;
    const b = steps[j]!;
    return [
      Math.sin(b) * BALL_R,
      Math.cos(b) * Math.cos(a) * BALL_R,
      Math.cos(b) * Math.sin(a) * BALL_R,
    ];
  };
  const uv = [
    [0, 3],
    [3, 3],
    [3, 0],
    [0, 0],
  ] as const;
  for (let j = 0; j < steps.length - 1; j++) {
    const art = j === 2 ? band : cap;
    for (let i = 0; i < sides; i++) {
      const [a, b, c, d] = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
      if (j < steps.length - 2) s.triangle([a, c, b], art, [uv[0], uv[2], uv[1]]);
      if (j > 0) s.triangle([a, d, c], art, [uv[0], uv[3], uv[2]]);
      if (j === steps.length - 2) s.triangle([a, d, b], art, [uv[0], uv[3], uv[1]]);
    }
  }
}

const table: ThingPainter = (s, stage) => {
  s.move(0, -LIFT, 0);
  const cloth = stage.art.add('pool-cloth', () =>
    new Pixels(48, 48).fill((x, y) => step(R.oak, 2 + (hash(x, y, 9) > 0.9 ? 0.35 : 0))),
  );
  const cushion = flat(stage, 'oak', 1);
  const cushionTop = flat(stage, 'oak', 3);
  const wood = stage.art.add('beam', () => tiles.beam());
  const w = HALF_W + RAIL;
  const d = HALF_D + RAIL;
  s.box(0, 0, 0, w * 2, 0.03, d * 2, { front: cloth });
  for (const side of [-1, 1]) {
    s.box(side * (w - 0.29), 0, 0, 0.58, 0.46, d * 2, { front: wood });
    s.box(0, 0, side * (d - 0.29), w * 2 - 1.16, 0.46, 0.58, { front: wood });
    s.box(0, 0.03, side * (HALF_D + 0.19), HALF_W * 2 - 2.1, 0.33, 0.38, {
      front: cushion,
      top: cushionTop,
    });
    for (const half of [-1, 1]) {
      const length = HALF_D - 1.06 - 0.78;
      s.box(side * (HALF_W + 0.19), 0.03, half * (0.78 + length / 2), 0.38, 0.33, length, {
        front: cushion,
        top: cushionTop,
      });
    }
  }
  const dark = flat(stage, 'iron', 0);
  const ring = flat(stage, 'brass', 3);
  for (const { x, y, r } of POCKETS) {
    s.drum(x, 0.02, y, r + 0.1, r + 0.1, 0.46, ring, ring, 14);
    s.drum(x, 0.03, y, r, r, 0.465, dark, dark, 14);
  }
  // Head line and foot spot
  const chalk = flat(stage, 'grass', 4);
  s.box(0, 0.03, 4.5, HALF_W * 2, 0.006, 0.05, { front: chalk });
  s.drum(0, 0.03, -4.5, 0.09, 0.09, 0.006, chalk, chalk, 8);
};

const kinds: Record<string, ThingPainter> = {
  table,
  'pool-0': (s, stage) => ball(s, flat(stage, 'cream', 5), flat(stage, 'cream', 5)),
  'pool-8': (s, stage) => ball(s, flat(stage, 'iron', 1), flat(stage, 'iron', 0.6)),
  dot(s, stage) {
    s.drum(
      0,
      0.06 - LIFT,
      0,
      0.09,
      0.09,
      0.02,
      flat(stage, 'cream', 5),
      flat(stage, 'cream', 5),
      8,
    );
  },
  /** Where the white ball will be when it touches something. */
  ghost(s, stage) {
    const art = flat(stage, 'cream', 5);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      s.box(Math.sin(a) * BALL_R, 0.1 - LIFT, Math.cos(a) * BALL_R, 0.13, 0.03, 0.13, {
        front: art,
      });
    }
  },
  /** The same for a ball that must not be hit first. */
  cross(s, stage) {
    const art = flat(stage, 'berry', 4);
    for (let i = -3; i <= 3; i++) {
      for (const j of i === 0 ? [0] : [i, -i])
        s.box(i * 0.12, 0.72 - LIFT, j * 0.12, 0.15, 0.03, 0.15, { front: art });
    }
  },
  called(s, stage) {
    const art = flat(stage, 'honey', 4);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      s.box(Math.sin(a) * 0.86, 0.56 - LIFT, Math.cos(a) * 0.86, 0.17, 0.05, 0.17, { front: art });
    }
  },
  cue(s, stage) {
    const y = -LIFT;
    s.bar([0, y + 0.36, 0.4], [0, y + 0.38, 0.55], 0.075, flat(stage, 'sky', 3), undefined, 7);
    s.bar([0, y + 0.38, 0.55], [0, y + 0.42, 0.8], 0.085, flat(stage, 'cream', 4), undefined, 7);
    s.bar([0, y + 0.42, 0.8], [0, y + 0.9, 4.2], 0.095, flat(stage, 'timber', 4), undefined, 7);
    s.bar([0, y + 0.9, 4.2], [0, y + 1.3, 6.8], 0.13, flat(stage, 'berry', 1), undefined, 7);
  },
};
for (let n = 1; n <= 7; n++) {
  const [color, tone] = BALL_RAMP[n - 1]!;
  kinds[`pool-${n}`] = (s, stage) => ball(s, flat(stage, color, tone), flat(stage, color, tone));
  kinds[`pool-${n + 8}`] = (s, stage) => ball(s, flat(stage, 'cream', 5), flat(stage, color, tone));
}

export const createScene = arenaScene(kinds);
