import { R } from './palette';
import { paintFire } from './things';
import { clamp, hash, lerp, mixRgb, noise, Pixels, step, type RGB } from './pixels';

const SKY: readonly { at: number; top: RGB; low: RGB; far: RGB; near: RGB; lit: number }[] = [
  { at: 0, top: [17, 15, 38], low: [58, 66, 120], far: [30, 36, 74], near: [18, 22, 44], lit: 1 },
  {
    at: 0.3,
    top: [38, 32, 76],
    low: [160, 92, 122],
    far: [70, 52, 98],
    near: [36, 30, 58],
    lit: 1,
  },
  {
    at: 0.55,
    top: [112, 98, 152],
    low: [250, 172, 112],
    far: [150, 98, 116],
    near: [84, 62, 74],
    lit: 0.7,
  },
  {
    at: 1,
    top: [100, 168, 214],
    low: [214, 236, 226],
    far: [120, 170, 150],
    near: [62, 118, 74],
    lit: 0,
  },
];

/** Dithered sky over a village in silhouette. Stands in while the scene loads and where WebGL is missing. */
export function paintBackdrop(
  w: number,
  h: number,
  daylight: number,
  skyline = 0.6,
  fire?: { x: number; y: number },
): Pixels {
  const p = new Pixels(w, h);
  let k = 0;
  while (k < SKY.length - 2 && daylight > SKY[k + 1]!.at) k++;
  const a = SKY[k]!;
  const b = SKY[k + 1]!;
  const t = clamp((daylight - a.at) / (b.at - a.at));
  const top = mixRgb(a.top, b.top, t);
  const low = mixRgb(a.low, b.low, t);
  const far = mixRgb(a.far, b.far, t);
  const near = mixRgb(a.near, b.near, t);
  const lit = lerp(a.lit, b.lit, t);
  const horizon = Math.round(h * skyline);
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  p.fill((x, y) => {
    const v = clamp(y / horizon) * 9 + (bayer[(y % 4) * 4 + (x % 4)]! / 16 - 0.5);
    let c = mixRgb(top, low, clamp(Math.round(v) / 9));
    if (hash(x, y, 1) > 0.9965 && y < horizon * 0.8)
      c = mixRgb(c, [250, 244, 220], lit * (0.5 + hash(x, y, 2) / 2));
    return c;
  }, 255);
  const mx = Math.round(w * 0.76);
  const my = Math.round(horizon * 0.27);
  if (lit > 0.5)
    p.ellipse(mx, my, 7, 7, (nx, ny) =>
      (nx - 0.5) ** 2 + (ny + 0.3) ** 2 < 0.72 ? null : [248, 238, 202],
    );
  const ridge = (base: number, height: number, c: RGB, seed: number, trees: boolean) => {
    for (let x = 0; x < w; x++) {
      let y = base - noise(x / 26, 0, seed) * height;
      if (trees) {
        const cell = Math.floor(x / 9);
        const half = Math.abs((x % 9) - 4);
        y -= Math.max(0, 9 + hash(cell, 1, seed) * 9 - half * 3.4);
      }
      for (let j = Math.round(y); j < h; j++) p.set(x, j, c, 255);
    }
  };
  ridge(horizon + 2, 14, far, 3, false);
  ridge(horizon + 8, 7, mixRgb(far, near, 0.55), 5, true);
  const ground = horizon + 12;
  ridge(ground, 2, near, 7, false);
  const window = mixRgb(near, [255, 206, 112], lit);
  const roofs = Math.max(2, Math.round(w / 44));
  for (let i = 0; i < roofs; i++) {
    const x = Math.round(((i + 0.5) / roofs) * w + (hash(i, 2, 9) - 0.5) * 12);
    const half = 9 + Math.round(hash(i, 3, 9) * 3);
    const wall = 11;
    const dark = mixRgb(near, [20, 14, 30], 0.35);
    p.rect(x - half + 2, ground - wall, half * 2 - 4, wall + 2, dark, 255);
    for (let j = 0; j <= half; j++)
      p.rect(
        x - j,
        ground - wall - half + j,
        j * 2 + 1,
        1,
        mixRgb(near, step(R.tileRed, 1), 0.4),
        255,
      );
    p.rect(x - 5, ground - 8, 3, 4, window, 255);
    p.rect(x + 2, ground - 8, 3, 4, window, 255);
  }
  for (let y = ground + 2; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const n = noise(x / 9, y / 4, 8) + (hash(x, y >> 1, 9) - 0.5) * 0.5;
      p.set(
        x,
        y,
        mixRgb(
          near,
          n > 0.62 ? mixRgb(far, step(R.grass, 3), 0.35 + daylight * 0.4) : near,
          n > 0.62 ? 0.3 : 0,
        ),
        255,
      );
    }
  }
  if (fire) {
    const fx = Math.round(fire.x * w);
    const fy = Math.round(fire.y * h);
    const reach = Math.min(w, h) * 0.55;
    for (let y = ground + 2; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const near01 = 1 - Math.hypot(x - fx, (y - fy) * 1.2) / reach;
        const light = Math.floor(near01 * 6 + bayer[(y % 4) * 4 + (x % 4)]! / 16) / 6;
        if (light <= 0) continue;
        const i = (y * w + x) * 4;
        const c = mixRgb([p.data[i]!, p.data[i + 1]!, p.data[i + 2]!], [214, 128, 78], light * 0.5);
        p.set(x, y, c, 255);
      }
    }
    const flame = paintFire(0.45);
    const one = flame.w / 6;
    for (let y = 0; y < flame.h; y++) {
      for (let x = 0; x < one; x++) {
        const i = (y * flame.w + x) * 4;
        if (!flame.data[i + 3]) continue;
        p.set(
          fx - (one >> 1) + x,
          fy - flame.h + y,
          [flame.data[i]!, flame.data[i + 1]!, flame.data[i + 2]!],
          255,
        );
      }
    }
  }
  return p;
}
