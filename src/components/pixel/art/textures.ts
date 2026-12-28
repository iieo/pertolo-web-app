import { INK, INK_SOFT, R, type RampName } from './palette';
import { hash, mixRgb, noise, Pixels, SHINE, step, type RGB } from './pixels';

/** Pictures that repeat on solids. Sizes are texels. */
export const tiles = {
  roof: (color: RampName) =>
    new Pixels(32, 30).fill((x, y) => {
      const row = Math.floor(y / 6);
      const ey = y % 6;
      const ex = (x + (row & 1) * 4) % 8;
      const id = hash(((x + (row & 1) * 4) >> 3) % 4, row, 5);
      if (ey === 5) return step(R[color], 0);
      if (ex === 0) return step(R[color], ey < 2 ? 0.6 : 1);
      let i = 2 + id * 1.3 + (ey === 4 ? 0.9 : 0) - (ey === 0 ? 1.2 : 0);
      if (ex === 7) i -= 0.6;
      return step(R[color], i);
    }),
  masonry: () =>
    new Pixels(32, 24).fill((x, y) => {
      const row = Math.floor(y / 8);
      const shift = [0, 5, 11][row]!;
      const ex = (x + shift) % 16;
      const ey = y % 8;
      if (ex === 0 || ey === 7) return step(R.stone, 0.4);
      const id = hash(((x + shift) >> 4) & 1, row, 9);
      let i = 2 + id * 1.4 + (ey === 0 || ex === 1 ? 1 : 0) - (ey === 6 || ex === 15 ? 1 : 0);
      if (hash(x >> 1, y >> 1, 4) > 0.9) i -= 0.8;
      return step(R.stone, i);
    }),
  boards: (color: RampName = 'timber') =>
    new Pixels(32, 32).fill((x, y) => {
      const col = Math.floor(x / 8);
      const ex = x % 8;
      if (ex === 7) return step(R[color], 0.5);
      let i = 2.2 + hash(col, 2, 8) * 1 + (ex === 0 ? 0.8 : 0);
      if (noise(x / 1.5, y / 10, 3) > 0.66) i -= 1;
      if ((y === 3 || y === 28) && ex === 3) i = 0.5;
      return step(R[color], i);
    }),
  beam: (color: RampName = 'timber') =>
    new Pixels(32, 16).fill((x, y) => {
      let i = 2.6 - (y % 16 > 11 ? 1 : 0) + (y % 16 < 2 ? 1 : 0);
      if (noise(x / 9, y / 1.4, 6) > 0.64) i -= 0.9;
      return step(R[color], i);
    }),
  bark: () =>
    new Pixels(16, 32).fill((x, y) =>
      step(R.bark, 2.4 - (noise(x / 1.6, y / 8, 2) > 0.58 ? 1.2 : 0) + (x % 16 < 5 ? 0.6 : 0)),
    ),
  logEnd: () =>
    new Pixels(8, 8).fill((x, y) => {
      const d = Math.hypot(x - 3.5, y - 3.5);
      return d > 3.6 ? step(R.bark, 1) : step(R.timber, Math.floor(d) % 2 ? 3 : 4.4);
    }),
  flat: (color: RampName, i: number) =>
    new Pixels(8, 8).fill((x, y) => step(R[color], i + (hash(x >> 1, y >> 1, 1) > 0.8 ? -0.6 : 0))),
  metal: () =>
    new Pixels(8, 8).fill((x, y) => step(R.iron, 2 + (x < 2 ? 1.2 : 0) - (y > 6 ? 1 : 0))),
  felt: (color: RampName) =>
    new Pixels(32, 32).fill((x, y) => step(R[color], 2.4 + (hash(x, y, 2) - 0.5) * 1.1)),
  water: () => new Pixels(16, 16).fill((x, y) => step(R.water, hash(x >> 2, y, 3) > 0.8 ? 3 : 1.6)),
};

export type WallStyle = 'timbered' | 'boards' | 'stone';

export interface WallOptions {
  style: WallStyle;
  /** Texels. */
  w: number;
  h: number;
  gable?: number;
  door?: boolean;
  windows?: number;
  attic?: boolean;
  shutters?: RampName;
  flowers?: boolean;
  seed: number;
}

export function paintWindow(
  p: Pixels,
  x: number,
  y: number,
  w: number,
  h: number,
  shutters?: RampName,
): void {
  if (shutters) {
    for (const sx of [x - 6, x + w + 2]) {
      p.rect(sx, y - 1, 4, h + 2, step(R[shutters], 1));
      for (let j = 0; j < h; j++) p.rect(sx, y + j, 3, 1, step(R[shutters], j % 2 ? 2 : 3.3));
    }
  }
  p.rect(x - 2, y - 2, w + 4, h + 4, INK_SOFT);
  p.rect(x - 1, y - 1, w + 2, h + 2, step(R.timber, 3.4));
  p.rect(x - 2, y + h + 1, w + 4, 2, step(R.timber, 4.4));
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const cross = i === w >> 1 || j === (h >> 1) - 1;
      if (cross) p.set(x + i, y + j, step(R.timber, 1.4));
      else
        p.set(
          x + i,
          y + j,
          j < 2 ? [255, 214, 122] : i < 2 ? [255, 236, 170] : [255, 226, 146],
          SHINE,
        );
    }
  }
}

function paintDoor(p: Pixels, x: number, y: number, w: number, h: number): void {
  p.rect(x - 2, y - 2, w + 4, h + 2, step(R.timber, 1));
  p.rect(x - 1, y - 1, w + 2, 1, step(R.timber, 4));
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++)
      p.set(x + i, y + j, step(R.timber, i % 4 === 3 ? 0.6 : 2 + (i % 4 === 0 ? 1 : 0)));
  }
  p.rect(x, y + 4, w, 1, step(R.iron, 1.4));
  p.rect(x, y + h - 5, w, 1, step(R.iron, 1.4));
  p.rect(x + (w >> 1) - 2, y + 7, 4, 4, [255, 222, 140], SHINE);
  p.rect(x + w - 3, y + (h >> 1) + 3, 2, 2, step(R.brass, 4));
}

/** A whole house front including the gable. The caller cuts the triangle out by geometry. */
export function paintWall(o: WallOptions): Pixels {
  const { w, h, seed } = o;
  const gable = o.gable ?? 0;
  const p = new Pixels(w, h + gable);
  const base = h + gable;
  const beam = (x: number, y: number, bw: number, bh: number) => {
    for (let j = 0; j < bh; j++)
      for (let i = 0; i < bw; i++) {
        const edge = bw > bh ? j : i;
        const last = (bw > bh ? bh : bw) - 1;
        p.set(
          x + i,
          y + j,
          step(
            R.timber,
            edge === 0
              ? 3.2
              : edge === last
                ? 0.8
                : 2 + (hash((x + i) >> 2, (y + j) >> 2, seed) > 0.7 ? -0.8 : 0),
          ),
        );
      }
  };
  const slant = (x0: number, y0: number, x1: number, y1: number) => {
    p.line(x0, y0, x1, y1, step(R.timber, 1), 3);
    p.line(x0, y0, x1, y1, step(R.timber, 2.4), 2);
  };
  if (o.style === 'timbered') {
    p.fill((x, y) => {
      const n = noise(x / 9, y / 6, seed);
      return step(
        R.plaster,
        3.6 + (n > 0.66 ? 0.8 : n < 0.3 ? -0.8 : 0) - (y > base - 12 ? 0.8 : 0),
      );
    });
  } else if (o.style === 'stone') {
    const t = tiles.masonry();
    p.fill((x, y) => mixRgb(t.at(x % 32, y % 24), [214, 190, 166], 0.28));
  } else {
    p.fill((x, y) => {
      const row = Math.floor(y / 5);
      const e = y % 5;
      if (e === 4) return step(R.timber, 0.6);
      return step(
        R.timber,
        2.1 +
          hash(row, 1, seed) * 0.8 +
          (e === 0 ? 0.8 : 0) -
          (noise(x / 8, y, seed) > 0.7 ? 0.8 : 0),
      );
    });
  }
  if (o.style !== 'stone') {
    // Stone footing
    for (let y = base - 6; y < base; y++)
      for (let x = 0; x < w; x++) {
        const joint = (x + (y < base - 3 ? 4 : 0)) % 9 === 0 || y === base - 4;
        p.set(x, y, step(R.stone, joint ? 0.8 : 2.2 + hash(x >> 3, y >> 2, seed) * 1.3));
      }
  }
  if (o.style === 'timbered') {
    beam(0, gable, w, 4);
    beam(0, base - 9, w, 3);
    beam(0, gable, 4, h - 6);
    beam(w - 4, gable, 4, h - 6);
    const bays = Math.max(2, Math.round(w / 26));
    for (let b = 1; b < bays; b++) beam(Math.round((w * b) / bays) - 2, gable, 3, h - 6);
    slant(4, base - 12, 13, gable + 5);
    slant(w - 7, base - 12, w - 16, gable + 5);
    if (gable) {
      beam((w >> 1) - 2, 0, 3, gable);
      beam(0, gable - Math.round(gable * 0.45), w, 3);
    }
  } else if (o.style === 'boards') {
    beam(0, gable, 3, h);
    beam(w - 3, gable, 3, h);
    beam(0, gable, w, 3);
  }
  const mid = w >> 1;
  const wy = gable + 11;
  const wh = 11;
  if (o.door) paintDoor(p, mid - 6, base - 24, 12, 23);
  const n = o.windows ?? 0;
  const spots: number[] = [];
  if (o.door) {
    if (n > 0) spots.push(Math.round(w * 0.2));
    if (n > 1) spots.push(Math.round(w * 0.8));
  } else for (let i = 0; i < n; i++) spots.push(Math.round((w * (i + 1)) / (n + 1)));
  for (const s of spots) {
    paintWindow(p, s - 5, wy, 10, wh, o.shutters);
    if (o.flowers) {
      p.rect(s - 8, wy + wh + 3, 16, 3, step(R.timber, 1.6));
      for (let i = 0; i < 16; i++) {
        const c: RGB =
          hash(i, 1, seed) > 0.5
            ? [240, 110, 110]
            : hash(i, 2, seed) > 0.5
              ? [255, 236, 200]
              : step(R.grass, 3);
        p.set(s - 8 + i, wy + wh + 2 - (hash(i, 3, seed) > 0.5 ? 1 : 0), c);
        p.set(s - 8 + i, wy + wh + 3, step(R.grass, 1.5));
      }
    }
  }
  if (gable && o.attic) paintWindow(p, mid - 4, gable - Math.round(gable * 0.45) + 6, 8, 9);
  for (let y = 0; y < p.h; y++) {
    p.set(0, y, INK);
    p.set(w - 1, y, INK);
  }
  for (let x = 0; x < w; x++) p.set(x, base - 1, INK);
  return p;
}
