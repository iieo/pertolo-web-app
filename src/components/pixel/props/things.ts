import type { RampName } from '../art/palette';
import { INK, R } from '../art/palette';
import { hash, Pixels, step, TPU } from '../art/pixels';
import { tiles } from '../art/textures';
import type { Point } from '../engine/solids';
import type { Solids } from '../engine/solids';
import type { Stage } from '../engine/stage';

export interface ThingShape {
  /** Width, height and depth in units. Round things use the width. */
  size?: readonly [number, number, number];
  color?: RampName;
}

/** Paints one thing around the origin, standing on y = 0. */
export type ThingPainter = (s: Solids, stage: Stage, shape: ThingShape) => void;

const flat = (stage: Stage, color: RampName, tone = 3) =>
  stage.art.add(`flat-${color}-${tone}`, () => tiles.flat(color, tone));

export const THINGS = {
  ball(s, stage, { size, color = 'cream' }) {
    const r = (size?.[0] ?? 0.5) / 2;
    s.ball(0, r, 0, r, flat(stage, color, 3.6), 1, 7, 12);
  },
  /** A curling stone. */
  stone(s, stage, { size, color = 'berry' }) {
    const r = (size?.[0] ?? 0.9) / 2;
    const rock = stage.art.add('rock', () =>
      new Pixels(16, 16).fill((x, y) =>
        step(R.stone, 2.4 + (hash(x, y, 4) > 0.7 ? 1 : hash(x, y, 5) > 0.8 ? -1 : 0)),
      ),
    );
    s.drum(0, 0, 0, r * 0.82, r, r * 0.3, rock, undefined, 12);
    s.drum(0, r * 0.3, 0, r, r * 0.82, r * 0.34, rock, rock, 12);
    s.drum(
      0,
      r * 0.64,
      0,
      r * 0.62,
      r * 0.56,
      r * 0.12,
      flat(stage, color, 3),
      flat(stage, color, 3.4),
      10,
    );
    s.box(0, r * 0.76, 0, r * 0.22, r * 0.26, r * 0.22, { front: flat(stage, color, 2) });
    s.box(r * 0.18, r * 1.0, 0, r * 0.75, r * 0.2, r * 0.24, {
      front: flat(stage, color, 2.6),
      top: flat(stage, color, 3.6),
    });
  },
  pin(s, stage, { size, color = 'berry' }) {
    const w = (size?.[0] ?? 0.46) / 2;
    const h = size?.[1] ?? 1.3;
    const white = flat(stage, 'cream', 4);
    const band = flat(stage, color, 3);
    const ring = (y: number, r0: number, r1: number, t: number, art = white) =>
      s.drum(0, y * h, 0, r0 * w, r1 * w, t * h, art, undefined, 9);
    ring(0, 0.62, 1, 0.25);
    ring(0.25, 1, 0.86, 0.17);
    ring(0.42, 0.86, 0.5, 0.18);
    ring(0.6, 0.5, 0.44, 0.07, band);
    ring(0.67, 0.44, 0.44, 0.03);
    ring(0.7, 0.44, 0.62, 0.12);
    ring(0.82, 0.62, 0.5, 0.1);
    s.drum(0, 0.92 * h, 0, 0.5 * w, 0.05, 0.08 * h, white, undefined, 9);
  },
  block(s, stage, { size = [1, 1, 1], color = 'timber' }) {
    const [w, h, d] = size;
    const face = (a: number, b: number) =>
      stage.art.add(`block-${color}-${a}-${b}`, () => {
        const p = new Pixels(Math.max(3, Math.round(a * TPU)), Math.max(3, Math.round(b * TPU)));
        return p.fill((x, y) => {
          if (x === 0 || y === 0 || x === p.w - 1 || y === p.h - 1) return INK;
          if (x === 1 || y === 1) return step(R[color], 4);
          if (x === p.w - 2 || y === p.h - 2) return step(R[color], 1);
          return step(R[color], hash(x >> 2, y, 6) > 0.8 ? 2 : 2.8);
        });
      });
    s.box(0, 0, 0, w, h, d, { front: face(w, h), side: face(d, h), top: face(w, d) });
  },
  hole(s, stage, { size }) {
    const r = (size?.[0] ?? 0.7) / 2;
    s.drum(
      0,
      0.012,
      0,
      r * 1.14,
      r * 1.14,
      0.004,
      flat(stage, 'grass', 1),
      flat(stage, 'grass', 1),
      14,
    );
    s.drum(0, 0.02, 0, r, r, 0.004, flat(stage, 'iron', 0), flat(stage, 'iron', 0), 14);
  },
  flag(s, stage, { size, color = 'berry' }) {
    const h = size?.[1] ?? 2.4;
    s.drum(0, 0, 0, 0.05, 0.05, h, flat(stage, 'cream', 3.4), undefined, 6);
    const art = flat(stage, color, 3);
    const a: Point = [0.05, h, 0];
    const b: Point = [0.05, h - 0.72, 0];
    const c: Point = [1.05, h - 0.36, 0.12];
    s.triangle([b, c, a], art, [
      [0, 12],
      [16, 6],
      [0, 0],
    ]);
  },
  /** A ship along x, for boards with a grid. */
  ship(s, stage, { size = [3, 1, 0.8], color = 'tileRed' }) {
    const [w, , d] = size;
    const side = flat(stage, color, 2.6);
    const rail = flat(stage, color, 4);
    const deck = stage.art.add('boards', () => tiles.boards());
    const x = w / 2 - 0.12;
    const z = d / 2 - 0.08;
    const outline = (y: number, k: number): Point[] => [
      [-x * k, y, z * 0.75 * k],
      [-x * 0.5, y, z * k],
      [x * 0.5, y, z * k],
      [x * (k + 0.06), y, 0],
      [x * 0.5, y, -z * k],
      [-x * 0.5, y, -z * k],
      [-x * k, y, -z * 0.75 * k],
    ];
    const low = outline(-0.1, 0.8);
    const mid = outline(0.28, 0.98);
    const top = outline(0.38, 1);
    low.forEach((p, i) => {
      const j = (i + 1) % low.length;
      s.quad([p, low[j]!, mid[j]!, mid[i]!], side);
      s.quad([mid[i]!, mid[j]!, top[j]!, top[i]!], rail);
      s.triangle(
        [
          [mid[i]![0], 0.3, mid[i]![2]],
          [mid[j]![0], 0.3, mid[j]![2]],
          [0, 0.3, 0],
        ],
        deck,
        [
          [mid[i]![0] * TPU, mid[i]![2] * TPU],
          [mid[j]![0] * TPU, mid[j]![2] * TPU],
          [0, 0],
        ],
      );
    });
    const beam = stage.art.add('beam', () => tiles.beam());
    const masts = w > 2.4 ? [-w * 0.18, w * 0.2] : [0];
    for (const m of masts) {
      s.box(m, 0.3, 0, 0.1, 1.15, 0.1, { front: beam });
      s.quad(
        [
          [m - 0.34, 0.62, 0.1],
          [m + 0.34, 0.62, 0.1],
          [m + 0.28, 1.34, 0.02],
          [m - 0.28, 1.34, 0.02],
        ],
        flat(stage, color, 3.6),
      );
      s.quad(
        [
          [m - 0.32, 0.86, 0.09],
          [m + 0.32, 0.86, 0.09],
          [m + 0.3, 1.06, 0.07],
          [m - 0.3, 1.06, 0.07],
        ],
        flat(stage, 'cream', 4),
      );
    }
  },
  peg(s, stage, { size, color = 'berry' }) {
    const r = (size?.[0] ?? 0.34) / 2;
    s.drum(
      0,
      0,
      0,
      r,
      r * 0.8,
      size?.[1] ?? 0.5,
      flat(stage, color, 2.6),
      flat(stage, color, 4),
      9,
    );
  },
} satisfies Record<string, ThingPainter>;

export type ThingKind = keyof typeof THINGS;
