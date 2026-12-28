import { INK, R } from '@/components/pixel/art/palette';
import { hash, Pixels, SHINE, type RGB } from '@/components/pixel/art/pixels';

import type { Light } from './engine';

/** Texels per field. The light runs through the middle, between texel 11 and 12. */
export const T = 24;

/** Colour of the light by number, made for adding: white light is warm. */
export const BEAMS: Record<Light, RGB> = {
  0: [255, 226, 158],
  1: [255, 92, 84],
  2: [92, 232, 124],
  3: [92, 160, 255],
};

/** Paint that glows by itself: pennants, glass and signs. */
const SIGNS: Record<Light, RGB> = {
  0: [255, 246, 214],
  1: [255, 98, 90],
  2: [104, 236, 134],
  3: [112, 176, 255],
};

/** Every colour has its own shape as well: diamond, triangle, disc, square. */
const SHAPES: Record<Light, readonly string[]> = {
  0: ['...#...', '..###..', '.#####.', '..###..', '...#...'],
  1: ['...#...', '..###..', '..###..', '.#####.', '#######'],
  2: ['..###..', '.#####.', '.#####.', '.#####.', '..###..'],
  3: ['.#####.', '.#####.', '.#####.', '.#####.', '.#####.'],
};

function sign(p: Pixels, x: number, y: number, light: Light) {
  SHAPES[light].forEach((row, j) =>
    [...row].forEach((dot, i) => dot === '#' && p.set(x + i, y + j, SIGNS[light], SHINE)),
  );
}

const cell = (paint: (p: Pixels) => void, outline = true) => {
  const p = new Pixels(T, T);
  paint(p);
  return outline ? p.outline(INK) : p;
};

/** Round float with a brass ring: this piece can be turned. */
function float(p: Pixels) {
  p.ellipse(11.5, 11.5, 10, 10, (nx, ny) => {
    const r = Math.hypot(nx, ny);
    if (r > 0.8) return R.brass[nx + ny < -0.4 ? 4 : nx + ny > 0.7 ? 2 : 3];
    if (r > 0.72) return R.timber[0];
    return R.timber[nx + ny < 0 ? 2 : 1];
  });
}

/** Grey rock: this piece stays as it is. */
function pedestal(p: Pixels, seed: number) {
  p.ellipse(11.5, 11.5, 10, 10, (nx, ny, x, y) => {
    const rough = hash(x >> 1, y >> 1, seed);
    if (Math.hypot(nx, ny) > 0.78 + rough * 0.25) return null;
    return R.stone[nx + ny < -0.6 ? 3 : nx + ny + rough * 0.5 > 0.8 ? 1 : 2];
  });
}

/** A half mirror is a dashed pane, a full mirror one solid bar. */
const isGap = (i: number) => Math.abs(i) === 3 || Math.abs(i) === 4;

function bar(p: Pixels, lean: 0 | 1, half: boolean) {
  for (let i = -7; i <= 7; i++) {
    const x = 11.5 + i;
    const y = 11.5 + (lean === 1 ? -i : i);
    const [fx, fy] = [Math.floor(x), Math.floor(y)];
    if (half && isGap(i)) continue;
    p.rect(fx - 1, fy - 1, 4, 4, INK);
  }
  for (let i = -7; i <= 7; i++) {
    const fx = Math.floor(11.5 + i);
    const fy = Math.floor(11.5 + (lean === 1 ? -i : i));
    if (half && isGap(i)) continue;
    p.rect(fx, fy, 2, 2, half ? R.water[3] : R.ice[4]);
    p.set(fx, fy, half ? R.water[5] : R.ice[5], SHINE);
  }
}

export function paintMirror(lean: 0 | 1, half: boolean, base: 'float' | 'rock' | 'raft'): Pixels {
  return cell((p) => {
    if (base === 'float') float(p);
    else if (base === 'rock') pedestal(p, lean + 3);
    else planks(p);
    bar(p, lean, half);
  });
}

function planks(p: Pixels) {
  for (let y = 2; y < 22; y++) {
    const tone = (y - 2) % 5 === 4 ? 1 : (y - 2) % 5 === 0 ? 4 : 3;
    p.rect(2, y, 20, 1, R.timber[tone as 1]);
  }
  p.rect(4, 2, 2, 20, R.timber[1]);
  p.rect(18, 2, 2, 20, R.timber[1]);
}

export function paintGlass(light: Light, raft: boolean): Pixels {
  return cell((p) => {
    if (raft) planks(p);
    const tint = SIGNS[light];
    p.rect(4, 4, 16, 16, INK);
    p.rect(5, 5, 14, 14, R.iron[4]);
    p.rect(6, 6, 12, 12, R.iron[1]);
    p.rect(7, 7, 10, 10, [tint[0] * 0.4, tint[1] * 0.4, tint[2] * 0.4], SHINE);
    sign(p, 9, 10, light);
  });
}

export function paintRock(seed: number): Pixels {
  return cell((p) => {
    const w = 8.5 + hash(seed, 1) * 2;
    const h = 8 + hash(seed, 2) * 2;
    p.ellipse(11.5, 12.5, w, h, (nx, ny, x, y) => {
      const rough = hash(x >> 1, y >> 1, seed);
      if (Math.hypot(nx, ny) > 0.75 + rough * 0.3) return null;
      const light = -nx * 0.8 - ny * 1.4 + (rough - 0.5) * 0.9;
      if (light > 0.9 && hash(x, y, seed + 9) > 0.5) return R.oak[3];
      return R.stone[light > 0.8 ? 4 : light > 0.2 ? 3 : light > -0.6 ? 2 : 1];
    });
  });
}

/** Side view, with full sails as soon as it has light. */
export function paintShip(wants: Light, lit: boolean): Pixels {
  return cell((p) => {
    p.rect(11, 1, 1, 16, R.timber[1]);
    if (lit) {
      for (let y = 0; y < 12; y++) {
        const wide = y < 2 ? 5 + y : y > 9 ? 7 : 8;
        p.rect(11 - wide, 3 + y, wide * 2 + 1, 1, R.cream[y < 9 ? 4 : 3]);
      }
      p.rect(3, 4, 1, 9, R.cream[5]);
      p.rect(18, 4, 1, 10, R.cream[3]);
    } else {
      // Furled sail, and a small board that shows the colour it waits for.
      p.rect(4, 3, 15, 2, R.cream[2]);
      for (let x = 5; x < 19; x += 3) p.rect(x, 3, 1, 2, R.cream[0]);
      p.rect(6, 6, 11, 9, R.iron[0]);
    }
    if (lit) {
      const dark: Record<Light, RGB> = {
        0: R.brass[3],
        1: R.berry[2],
        2: R.oak[2],
        3: R.sky[2],
      };
      SHAPES[wants].forEach((row, j) =>
        [...row].forEach((dot, i) => dot === '#' && p.set(8 + i, 7 + j, dark[wants])),
      );
    } else sign(p, 8, 8, wants);
    for (let i = 0; i < 6; i++) {
      p.rect(
        2 + Math.floor(i * 0.9),
        16 + i,
        20 - Math.floor(i * 1.8),
        1,
        R.timber[i === 0 ? 4 : i < 3 ? 2 : 1],
      );
    }
    if (lit) for (const x of [6, 11, 16]) p.set(x, 18, R.honey[5], SHINE);
  });
}

export function paintWhale(awake: boolean): Pixels {
  return cell((p) => {
    if (awake) {
      p.rect(9, 2, 1, 5, R.water[5]);
      p.rect(7, 1, 2, 1, R.water[5]);
      p.rect(10, 1, 2, 1, R.water[5]);
      p.set(6, 2, R.water[4]);
      p.set(12, 2, R.water[4]);
    }
    p.ellipse(10, 14, 9, awake ? 7 : 6, (nx, ny) =>
      ny > 0.45 ? R.fur[4] : R.sky[ny < -0.5 ? 4 : ny < 0 ? 3 : 2],
    );
    p.rect(18, 12, 3, 3, R.sky[2]);
    p.rect(20, 8, 2, 5, R.sky[3]);
    p.rect(17, 7, 3, 3, R.sky[3]);
    p.rect(22, 7, 1, 3, R.sky[3]);
    if (awake) {
      p.rect(4, 11, 4, 4, R.cream[5], SHINE);
      p.rect(5, 12, 2, 2, INK);
      p.rect(4, 17, 5, 2, R.berry[1]);
    } else {
      p.rect(4, 13, 4, 1, INK);
      p.set(4, 12, INK);
      p.set(7, 12, INK);
      // Two small z above it.
      for (const [x, y, s] of [
        [11, 3, 3],
        [16, 0, 4],
      ] as const) {
        p.rect(x, y, s, 1, R.cream[4], SHINE);
        p.rect(x, y + s - 1, s, 1, R.cream[4], SHINE);
        for (let i = 1; i < s - 1; i++) p.set(x + s - 1 - i, y + i, R.cream[4], SHINE);
      }
    }
  });
}

/** Tower with the lamp in the middle of the field. A brass ring means that it can be turned. */
export function paintLamp(turns: boolean): Pixels {
  return cell((p) => {
    p.ellipse(11.5, 18, 10.5, 5.5, (nx, ny, x, y) => {
      if (turns && Math.hypot(nx, ny) > 0.78) return R.brass[nx < 0 ? 4 : 3];
      return R.stone[hash(x >> 1, y >> 1, 5) > 0.5 ? 2 : 1];
    });
    for (let y = 14; y < 21; y++) {
      const red = Math.floor((y - 14) / 2) % 2 === 1;
      const half = 4 + Math.floor((y - 14) / 4);
      p.rect(12 - half, y, half * 2, 1, red ? R.berry[2] : R.cream[4]);
      p.rect(12 + half - 2, y, 2, 1, red ? R.berry[1] : R.cream[3]);
    }
    p.rect(6, 14, 12, 1, R.iron[1]);
    p.rect(8, 8, 8, 6, R.honey[4], SHINE);
    p.rect(10, 9, 4, 4, R.honey[5], SHINE);
    p.rect(7, 7, 10, 1, R.berry[1]);
    p.rect(8, 6, 8, 1, R.berry[2]);
    p.rect(9, 5, 6, 1, R.berry[3]);
    p.rect(11, 3, 2, 2, R.brass[3]);
  });
}

/** Free place of a raft: four posts and a dashed frame. */
export function paintDock(): Pixels {
  return cell((p) => {
    for (const x of [2, 19]) {
      for (const y of [2, 19]) {
        p.rect(x, y, 3, 3, R.timber[4]);
        p.set(x, y, R.timber[5], SHINE);
      }
    }
    for (let i = 7; i < 18; i += 4) {
      p.rect(i, 3, 2, 1, R.timber[3]);
      p.rect(i, 20, 2, 1, R.timber[3]);
      p.rect(3, i, 1, 2, R.timber[3]);
      p.rect(20, i, 1, 2, R.timber[3]);
    }
  }, false);
}
