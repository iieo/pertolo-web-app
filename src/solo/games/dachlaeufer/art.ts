import { HAIR, INK, R, type RampName, SKIN } from '@/components/pixel/art/palette';
import {
  clamp,
  hash,
  hex,
  lerp,
  mixRgb,
  noise,
  Pixels,
  type Ramp,
  type RGB,
  SHINE,
  step,
} from '@/components/pixel/art/pixels';

import type { Outfit } from './wardrobe';

/** Light and colours of one part of the town. */
export interface Theme {
  top: RGB;
  low: RGB;
  far: RGB;
  near: RGB;
  /** What the light does to walls and roofs. */
  light: RGB;
  roof: RampName;
  roofTwo: RampName;
  wall: RampName;
  beams: RampName;
  weather: 'none' | 'fog' | 'rain' | 'snow' | 'stars';
  moon?: number;
  skyline: 'hills' | 'masts' | 'chimneys' | 'towers' | 'peaks' | 'domes';
}

const T = (value: Omit<Theme, 'top' | 'low' | 'far' | 'near' | 'light'>, colors: string): Theme => {
  const [top, low, far, near, light] = colors.split(' ').map(hex) as [RGB, RGB, RGB, RGB, RGB];
  return { ...value, top, low, far, near, light };
};

export const THEMES: readonly Theme[] = [
  T(
    {
      roof: 'tileRed',
      roofTwo: 'rust',
      wall: 'plaster',
      beams: 'timber',
      weather: 'none',
      skyline: 'hills',
    },
    '2b2350 d9798a 6d4a78 45305c d2b0b4',
  ),
  T(
    {
      roof: 'tileBlue',
      roofTwo: 'tileMoss',
      wall: 'timber',
      beams: 'bark',
      weather: 'fog',
      skyline: 'masts',
    },
    '14263f 6fa3a6 3f6a7c 28485e a8c4c8',
  ),
  T(
    {
      roof: 'plum',
      roofTwo: 'tileRed',
      wall: 'cream',
      beams: 'bark',
      weather: 'rain',
      skyline: 'chimneys',
    },
    '2a2140 8f6a92 57446e 3a2f52 b4a4c0',
  ),
  T(
    {
      roof: 'tileMoss',
      roofTwo: 'tileBlue',
      wall: 'stone',
      beams: 'iron',
      weather: 'none',
      moon: 15,
      skyline: 'towers',
    },
    '0f1230 4a5fa0 2c3a70 1e2850 a0aed6',
  ),
  T(
    {
      roof: 'ice',
      roofTwo: 'ice',
      wall: 'timber',
      beams: 'bark',
      weather: 'snow',
      moon: 8,
      skyline: 'peaks',
    },
    '223a62 a9c3d6 6c8cae 46628a c2d2e6',
  ),
  T(
    {
      roof: 'brass',
      roofTwo: 'plum',
      wall: 'plum',
      beams: 'brass',
      weather: 'stars',
      skyline: 'domes',
    },
    '0d0c28 5a4a94 352c68 241f4c b0a2da',
  ),
];

/** After the first round the same places lie in the first light of the morning. */
export function themeAt(district: number): Theme {
  const theme = THEMES[district % THEMES.length]!;
  const round = Math.floor(district / THEMES.length);
  if (round % 2 === 0) return theme;
  const rose = hex('f2a184');
  return {
    ...theme,
    top: mixRgb(theme.top, hex('5a4f8c'), 0.55),
    low: mixRgb(theme.low, rose, 0.6),
    far: mixRgb(theme.far, rose, 0.25),
    near: mixRgb(theme.near, hex('6a4a6c'), 0.35),
    light: mixRgb(theme.light, hex('ffd9c0'), 0.5),
  };
}

export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (v) => (v + 0.5) / 16,
);

export function toCanvas(p: Pixels, light?: RGB, power = 1): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = p.w;
  canvas.height = p.h;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(p.w, p.h);
  for (let i = 0; i < p.data.length; i += 4) {
    const alpha = p.data[i + 3]!;
    if (!alpha) continue;
    const own = alpha === SHINE || !light;
    for (let c = 0; c < 3; c++) {
      const value = p.data[i + c]!;
      image.data[i + c] = own ? value : (value * light[c as 0] * power) / 255;
    }
    image.data[i + 3] = alpha < 200 ? alpha : 255;
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

/** Paints the rows from `y0` to `y1`, so a new sky can grow over several pictures. */
export function paintSky(p: Pixels, theme: Theme, horizon: number, seed: number, y0 = 0, y1 = p.h) {
  const { w, h } = p;
  const stars = theme.weather === 'stars' ? 0.991 : theme.weather === 'fog' ? 0.9992 : 0.9965;
  const paint = (x: number, y: number): RGB => {
    const v = clamp(y / horizon) ** 1.25 * 10 + BAYER[(y & 3) * 4 + (x & 3)]! - 0.5;
    let c = mixRgb(theme.top, theme.low, clamp(Math.round(v) / 10));
    if (y < horizon * 0.72 && hash(x, y, seed) > stars)
      c = mixRgb(c, [255, 246, 220], 0.35 + hash(x, y, 2) * 0.6);
    if (theme.weather === 'stars') {
      const band = Math.sin(x / 23 + 1) * 9 + Math.sin(x / 9) * 3 + horizon * 0.3;
      const a = clamp(1 - Math.abs(y - band - 12) / 26) * (0.55 + 0.45 * noise(x / 3, 0, 5));
      if (a > BAYER[(y & 3) * 4 + (x & 3)]!) c = mixRgb(c, [96, 210, 170], 0.3 * a + 0.1);
    }
    return c;
  };
  for (let y = y0; y < Math.min(h, y1); y++)
    for (let x = 0; x < w; x++) p.set(x, y, paint(x, y), SHINE);
  if (theme.moon && y1 >= h) {
    const r = theme.moon;
    const mx = Math.round(w * 0.7);
    const my = Math.round(horizon * 0.34);
    for (let y = my - r * 3; y < my + r * 3; y++) {
      for (let x = mx - r * 3; x < mx + r * 3; x++) {
        if (!p.has(x, y)) continue;
        const d = Math.hypot(x - mx, y - my) / r;
        if (d <= 1) {
          const spot = noise(x / 4, y / 4, 9) > 0.62;
          p.set(x, y, spot ? [222, 212, 190] : [250, 243, 214], SHINE);
        } else if (d < 3 && (1 - (d - 1) / 2) * 0.5 > BAYER[(y & 3) * 4 + (x & 3)]!)
          p.set(x, y, mixRgb(p.at(x, y), [250, 243, 214], 0.14), SHINE);
      }
    }
  }
}

export const FAR_W = 384;

/** Silhouettes that repeat without a seam. `depth` 0 is far away, 1 is the town close behind. */
export function paintSkyline(theme: Theme, depth: 0 | 1, h: number, seed: number): Pixels {
  const p = new Pixels(FAR_W, h);
  const color = depth ? theme.near : theme.far;
  const edge = mixRgb(color, theme.low, depth ? 0.18 : 0.3);
  const wrap = (x: number) => ((x % FAR_W) + FAR_W) % FAR_W;
  const column = (x: number, top: number, c: RGB) => {
    for (let y = Math.max(0, Math.round(top)); y < h; y++) p.set(wrap(x), y, c, SHINE);
  };
  const wave = (x: number, size: number, s: number) => {
    const t = x / FAR_W;
    return lerp(noise(x / size, 0, s), noise((x - FAR_W) / size, 0, s), t);
  };
  if (!depth) {
    for (let x = 0; x < FAR_W; x++) {
      const peaks = theme.skyline === 'peaks' ? 46 : 22;
      const y = h * 0.62 - wave(x, theme.skyline === 'peaks' ? 34 : 60, seed) * peaks;
      column(x, y, color);
      p.set(x, Math.round(y), edge, SHINE);
      if (theme.skyline === 'peaks')
        for (let j = 1; j < 9 - hash(x >> 1, 4) * 6; j++)
          p.set(x, Math.round(y) + j, mixRgb(color, [235, 244, 250], 0.4), SHINE);
    }
    for (let i = 0; i < 9; i++) {
      const x = Math.round((i + 0.2 + hash(i, 1, seed) * 0.6) * (FAR_W / 9));
      const base = h * 0.6;
      const tall = 14 + hash(i, 2, seed) * 20;
      if (theme.skyline === 'masts') {
        for (let y = base - tall - 18; y < h; y++) p.set(wrap(x), Math.round(y), color, SHINE);
        for (let k = 1; k < 4; k++)
          for (let j = -3 * k; j <= 3 * k; j++)
            p.set(wrap(x + j), Math.round(base - tall - 14 + k * 8), color, SHINE);
      } else if (theme.skyline === 'towers' || theme.skyline === 'domes') {
        const half = 4 + Math.round(hash(i, 3, seed) * 3);
        for (let j = -half; j <= half; j++) column(x + j, base - tall, color);
        for (let j = -half - 1; j <= half + 1; j++) {
          const roof =
            theme.skyline === 'domes'
              ? Math.sqrt(Math.max(0, 1 - (j / (half + 1.5)) ** 2)) * (half + 2)
              : (half + 2 - Math.abs(j)) * 2.6;
          column(x + j, base - tall - roof, color);
        }
        p.set(wrap(x), Math.round(base - tall + 5), [246, 206, 120], SHINE);
      } else if (theme.skyline === 'chimneys') {
        for (let j = -2; j <= 2; j++) column(x + j, base - tall - 6, color);
        column(x - 3, base - tall - 6, color);
      }
    }
    return p;
  }
  let x = 0;
  for (let i = 0; x < FAR_W; i++) {
    const wide = Math.min(FAR_W - x, 26 + Math.round(hash(i, 1, seed) * 22));
    const top = h * 0.5 - hash(i, 2, seed) * 26;
    const slope = 0.5 + hash(i, 3, seed) * 0.4;
    for (let j = 0; j < wide; j++) {
      const rise = Math.min(j, wide - 1 - j) * slope;
      column(x + j, top - rise, color);
      p.set(wrap(x + j), Math.round(top - rise), edge, SHINE);
    }
    if (hash(i, 4, seed) > 0.4)
      for (let j = 0; j < 5; j++)
        column(x + Math.round(wide * 0.68) + j, top - wide * 0.25 - 8, color);
    for (let row = 0; row < 3; row++)
      for (let k = 6; k < wide - 8; k += 9) {
        if (hash(i * 7 + k, row, seed + 5) < 0.62) continue;
        const wy = Math.round(top + 8 + row * 15);
        p.rect(x + k, wy, 3, 4, mixRgb(color, [255, 204, 112], 0.72), SHINE);
      }
    x += wide;
  }
  return p;
}

export const ROOF_H = 26;
export const TILE_W = 96;

/** The slope of a roof below the edge the runner uses. Repeats every TILE_W texels. */
export function paintRoof(theme: Theme, two: boolean): Pixels {
  const p = new Pixels(TILE_W, ROOF_H + 4);
  const r: Ramp = R[two ? theme.roofTwo : theme.roof];
  const snow = theme.roof === 'ice';
  for (let x = 0; x < TILE_W; x++) {
    // Ridge
    p.set(x, 0, step(r, 5), SHINE - 1);
    p.set(x, 1, step(r, x % 8 === 7 ? 1 : 4));
    p.set(x, 2, step(r, x % 8 === 7 ? 0 : 3));
    p.set(x, 3, step(r, 0));
    for (let y = 4; y < ROOF_H; y++) {
      const row = Math.floor((y - 4) / 5);
      const inRow = (y - 4) % 5;
      const shift = row % 2 ? 4 : 0;
      const col = Math.floor((x + shift) / 8);
      const inCol = (x + shift) % 8;
      const own = hash(col % 12, row, two ? 7 : 3);
      let tone = 2.6 + (own - 0.5) * 1.7 - row * 0.22;
      if (inRow === 4 || (inRow === 3 && (inCol === 0 || inCol === 7))) tone -= 1.6;
      if (inRow === 0) tone += 0.7;
      if (inCol === 7) tone -= 0.8;
      let c = step(r, tone);
      if (snow) c = step(R.ice, 3.6 - row * 0.35 + (noise(x / 5, y / 3, 4) - 0.5) * 1.6);
      p.set(x, y, c);
    }
    // Gutter
    p.set(x, ROOF_H, step(R[theme.beams], 1));
    p.set(x, ROOF_H + 1, step(R[theme.beams], 3));
    p.set(x, ROOF_H + 2, step(R[theme.beams], 1));
    p.set(x, ROOF_H + 3, INK);
  }
  if (snow)
    for (let x = 0; x < TILE_W; x++)
      for (let y = 0; y < hash(x >> 1, 6) * 5 - 1; y++) p.set(x, ROOF_H + 1 + y, step(R.ice, 4));
  return p;
}

export const WALL_H = 170;

export function paintWall(theme: Theme, kind: number): Pixels {
  const p = new Pixels(TILE_W, WALL_H);
  const wall = R[theme.wall];
  const beam = R[theme.beams];
  p.fill((x, y) => {
    let tone = 2.7 + (noise(x / 7, y / 7, kind + 2) - 0.5) * 1.4 - y / 75;
    if (y < 7) tone -= 1.5 - y * 0.2;
    if (theme.wall === 'timber')
      tone += y % 7 === 0 ? -1.3 : hash(Math.floor(y / 7), x >> 4, 3) * 0.7 - 0.3;
    if (theme.wall === 'stone' || theme.wall === 'plum') {
      const row = Math.floor(y / 7);
      if (y % 7 === 0 || (x + (row % 2) * 6) % 12 === 0) tone -= 0.9;
      else tone += (hash(Math.floor((x + (row % 2) * 6) / 12) % 8, row, 5) - 0.5) * 0.9;
    }
    return step(wall, tone);
  });
  const post = (x: number) => {
    for (let y = 0; y < WALL_H; y++)
      for (let i = 0; i < 4; i++)
        p.set((x + i) % TILE_W, y, step(beam, (i === 0 ? 3 : i === 3 ? 1 : 2) - y / 90));
  };
  if (theme.wall !== 'stone') {
    post(0);
    post(48);
    for (const y of [40, 84, 128])
      for (let x = 0; x < TILE_W; x++)
        for (let i = 0; i < 4; i++)
          p.set(x, y + i, step(beam, (i === 0 ? 3 : i === 3 ? 1 : 2) - y / 90));
    if (kind % 2 === 0)
      for (let i = 0; i < 40; i++) p.rect(6 + i, 44 + Math.round(i * 0.95), 3, 2, step(beam, 1.8));
  }
  for (let floor = 0; floor < 3; floor++) {
    for (const x of [14, 62]) {
      const y = 12 + floor * 44;
      const lit = hash(x, floor, kind + 11) > 0.42 + floor * 0.12;
      if (floor === 1 && kind % 2 === 0 && x === 14) continue;
      p.rect(x - 2, y - 2, 21, 25, step(beam, 1));
      p.rect(x, y, 17, 20, lit ? hex('f3b558') : step(R.sky, 0.6), lit ? SHINE : 230);
      if (lit) {
        p.ellipse(x + 8, y + 9, 7, 8, hex('ffdf94'));
        for (let j = 0; j < 20; j++)
          for (let i = 0; i < 17; i++)
            if (p.alpha(x + i, y + j) !== SHINE) p.set(x + i, y + j, p.at(x + i, y + j), SHINE);
      }
      p.rect(x + 8, y, 1, 20, step(beam, 1));
      p.rect(x, y + 9, 17, 1, step(beam, 1));
      p.rect(x - 3, y + 21, 23, 2, step(beam, 3));
      if (hash(x, floor, kind + 3) > 0.5)
        for (let i = 0; i < 9; i++)
          p.rect(x + i * 2, y + 17 + (i % 2), 2, 3, step(i % 3 === 0 ? R.berry : R.grass, 3));
    }
  }
  return p;
}

/** Obstacle on a roof, 2 texels wider than its box on both sides. */
export function paintBlock(district: number, w: number, h: number): Pixels {
  const p = new Pixels(w + 6, h + 4);
  const x = 3;
  const kind = district % 6;
  const body = (r: Ramp, brick: boolean) => {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const row = Math.floor(j / 4);
        let tone = 3.4 - (i / w) * 2;
        if (brick && (j % 4 === 3 || (i + (row % 2) * 3) % 6 === 5)) tone -= 1.4;
        p.set(x + i, 3 + j, step(r, tone));
      }
  };
  if (kind === 1) {
    for (let y = 0; y < h; y += 13) {
      const tall = Math.min(13, h - y);
      p.rect(x, 3 + y, w, tall, step(R.timber, 3));
      p.rect(x, 3 + y, w, 2, step(R.timber, 5));
      p.rect(x, 3 + y + tall - 2, w, 2, step(R.timber, 1));
      p.line(x + 1, 4 + y, x + w - 2, y + tall, step(R.timber, 1));
      p.rect(x + w - 1, 3 + y, 1, tall, step(R.timber, 1));
    }
  } else if (kind === 5) {
    body(R.brass, false);
    for (let j = 4; j < h; j += 7) p.rect(x, 3 + j, w, 1, step(R.brass, 1));
    p.rect(x - 1, 2, w + 2, 3, step(R.brass, 5));
  } else {
    body(kind === 3 ? R.stone : kind === 2 ? R.dirt : R.rust, true);
    p.rect(x - 1, 2, w + 2, 3, step(kind === 3 ? R.stone : R.cobble, 4));
    p.rect(x - 1, 5, w + 2, 1, step(R.cobble, 1));
    if (kind === 4) {
      p.rect(x - 2, 1, w + 4, 3, step(R.ice, 5));
      p.rect(x - 1, 4, 3, 2, step(R.ice, 4));
      p.rect(x + w - 3, 4, 3, 3, step(R.ice, 4));
    }
  }
  return p.outline(INK);
}

/** Hangs low, so the runner has to slide. The picture ends where the box ends. */
export function paintOver(district: number, w: number, h: number, look: number): Pixels {
  const kind = district % 6;
  const p = new Pixels(w + 16, h + 14);
  const x = 8;
  const cloth = [R.berry, R.cream, R.honey, R.sky, R.birch][Math.floor(look * 5)]!;
  const poles = () => {
    for (const px of [1, w + 12]) {
      p.rect(px, 0, 3, h + 13, step(R.timber, 2));
      p.rect(px, 0, 1, h + 13, step(R.timber, 4));
    }
    for (let i = 3; i < w + 13; i++)
      p.set(i, 3 + Math.round(Math.sin((i / (w + 15)) * Math.PI) * 2), step(R.cream, 3));
  };
  if (kind === 1) {
    // Cargo on a crane hook
    p.rect(x + w / 2 - 1, 0, 2, Math.max(4, h - 18), step(R.iron, 3));
    const top = Math.max(4, h - 20);
    p.line(x + w / 2, top - 4, x - 1, top + 3, step(R.cream, 2));
    p.line(x + w / 2, top - 4, x + w, top + 3, step(R.cream, 2));
    for (let j = top + 3; j < h; j++)
      for (let i = -1; i <= w; i++) {
        const seam = (j - top) % 8 === 0 || i === -1 || i === w;
        p.set(x + i, j, step(R.timber, seam ? 1 : 3.4 - (i / w) * 1.4));
      }
  } else if (kind === 3) {
    // Bell below a beam
    poles();
    p.rect(3, 1, w + 10, 4, step(R.timber, 2));
    const top = Math.max(6, h - 26);
    p.rect(x + w / 2 - 1, 5, 2, top - 4, step(R.iron, 3));
    for (let j = top; j < h; j++) {
      const t = (j - top) / Math.max(1, h - top);
      const half = w * (0.26 + t * 0.3 + (t > 0.85 ? 0.08 : 0));
      for (let i = -half; i <= half; i++)
        p.set(
          x + w / 2 + i,
          j,
          step(
            R.brass,
            3.8 - ((i + half) / (2 * half)) * 2.6 + (Math.abs(i + half * 0.5) < 1 ? 1.4 : 0),
          ),
        );
    }
  } else if (kind === 4) {
    // Icicles below a beam
    poles();
    p.rect(3, 1, w + 10, 5, step(R.timber, 2));
    p.rect(2, 0, w + 12, 3, step(R.ice, 5));
    for (let i = 0; i < w; i++) {
      const long = h - 5 - (i % 5 < 3 ? Math.abs((i % 5) - 1) * 6 : 14 + (i % 3) * 6);
      for (let j = 0; j < long; j++)
        p.set(
          x + i,
          6 + j,
          step(R.ice, i % 5 === 0 ? 5 : i % 5 === 1 ? 4 : 2),
          j > long - 3 ? 230 : 230,
        );
    }
  } else {
    poles();
    const many = kind === 5 ? 1 : 2;
    const each = Math.floor((w + 2) / many);
    for (let k = 0; k < many; k++) {
      const r =
        kind === 5 ? R.plum : k === 0 ? cloth : [R.cream, R.sky][Math.floor(look * 10) % 2]!;
      const tall = k === 0 ? h : h - 7;
      for (let j = 5; j < tall; j++)
        for (let i = 0; i < each; i++) {
          const fold = Math.sin(i * 1.1 + j * 0.06 + look * 9);
          let c = step(r, 3 + fold * 0.9 - (j > tall - 3 ? 1.2 : 0));
          if (kind === 5 && j % 9 === 4 && i % 6 === 3) c = step(R.honey, 5);
          p.set(x - 1 + k * each + i, j, c);
        }
      p.rect(x + k * each, 3, 2, 3, step(R.timber, 5));
      p.rect(x - 3 + (k + 1) * each, 3, 2, 3, step(R.timber, 5));
    }
  }
  return p.outline(INK);
}

export function paintBarrel(turn: number): Pixels {
  const p = new Pixels(17, 17);
  p.ellipse(8, 8, 6.6, 6.6, (nx, ny) => step(R.timber, 3.2 - nx - ny));
  p.ellipse(8, 8, 4.4, 4.4, (nx, ny) => step(R.timber, 2.4 - nx - ny));
  const a = (turn / 4) * (Math.PI / 2);
  for (const s of [-1, 1])
    p.line(
      8 - Math.cos(a) * 4,
      8 - s * Math.sin(a) * 4,
      8 + Math.cos(a) * 4,
      8 + s * Math.sin(a) * 4,
      step(R.timber, 1),
    );
  for (let i = 0; i < 40; i++)
    p.set(8 + Math.cos(i / 6.3) * 6, 8 + Math.sin(i / 6.3) * 6, step(R.iron, i % 20 < 10 ? 3 : 2));
  // A light edge keeps it readable in front of dark roofs.
  return p.outline(step(R.cream, 2));
}

export function paintCrow(up: boolean): Pixels {
  const p = new Pixels(22, 19);
  const f = R.iron;
  p.ellipse(11, 10, 6, 3.4, (nx, ny) => step(f, 1.8 - ny));
  p.ellipse(5, 8, 3, 2.8, step(f, 2.4));
  p.rect(0, 8, 3, 2, step(R.honey, 3));
  p.rect(4, 7, 2, 2, [255, 236, 160], SHINE);
  p.rect(16, 9, 5, 2, step(f, 1));
  for (let i = 0; i < 8; i++)
    p.rect(8 + i * 0.6, up ? 8 - i : 10 + i, 7 - i * 0.6, 1, step(f, 3 - i * 0.2));
  // A light edge keeps it readable in front of dark roofs.
  return p.outline(step(R.cream, 2));
}

export function paintIcicle(): Pixels {
  const p = new Pixels(12, 18);
  for (let j = 0; j < 14; j++) {
    const half = 0.6 + j * 0.28;
    for (let i = -half; i <= half; i++) p.set(5.5 + i, 2 + j, step(R.ice, i < 0 ? 5 : 2));
  }
  p.rect(1, 15, 10, 2, step(R.ice, 4));
  return p.outline(INK);
}

export function paintLantern(frame: number): Pixels {
  const p = new Pixels(9, 12);
  p.rect(3, 1, 3, 1, step(R.iron, 3));
  p.rect(2, 2, 5, 1, step(R.brass, 2));
  p.rect(2, 3, 5, 6, step(R.honey, 4), SHINE);
  p.rect(3, 4, 3, 4, frame ? [255, 250, 216] : [255, 236, 160], SHINE);
  p.rect(2, 9, 5, 1, step(R.brass, 2));
  return p.outline(INK);
}

const CAT_RAMPS: readonly (readonly [Ramp, Ramp])[] = [
  [R.rust, R.cream],
  [R.fur, R.cream],
  [R.cream, R.rust],
  [R.iron, R.fur],
  [R.dirt, R.bark],
  [R.plum, R.cream],
  [R.stone, R.cream],
  [R.honey, R.rust],
  [R.bark, R.cream],
  [R.cream, R.fur],
  [R.fur, R.rust],
  [R.sky, R.cream],
  [R.cream, R.cream],
  [R.ice, R.sky],
  [R.timber, R.bark],
  [R.iron, R.honey],
  [R.brass, R.cream],
  [R.iron, R.iron],
];

export function paintCat(cat: number, known = true): Pixels {
  const p = new Pixels(20, 17);
  const [main, second] = CAT_RAMPS[cat % CAT_RAMPS.length]!;
  p.line(15, 13, 18, 6, step(main, 2), 2);
  p.ellipse(11, 11, 5.4, 4.6, (nx, ny, x, y) =>
    step((x * 3 + y) % 7 < 2 ? second : main, 3.2 - nx * 0.8 - ny * 0.8),
  );
  p.ellipse(7, 7, 4.4, 3.8, (nx, ny) => step(main, 3.6 - nx * 0.5 - ny * 0.6));
  p.rect(3, 2, 2, 3, step(main, 3));
  p.rect(9, 2, 2, 3, step(main, 2));
  p.rect(5, 8, 4, 2, step(second, 5));
  p.rect(4, 6, 2, 2, [250, 230, 120], SHINE);
  p.rect(8, 6, 2, 2, [250, 230, 120], SHINE);
  p.rect(6, 14, 2, 2, step(second, 4));
  p.rect(9, 14, 3, 2, step(main, 3));
  p.outline(INK);
  if (!known)
    for (let i = 0; i < p.data.length; i += 4)
      if (p.data[i + 3]) [p.data[i], p.data[i + 1], p.data[i + 2]] = [44, 28, 32];
  return p;
}

export function paintGlow(radius: number, color: RGB, power: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = radius * 2;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(radius * 2, radius * 2);
  for (let y = 0; y < radius * 2; y++)
    for (let x = 0; x < radius * 2; x++) {
      const d = Math.hypot(x + 0.5 - radius, y + 0.5 - radius) / radius;
      const v = Math.floor((1 - d) ** 2 * 6 * power + BAYER[(y & 3) * 4 + (x & 3)]!) / 6;
      if (d >= 1 || v <= 0) continue;
      image.data.set(
        [color[0], color[1], color[2], Math.min(255, v * 200)],
        (y * radius * 2 + x) * 4,
      );
    }
  context.putImageData(image, 0, 0);
  return canvas;
}

// ---- Runner -------------------------------------------------------------------------------------

export const RUNNER_W = 30;
export const RUNNER_H = 43;
/** Texel of the feet inside of the picture. */
export const FOOT = { x: 14, y: 40 };

export type Pose = 'run' | 'jump' | 'fall' | 'slide' | 'glide' | 'hurt' | 'stand';
export const RUN_FRAMES = 8;

/** Side view, looks to the right. */
export function paintRunner(look: Outfit, pose: Pose, frame = 0): Pixels {
  const p = new Pixels(RUNNER_W, RUNNER_H);
  const coat = R[look.coat];
  const legs = R[look.legs];
  const [dark, mid, light] = SKIN[look.skin]!;
  const hair = HAIR[look.hair]!;
  const turn = (frame / RUN_FRAMES) * Math.PI * 2;
  const limb = (
    x: number,
    y: number,
    a: number,
    b: number,
    long: number,
    r: Ramp,
    tone: number,
    end: RGB,
  ) => {
    const kx = x + Math.sin(a) * long;
    const ky = y + Math.cos(a) * long;
    const fx = kx + Math.sin(b) * long;
    const fy = ky + Math.cos(b) * long;
    p.line(x - 1, y, kx - 1, ky, step(r, tone), 3);
    p.line(kx - 1, ky, fx - 1, fy, step(r, tone - 0.6), 3);
    p.rect(Math.round(fx) - 1, Math.round(fy), 4, 2, end);
  };
  const boot = step(R.bark, 2);
  const hand = mid;

  if (pose === 'slide') {
    const y = FOOT.y;
    p.line(12, y - 4, 22, y - 2, step(legs, 2), 3);
    p.line(12, y - 3, 25, y - 3, step(legs, 3), 3);
    p.rect(25, y - 5, 3, 4, boot);
    for (let i = 0; i < 9; i++)
      p.rect(6 + i, y - 7 + Math.floor(i / 3), 2, 6 - Math.floor(i / 4), step(coat, 3.4 - i / 5));
    p.line(8, y - 1, 3, y, step(coat, 2), 2);
    head(8, y - 8);
    return p.outline(INK);
  }

  const lean = pose === 'run' ? 1 : pose === 'jump' ? 2 : 0;
  const bob = pose === 'run' ? Math.round(Math.abs(Math.sin(turn)) * 1.4) : 0;
  const hip = { x: 14, y: FOOT.y - 10 - bob + (pose === 'jump' ? -1 : 0) };
  const angles: readonly [number, number, number, number] =
    pose === 'run'
      ? [
          Math.sin(turn) * 0.95 + 0.15,
          Math.sin(turn) * 0.95 - 0.35 - Math.max(0, Math.cos(turn)) * 1.25,
          Math.sin(turn + Math.PI) * 0.95 + 0.15,
          Math.sin(turn + Math.PI) * 0.95 - 0.35 - Math.max(0, Math.cos(turn + Math.PI)) * 1.25,
        ]
      : pose === 'jump'
        ? [1.35, -0.2, -0.75, -1.3]
        : pose === 'hurt'
          ? [1.2, 1.5, 0.6, 1.1]
          : pose === 'stand'
            ? [0.08, 0, -0.12, 0]
            : [0.75, -0.1, -0.35, -0.8];
  // Far arm and leg first, a bit darker.
  const swing =
    pose === 'run'
      ? Math.sin(turn) * 1.1
      : pose === 'fall' || pose === 'hurt'
        ? 2.5
        : pose === 'glide'
          ? 2.9
          : pose === 'jump'
            ? 1.9
            : 0.1;
  limb(hip.x + lean + 1, hip.y - 8, swing, swing + 0.7, 3, coat, 1.2, dark);
  limb(hip.x + 1, hip.y, angles[2], angles[3], 5, legs, 1.6, step(R.bark, 1));
  limb(hip.x, hip.y, angles[0], angles[1], 5, legs, 3, boot);
  // Body
  for (let j = 0; j < 11; j++) {
    const shift = Math.round(((10 - j) / 10) * lean);
    const half = j < 2 ? 3 : 4;
    for (let i = -half; i < half; i++)
      p.set(hip.x + shift + i, hip.y - 9 + j, step(coat, 3.6 - (i + half) / 3.2 - (j > 9 ? 1 : 0)));
  }
  p.rect(hip.x - 4, hip.y - 1, 8, 1, step(R.bark, 1));
  p.set(hip.x + 2, hip.y - 1, step(R.brass, 5));
  if (look.long) {
    const wave =
      pose === 'run'
        ? Math.round(Math.sin(turn * 2))
        : pose === 'fall' || pose === 'glide'
          ? -3
          : 0;
    for (let j = 0; j < 6; j++)
      p.rect(
        hip.x - 4 - Math.round(j * 0.9),
        hip.y + j + Math.round((wave * j) / 5),
        6 - (j >> 1),
        1,
        step(coat, 2.6 - j * 0.2),
      );
  }
  const near =
    pose === 'run'
      ? -swing
      : pose === 'glide'
        ? 2.7
        : pose === 'fall' || pose === 'hurt'
          ? -2.4
          : pose === 'jump'
            ? -1.2
            : -0.1;
  limb(hip.x + lean - 1, hip.y - 8, near, near + 0.8, 3, coat, 3.6, hand);
  head(hip.x + lean, hip.y - 17);
  return p.outline(INK);

  function head(cx: number, cy: number) {
    for (let y = -6; y < 7; y++) {
      const half = [3, 5, 6, 6, 7, 7, 7, 7, 7, 6, 6, 5, 4][y + 6]!;
      for (let x = -half; x < half; x++)
        p.set(cx + x, cy + y, x > half - 3 ? light : x < -1 ? dark : mid);
    }
    p.set(cx + 7, cy + 2, mid);
    p.rect(cx + 3, cy, 2, 3, INK);
    p.set(cx + 3, cy, [250, 246, 236]);
    p.rect(cx + 1, cy + 3, 2, 1, [232, 122, 112]);
    if (pose === 'hurt') p.rect(cx + 4, cy + 4, 2, 2, INK);
    else p.rect(cx + 4, cy + 4, 2, 1, dark);
    for (let y = -8; y < 4; y++)
      for (let x = -8; x < 7; x++) {
        const d = ((x + 0.5) / 7.7) ** 2 + ((y + 1) / 7.2) ** 2;
        if (d > 1) continue;
        if (x > -2 && y > -3 - (x > 3 ? 1 : 0)) continue;
        p.set(
          cx + x,
          cy + y,
          step(hair, 2.6 - x * 0.12 - (y > 0 ? 1 : 0) + (Math.abs(x + y + 6) < 1 ? 1.4 : 0)),
        );
      }
    hat(cx, cy);
  }

  function hat(cx: number, cy: number) {
    const r = R[look.hatColor];
    const dome = (h: number, half: number, ramp: Ramp) => {
      for (let y = 0; y < h; y++) {
        const w = Math.round(half * Math.sqrt(1 - ((h - y) / (h + 0.6)) ** 2));
        for (let x = -w; x < w; x++)
          p.set(cx + x, cy - 3 - h + y, step(ramp, 3 - x / 4 + (y < 2 ? 0.8 : 0)));
      }
    };
    switch (look.hat) {
      case 'cap':
        dome(6, 7, r);
        p.rect(cx - 7, cy - 4, 15, 1, step(r, 1));
        p.rect(cx + 4, cy - 3, 7, 1, step(r, 2));
        break;
      case 'beanie':
        dome(6, 7, r);
        for (let x = -7; x < 7; x++) p.rect(cx + x, cy - 5, 1, 3, step(r, x & 1 ? 4 : 2));
        p.rect(cx - 3, cy - 12, 4, 3, step(R.cream, 4));
        break;
      case 'straw':
        dome(6, 6, R.reed);
        p.rect(cx - 6, cy - 5, 12, 2, step(r, 3));
        p.rect(cx - 10, cy - 3, 20, 1, step(R.reed, 4));
        p.rect(cx - 9, cy - 2, 18, 1, step(R.reed, 2));
        break;
      case 'hood':
        for (let y = -8; y < 8; y++)
          for (let x = -9; x < 6; x++) {
            const d = ((x + 1) / 7.6) ** 2 + ((y + 0.5) / 7.8) ** 2;
            if (d > 1 || (x > -1 && y > -4)) continue;
            p.set(cx + x, cy + y, step(r, 3.4 - x * 0.1 - (x > -3 ? 1.2 : 0)));
          }
        break;
      case 'feather':
        dome(5, 6, r);
        p.rect(cx - 8, cy - 4, 17, 2, step(r, 1));
        p.line(cx - 4, cy - 6, cx - 9, cy - 11, step(R.cream, 5), 2);
        break;
      case 'top':
        p.rect(cx - 5, cy - 11, 10, 8, step(r, 2));
        p.rect(cx - 5, cy - 11, 3, 8, step(r, 4));
        p.rect(cx - 5, cy - 5, 10, 1, step(R.berry, 3));
        p.rect(cx - 8, cy - 4, 16, 2, step(r, 3));
        break;
      case 'goggles':
        dome(6, 7, R.bark);
        p.rect(cx - 7, cy - 4, 14, 1, step(R.bark, 0));
        p.rect(cx + 1, cy - 6, 6, 4, step(R.brass, 4));
        p.rect(cx + 2, cy - 5, 4, 2, step(R.ice, 4));
        break;
      case 'ears':
        for (const s of [-4, 3])
          for (let i = 0; i < 5; i++)
            p.rect(cx + s - (i >> 1), cy - 11 + i, 1 + i, 1, step(r, i > 2 ? 3 : 4));
        p.rect(cx - 6, cy - 6, 12, 2, step(r, 2));
        break;
      case 'star':
        dome(6, 7, R.sky);
        p.rect(cx - 7, cy - 4, 14, 1, step(R.honey, 4));
        p.rect(cx - 1, cy - 14, 2, 6, step(R.honey, 5), SHINE);
        p.rect(cx - 3, cy - 12, 6, 2, step(R.honey, 5), SHINE);
        break;
    }
  }
}

export function paintUmbrella(): Pixels {
  const p = new Pixels(28, 16);
  for (let x = -12; x < 12; x++) {
    const y = Math.round((x / 12) ** 2 * 7);
    for (let j = y; j < 9 + (Math.abs(x) % 8 === 0 ? 1 : 0); j++)
      p.set(
        14 + x,
        1 + j,
        step(
          x % 8 === 0 ? R.berry : R.berry,
          3.6 - (x + 12) / 9 - (Math.abs(x) % 8 === 0 ? 1.2 : 0),
        ),
      );
  }
  p.rect(14, 9, 1, 7, step(R.timber, 4));
  return p.outline(INK);
}
