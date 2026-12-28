import type { RampName } from '../art/palette';
import { INK, INK_SOFT, R } from '../art/palette';
import { hash, Pixels, SHINE, step, TPU } from '../art/pixels';
import { paintWall, tiles, type WallStyle } from '../art/textures';
import { paintBarrel, paintFence, paintFire, paintLantern, paintSignpost } from '../art/things';
import type { Point } from '../engine/solids';
import type { Stage } from '../engine/stage';
import { shadow } from './nature';

const WARM = [2.5, 1.15, 0.36] as const;

export interface HouseOptions {
  x: number;
  z: number;
  /** Radians. 0 shows the gable to the front. */
  turn?: number;
  width?: number;
  depth?: number;
  walls?: number;
  gable?: number;
  style?: WallStyle;
  roof?: RampName;
  shutters?: RampName;
  chimney?: boolean;
  /** Which wall has the door. */
  door?: 'front' | 'side' | 'none';
  seed?: number;
}

const round = (units: number) => Math.round(units * TPU);

export function house(stage: Stage, o: HouseOptions): void {
  const {
    width: w = 4.75,
    depth: d = 4.25,
    walls: h = 2.6,
    gable: g = 2.2,
    style = 'timbered',
    roof = 'tileRed',
    seed = 1,
  } = o;
  const turn = o.turn ?? 0;
  const { art } = stage;
  const flowers = style === 'timbered' && seed % 2 === 1;
  const wall = (part: string, options: Parameters<typeof paintWall>[0]) =>
    art.add(`wall-${part}-${JSON.stringify(options)}`, () => paintWall(options));
  const door = o.door ?? 'front';
  const base = { style, h: round(h), seed, shutters: o.shutters, flowers };
  const front = wall('front', {
    ...base,
    w: round(w),
    gable: round(g),
    door: door === 'front',
    windows: 2,
    attic: g > 1.6,
  });
  const side = wall('side', { ...base, w: round(d), door: door === 'side', windows: 2 });
  const tile = art.add(`roof-${roof}`, () => tiles.roof(roof));
  const beam = art.add('beam', () => tiles.beam());
  const stone = art.add('masonry', () => tiles.masonry());

  stage.solids((s) => {
    s.move(o.x, 0, o.z, turn);
    const W = w / 2;
    const D = d / 2;
    const top = round(g);
    const gableWall = (z: number, flip: number) => {
      const a: Point = [-W * flip, 0, z];
      const b: Point = [W * flip, 0, z];
      const c: Point = [W * flip, h, z];
      const e: Point = [-W * flip, h, z];
      s.quad([a, b, c, e], front, [
        [0, front.h],
        [front.w, front.h],
        [front.w, top],
        [0, top],
      ]);
      s.triangle([e, c, [0, h + g, z]], front, [
        [0, top],
        [front.w, top],
        [front.w / 2, 0],
      ]);
    };
    gableWall(D, 1);
    gableWall(-D, -1);
    s.quad(
      [
        [W, 0, D],
        [W, 0, -D],
        [W, h, -D],
        [W, h, D],
      ],
      side,
    );
    s.quad(
      [
        [-W, 0, -D],
        [-W, 0, D],
        [-W, h, D],
        [-W, h, -D],
      ],
      side,
    );

    // Roof: two thick slabs with an overhang, barge boards at both ends, a ridge
    const over = 0.42;
    const slope = g / W;
    const ex = W + 0.38;
    const ey = h - 0.38 * slope;
    const thick = 0.2;
    for (const k of [1, -1]) {
      const z0 = D + over;
      const z1 = -D - over;
      const low: Point[] =
        k > 0
          ? [
              [0, h + g, z0],
              [ex, ey, z0],
              [ex, ey, z1],
              [0, h + g, z1],
            ]
          : [
              [-ex, ey, z0],
              [0, h + g, z0],
              [0, h + g, z1],
              [-ex, ey, z1],
            ];
      const up = low.map(([x, y, z]): Point => [x, y + thick * 1.3, z]);
      s.hexa([...low, ...up], beam);
      const long = Math.hypot(ex, h + g - ey) * TPU;
      const deep = (z0 - z1) * TPU;
      const [a, b, c, e] = up as [Point, Point, Point, Point];
      const lift = (p: Point): Point => [p[0], p[1] + 0.015, p[2]];
      s.quad(
        [lift(a), lift(b), lift(c), lift(e)],
        tile,
        k > 0
          ? [
              [0, 0],
              [0, long],
              [deep, long],
              [deep, 0],
            ]
          : [
              [0, long],
              [0, 0],
              [deep, 0],
              [deep, long],
            ],
      );
      for (const z of [z0, z1]) {
        const near = z > 0 ? 0.1 : -0.02;
        const far = z > 0 ? -0.02 : -0.1;
        const board: Point[] =
          k > 0
            ? [
                [0, h + g - 0.12, z + near],
                [ex + 0.05, ey - 0.12, z + near],
                [ex + 0.05, ey - 0.12, z + far],
                [0, h + g - 0.12, z + far],
              ]
            : [
                [-ex - 0.05, ey - 0.12, z + near],
                [0, h + g - 0.12, z + near],
                [0, h + g - 0.12, z + far],
                [-ex - 0.05, ey - 0.12, z + far],
              ];
        s.hexa([...board, ...board.map(([x, y, q]): Point => [x, y + 0.46, q])], beam);
      }
    }
    s.box(0, h + g + 0.2, 0, 0.3, 0.2, d + over * 2 + 0.2, { front: beam });
    if (o.chimney !== false) {
      const cy = h + g * 0.35;
      s.box(W * 0.55, cy, -D * 0.35, 0.75, g * 0.65 + 0.9, 0.75, { front: stone });
      s.box(W * 0.55, cy + g * 0.65 + 0.9, -D * 0.35, 0.95, 0.2, 0.95, {
        front: stone,
        top: art.add('dark', () => tiles.flat('iron', 0.4)),
      });
    }
    if (door !== 'none') {
      if (door === 'front') s.box(0, 0, D + 0.3, 1.2, 0.14, 0.6, { front: stone });
      else s.box(W + 0.3, 0, 0, 0.6, 0.14, 1.2, { front: stone });
    }
  });
  const sin = Math.sin(turn);
  const cos = Math.cos(turn);
  const place = (x: number, z: number) => ({
    x: o.x + x * cos + z * sin,
    z: o.z - x * sin + z * cos,
  });
  // Light from the windows falls on the ground in front of the house
  const out =
    Math.abs(sin) > 0.7
      ? place(Math.sign(sin) * -(w / 2 + 1.1), 0)
      : place(0, Math.sign(cos) * (d / 2 + 1.1));
  stage.lamps.push({ ...out, y: 1.5, radius: 4.2, color: [1.5, 0.75, 0.27] });
}

/** A tower with a bell, a clock and a pointed roof. */
export function belltower(stage: Stage, x: number, z: number, height = 6.4): void {
  const { art } = stage;
  const w = 2.5;
  const face = art.add(`tower-${height}`, () => {
    const p = new Pixels(round(w), round(height));
    const wall = tiles.masonry();
    p.fill((i, j) => wall.at(i % 32, j % 24));
    const m = p.w / 2;
    const arch = (cx: number, y: number, half: number, h: number, light: boolean) => {
      for (let j = 0; j < h; j++) {
        const r = j < half ? Math.sqrt(1 - ((half - j) / half) ** 2) * half : half;
        for (let i = Math.round(cx - r - 1); i < cx + r + 1; i++) {
          const inner = i >= cx - r && i < cx + r && j > 0;
          if (!inner) p.set(i, y + j, step(R.stone, 4.6));
          else if (light) p.set(i, y + j, [255, 218, 130], SHINE);
          else p.set(i, y + j, INK);
        }
      }
    };
    arch(m, 7, 8, 21, false);
    p.ellipse(m, 20, 5, 5, (nx, ny) => step(R.brass, 3 - nx - ny * 0.6));
    p.rect(m - 6, 24, 12, 2, step(R.brass, 2));
    p.ellipse(m, 43, 8, 8, INK_SOFT);
    p.ellipse(m, 43, 7, 7, (nx, ny) =>
      nx * nx + ny * ny > 0.72 ? step(R.brass, 3) : [255, 238, 190],
    );
    p.line(m, 43, m, 38, INK);
    p.line(m, 43, m + 3, 44, INK);
    arch(m, 62, 3, 13, true);
    for (let j = 0; j < p.h; j++) {
      p.set(0, j, INK);
      p.set(p.w - 1, j, INK);
    }
    return p;
  });
  const stone = art.add('masonry', () => tiles.masonry());
  const roof = art.add('roof-tileBlue', () => tiles.roof('tileBlue'));
  stage.solids((s) => {
    s.move(x, 0, z);
    s.box(0, 0, 0, w, height, w, { front: face });
    s.box(0, height, 0, w + 0.5, 0.3, w + 0.5, { front: stone });
    const e = w / 2 + 0.4;
    const y = height + 0.3;
    const peak: Point = [0, y + 3.6, 0];
    const long = Math.hypot(3.6, e) * TPU;
    const corners: Point[] = [
      [-e, y, e],
      [e, y, e],
      [e, y, -e],
      [-e, y, -e],
    ];
    corners.forEach((c, i) =>
      s.triangle([c, corners[(i + 1) % 4]!, peak], roof, [
        [0, long],
        [e * 2 * TPU, long],
        [e * TPU, 0],
      ]),
    );
    const brass = art.add('brass', () => tiles.flat('brass', 3.4));
    s.box(0, y + 3.5, 0, 0.12, 0.9, 0.12, { front: brass });
    s.box(0, y + 3.95, 0, 0.5, 0.12, 0.12, { front: brass });
  });
}

export function campfire(stage: Stage, x = 0, z = 0, size = 1, reach = 13): void {
  const { art } = stage;
  const bark = art.add('bark', () => tiles.bark());
  const end = art.add('log-end', () => tiles.logEnd());
  const stone = art.add('pebble', () => tiles.flat('stone', 2.8));
  const ring = Math.round(11 * size);
  // Rounded, because the picture is kept. Its shape must not depend on the size it was first drawn in
  const flame = Math.round(size * 10) / 10;
  stage.solids((s) => {
    s.move(x, 0, z);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      s.bar(
        [Math.sin(a) * 0.85 * size, 0.08, Math.cos(a) * 0.85 * size],
        [-Math.sin(a) * 0.12, 0.62 * size, -Math.cos(a) * 0.12],
        0.13 * size,
        bark,
        end,
      );
    }
    for (let i = 0; i < ring; i++) {
      const a = (i / ring) * Math.PI * 2;
      const r = 1.15 * size;
      s.ball(Math.sin(a) * r, 0.1, Math.cos(a) * r, 0.21 + hash(i, 1) * 0.07, stone, 0.75, 4, 6);
    }
  });
  stage.sprites.push({
    x,
    y: 0.12,
    z: z + 0.12,
    art: art.add(`fire-${flame}`, () => paintFire(flame), 6),
    fps: 9,
  });
  stage.patches.push({ x, z, rx: 1.5 * size, rz: 1.5 * size, color: [0.1, 0.05, 0.08, 0.5] });
  stage.lamps.push({ x, y: 1.5 * size, z, radius: reach, color: [3.7, 1.7, 0.6], always: true });
  stage.glows.push({
    x,
    y: 1 * size,
    z,
    radius: 3.4 * size,
    color: [0.5, 0.21, 0.05],
    kind: 'fire',
    power: 0.8,
  });
  for (let i = 0; i < 12; i++)
    stage.glows.push({
      x,
      y: 0.8 * size,
      z,
      radius: 0.13,
      color: [1, 0.55, 0.18],
      kind: 'spark',
      phase: i / 12,
      power: 1.2,
    });
}

export function lantern(stage: Stage, x: number, z: number, flip = false): void {
  stage.sprites.push({ x, y: 0, z, art: stage.art.add('lantern', paintLantern), flip });
  const side = flip ? -0.22 : 0.22;
  stage.lamps.push({ x: x + side, y: 1.9, z: z + 0.25, radius: 5.4, color: WARM });
  stage.glows.push({ x: x + side, y: 2.15, z: z + 0.1, radius: 1.5, color: [0.62, 0.32, 0.1] });
  shadow(stage, x, z, 0.35);
}

export function fence(
  stage: Stage,
  from: readonly [number, number],
  to: readonly [number, number],
): void {
  const art = stage.art.add('fence', paintFence);
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const n = Math.max(1, Math.round(long / 1.95));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = from[0] + (to[0] - from[0]) * t;
    const z = from[1] + (to[1] - from[1]) * t;
    stage.sprites.push({ x, y: 0, z, art });
    shadow(stage, x, z, 0.95, 0.2);
  }
}

export function well(stage: Stage, x: number, z: number): void {
  const { art } = stage;
  const stone = art.add('masonry', () => tiles.masonry());
  const dark = art.add('dark', () => tiles.flat('iron', 0.4));
  const beam = art.add('beam', () => tiles.beam());
  const roof = art.add('roof-tileMoss', () => tiles.roof('tileMoss'));
  stage.solids((s) => {
    s.move(x, 0, z, 0.12);
    s.drum(0, 0, 0, 0.95, 0.95, 0.95, stone, stone, 12);
    s.drum(0, 0.96, 0, 0.7, 0.7, 0.01, dark, dark, 12);
    for (const k of [-1, 1]) s.box(k * 0.92, 0, 0, 0.2, 2.3, 0.2, { front: beam });
    s.bar([-0.95, 1.75, 0], [0.95, 1.75, 0], 0.09, beam);
    const up = (y: number, z1: number): Point[] => [
      [-1.35, y, z1],
      [1.35, y, z1],
    ];
    const [a, b] = up(2.15, 0.85) as [Point, Point];
    const [c, d] = up(2.95, 0) as [Point, Point];
    const [e, f] = up(2.15, -0.85) as [Point, Point];
    s.quad([a, b, d, c], roof);
    s.quad([f, e, c, d], roof);
    s.triangle(
      [
        [-1.2, 2.2, 0.75],
        [-1.2, 2.2, -0.75],
        [-1.2, 2.9, 0],
      ],
      beam,
      [
        [0, 16],
        [16, 16],
        [8, 0],
      ],
    );
    s.triangle(
      [
        [1.2, 2.2, -0.75],
        [1.2, 2.2, 0.75],
        [1.2, 2.9, 0],
      ],
      beam,
      [
        [0, 16],
        [16, 16],
        [8, 0],
      ],
    );
    s.box(0.45, 0.96, 0.62, 0.42, 0.42, 0.42, { front: beam, top: dark });
  });
  shadow(stage, x, z, 1.5, 1.1);
}

export function pier(stage: Stage, x: number, z: number, long = 6, wide = 2): void {
  const boards = stage.art.add('boards', () => tiles.boards());
  const bark = stage.art.add('bark', () => tiles.bark());
  const end = stage.art.add('log-end', () => tiles.logEnd());
  stage.solids((s) => {
    s.move(x, 0, z);
    s.box(0, 0.02, long / 2, wide, 0.16, long, { front: boards });
    for (let k = 1; k <= Math.floor(long / 2); k++)
      for (const side of [-1, 1])
        s.drum(side * (wide / 2), -1, k * 2, 0.17, 0.17, 1.75, bark, end, 7);
  });
}

export function boat(
  stage: Stage,
  x: number,
  z: number,
  turn = 0,
  color: RampName = 'tileRed',
): void {
  const { art } = stage;
  const hull = art.add(`hull-${color}`, () => {
    const p = new Pixels(64, 14);
    return p.fill((i, j) =>
      j < 2
        ? step(R.timber, 4)
        : j < 5
          ? step(R.cream, 4 - (hash(i >> 3, j) > 0.7 ? 1 : 0))
          : step(R[color], (j % 4 === 0 ? 1 : 2.6) + (hash(i >> 2, j >> 1, 3) > 0.75 ? -0.9 : 0)),
    );
  });
  const deck = art.add('boards', () => tiles.boards());
  const beam = art.add('beam', () => tiles.beam());
  const n = 8;
  stage.solids((s) => {
    s.move(x, -0.3, z, turn);
    const rim = (t: number, side: number, r: number): Point => {
      const w =
        Math.sin(Math.min(1, t * 1.25 + 0.08) * Math.PI * 0.5) *
        Math.cos(Math.max(0, t - 0.55) * 2.6);
      return [(t - 0.5) * 4.2 * r, 0, side * 0.95 * w * r];
    };
    for (let i = 0; i < n; i++) {
      for (const side of [1, -1]) {
        const lift = (t: number) => 0.85 + (t - 0.4) ** 2 * 1.5;
        const t0 = i / n;
        const t1 = (i + 1) / n;
        const a = rim(t0, side, 0.78);
        const b = rim(t1, side, 0.78);
        const c = rim(t1, side, 1);
        const d = rim(t0, side, 1);
        const low = (p: Point): Point => [p[0], -0.05, p[2]];
        const top = (p: Point, t: number): Point => [p[0], lift(t), p[2]];
        const uv = [
          [i * 8, 14],
          [(i + 1) * 8, 14],
          [(i + 1) * 8, 0],
          [i * 8, 0],
        ] as const;
        s.quad(
          side > 0
            ? [low(a), low(b), top(c, t1), top(d, t0)]
            : [low(b), low(a), top(d, t0), top(c, t1)],
          hull,
          uv,
        );
        s.quad(
          [
            [a[0], 0.3, 0],
            [b[0], 0.3, 0],
            [b[0], 0.3, b[2]],
            [a[0], 0.3, a[2]],
          ],
          deck,
        );
      }
    }
    for (const k of [-0.7, 0.6]) s.box(k, 0.6, 0, 0.4, 0.1, 1.5, { front: beam });
  });
}

export function barrel(stage: Stage, x: number, z: number): void {
  stage.sprites.push({ x, y: 0, z, art: stage.art.add('barrel', paintBarrel) });
  shadow(stage, x, z, 0.55, 0.3);
}

export function signpost(stage: Stage, x: number, z: number, flip = false): void {
  stage.sprites.push({ x, y: 0, z, art: stage.art.add('signpost', paintSignpost), flip });
  shadow(stage, x, z, 0.35);
}

/** Lazily drifting lights over the meadow, only at night. */
export function fireflies(
  stage: Stage,
  area: { x0: number; z0: number; x1: number; z1: number },
  count = 26,
  seed = 3,
): void {
  for (let i = 0; i < count; i++) {
    stage.glows.push({
      x: area.x0 + hash(i, 1, seed) * (area.x1 - area.x0),
      y: 0.7 + hash(i, 2, seed) * 1.6,
      z: area.z0 + hash(i, 3, seed) * (area.z1 - area.z0),
      radius: 0.34,
      color: [0.86, 1, 0.42],
      kind: 'firefly',
      phase: hash(i, 4, seed) * 6.28,
      power: 0.95,
    });
  }
}
