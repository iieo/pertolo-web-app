import type { Seat } from '../../types';
import { C } from './colors';
import { type Blast, type Flight, HEIGHT, SAMPLE, type Sub, type Weapon, WIDTH } from './shot';

type Ctx = CanvasRenderingContext2D;

function grain(x: number, y: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function sheet(paint: (x: number, y: number) => string | null): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(WIDTH, HEIGHT);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const color = paint(x, y);
      if (!color) continue;
      const value = parseInt(color.slice(1), 16);
      image.data.set([value >> 16, (value >> 8) & 255, value & 255, 255], (y * WIDTH + x) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** Four by four pattern, turns soft changes into pixels. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)]! / 16 - 0.5;

export function paintSea(): HTMLCanvasElement {
  const ridge = (x: number, base: number, size: number, shift: number) =>
    base -
    Math.round((Math.sin(x / 41 + shift) * 0.6 + Math.sin(x / 17 + shift * 3) * 0.3 + 0.5) * size);
  return sheet((x, y) => {
    if (y < 7) return y === 5 + (Math.sin(x / 9) > 0.3 ? 1 : 0) ? C.foam : C.water[0];
    if (y > ridge(x, 214, 26, 5)) return C.near;
    if (y > ridge(x, 188, 36, 1)) return C.far;
    // Light falls in from the upper left
    const beam = (x + y * 0.55) % 92;
    if (beam < 15 && y < 150 && dither(x, y) + 0.5 < 0.3 - y / 520) return C.shaft;
    const tone = (y / 200) ** 0.7 * 6.6 + dither(x, y) * 0.9;
    return C.water[Math.max(0, Math.min(6, Math.round(tone)))]!;
  });
}

export function paintSand(terrain: readonly number[]): HTMLCanvasElement {
  const canvas = sheet((x, y) => {
    const deep = y - terrain[x]!;
    if (deep < 0) return null;
    if (deep === 0) return C.sand[0];
    if (deep < 3) return C.sand[1];
    if (grain(x >> 1, y >> 1) > 0.985) return C.stone;
    // Layers of the ground, holes cut into them
    const layer = (y + Math.sin(x / 23) * 4) / 17;
    const tone = 1.6 + deep / 16 + (Math.floor(layer) % 2) * 0.7 + dither(x, y) * 0.8;
    return C.sand[Math.max(2, Math.min(6, Math.round(tone)))]!;
  });
  const ctx = canvas.getContext('2d')!;
  for (let x = 6; x < WIDTH - 6; x++) {
    const luck = grain(x, 77);
    const y = terrain[x]!;
    if (luck > 0.955) {
      const tall = 6 + Math.floor(grain(x, 5) * 9);
      for (let i = 0; i < tall; i++) {
        ctx.fillStyle = C.weed[i % 3 === 0 ? 0 : 1]!;
        ctx.fillRect(x + (Math.floor(i / 3) % 2), y - i, 2, 1);
      }
    } else if (luck < 0.018) {
      ctx.fillStyle = C.coral[1];
      ctx.fillRect(x - 2, y - 4, 1, 3);
      ctx.fillRect(x, y - 6, 2, 6);
      ctx.fillRect(x + 3, y - 4, 1, 3);
      ctx.fillRect(x - 2, y - 2, 6, 1);
      ctx.fillStyle = C.coral[0];
      ctx.fillRect(x, y - 6, 1, 5);
      ctx.fillRect(x + 3, y - 5, 1, 2);
    }
  }
  return canvas;
}

/** o outline, a light, b middle, c dark, w window, y brass. Looks to the right. */
const SUB_ART = [
  '............ooo............',
  '............o.o............',
  '............o..............',
  '..........ooooooo..........',
  '..........oaaaaco..........',
  '..o...oooooabbbcooooo......',
  '.oyo.oaaaaaaaaaaaaaaaooo...',
  '.oyoobbbbbbbbbbbbbbbbbaao..',
  '..oyobbwwbbbwwbbbwwbbbbbbo.',
  '.oyoobbwwbbbwwbbbwwbbbbbco.',
  '.oyo.ocbbbbbbbbbbbbbbbbco..',
  '..o...occcccccccccccccoo...',
  '.......oooooooooooooooo....',
];

export function drawSub(ctx: Ctx, seat: Seat, sub: Sub, angle: number, sunk: boolean) {
  const side = seat === 0 ? 1 : -1;
  const turn = (angle * Math.PI) / 180;
  for (const [size, color] of [
    [4, C.ink],
    [2, C.brass],
  ] as const) {
    ctx.fillStyle = color;
    for (let i = 5; i <= (size === 4 ? 14 : 13); i++) {
      ctx.fillRect(
        Math.round(sub.x + Math.cos(turn) * i * side - size / 2),
        Math.round(sub.y - 2 - Math.sin(turn) * i - size / 2),
        size,
        size,
      );
    }
  }
  const [light, middle, dark] = C.hull[seat];
  const colors: Record<string, string> = {
    o: C.ink,
    a: light,
    b: middle,
    c: dark,
    w: sunk ? C.ink : C.window,
    y: C.brassDark,
  };
  SUB_ART.forEach((row, y) => {
    [...row].forEach((char, x) => {
      if (char === '.') return;
      ctx.fillStyle = colors[char]!;
      ctx.fillRect(sub.x + (x - 13) * side, sub.y - 8 + y, 1, 1);
    });
  });
}

/** Dotted path, `share` of it. */
export function drawTrace(ctx: Ctx, flights: readonly Flight[], color: string, until = Infinity) {
  for (const { start, points } of flights) {
    for (let i = 0; i < points.length / 2; i++) {
      if (start + i * SAMPLE > until) break;
      const [x, y] = [points[i * 2]!, points[i * 2 + 1]!];
      if (y < 0) continue;
      if (i % 2 === 1) continue;
      ctx.fillStyle = C.ink;
      ctx.fillRect(x - 1, y - 1, 4, 4);
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 2, 2);
    }
  }
}

export function flightEnd({ start, points }: Flight): number {
  return start + (points.length / 2 - 1) * SAMPLE;
}

export function drawShells(ctx: Ctx, flights: readonly Flight[], weapon: Weapon, time: number) {
  for (const flight of flights) {
    if (time < flight.start || time > flightEnd(flight)) continue;
    const at = (when: number): [number, number] => {
      const place = Math.max(0, (when - flight.start) / SAMPLE);
      const i = Math.min(flight.points.length / 2 - 2, Math.floor(place));
      const part = Math.min(1, place - i);
      const get = (k: number) => flight.points[k]!;
      return [
        get(i * 2) + (get(i * 2 + 2) - get(i * 2)) * part,
        get(i * 2 + 1) + (get(i * 2 + 3) - get(i * 2 + 1)) * part,
      ];
    };
    const [x, y] = at(time);
    // Bubbles behind it
    for (let i = 1; i <= 7; i++) {
      const [bx, by] = at(time - i * 0.045);
      ctx.fillStyle = C.foam;
      const size = i % 3 === 0 ? 2 : 1;
      ctx.fillRect(Math.round(bx + Math.sin(i * 2.1) * 2), Math.round(by - i * 0.6), size, size);
    }
    const size = weapon === 'heavy' ? 7 : weapon === 'triple' && flight.start > 0 ? 4 : 5;
    const px = Math.round(x - size / 2);
    const py = Math.round(y - size / 2);
    if (py + size < 0) {
      // Above the water: an arrow shows where
      ctx.fillStyle = C.ink;
      ctx.fillRect(px - 2, 9, 9, 8);
      ctx.fillStyle = C.brass;
      ctx.fillRect(px + 2, 10, 1, 1);
      ctx.fillRect(px + 1, 11, 3, 1);
      ctx.fillRect(px, 12, 5, 1);
      ctx.fillRect(px + 1, 13, 3, 3);
      continue;
    }
    ctx.fillStyle = C.ink;
    ctx.fillRect(px - 1, py, size + 2, size);
    ctx.fillRect(px, py - 1, size, size + 2);
    ctx.fillStyle = weapon === 'drill' ? C.steel : C.coral[0];
    ctx.fillRect(px, py, size, size);
    ctx.fillStyle = C.brass;
    ctx.fillRect(px + 1, py + 1, Math.max(1, size - 3), Math.max(1, size - 3));
  }
}

export const BLAST_S = 0.7;

export function drawBlast(ctx: Ctx, blast: Blast, age: number) {
  if (age < 0 || age > BLAST_S) return;
  const grow = Math.min(1, age / 0.16);
  const fade = Math.max(0, (age - 0.2) / (BLAST_S - 0.2));
  const r = blast.r * (0.35 + 0.65 * grow);
  for (let y = -Math.ceil(r); y <= r; y++) {
    for (let x = -Math.ceil(r); x <= r; x++) {
      const d = Math.hypot(x, y) / r;
      if (d > 1) continue;
      const px = blast.x + x;
      const py = blast.y + y;
      if (dither(px, py) + 0.5 < fade * 1.1) continue;
      const tone = d * 2.6 + fade * 3 + (grain(px >> 1, py >> 1) - 0.5) * 1.2;
      ctx.fillStyle = C.blast[Math.max(0, Math.min(4, Math.round(tone)))]!;
      ctx.fillRect(px, py, 1, 1);
    }
  }
  ctx.fillStyle = C.foam;
  for (let i = 0; i < 14; i++) {
    const turn = i * 2.4;
    const far = r * (0.5 + grain(i, blast.x) * 0.8);
    const size = i % 4 === 0 ? 2 : 1;
    ctx.fillRect(
      Math.round(blast.x + Math.cos(turn) * far),
      Math.round(blast.y + Math.sin(turn) * far * 0.8 - age * 40),
      size,
      size,
    );
  }
}

/** Dots from the barrel. Their number shows the power. */
export function drawAim(ctx: Ctx, seat: Seat, sub: Sub, angle: number, power: number) {
  const side = seat === 0 ? 1 : -1;
  const turn = (angle * Math.PI) / 180;
  for (let i = 0; i < Math.round(power / 8); i++) {
    const far = 20 + i * 5;
    const x = Math.round(sub.x + Math.cos(turn) * far * side) - 1;
    const y = Math.round(sub.y - 2 - Math.sin(turn) * far) - 1;
    ctx.fillStyle = C.ink;
    ctx.fillRect(x - 1, y - 1, 5, 5);
    ctx.fillStyle = C.foam;
    ctx.fillRect(x, y, 3, 3);
  }
}
