import type { Look } from '@/components/pixel/art/people';
import { INK, R, type RampName } from '@/components/pixel/art/palette';
import {
  hash,
  Pixels,
  type Ramp,
  type RGB,
  SHINE,
  step,
  strip,
} from '@/components/pixel/art/pixels';

import type { BuildingKind, HelperId, WolfKind } from './data';
import type { Suspect } from './types';

/** Texels of one field from left to right. */
export const FIELD = 48;

// Wolves, seen from the side and looking to the right

export type WolfPose = 'run' | 'wind' | 'howl';

interface Coat {
  fur: Ramp;
  belly: Ramp;
  size: number;
  eye: RGB;
  /** Longer or shorter legs. */
  leg?: number;
  shaggy?: boolean;
  slim?: boolean;
}

const YELLOW: RGB = [255, 214, 74];
const COATS: Record<Exclude<WolfKind, 'werewolf'> | 'dog', Coat> = {
  grey: { fur: R.fur, belly: R.paper, size: 1, eye: YELLOW },
  runner: { fur: R.rust, belly: R.cream, size: 0.95, eye: YELLOW, leg: 2, slim: true },
  pup: { fur: R.stone, belly: R.cream, size: 0.68, eye: YELLOW, leg: -1 },
  jumper: { fur: R.bark, belly: R.sand, size: 1, eye: YELLOW, leg: 3 },
  pack: { fur: R.iron, belly: R.stone, size: 0.9, eye: [255, 128, 90] },
  shadow: { fur: R.plum, belly: R.plum, size: 1, eye: [214, 160, 255], slim: true },
  thief: { fur: R.fur, belly: R.stone, size: 0.92, eye: YELLOW },
  digger: { fur: R.dirt, belly: R.sand, size: 1, eye: YELLOW, leg: -2 },
  thick: { fur: R.stone, belly: R.paper, size: 1.3, eye: YELLOW, shaggy: true, leg: -1 },
  howler: { fur: R.cream, belly: R.paper, size: 1, eye: [150, 215, 255], shaggy: true },
  giant: { fur: R.fur, belly: R.stone, size: 1.75, eye: [255, 150, 60], shaggy: true },
  mist: { fur: R.ice, belly: R.ice, size: 1.45, eye: [120, 230, 255], shaggy: true },
  dog: { fur: R.honey, belly: R.cream, size: 0.78, eye: INK },
};

const wide = (k: number) => Math.round(44 * k);
const high = (k: number) => Math.round(34 * k);

function animal(kind: keyof typeof COATS, pose: WolfPose, frame: number): Pixels {
  const c = COATS[kind];
  const k = c.size;
  const p = new Pixels(wide(k), high(k));
  const floor = high(k) - 2;
  const crouch = pose === 'wind' ? 3 : 0;
  const howl = pose === 'howl';
  const swing = pose === 'run' ? [0, 1, 0, -1][frame]! : 0;
  const bob = pose === 'run' ? (frame % 2 ? -1 : 0) : 0;
  const leg = 9 + (c.leg ?? 0) - crouch;
  const back = 34 - 2 - leg - 5 + bob;
  const X = (v: number) => v * k;
  const Y = (v: number) => v * k + (floor - (34 - 2) * k);
  const blob = (x: number, y: number, rx: number, ry: number, r: Ramp, mid = 2.7) =>
    p.ellipse(X(x), Y(y), rx * k, ry * k, (nx, ny, i, j) => {
      if (c.shaggy && nx * nx + ny * ny > 0.72 && hash(i, j >> 1, 7) > 0.55) return null;
      return step(
        r,
        mid - nx * 0.3 - ny * 1.2 + (hash(i >> 1, j, 5) > 0.76 ? 0.8 : 0) + (ny > 0.55 ? -0.4 : 0),
      );
    });
  const limb = (x: number, lean: number, far: boolean) => {
    const n = Math.max(2, Math.round(3.4 * k));
    const y0 = Math.round(Y(back + 3));
    for (let y = y0; y <= floor; y++) {
      const t = (y - y0) / Math.max(1, floor - y0);
      p.rect(Math.round(X(x) + lean * t * 5 * k), y, n, 1, step(c.fur, far ? 0.8 : 2.6 - t * 0.6));
    }
    p.rect(Math.round(X(x) + lean * 5 * k), floor - 1, n + 1, 2, step(c.fur, far ? 1.4 : 3.6));
  };
  const slim = c.slim ? 0.86 : 1;
  // Far legs, tail, body, near legs, head
  limb(13, -swing, true);
  limb(26, swing, true);
  const tail = howl ? 10 : pose === 'wind' ? -9 : -3 - swing * 2;
  p.line(
    X(9),
    Y(back - 1),
    X(1),
    Y(back + tail * 0.6),
    step(c.fur, 1.6),
    Math.max(2, Math.round(4 * k)),
  );
  p.line(
    X(9),
    Y(back - 2),
    X(2),
    Y(back + tail * 0.6 - 1),
    step(c.fur, 3.2),
    Math.max(1, Math.round(2 * k)),
  );
  blob(13, back + 1, 8, 6.5 * slim, c.fur);
  blob(20, back + 1, 9, 6 * slim, c.fur);
  blob(26, back + (howl ? -1 : 0), 7.5, 7.5 * slim, c.fur, 2.9);
  blob(27, back + 4, 5, 3.6 * slim, c.belly, 3.4);
  limb(10, swing, false);
  limb(28, -swing, false);
  const hx = howl ? 31 : 34 - (pose === 'wind' ? 1 : 0);
  const hy = back - (howl ? 10 : pose === 'wind' ? 1 : 5);
  blob(30, back - (howl ? 6 : 3), 5, 6, c.fur, 2.8);
  // Ears stand up, a dog lets them hang
  const ear = (x: number, tone: number) => {
    const n = Math.round(5 * k);
    for (let i = 0; i < n; i++) {
      const w = Math.max(1, Math.round((i / n) * 3.4 * k));
      const y = kind === 'dog' ? Y(hy - 3) + i : Y(hy - 9) + i;
      p.rect(Math.round(X(x) - (howl ? i * 0.4 : 0)), Math.round(y), w, 1, step(c.fur, tone));
    }
  };
  ear(hx - 4, 1.4);
  blob(hx, hy, 5.6, 5, c.fur, 3);
  ear(hx - 1.5, 3.4);
  if (howl) {
    // The nose points at the moon
    p.line(X(hx + 2), Y(hy - 1), X(hx + 5), Y(hy - 8), step(c.fur, 3.4), Math.round(4 * k));
    p.rect(X(hx + 5.6), Y(hy - 9), Math.round(2 * k), Math.round(2 * k), INK);
    p.rect(X(hx + 1), Y(hy - 2), Math.max(1, Math.round(1.4 * k)), 1, INK);
    if (frame % 2)
      for (const s of [0, 1])
        p.rect(X(hx + 8 + s * 2), Y(hy - 8 - s * 2), 1, Math.round(4 * k), [255, 246, 220], SHINE);
  } else {
    const open = pose === 'wind';
    p.rect(X(hx + 3), Y(hy), Math.round(6 * k), Math.round(3 * k), step(c.fur, 3.6));
    p.rect(
      X(hx + 3),
      Y(hy + 2.6),
      Math.round(5 * k),
      Math.max(1, Math.round(1.4 * k)),
      step(c.belly, 4),
    );
    p.rect(
      X(hx + 8),
      Y(hy - 0.4),
      Math.max(1, Math.round(1.8 * k)),
      Math.max(1, Math.round(1.8 * k)),
      INK,
    );
    if (open) {
      p.rect(X(hx + 3.4), Y(hy + 3), Math.round(5 * k), Math.round(3 * k), [150, 40, 56]);
      p.rect(X(hx + 5), Y(hy + 3), 1, Math.max(1, Math.round(1.6 * k)), [255, 250, 236]);
      p.rect(X(hx + 7.4), Y(hy + 3), 1, Math.max(1, Math.round(1.6 * k)), [255, 250, 236]);
      p.rect(
        X(hx + 3),
        Y(hy + 5.6),
        Math.round(5 * k),
        Math.max(1, Math.round(1.2 * k)),
        step(c.belly, 3),
      );
    }
    const e = Math.max(1, Math.round(1.7 * k));
    p.rect(X(hx + 1), Y(hy - 1.6), e + 1, e, c.eye, kind === 'dog' ? undefined : SHINE);
  }
  dress(p, kind, X, Y, back, hx, hy, k);
  return p.outline(kind === 'shadow' ? [96, 66, 128] : INK);
}

/** One thing for every kind that is no colour, so nobody has to tell greys apart. */
function dress(
  p: Pixels,
  kind: keyof typeof COATS,
  X: (v: number) => number,
  Y: (v: number) => number,
  back: number,
  hx: number,
  hy: number,
  k: number,
) {
  if (kind === 'dog') {
    p.rect(X(29), Y(back - 3), 2, 6, step(R.berry, 3.4));
    p.rect(X(30), Y(back + 2), 2, 2, step(R.brass, 4.4));
  } else if (kind === 'runner') {
    for (let i = 0; i < 3; i++) p.rect(X(12 + i * 5), Y(back - 4), 2, 5, step(R.rust, 0.8));
  } else if (kind === 'jumper') {
    for (let i = 0; i < 4; i++) p.rect(X(13 + i * 4), Y(back - 7 - (i % 2)), 2, 3, step(R.reed, 4));
  } else if (kind === 'pack') {
    p.rect(X(27), Y(back - 5), 3, 9, step(R.berry, 3));
    p.rect(X(24), Y(back - 1), 4, 2, step(R.berry, 2));
  } else if (kind === 'thief') {
    p.rect(X(hx - 1), Y(hy - 3), 7, 3, INK);
    p.rect(X(hx + 1.4), Y(hy - 2), 2, 1, YELLOW, SHINE);
    p.ellipse(X(15), Y(back - 6), 6, 5, (nx, ny) => step(R.sand, 2.4 - nx - ny));
    p.rect(X(17), Y(back - 11), 3, 2, step(R.berry, 3));
  } else if (kind === 'digger') {
    for (const x of [9, 28]) {
      p.rect(X(x), Y(30), 6, 2, step(R.paper, 4));
      p.rect(X(x + 2), Y(31), 1, 1, INK);
    }
    p.ellipse(X(hx - 1), Y(hy - 4), 4, 2, step(R.dirt, 1));
  } else if (kind === 'shadow') {
    for (let i = 0; i < 9; i++)
      p.set(X(4 + i * 3), Y(back - 6 - hash(i, 2) * 4), step(R.plum, 3 + (i & 1)));
  } else if (kind === 'giant') {
    p.line(X(20), Y(back - 4), X(25), Y(back + 2), step(R.berry, 3), 2);
    p.line(X(hx), Y(hy - 3), X(hx + 3), Y(hy + 1), step(R.berry, 3), 1);
    p.rect(X(27), Y(back - 5), Math.round(2 * k), Math.round(8 * k), step(R.iron, 1));
    for (let i = 0; i < 4; i++) p.rect(X(26), Y(back - 5 + i * 2), 2, 2, step(R.brass, 4));
  } else if (kind === 'mist') {
    for (let i = 0; i < 16; i++)
      p.rect(X(3 + i * 2.2), Y(27 + hash(i, 1) * 5), 4, 1, step(R.ice, 3 + (i % 3)));
  }
}

function paintWerewolf(pose: WolfPose, frame: number): Pixels {
  const p = new Pixels(46, 54);
  const f = R.bark;
  const swing = pose === 'run' ? [0, 1, 0, -1][frame]! : 0;
  const up = pose === 'wind';
  const low = pose === 'run' && frame % 2 ? 1 : 0;
  const blob = (x: number, y: number, rx: number, ry: number, mid = 2.6, r: Ramp = f) =>
    p.ellipse(x, y + low, rx, ry, (nx, ny, i, j) =>
      nx * nx + ny * ny > 0.8 && hash(i, j >> 1, 3) > 0.6
        ? null
        : step(r, mid - nx * 0.4 - ny + (hash(i >> 1, j, 4) > 0.75 ? 0.8 : 0)),
    );
  for (const s of [-1, 1]) {
    const x = 18 + s * 5 + swing * s * 3;
    p.rect(x, 38, 6, 8, step(R.tileBlue, s < 0 ? 1.6 : 2.6));
    p.rect(x, 45, 5, 1, step(R.tileBlue, 4));
    p.rect(x + 1, 46, 4, 5, step(f, 2));
    p.rect(x, 50, 8, 2, step(f, 3.4));
  }
  blob(22, 33, 9, 7);
  blob(23, 24, 12, 10, 2.8);
  blob(26, 27, 6, 7, 3.4, R.dirt);
  p.rect(13, 32 + low, 17, 3, step(R.berry, 2.6));
  for (const s of [-1, 1]) {
    const x = 23 + s * 11;
    if (up) {
      p.line(x, 20, x + s * 4, 6, step(f, s < 0 ? 1.6 : 2.8), 5);
      for (let i = 0; i < 3; i++) p.rect(x + s * 4 + i * 2, 2, 1, 4, step(R.paper, 4.6));
    } else {
      p.line(x, 20 + low, x + s * 2 + swing * 2, 35 + low, step(f, s < 0 ? 1.6 : 2.8), 5);
      for (let i = 0; i < 3; i++)
        p.rect(x + s * 2 + swing * 2 + i * 2, 39 + low, 1, 3, step(R.paper, 4.6));
    }
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++)
      p.rect(26 + s * 5 - (i >> 1), 2 + i + low, 1 + i * 0.7, 1, step(f, s < 0 ? 1.6 : 3));
  blob(27, 13, 8, 7, 3);
  p.rect(32, 13 + low, 9, 4, step(f, 3.6));
  p.rect(39, 12 + low, 3, 2, INK);
  p.rect(33, 17 + low, 7, up ? 4 : 1, up ? [150, 40, 56] : INK);
  for (const x of [34, 37]) p.rect(x, 17 + low, 1, 2, [255, 250, 236]);
  p.rect(28, 10 + low, 4, 2, INK);
  p.rect(29, 10 + low, 3, 2, [255, 170, 60], SHINE);
  return p.outline(INK);
}

/** Four frames next to each other. */
export function paintWolf(kind: WolfKind | 'dog', pose: WolfPose): Pixels {
  const frames = [0, 1, 2, 3].map((f) =>
    kind === 'werewolf' ? paintWerewolf(pose, f) : animal(kind, pose, f),
  );
  return strip(frames);
}

/** Loose earth above a digger. */
export function paintMound(): Pixels {
  const p = new Pixels(30, 14);
  p.ellipse(15, 11, 13, 7, (nx, ny, x, y) =>
    step(R.dirt, 1.8 - ny * 1.6 - nx * 0.4 + (hash(x, y, 3) > 0.7 ? 1 : 0)),
  );
  for (let i = 0; i < 7; i++)
    p.rect(3 + i * 4, 1 + Math.round(hash(i, 4) * 5), 2, 2, step(R.dirt, 3));
  return p.outline(INK);
}

export function paintPebble(): Pixels {
  const p = new Pixels(7, 7);
  p.ellipse(3.5, 3.5, 2.6, 2.6, (nx, ny) => step(R.stone, 4 - nx - ny));
  return p.outline(INK);
}

/** Two eyes between the trees. */
export function paintEyes(): Pixels {
  const p = new Pixels(14, 6);
  for (const x of [1, 9]) {
    p.rect(x, 1, 4, 3, [255, 190, 60], SHINE);
    p.rect(x + 1, 1, 1, 3, [90, 40, 20], SHINE);
  }
  return p;
}

// Buildings

const trim = (level: number): Ramp => (level > 2 ? R.brass : level > 1 ? R.iron : R.timber);

function stud(p: Pixels, x: number, y: number, level: number) {
  // Small brass nails say how far something was improved.
  for (let i = 1; i < level; i++) {
    p.rect(x + i * 4, y, 3, 3, step(R.brass, 4.6));
    p.rect(x + i * 4, y + 2, 3, 1, step(R.brass, 2));
  }
}

export function paintLamp(level: number, lit: boolean): Pixels {
  const p = new Pixels(26, 50);
  const t = trim(level);
  p.rect(11, 18, 4, 30, step(R.timber, 2));
  p.rect(11, 18, 1, 30, step(R.timber, 3.4));
  p.rect(8, 45, 10, 4, step(R.stone, 2.4));
  p.rect(8, 45, 10, 1, step(R.stone, 4));
  p.rect(9, 17, 8, 2, step(t, 2));
  const x = level > 1 ? 5 : 7;
  const w = 26 - x * 2;
  p.rect(x, 5, w, 12, step(R.iron, 1));
  p.rect(x + 1, 6, w - 2, 10, lit ? [255, 200, 92] : step(R.plum, 1.4), lit ? SHINE : undefined);
  if (lit) {
    p.rect(x + 3, 8, w - 6, 7, [255, 240, 176], SHINE);
    p.rect(12, 9, 2, 5, [255, 255, 236], SHINE);
  }
  p.rect(12, 5, 1, 12, step(R.iron, 1.6));
  p.rect(x - 1, 3, w + 2, 2, step(t, 2.6));
  p.rect(x - 1, 3, w + 2, 1, step(t, 4));
  p.rect(x + 3, 1, w - 6, 2, step(t, 3));
  stud(p, 6, 30, level);
  return p.outline(INK);
}

export function paintTower(level: number): Pixels {
  const p = new Pixels(40, 70);
  const wood = (x: number, y: number, w: number, h: number, mid = 2.6) => {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++)
        p.set(
          x + i,
          y + j,
          step(
            R.timber,
            mid +
              (i === 0 ? 0.9 : i === w - 1 ? -1 : 0) -
              (hash((x + i) >> 1, (y + j) >> 3, 2) > 0.7 ? 0.8 : 0),
          ),
        );
  };
  wood(7, 34, 5, 34);
  wood(28, 34, 5, 34, 2);
  p.line(11, 64, 28, 42, step(R.timber, 1.2), 3);
  p.line(11, 42, 28, 64, step(R.timber, 2.6), 3);
  // Platform with a rail, someone sits behind it
  p.rect(9, 14, 22, 12, step(R.plum, 0.8));
  p.ellipse(20, 20, 5, 5, [223, 162, 122]);
  p.rect(14, 13, 12, 5, step(R.tileMoss, 2.4));
  p.rect(12, 17, 16, 2, step(R.tileMoss, 1.2));
  p.rect(17, 20, 2, 2, INK);
  p.rect(22, 20, 2, 2, INK);
  for (let i = 0; i < 6; i++) wood(4 + i * 5.4, 24, 5, 11, 2.4 + (i & 1) * 0.7);
  p.rect(3, 29, 34, 2, step(level > 1 ? R.iron : R.timber, 3.4));
  p.rect(2, 34, 36, 3, step(R.timber, 1.6));
  wood(5, 12, 3, 14);
  wood(32, 12, 3, 14, 2);
  const roof = level > 2 ? R.tileRed : R.tileMoss;
  for (let j = 0; j < 12; j++) {
    const half = 5 + j * 1.35;
    for (let x = Math.round(20 - half); x < 20 + half; x++)
      p.set(
        x,
        2 + j,
        step(roof, j % 4 === 3 ? 0.8 : 3 - (x - 20) / 14 + (hash(x >> 2, j >> 2) > 0.6 ? 0.7 : 0)),
      );
  }
  stud(p, 12, 25, level);
  return p.outline(INK);
}

/** Planks between posts. `mask`: neighbours to the north 1, east 2, south 4, west 8. */
export function paintFence(level: number, mask = 10): Pixels {
  const p = new Pixels(FIELD, 34);
  const r = level > 1 ? R.bark : R.timber;
  const post = (x: number) => {
    p.rect(x, 6, 6, 26, step(r, 2.6));
    p.rect(x, 6, 1, 26, step(r, 4));
    p.rect(x + 5, 6, 1, 26, step(r, 1));
    p.rect(x + 1, 3, 4, 3, step(level > 2 ? R.iron : r, 3.8));
    p.rect(x + 2, 1, 2, 2, step(level > 2 ? R.iron : r, 4.4));
  };
  const from = mask & 8 ? 0 : 6;
  const to = mask & 2 ? FIELD : FIELD - 6;
  for (const y of [11, 21]) {
    p.rect(from, y, to - from, 4, step(r, 2));
    p.rect(from, y, to - from, 1, step(r, 3.8));
  }
  if (level > 1) for (let x = from + 2; x < to - 5; x += 8) post(x);
  else for (const x of [9, 21, 33]) post(x);
  stud(p, 17, 25, level);
  return p.outline(INK);
}

export function paintTrap(level: number, ready: boolean): Pixels {
  const p = new Pixels(34, 20);
  const r = level > 1 ? R.iron : R.stone;
  p.ellipse(17, 13, 14, 5.5, step(R.iron, 1));
  p.ellipse(17, 13, 11.5, 3.8, step(R.dirt, 0.6));
  p.ellipse(17, 13, 4, 2, step(R.berry, ready ? 3 : 1));
  if (ready)
    for (let i = 0; i < 6; i++) {
      const x = 4 + i * 5;
      const h = 5 + (i === 0 || i === 5 ? 0 : 2);
      for (let j = 0; j < h; j++)
        p.rect(x + (j >> 2), 15 - j, Math.max(1, 3 - (j >> 1)), 1, step(r, 3 + j * 0.3));
    }
  else
    for (let i = 0; i < 6; i++) p.rect(10 + i * 2.4, 6 + (i & 1) * 2, 2, 7, step(r, 3 + (i & 1)));
  stud(p, 9, 16, level);
  return p.outline(INK);
}

export function paintThorns(level: number): Pixels {
  const p = new Pixels(42, 24);
  for (let i = 0; i < 5 + level * 2; i++) {
    const x = 3 + hash(i, 1, 8) * 30;
    const y = 12 + hash(i, 2, 8) * 8;
    p.line(x, y, x + 6 - hash(i, 3) * 12, y - 9, step(R.oak, 1 + (i % 3)), 2);
    p.line(x, y, x + 9, y - 3, step(R.oak, 2 + (i % 2)), 2);
    p.set(x + 3, y - 6, step(R.paper, 4));
    p.set(x + 7, y - 5, step(R.paper, 4));
  }
  for (let i = 0; i < level; i++) p.rect(8 + i * 11, 8 + (i & 1) * 4, 3, 3, step(R.berry, 4));
  return p.outline(INK);
}

export function paintBrazier(level: number): Pixels {
  const p = new Pixels(30, 40);
  for (const x of [6, 20]) p.line(x, 38, 15, 22, step(R.iron, 2), 2);
  p.line(15, 22, 15, 38, step(R.iron, 1), 2);
  for (let j = 0; j < 9; j++) {
    const half = 11 - j * 0.9;
    for (let x = Math.round(15 - half); x < 15 + half; x++)
      p.set(x, 17 + j, step(trim(level), (x + j) % 4 === 0 ? 0.6 : 2.6 - (x - 15) / 9));
  }
  const flame: RGB[] = [
    [214, 74, 40],
    [246, 134, 44],
    [255, 192, 74],
    [255, 244, 190],
  ];
  flame.forEach((c, i) =>
    p.ellipse(15 + (i & 1), 12 + i, 8 - i * 1.8, 10 - i * 2.4, (nx, ny, x) =>
      ny < -0.3 && hash(x, 3, i) > 0.6 ? null : c,
    ),
  );
  for (let y = 0; y < 18; y++)
    for (let x = 0; x < 30; x++) if (p.alpha(x, y)) p.set(x, y, p.at(x, y), SHINE);
  return p.outline(INK);
}

export function paintDecoy(level: number): Pixels {
  const p = new Pixels(36, 46);
  p.rect(16, 20, 4, 25, step(R.timber, 2));
  p.rect(3, 22, 30, 3, step(R.timber, 3));
  p.rect(9, 20, 18, 16, step(R.tileBlue, 2.6));
  for (let x = 9; x < 27; x += 5) p.rect(x, 20, 1, 16, step(R.tileBlue, 1));
  for (let i = 0; i < 7; i++) p.rect(8 + i * 3, 36, 2, 3 + (i & 1) * 2, step(R.reed, 3 + (i & 1)));
  for (const x of [2, 30])
    for (let i = 0; i < 3; i++) p.rect(x + i, 24 + (i & 1), 1, 4, step(R.reed, 4));
  p.ellipse(18, 13, 7, 7, (nx, ny, x, y) =>
    step(R.reed, 3.4 - nx - ny * 0.6 - ((x + y) % 5 === 0 ? 1 : 0)),
  );
  p.rect(14, 12, 2, 2, INK);
  p.rect(20, 12, 2, 2, INK);
  p.rect(15, 16, 6, 1, INK);
  p.rect(6, 6, 24, 2, step(R.bark, 2));
  p.rect(12, 1, 12, 6, step(R.bark, 3));
  p.rect(12, 5, 12, 1, step(R.berry, 3));
  stud(p, 10, 30, level);
  return p.outline(INK);
}

export function paintMirror(level: number): Pixels {
  const p = new Pixels(30, 44);
  p.rect(13, 28, 4, 15, step(R.timber, 2));
  p.rect(8, 40, 14, 3, step(R.timber, 3));
  p.ellipse(15, 16, 13, 14.5, (nx) => step(trim(level + 1), 3 - nx));
  p.ellipse(15, 16, 10, 11.5, (nx, ny) =>
    Math.abs(nx + ny * 0.7 + 0.2) < 0.16 || Math.abs(nx + ny * 0.7 - 0.25) < 0.07
      ? [255, 255, 255]
      : step(R.ice, 2 - ny * 1.4),
  );
  stud(p, 8, 34, level);
  return p.outline(INK);
}

export function paintBuilding(kind: BuildingKind, level: number, active = true): Pixels {
  switch (kind) {
    case 'lantern':
      return paintLamp(level, active);
    case 'tower':
      return paintTower(level);
    case 'fence':
      return paintFence(level);
    case 'trap':
      return paintTrap(level, active);
    case 'thorns':
      return paintThorns(level);
    case 'brazier':
      return paintBrazier(level);
    case 'decoy':
      return paintDecoy(level);
    case 'mirror':
      return paintMirror(level);
  }
}

// Places

/** Cart with oil and wood, the thief wants it. */
export function paintStores(): Pixels {
  const p = new Pixels(46, 38);
  for (const x of [11, 35]) {
    p.ellipse(x, 30, 6.5, 6.5, step(R.bark, 1.4));
    p.ellipse(x, 30, 4, 4, step(R.timber, 3));
    p.ellipse(x, 30, 1.6, 1.6, step(R.iron, 1));
  }
  p.rect(2, 21, 42, 7, step(R.timber, 2.6));
  p.rect(2, 21, 42, 1, step(R.timber, 4));
  p.rect(2, 25, 42, 1, step(R.timber, 1));
  for (const [x, y] of [
    [6, 9],
    [16, 9],
  ] as const) {
    p.rect(x, y, 9, 12, step(R.tileBlue, 2.4));
    p.rect(x, y, 2, 12, step(R.tileBlue, 4));
    p.rect(x + 3, y - 3, 3, 3, step(R.brass, 3));
    p.rect(x + 2, y + 5, 5, 4, [255, 210, 110]);
  }
  for (const [x, y] of [
    [28, 16],
    [36, 16],
    [32, 10],
  ] as const) {
    p.ellipse(x + 2, y + 2, 4.4, 4.4, step(R.bark, 2));
    p.ellipse(x + 2, y + 2, 3, 3, step(R.timber, 4));
    p.ellipse(x + 2, y + 2, 1.2, 1.2, step(R.timber, 2));
  }
  return p.outline(INK);
}

export function paintRock(seed: number): Pixels {
  const p = new Pixels(44, 34);
  const lumps = [
    [17 + hash(seed, 1) * 4, 18, 14, 13],
    [31, 23, 11, 9],
    [10, 25, 8, 7],
  ] as const;
  for (const [x, y, rx, ry] of lumps)
    p.ellipse(x, y, rx, ry, (nx, ny, i, j) => {
      if (nx * nx + ny * ny > 0.86 + hash(i >> 2, j >> 1, seed) * 0.2) return null;
      let v = ny < -0.4 ? 4 : nx < -0.1 ? 3 : nx > 0.5 ? 1 : 2;
      if (ny > 0.5) v -= 1;
      if (ny < -0.45 && hash(i >> 1, j >> 1, seed + 3) > 0.6) return step(R.grass, 2.6);
      return step(R.stone, v);
    });
  p.line(18, 12, 21, 22, step(R.stone, 0.8));
  return p.outline(INK);
}

export function paintAppleTree(seed: number): Pixels {
  const p = new Pixels(50, 58);
  for (let y = 34; y < 56; y++)
    p.rect(
      22 - (y > 51 ? 2 : 0),
      y,
      6 + (y > 51 ? 4 : 0),
      1,
      step(R.bark, y % 5 === 0 ? 1.4 : 2.6),
    );
  for (const [x, y, r] of [
    [16, 26, 12],
    [34, 26, 12],
    [25, 15, 13],
    [25, 30, 13],
  ] as const)
    p.ellipse(x, y, r, r * 0.85, (nx, ny, i, j) => {
      if (nx * nx + ny * ny > 0.84 + hash(i >> 1, j >> 1, seed) * 0.25) return null;
      return step(R.oak, 2.8 - nx * 0.8 - ny * 1.3 + (hash(i >> 2, j >> 1, seed) > 0.7 ? 0.9 : 0));
    });
  for (let i = 0; i < 8; i++) {
    const x = 9 + Math.round(hash(i, 1, seed) * 32);
    const y = 10 + Math.round(hash(i, 2, seed) * 24);
    if (!p.alpha(x, y)) continue;
    p.rect(x, y, 3, 3, step(R.berry, 3));
    p.set(x, y, step(R.berry, 5));
  }
  return p.outline(INK);
}

const ROOFS: readonly RampName[] = ['tileRed', 'tileBlue', 'tileMoss', 'rust', 'plum'];
export const roofOf = (index: number): RampName => ROOFS[index % ROOFS.length]!;

/** Flat front of a cottage for the plan without 3D. `light`: how many of its three windows burn. */
export function paintCottage(index: number, light: number): Pixels {
  const p = new Pixels(46, 52);
  const roof = R[roofOf(index)];
  for (let y = 26; y < 50; y++)
    for (let x = 5; x < 41; x++)
      p.set(
        x,
        y,
        step(R.plaster, y > 45 ? 1 : 3.4 - (hash(x >> 2, y >> 2, index) > 0.7 ? 0.8 : 0)),
      );
  for (const x of [5, 21, 38]) p.rect(x, 26, 3, 20, step(R.timber, 2));
  p.rect(5, 26, 36, 2, step(R.timber, 1.4));
  for (let j = 0; j < 27; j++) {
    const half = 5 + j * 0.68;
    for (let x = Math.round(23 - half); x < 23 + half; x++) {
      const v =
        j % 6 === 5
          ? 0.6
          : (x + ((j / 6) & 1) * 4) % 8 === 0
            ? 1.2
            : 2.8 + (hash(x >> 3, j >> 2, index) > 0.5 ? 0.7 : 0);
      p.set(x, 2 + j, step(roof, v));
    }
  }
  const glass = (x: number, y: number, w: number, h: number, on: boolean) => {
    p.rect(x - 1, y - 1, w + 2, h + 2, step(R.timber, 1));
    p.rect(x, y, w, h, on ? [255, 226, 146] : step(R.plum, 0.8), on ? SHINE : undefined);
    p.rect(x + (w >> 1), y, 1, h, step(R.timber, 1.4));
  };
  glass(10, 32, 8, 8, light > 0);
  glass(28, 32, 8, 8, light > 1);
  glass(20, 14, 7, 7, light > 2);
  p.rect(19, 36, 8, 14, step(R.timber, 1.4));
  p.rect(20, 37, 6, 13, step(R.timber, 2.8));
  return p.outline(INK);
}

/** Paw print that shows where they come from. */
export function paintPaw(): Pixels {
  const p = new Pixels(16, 16);
  p.ellipse(8, 10.5, 4.4, 3.8, [255, 226, 160]);
  for (const [x, y] of [
    [2, 6],
    [6, 2.6],
    [10, 2.6],
    [14, 6],
  ] as const)
    p.ellipse(x, y, 1.6, 2.2, [255, 226, 160]);
  return p.outline(INK);
}

export function paintIcon(id: 'torch' | 'dog' | 'bell' | 'wood' | 'oil'): Pixels {
  if (id === 'dog') return paintWolf('dog', 'run');
  const p = new Pixels(24, 24);
  if (id === 'torch') {
    p.line(5, 21, 12, 12, step(R.timber, 3), 3);
    for (const [r, c] of [
      [6.6, [214, 74, 40]],
      [4.8, [246, 134, 44]],
      [3, [255, 214, 104]],
      [1.4, [255, 250, 220]],
    ] as const)
      p.ellipse(15, 8 + (6.6 - r) * 0.4, r * 0.85, r, c);
  } else if (id === 'bell') {
    for (let j = 0; j < 14; j++) {
      const half = j < 9 ? 3 + Math.sqrt(j) * 1.5 : 7.5 + (j - 9) * 0.6;
      for (let x = Math.round(12 - half); x < 12 + half; x++)
        p.set(x, 4 + j, step(R.brass, 3.6 - (x - 12) / 4 - (j > 11 ? 1 : 0)));
    }
    p.rect(10, 1, 4, 3, step(R.brass, 2));
    p.ellipse(12, 20, 2.4, 2.4, step(R.brass, 1.6));
  } else if (id === 'wood') {
    for (const [x, y] of [
      [7, 16],
      [17, 16],
      [12, 8],
    ] as const) {
      p.ellipse(x, y, 5, 5, step(R.bark, 2));
      p.ellipse(x, y, 3.6, 3.6, step(R.timber, 4));
      p.ellipse(x, y, 1.6, 1.6, step(R.timber, 2));
    }
  } else {
    p.rect(6, 9, 12, 12, step(R.tileBlue, 2.6));
    p.rect(6, 9, 2, 12, step(R.tileBlue, 4.4));
    p.rect(9, 5, 6, 4, step(R.brass, 3));
    p.rect(10, 2, 4, 3, step(R.brass, 2));
    p.ellipse(12, 16, 3, 3.6, [255, 206, 104]);
    p.rect(11, 11, 2, 3, [255, 206, 104]);
  }
  return p.outline(INK);
}

// People

const look = (part: Partial<Look>): Look => ({
  skin: 0,
  hair: 0,
  style: 'short',
  hat: 'none',
  outfit: 'tunic',
  main: 'berry',
  second: 'cream',
  beard: false,
  glasses: false,
  ...part,
});

export const HELPER_LOOKS: Record<HelperId, Look> = {
  jette: look({ hair: 2, style: 'braids', outfit: 'coat', main: 'honey', second: 'rust' }),
  falk: look({ skin: 1, hat: 'feather', outfit: 'vest', main: 'tileMoss', beard: true }),
  bruno: look({ skin: 2, hair: 1, style: 'bald', outfit: 'apron', main: 'tileRed', beard: true }),
  nuri: look({ skin: 1, hair: 1, style: 'curly', outfit: 'stripes', main: 'sky' }),
  veit: look({ hair: 4, hat: 'hood', outfit: 'coat', main: 'plum', second: 'plum', beard: true }),
  salka: look({ skin: 1, hair: 5, style: 'long', hat: 'flowers', outfit: 'dress', main: 'birch' }),
  ilse: look({ hair: 4, style: 'bun', outfit: 'apron', main: 'plum', glasses: true }),
  hanna: look({
    skin: 3,
    hair: 0,
    style: 'bun',
    hat: 'scarf',
    outfit: 'overalls',
    main: 'tileBlue',
    second: 'honey',
  }),
};

const WARM: readonly RampName[] = ['berry', 'rust', 'honey', 'tileRed'];
const COOL: readonly RampName[] = ['tileBlue', 'sky', 'tileMoss', 'birch'];

/** Hats, hair and cloth differ, but the five signs can always be read from the picture. */
export function suspectLook(s: Suspect): Look {
  const n = s.look;
  return look({
    skin: n % 4,
    hair: s.fair ? [3, 4][n % 2]! : [0, 1][n % 2]!,
    style: s.beard ? 'bob' : (['long', 'braids', 'bob'] as const)[n % 3]!,
    hat: s.hat ? (['straw', 'beanie', 'cap'] as const)[(n >> 2) % 3]! : 'none',
    outfit: (['tunic', 'dress', 'coat'] as const)[(n >> 3) % 3]!,
    main: (s.warm ? WARM : COOL)[(n >> 4) % 4]!,
    second: 'cream',
    beard: s.beard,
    glasses: s.glasses,
  });
}
