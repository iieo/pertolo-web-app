import { HAIR, INK, R, SKIN, type RampName } from './palette';
import {
  hash,
  hex,
  Pixels,
  randomFrom,
  SHINE,
  seedFrom,
  step,
  strip,
  type Ramp,
  type RGB,
} from './pixels';

export type Pose = 'stand' | 'vote' | 'sleep';
export type View = 'front' | 'back';

const HAIRSTYLES = ['short', 'bob', 'long', 'bun', 'curly', 'braids', 'spiky', 'bald'] as const;
const HATS = [
  'none',
  'none',
  'none',
  'straw',
  'cap',
  'beanie',
  'hood',
  'scarf',
  'feather',
  'flowers',
] as const;
const OUTFITS = ['tunic', 'dress', 'vest', 'coat', 'stripes', 'overalls', 'apron'] as const;
const CLOTH: readonly RampName[] = [
  'berry',
  'tileBlue',
  'tileMoss',
  'honey',
  'plum',
  'tileRed',
  'cream',
  'sky',
  'birch',
  'rust',
];

export interface Look {
  skin: number;
  hair: number;
  style: (typeof HAIRSTYLES)[number];
  hat: (typeof HATS)[number];
  outfit: (typeof OUTFITS)[number];
  main: RampName;
  second: RampName;
  beard: boolean;
  glasses: boolean;
}

/** The same seed always gives the same person. */
export function lookFrom(seed: string | number): Look {
  const next = randomFrom(seedFrom(seed));
  const pick = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)]!;
  const main = pick(CLOTH);
  let second = pick(CLOTH);
  if (second === main) second = CLOTH[(CLOTH.indexOf(main) + 3) % CLOTH.length]!;
  const style = pick(HAIRSTYLES);
  return {
    skin: Math.floor(next() * SKIN.length),
    hair: Math.floor(next() * HAIR.length),
    style,
    hat: pick(HATS),
    outfit: pick(OUTFITS),
    main,
    second,
    beard: (style === 'bald' || style === 'short' || style === 'spiky') && next() > 0.5,
    glasses: next() > 0.84,
  };
}

/**
 * Looks for a whole group. Colour of hat and clothes tell people apart at a glance, so close
 * matches inside the group are changed.
 */
export function looksFor(seeds: readonly (string | number)[]): Look[] {
  const used = new Map<RampName, number>();
  const hats = new Set<string>();
  return seeds.map((seed) => {
    const look = lookFrom(seed);
    const limit = used.size === CLOTH.length ? 1 : 0;
    if ((used.get(look.main) ?? 0) > limit) {
      const start = CLOTH.indexOf(look.main);
      for (let i = 1; i < CLOTH.length; i++) {
        const other = CLOTH[(start + i) % CLOTH.length]!;
        if ((used.get(other) ?? 0) <= limit) {
          look.main = other;
          if (look.second === other) look.second = CLOTH[(start + i + 4) % CLOTH.length]!;
          break;
        }
      }
    }
    used.set(look.main, (used.get(look.main) ?? 0) + 1);
    if (look.hat !== 'none' && hats.has(look.hat)) look.hat = 'none';
    hats.add(look.hat);
    return look;
  });
}

export const PERSON_W = 30;
export const PERSON_H = 42;
const CX = 15;

/** A box with rounded light: left and top lighter, right and bottom darker. */
function block(p: Pixels, x: number, y: number, w: number, h: number, r: Ramp, mid = 2.6): void {
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      let v = mid;
      if (i === 0) v += 0.9;
      if (i >= w - 2) v -= 0.9;
      if (j >= h - 1) v -= 0.8;
      p.set(x + i, y + j, step(r, v));
    }
  }
}

function hairTone(r: Ramp, x: number, y: number, top: number): RGB {
  const strand = hash(x, 4, 17) > 0.62 ? -0.8 : 0;
  const shine = Math.abs(y - top - 4 - Math.abs(x - CX + 2) * 0.35) < 1.1 && x < CX + 4 ? 1.4 : 0;
  return step(r, 2.5 + shine + strand - (x > CX + 4 ? 0.9 : 0) - Math.max(0, y - top - 9) * 0.1);
}

function drawHead(p: Pixels, look: Look, view: View, top: number, pose: Pose): void {
  const [dark, mid, light] = SKIN[look.skin]!;
  const hair = HAIR[look.hair]!;
  const front = view === 'front';
  const long = look.style === 'long';

  if (long || look.style === 'bob') {
    const until = long ? top + 23 : top + 15;
    for (let y = top + 5; y < until; y++)
      for (let x = CX - 8; x < CX + 8; x++) p.set(x, y, hairTone(hair, x, y, top));
  }
  // Skull
  for (let y = 0; y < 14; y++) {
    const half = [4, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 6, 5, 4][y]!;
    for (let x = CX - half; x < CX + half; x++) {
      p.set(x, top + 1 + y, x > CX + half - 3 || y > 11 ? dark : x < CX - half + 3 ? light : mid);
    }
  }
  if (front) {
    p.rect(CX - 8, top + 8, 1, 3, mid);
    p.rect(CX + 7, top + 8, 1, 3, dark);
    const ey = top + 8;
    for (const x of [CX - 5, CX + 3]) {
      if (pose === 'sleep') {
        p.rect(x, ey + 2, 2, 1, INK);
        p.set(x < CX ? x - 1 : x + 2, ey + 1, INK);
      } else {
        p.rect(x, ey, 2, 3, INK);
        p.set(x, ey, [250, 246, 236]);
      }
    }
    p.rect(CX - 6, top + 11, 2, 1, [232, 122, 112]);
    p.rect(CX + 4, top + 11, 2, 1, [220, 108, 104]);
    if (look.glasses && pose !== 'sleep') {
      for (const x of [CX - 6, CX + 2]) {
        p.rect(x, ey - 1, 4, 1, step(R.iron, 1));
        p.rect(x, ey + 3, 4, 1, step(R.iron, 1));
        p.set(x - 1, ey + 1, step(R.iron, 1));
      }
      p.rect(CX - 2, ey, 4, 1, step(R.iron, 1));
    }
    if (look.beard) {
      for (let y = top + 11; y < top + 17; y++) {
        const half = [7, 7, 6, 5, 4, 2][y - top - 11]!;
        for (let x = CX - half; x < CX + half; x++)
          if (y > top + 12 || Math.abs(x - CX + 0.5) > 4) p.set(x, y, hairTone(hair, x, y, top));
      }
      p.rect(CX - 1, top + 13, 2, 1, dark);
    } else p.rect(CX - 1, top + 12, 2, 1, dark);
  }
  // Hair on top
  if (look.style !== 'bald') {
    const curly = look.style === 'curly';
    const spiky = look.style === 'spiky';
    for (let y = -2; y < 14; y++) {
      for (let x = CX - 9; x < CX + 9; x++) {
        const dx = (x + 0.5 - CX) / (curly ? 9 : 8);
        const dy = (y - 6) / (curly ? 8.4 : 7.6);
        let edge = dx * dx + dy * dy;
        if (curly) edge += (hash(x >> 1, y >> 1, 3) - 0.5) * 0.35;
        if (edge > 1) continue;
        const fringe =
          4 + (hash(x >> 1, 9, look.hair) > 0.5 ? 1 : 0) + (Math.abs(dx) > 0.7 ? 5 : 0);
        if (front && y > fringe) continue;
        if (!front && y > 11 && look.style === 'short') continue;
        p.set(x, top + y + 1, hairTone(hair, x, y + top, top));
      }
    }
    if (spiky)
      for (let i = 0; i < 5; i++)
        p.line(CX - 6 + i * 3, top + 1, CX - 7 + i * 3.4, top - 3 + (i & 1), step(hair, 3), 2);
    if (look.style === 'bun') {
      p.ellipse(CX, top - 2, 4, 3.4, (nx, ny) => step(hair, 2.6 - nx - ny));
    }
    if (look.style === 'braids') {
      for (const x of [CX - 9, CX + 7]) {
        for (let y = top + 10; y < top + 22; y++)
          p.rect(x, y, 3, 1, step(hair, y % 3 === 0 ? 1 : 3));
        p.rect(x, top + 20, 3, 1, step(R[look.second], 4));
      }
    }
  } else if (!front) {
    for (let x = CX - 7; x < CX + 7; x++) p.rect(x, top + 9, 1, 3, step(hair, 2));
  }
  drawHat(p, look, top, front);
}

function drawHat(p: Pixels, look: Look, top: number, front: boolean): void {
  const r = R[look.second];
  const dome = (h: number, half: number, ramp: Ramp) => {
    for (let y = 0; y < h; y++) {
      const w = Math.round(half * Math.sqrt(1 - ((h - y) / (h + 0.6)) ** 2));
      for (let x = CX - w; x < CX + w; x++)
        p.set(x, top + 4 - h + y, step(ramp, 3 - (x - CX) / 4.5 + (y < 2 ? 0.7 : 0)));
    }
  };
  switch (look.hat) {
    case 'straw':
      dome(7, 7, R.reed);
      p.rect(CX - 7, top + 2, 14, 2, step(r, 2.6));
      for (let x = CX - 12; x < CX + 12; x++) {
        const drop = Math.abs(x + 0.5 - CX) > 9 ? 1 : 0;
        p.set(x, top + 4 + drop, step(R.reed, 4 - (x > CX + 5 ? 1 : 0)));
        p.set(x, top + 5 + drop, step(R.reed, 2 + (x & 1)));
      }
      break;
    case 'cap':
      dome(7, 8, r);
      p.rect(CX - 8, top + 4, 16, 2, step(r, 1.4));
      if (front) p.rect(CX - 6, top + 5, 12, 2, step(r, 1));
      break;
    case 'beanie':
      dome(8, 8, r);
      for (let x = CX - 8; x < CX + 8; x++) p.rect(x, top + 3, 1, 3, step(r, x & 1 ? 3.6 : 2));
      p.rect(CX - 2, top - 7, 4, 3, step(R.cream, 4));
      break;
    case 'hood':
      for (let y = -3; y < 16; y++) {
        for (let x = CX - 10; x < CX + 10; x++) {
          const dx = (x + 0.5 - CX) / 9.6;
          const dy = (y - 6.5) / 10;
          if (dx * dx + dy * dy > 1) continue;
          const face = ((x + 0.5 - CX) / 6.6) ** 2 + ((y - 9) / 6.6) ** 2;
          if (front && face < 1) continue;
          p.set(x, top + y, step(r, (front && face < 1.35 ? 1 : 2.8) - dx * 0.9 - dy * 0.4));
        }
      }
      break;
    case 'scarf':
      dome(7, 8, r);
      p.rect(CX - 8, top + 3, 16, 2, step(r, 3.6));
      for (let i = 0; i < 4; i++)
        p.rect(CX - 6 + i * 4, top - 1 + (i & 1) * 2, 1, 1, step(R.cream, 5));
      if (!front) p.rect(CX - 3, top + 5, 6, 5, step(r, 2));
      break;
    case 'feather':
      dome(7, 7, R.tileMoss);
      p.rect(CX - 9, top + 3, 18, 2, step(R.tileMoss, 1.4));
      p.rect(CX - 7, top + 2, 14, 1, step(R.brass, 3));
      p.line(CX + 5, top + 1, CX + 10, top - 6, step(R.berry, 4), 2);
      break;
    case 'flowers':
      for (let i = 0; i < 6; i++) {
        const x = CX - 8 + i * 3;
        const c: RGB[] = [hex('f6a5b0'), hex('fff2d6'), hex('f7c75a')];
        p.rect(x, top + 2 + (i === 0 || i === 5 ? 1 : 0), 2, 2, c[i % 3]!);
        p.set(x + 2, top + 3, step(R.grass, 3));
      }
      break;
  }
}

function drawBody(p: Pixels, look: Look, view: View, y: number, pose: Pose): void {
  const main = R[look.main];
  const second = R[look.second];
  const [dark, mid] = SKIN[look.skin]!;
  const front = view === 'front';
  const legs = y + 11;
  // Legs and shoes
  const trousers = look.outfit === 'overalls' ? main : look.outfit === 'dress' ? R.cream : R.plum;
  block(p, CX - 5, legs, 4, 4, trousers, 1.7);
  block(p, CX + 1, legs, 4, 4, trousers, 1.5);
  p.rect(CX - 6, legs + 4, 5, 2, step(R.bark, 2));
  p.rect(CX + 1, legs + 4, 5, 2, step(R.bark, 1.4));

  if (look.outfit === 'dress' || look.outfit === 'coat') {
    for (let j = 0; j < 13; j++) {
      const half = 5 + Math.floor(j / 3);
      for (let x = CX - half; x < CX + half; x++)
        p.set(
          x,
          y + j,
          step(
            main,
            2.8 -
              (x - CX) / (half * 1.1) -
              (j === 12 ? 1 : 0) -
              ((x + j) % 5 === 0 && j > 6 ? 0.8 : 0),
          ),
        );
    }
  } else block(p, CX - 6, y, 12, 12, main);

  switch (look.outfit) {
    case 'vest':
      if (front) p.rect(CX - 3, y, 6, 11, step(R.cream, 3.6));
      p.rect(CX - 6, y + 9, 12, 1, step(R.bark, 1));
      break;
    case 'stripes':
      for (let j = 2; j < 11; j += 3) p.rect(CX - 6, y + j, 12, 1, step(second, 4));
      break;
    case 'overalls':
      p.rect(CX - 6, y, 12, 4, step(second, 3));
      p.rect(CX - 4, y, 2, 5, step(main, 3));
      p.rect(CX + 2, y, 2, 5, step(main, 2));
      if (front) p.rect(CX - 4, y + 4, 8, 3, step(main, 3.4));
      break;
    case 'apron':
      if (front) {
        for (let j = 3; j < 13; j++) p.rect(CX - 4, y + j, 8, 1, step(R.cream, j > 11 ? 2 : 4));
        p.rect(CX - 6, y + 4, 12, 1, step(R.cream, 3));
      } else p.rect(CX - 2, y + 4, 4, 3, step(R.cream, 4));
      break;
    case 'coat':
      if (front) {
        p.rect(CX - 1, y + 1, 1, 11, step(main, 0.6));
        for (let j = 2; j < 11; j += 3) p.set(CX + 1, y + j, step(R.brass, 4));
      }
      p.rect(CX - 5, y, 10, 2, step(second, 3));
      break;
    case 'tunic':
      p.rect(CX - 6, y + 7, 12, 2, step(R.bark, 2));
      if (front) p.rect(CX - 1, y + 7, 2, 2, step(R.brass, 4));
      break;
    case 'dress':
      p.rect(CX - 5, y + 5, 10, 1, step(second, 3.4));
      break;
  }
  // Arms
  const sleeve = look.outfit === 'vest' ? R.cream : look.outfit === 'overalls' ? second : main;
  block(p, CX - 9, y + 1, 4, 8, sleeve, 2.5);
  p.rect(CX - 9, y + 9, 3, 2, mid);
  if (pose !== 'vote') {
    block(p, CX + 5, y + 1, 4, 8, sleeve, 1.9);
    p.rect(CX + 6, y + 9, 3, 2, dark);
  }
}

/** Drawn last, so that hair and hats never hide a raised hand. */
function drawRaisedArm(p: Pixels, look: Look, y: number): void {
  const [dark, mid, light] = SKIN[look.skin]!;
  const sleeve =
    R[look.outfit === 'vest' ? 'cream' : look.outfit === 'overalls' ? look.second : look.main];
  p.rect(CX + 5, y + 1, 4, 3, step(sleeve, 2.6));
  p.rect(CX + 7, y - 8, 6, 11, INK);
  block(p, CX + 8, y - 6, 4, 9, sleeve, 2.8);
  p.rect(CX + 8, y - 11, 4, 5, mid);
  p.rect(CX + 11, y - 11, 1, 5, dark);
  p.rect(CX + 8, y - 13, 1, 2, light);
  p.rect(CX + 10, y - 13, 1, 2, mid);
}

/** Sits on the ground, wrapped in a blanket up to the chin. */
function drawBlanket(p: Pixels, look: Look, y: number, bottom: number): void {
  const r = R[look.main];
  for (let j = y; j < bottom; j++) {
    const t = (j - y) / (bottom - y);
    const half = Math.round(7 + t * 4);
    for (let x = CX - half; x < CX + half; x++) {
      const fold = Math.abs(((x - CX) * (1.4 - t * 0.5)) % 5) < 0.9 && t > 0.25;
      const band = j === bottom - 4 || j === bottom - 6;
      p.set(
        x,
        j,
        band
          ? step(R[look.second], 3.4)
          : step(r, 3 - ((x - CX) / half) * 1.1 - (fold ? 1 : 0) - (j >= bottom - 1 ? 1 : 0)),
      );
    }
  }
  p.rect(CX - 6, y - 1, 12, 2, step(r, 4));
}

/** Two frames, the second breathes out. */
export function paintPerson(look: Look, view: View, pose: Pose): Pixels {
  const frame = (low: number) => {
    const p = new Pixels(PERSON_W, PERSON_H);
    const floor = PERSON_H - 1;
    if (pose === 'sleep') {
      const y = floor - 13;
      drawBlanket(p, look, y, floor);
      drawHead(
        p,
        { ...look, style: look.style === 'long' || look.style === 'braids' ? 'bob' : look.style },
        view,
        y - 14 + low,
        pose,
      );
    } else {
      const y = floor - 17;
      drawBody(p, look, view, y, pose);
      drawHead(p, look, view, y - 15 + low, pose);
      if (pose === 'vote') drawRaisedArm(p, look, y);
    }
    return p.outline(INK);
  };
  return strip([frame(0), frame(1)]);
}

/** A wolf looking at the viewer. Two frames. */
export function paintWolf(): Pixels {
  const frame = (low: number) => {
    const p = new Pixels(36, 38);
    const f = R.fur;
    const cx = 17;
    // Tail, haunches, chest
    p.line(28, 32, 33, 20, step(f, 2), 4);
    p.rect(32, 17, 3, 4, step(f, 4));
    p.ellipse(cx + 2, 28, 11, 8, (nx, ny, x, y) =>
      step(f, 2.4 - nx - ny * 0.7 + (hash(x, y >> 1, 2) > 0.75 ? 0.9 : 0)),
    );
    p.ellipse(cx, 24 + low, 8, 9, (nx, ny, x, y) =>
      step(f, 3.2 - nx * 0.8 - ny * 0.5 + (hash(x >> 1, y, 5) > 0.7 ? 0.9 : 0)),
    );
    for (const x of [cx - 7, cx + 3]) {
      block(p, x, 28, 4, 8, f, 2.6);
      p.rect(x - 1, 35, 6, 2, step(f, 3.6));
    }
    // Ears and head
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++)
        p.rect(
          cx + s * (6 - i * 0.2) - 2 + (i < 3 ? 1 : 0),
          1 + i + low,
          i < 3 ? 2 : 4,
          1,
          step(f, s < 0 ? 3 : 1.6),
        );
      p.rect(cx + s * 6 - 1, 5 + low, 2, 3, hex('a5606c'));
    }
    p.ellipse(cx, 13 + low, 10, 8, (nx, ny, x, y) =>
      step(f, 2.8 - nx * 0.8 - ny * 0.8 + (hash(x, y, 8) > 0.85 ? 0.8 : 0)),
    );
    for (const s of [-1, 1]) p.ellipse(cx + s * 8, 17 + low, 3.4, 4, step(f, 4.4));
    p.ellipse(cx, 18 + low, 5, 4.4, step(f, 4.6));
    p.rect(cx - 2, 15 + low, 4, 3, INK);
    p.rect(cx - 3, 20 + low, 6, 1, INK);
    p.set(cx - 3, 21 + low, [255, 250, 236]);
    p.set(cx + 2, 21 + low, [255, 250, 236]);
    for (const x of [cx - 6, cx + 4]) {
      p.rect(x - 1, 10 + low, 4, 3, INK);
      p.rect(x, 10 + low, 2, 2, [255, 214, 74], SHINE);
    }
    return p.outline(INK);
  };
  return strip([frame(0), frame(1)]);
}
