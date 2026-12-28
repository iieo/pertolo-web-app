import { INK, R } from './palette';
import { clamp, hash, lerp, noise, Pixels, SHINE, step, strip, type RGB } from './pixels';

const FIRE: readonly RGB[] = [
  [150, 40, 46],
  [214, 74, 40],
  [246, 134, 44],
  [255, 192, 74],
  [255, 236, 156],
  [255, 252, 226],
];

/** Six frames of a flame. */
export function paintFire(size = 1): Pixels {
  const w = Math.round(26 * size);
  const h = Math.round(38 * size);
  const frames = Array.from({ length: 6 }, (_, f) => {
    const p = new Pixels(w, h);
    p.fill((x, y) => {
      const up = 1 - (y + 1) / h;
      const side = (x + 0.5 - w / 2) / (w / 2);
      // Rising noise. Two offset copies are blended, so the last frame leads into the first
      const roll = (k: number) => noise(x / 4 + 9 * k, y / 6.5 + (f + 6 * k) * 1.5, 3);
      const n = lerp(roll(1), roll(0), f / 6);
      const bend = Math.sin(up * 6 - (f / 6) * Math.PI * 2) * 0.2 * up;
      const body = Math.sin(Math.min(1, up * 1.25 + 0.3) * Math.PI) ** 0.7 * 0.72 + 0.05;
      const heat = body * (0.55 + n * 0.9) - Math.abs(side - bend) - up * 0.16;
      if (heat <= 0) return null;
      return FIRE[clamp(Math.floor(heat * 9.5 - up * 1.6 + 0.6), 0, 5)]!;
    }, SHINE);
    return p;
  });
  return strip(frames);
}

/** Lantern on a post. The glass shines when lamps are on. */
export function paintLantern(): Pixels {
  const p = new Pixels(22, 48);
  p.rect(5, 6, 3, 40, step(R.timber, 2));
  p.rect(5, 6, 1, 40, step(R.timber, 3.3));
  p.rect(7, 6, 1, 40, step(R.timber, 1));
  p.rect(3, 43, 7, 3, step(R.stone, 2));
  p.rect(3, 7, 15, 3, step(R.timber, 2.6));
  p.rect(3, 7, 15, 1, step(R.timber, 4));
  p.line(8, 14, 12, 10, step(R.timber, 1.4), 1);
  p.rect(14, 10, 1, 3, step(R.iron, 2));
  p.rect(11, 13, 7, 2, step(R.iron, 2.4));
  p.rect(12, 12, 5, 1, step(R.iron, 3));
  p.rect(11, 15, 7, 8, step(R.iron, 1.2));
  p.rect(12, 15, 5, 7, [255, 206, 104], SHINE);
  p.rect(13, 16, 3, 5, [255, 244, 190], SHINE);
  p.rect(11, 22, 7, 2, step(R.iron, 2));
  return p.outline(INK);
}

export function paintGrave(seed: number): Pixels {
  const p = new Pixels(24, 28);
  const cross = Math.abs(seed) % 3 === 0;
  const tone = (x: number, y: number) => {
    let i = 2.9 - (x - 12) * 0.13 - (hash(x >> 1, y >> 1, seed) > 0.8 ? 0.9 : 0);
    if (y > 20 && hash(x, y >> 1, seed + 1) > 0.5) return step(R.grass, 2 + hash(x, y, seed));
    if (y < 6) i += 0.7;
    return step(R.stone, i);
  };
  if (cross) {
    for (let y = 2; y < 25; y++) for (let x = 9; x < 15; x++) p.set(x, y, tone(x, y));
    for (let y = 7; y < 13; y++) for (let x = 3; x < 21; x++) p.set(x, y, tone(x, y));
  } else {
    for (let y = 3; y < 25; y++) {
      const half = y < 10 ? Math.sqrt(1 - ((10 - y) / 7.5) ** 2) * 8 : 8;
      for (let x = Math.round(12 - half); x < 12 + half; x++) p.set(x, y, tone(x, y));
    }
    p.rect(8, 11, 8, 1, step(R.stone, 0.8));
    p.rect(9, 14, 6, 1, step(R.stone, 0.8));
  }
  p.rect(5, 23, 3, 2, [238, 120, 130]);
  p.set(5, 23, [255, 230, 210]);
  p.rect(16, 24, 2, 1, [250, 214, 120]);
  return p.outline(INK);
}

export function paintFence(): Pixels {
  const p = new Pixels(34, 20);
  for (const y of [6, 12]) {
    p.rect(0, y, 34, 3, step(R.timber, 2.2));
    p.rect(0, y, 34, 1, step(R.timber, 3.6));
  }
  for (const x of [5, 22]) {
    p.rect(x, 2, 5, 17, step(R.timber, 2.6));
    p.rect(x, 2, 1, 17, step(R.timber, 4));
    p.rect(x + 4, 2, 1, 17, step(R.timber, 1));
    p.rect(x + 1, 1, 3, 1, step(R.timber, 4));
  }
  return p.outline(INK);
}

export function paintBarrel(): Pixels {
  const p = new Pixels(18, 22);
  for (let y = 2; y < 20; y++) {
    const half = 6 + Math.sin(((y - 2) / 17) * Math.PI) * 1.6;
    for (let x = Math.round(9 - half); x < 9 + half; x++) {
      const hoop = y === 6 || y === 15;
      p.set(
        x,
        y,
        step(hoop ? R.iron : R.timber, 3 - (x - 5) * 0.22 - (x % 3 === 0 && !hoop ? 0.8 : 0)),
      );
    }
  }
  p.ellipse(9, 3, 6, 2, step(R.timber, 1));
  return p.outline(INK);
}

export function paintSignpost(): Pixels {
  const p = new Pixels(26, 32);
  p.rect(11, 3, 4, 27, step(R.timber, 2));
  p.rect(11, 3, 1, 27, step(R.timber, 3.4));
  p.rect(2, 6, 20, 7, step(R.timber, 3));
  p.rect(2, 6, 20, 1, step(R.timber, 4.4));
  p.rect(22, 7, 1, 5, step(R.timber, 3));
  p.rect(23, 8, 1, 3, step(R.timber, 3));
  p.rect(5, 9, 11, 1, step(R.timber, 0.6));
  p.rect(5, 11, 7, 1, step(R.timber, 0.6));
  return p.outline(INK);
}

/** Letters that rise from sleepers. */
export function paintSleep(): Pixels {
  const p = new Pixels(16, 16);
  const z = (x: number, y: number, n: number, c: RGB) => {
    p.rect(x, y, n, 1, c, SHINE);
    p.rect(x, y + n - 1, n, 1, c, SHINE);
    for (let i = 0; i < n; i++) p.set(x + n - 1 - i, y + i, c, SHINE);
  };
  z(8, 1, 6, [236, 240, 255]);
  z(2, 9, 5, [188, 200, 240]);
  return p.outline(INK);
}
