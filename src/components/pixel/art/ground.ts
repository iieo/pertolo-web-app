import { R } from './palette';
import { clamp, hash, mixRgb, noise, step, TPU, type RGB } from './pixels';

export type GroundKind =
  | 'grass'
  | 'dirt'
  | 'cobble'
  | 'sand'
  | 'planks'
  | 'ice'
  | 'water'
  | 'stone'
  | 'green';

/** Later layers cover earlier ones. `inside` is the distance to the edge in units, positive inside. */
export interface GroundLayer {
  kind: GroundKind;
  inside: (x: number, z: number) => number;
  /** How ragged the edge is, in units. */
  rough?: number;
  /** No grass over the edge, for boards with a frame. */
  clean?: boolean;
}

export interface GroundSpec {
  /** Covered area in units, the centre is the origin of the scene. */
  width: number;
  depth: number;
  centerX?: number;
  centerZ?: number;
  base: GroundKind;
  layers?: readonly GroundLayer[];
  seed?: number;
}

const FLOWERS: readonly RGB[] = [
  [255, 240, 200],
  [240, 150, 160],
  [250, 205, 95],
  [170, 175, 245],
];

/** Texel coordinates in, colour out. */
type Painter = (x: number, y: number, seed: number) => RGB;

const grass: Painter = (x, y, s) => {
  const patch = noise(x / 46, y / 30, s) * 0.65 + noise(x / 13, y / 8, s + 1) * 0.35;
  let i = patch < 0.36 ? 1.6 : patch < 0.62 ? 2.2 : 2.9;
  // Short blades: a column of up to three texels, light at the tip
  const cell = hash(x, Math.floor((y + hash(x, 3, s) * 5) / 5), s + 2);
  const row = Math.floor(y + hash(x, 3, s) * 5) % 5;
  if (cell > 0.6 && row < 3) i += row === 0 ? 0.95 : 0.35;
  else if (cell < 0.16) i -= 0.7;
  const bloom = hash(x, y, s + 5);
  if (bloom > 0.9988) return FLOWERS[Math.floor(bloom * 1e6) % 4]!;
  return step(R.grass, i);
};

const dirt: Painter = (x, y, s) => {
  const n = noise(x / 11, y / 5, s) * 0.6 + noise(x / 4, y / 2.5, s + 1) * 0.4;
  let i = n < 0.34 ? 1 : n < 0.6 ? 2 : n < 0.78 ? 2.6 : 3;
  const peb = hash(x >> 1, y >> 1, s + 3);
  if (peb > 0.985) i = (x & 1) === 0 && (y & 1) === 0 ? 4 : 3;
  else if (peb < 0.012) i = 0.4;
  return step(R.dirt, i);
};

const sand: Painter = (x, y, s) => {
  const wave = Math.sin(y / 3.2 + noise(x / 22, y / 14, s) * 9);
  const n = noise(x / 9, y / 5, s + 1);
  const i = 2.4 + (wave > 0.72 ? -0.8 : 0) + (n > 0.66 ? 0.8 : 0) + (hash(x, y, s) > 0.97 ? 1 : 0);
  return step(R.sand, i);
};

/** Stones from jittered cells: the gap between the two nearest centres is the joint. */
const cobble: Painter = (x, y, s) => {
  const cw = 11;
  const ch = 8;
  const row = Math.floor(y / ch);
  let first = 1e9;
  let second = 1e9;
  let id = 0;
  let ox = 0;
  let oy = 0;
  for (let j = -1; j <= 1; j++) {
    const shift = ((row + j) & 1) * cw * 0.5;
    const col = Math.floor((x - shift) / cw);
    for (let i = -1; i <= 1; i++) {
      const gx = col + i;
      const gy = row + j;
      const px = (gx + 0.5 + (hash(gx, gy, s) - 0.5) * 0.55) * cw + shift;
      const py = (gy + 0.5 + (hash(gx, gy, s + 1) - 0.5) * 0.5) * ch;
      const d = Math.hypot(x - px, (y - py) * 1.3);
      if (d < first) {
        second = first;
        first = d;
        id = hash(gx, gy, s + 2);
        ox = x - px;
        oy = y - py;
      } else if (d < second) second = d;
    }
  }
  const joint = second - first;
  if (joint < 1.5)
    return hash(x >> 1, y >> 1, s + 9) > 0.8
      ? step(R.grass, 1)
      : step(R.cobble, joint < 0.7 ? 0 : 0.6);
  let i = 1.9 + id * 1.5;
  if (ox + oy * 1.4 < -4.2) i += 1;
  else if (ox + oy * 1.4 > 4.4) i -= 1;
  if (hash(x >> 1, y, s + 4) > 0.93) i -= 0.7;
  return step(R.cobble, i);
};

const planks: Painter = (x, y, s) => {
  const row = Math.floor(y / 8);
  const edge = ((y % 8) + 8) % 8;
  const end = (((x + Math.floor(hash(row, 1, s) * 60)) % 60) + 60) % 60;
  if (edge === 0 || end === 0) return step(R.timber, 0.6);
  let i = 2.4 + hash(row, Math.floor((x + 200) / 60), s + 1) * 0.9;
  if (edge === 1) i += 0.8;
  if (noise(x / 14, y / 1.6, s + 2) > 0.68) i -= 0.9;
  if ((end === 3 || end === 57) && edge === 4) i = 0.6;
  return step(R.timber, i);
};

const ice: Painter = (x, y, s) => {
  const n = noise(x / 30, y / 18, s) * 0.7 + noise(x / 7, y / 3, s + 1) * 0.3;
  const scratch = Math.abs(noise(x / 26, y / 26, s + 3) - 0.5) < 0.012;
  return step(R.ice, (n < 0.4 ? 2.6 : n < 0.66 ? 3.2 : 4) + (scratch ? 1 : 0));
};

const stone: Painter = (x, y, s) => {
  const row = Math.floor(y / 16);
  const shift = (row & 1) * 12;
  const col = Math.floor((x + shift) / 24);
  const ex = (((x + shift) % 24) + 24) % 24;
  const ey = ((y % 16) + 16) % 16;
  if (ex === 0 || ey === 0) return step(R.cobble, 0.4);
  let i =
    2.2 +
    hash(col, row, s) * 1.1 +
    (ex === 1 || ey === 1 ? 0.9 : 0) -
    (ex === 23 || ey === 15 ? 0.8 : 0);
  if (noise(x / 5, y / 3, s + 1) > 0.76) i -= 0.7;
  return step(R.cobble, i);
};

/** Mown lawn in two stripes. */
const green: Painter = (x, y, s) => {
  const stripe = Math.floor((x + 4000) / 24) % 2;
  const n = hash(x, y >> 1, s);
  return step(R.grass, 2.6 + stripe * 0.8 + (n > 0.82 ? 0.7 : n < 0.12 ? -0.7 : 0));
};

const PAINT: Record<Exclude<GroundKind, 'water'>, Painter> = {
  grass,
  dirt,
  cobble,
  sand,
  planks,
  ice,
  stone,
  green,
};

export const LAND = 255;

/**
 * Paints the ground from above. Alpha is 255 on land. In water it falls with the distance to the
 * shore, the water shader reads it for foam and depth.
 */
export class GroundPainter {
  readonly w: number;
  readonly h: number;
  readonly data: Uint8Array;
  private row = 0;

  constructor(private readonly spec: GroundSpec) {
    this.w = Math.round(spec.width * TPU);
    this.h = Math.round(spec.depth * TPU);
    this.data = new Uint8Array(this.w * this.h * 4);
  }

  /** Paints for about `budget` milliseconds and tells whether it is done. */
  work(budget: number): boolean {
    const end = performance.now() + budget;
    while (this.row < this.h) {
      this.paintRow(this.row++);
      if ((this.row & 7) === 0 && performance.now() > end) break;
    }
    return this.row >= this.h;
  }

  private paintRow(y: number): void {
    const { spec, w, data } = this;
    const seed = spec.seed ?? 1;
    const layers = spec.layers ?? [];
    const x0 = (spec.centerX ?? 0) - spec.width / 2;
    const wz = (spec.centerZ ?? 0) - spec.depth / 2 + (y + 0.5) / TPU;
    const depths = new Float32Array(layers.length);
    for (let x = 0; x < w; x++) {
      const wx = x0 + (x + 0.5) / TPU;
      const tx = Math.floor(wx * TPU);
      const ty = Math.floor(wz * TPU);
      const ragged =
        noise(tx / 7, ty / 5, seed + 20) * 0.7 + noise(tx / 2.2, ty / 2, seed + 21) * 0.3 - 0.5;
      let kind: GroundKind = spec.base;
      let below: GroundKind = spec.base;
      let edge = 9;
      let clean = false;
      let rim = 9;
      for (let k = 0; k < layers.length; k++) {
        const layer = layers[k]!;
        const d = layer.inside(wx, wz) + ragged * (layer.rough ?? 0.7);
        depths[k] = d;
        if (d > 0) {
          below = kind;
          kind = layer.kind;
          edge = d;
          clean = layer.clean ?? false;
          rim = 9;
        } else if (-d < rim) rim = -d;
      }
      const i = (y * w + x) * 4;
      if (kind === 'water') {
        data[i + 3] = Math.round(clamp(1 - edge / 4) * 120);
        const deep = step(R.sand, 1);
        data[i] = deep[0];
        data[i + 1] = deep[1];
        data[i + 2] = deep[2];
        continue;
      }
      let c = PAINT[kind](tx, ty, seed);
      if (!clean && kind !== 'grass' && below === 'grass' && edge < 0.9) {
        // Grass hangs over the edge and leaves a cool shadow behind it
        const tuft = hash(tx, Math.floor(ty / 3), seed + 30);
        if (tuft > 0.35 + edge * 0.85) c = step(R.grass, 1.4 + hash(tx, ty, seed + 31) * 1.6);
        else if (edge < 0.2) c = mixRgb(c, [58, 44, 66], 0.35);
      }
      data[i] = c[0];
      data[i + 1] = c[1];
      data[i + 2] = c[2];
      data[i + 3] = LAND;
    }
  }
}

/** Distance to the edge of an ellipse in units, positive inside. Close enough for painting. */
export const ellipse =
  (cx: number, cz: number, rx: number, rz: number) =>
  (x: number, z: number): number =>
    (1 - Math.hypot((x - cx) / rx, (z - cz) / rz)) * Math.min(rx, rz);

export const box =
  (cx: number, cz: number, w: number, d: number) =>
  (x: number, z: number): number =>
    Math.min(w / 2 - Math.abs(x - cx), d / 2 - Math.abs(z - cz));

/** A path of the given width through the points. */
export const path =
  (width: number, points: readonly (readonly [number, number])[]) =>
  (x: number, z: number): number => {
    let best = 1e9;
    for (let i = 1; i < points.length; i++) {
      const [ax, az] = points[i - 1]!;
      const [bx, bz] = points[i]!;
      const dx = bx - ax;
      const dz = bz - az;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return width / 2 - best;
  };
