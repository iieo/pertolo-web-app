import { INK, R } from '@/components/pixel/art/palette';
import {
  clamp,
  hash,
  hex,
  mixRgb,
  noise,
  Pixels,
  type RGB,
  SHINE,
  step,
} from '@/components/pixel/art/pixels';

import { dither, ROCKS } from './art';
import { DEPTH, TILE, WIDTH, ZONE_TOP, zoneAt } from './data';
import { lightAt } from './engine';
import { type Sea, T } from './world';

/** Rock, wrecks and houses, painted in pieces of 16 by 16 tiles. */
export const PIECE = 16;
export const PIECE_PX = PIECE * TILE;

const WATER: readonly (readonly [number, RGB])[] = [
  [0, hex('4a9aa8')],
  [14, hex('2f7d9a')],
  [60, hex('235f88')],
  [90, hex('1d5a66')],
  [138, hex('1c4868')],
  [220, hex('1a3560')],
  [245, hex('141f47')],
  [318, hex('101436')],
  [420, hex('1c0f30')],
];
export function waterAt(y: number): RGB {
  for (let i = 1; i < WATER.length; i++) {
    const [y1, c1] = WATER[i]!;
    const [y0, c0] = WATER[i - 1]!;
    if (y <= y1) return mixRgb(c0, c1, clamp((y - y0) / (y1 - y0)));
  }
  return WATER.at(-1)![1];
}

/** Eight texels of water from the top to the ground, to be repeated sideways. */
export function paintWater(): Pixels {
  const p = new Pixels(8, DEPTH * TILE);
  return p.fill(
    (x, y) => waterAt(Math.round((y / TILE + (dither(x, y) - 0.5) * 5) / 3) * 3),
    SHINE,
  );
}

export const NIGHT: RGB = [7, 8, 24];
/** What has to be covered with darkness, with holes for every light. */
export function paintDark(dim: number): Pixels {
  const p = new Pixels(8, DEPTH * TILE);
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < 8; x++) {
      const gone = clamp((1 - lightAt(y / TILE)) * 1.1 - 0.14) * dim;
      const v = Math.round(gone * 16 + dither(x, y) - 0.5) / 16;
      p.set(x, y, NIGHT, Math.round(clamp(v, 0, 0.96) * 255));
    }
  return p;
}

export const SKY_H = 200;
export function paintSky(): Pixels {
  const p = new Pixels(WIDTH * TILE, SKY_H);
  const [top, middle, low] = [hex('141a3c'), hex('4b3a68'), hex('e08a5c')];
  p.fill((x, y) => {
    const v = Math.round((y / SKY_H) * 14 + dither(x, y) - 0.5) / 14;
    if (y < SKY_H * 0.6 && hash(x, y, 3) > 0.996) return hex('fff3d0');
    return v < 0.62 ? mixRgb(top, middle, v / 0.62) : mixRgb(middle, low, (v - 0.62) / 0.38);
  }, SHINE);
  p.ellipse(560, 60, 13, 13, (nx, ny) =>
    nx * nx + ny * ny > 0.86 ? hex('d9c9a0') : hex('fdf0cc'),
  );
  for (const [far, color] of [
    [0, hex('5a4468')],
    [1, hex('2f2a4d')],
  ] as const)
    for (let x = 0; x < p.w; x++) {
      const near = Math.abs(x - 384) / 384;
      const tall = (noise(x / 60, far, 9) * 34 + noise(x / 14, far, 8) * 9) * near + far * near * 6;
      p.rect(x, SKY_H - Math.round(tall), 1, Math.round(tall), color);
    }
  // The harbour of the village, small and far away.
  for (let i = 0; i < 9; i++) {
    const x = 30 + i * 17 + Math.round(hash(i, 1) * 6);
    const tall = 8 + Math.round(hash(i, 2) * 6);
    p.rect(x, SKY_H - tall, 12, tall, hex('241f3f'));
    for (let k = 0; k < 7; k++) p.rect(x - 1 + k, SKY_H - tall - k, 14 - k * 2, 1, hex('3a2440'));
    p.rect(x + 3, SKY_H - tall + 3, 2, 3, hex('ffc56a'));
    if (hash(i, 3) > 0.4) p.rect(x + 7, SKY_H - tall + 3, 2, 3, hex('ffc56a'));
  }
  return p;
}

type At = (x: number, y: number) => number;
const reader =
  (sea: Sea): At =>
  (x, y) =>
    y < 0 ? T.water : x < 0 || x >= WIDTH || y >= DEPTH ? T.rock : sea.tiles[y * WIDTH + x]!;

/** Doors are painted by themselves, because they open. */
const hard = (t: number) => t === T.rock || t === T.wood || t === T.brick;

/** The wall behind caves and rooms, 0 in the open sea. Small leftovers between two ledges are dropped. */
export function findWalls(sea: Sea): Uint8Array {
  const at = reader(sea);
  const walls = new Uint8Array(WIDTH * DEPTH);
  const hits = (x: number, y: number, dx: number, dy: number, most: number) => {
    for (let k = 1; k <= most; k++) {
      const t = at(x + dx * k, y + dy * k);
      if (t !== T.water) return t;
    }
    return 0;
  };
  for (let y = 6; y < DEPTH; y++)
    for (let x = 0; x < WIDTH; x++) {
      if (at(x, y) !== T.water) continue;
      const around = [
        hits(x, y, 0, -1, 10),
        hits(x, y, 0, 1, 10),
        hits(x, y, -1, 0, 15),
        hits(x, y, 1, 0, 15),
      ];
      if (around.includes(0)) continue;
      walls[y * WIDTH + x] =
        around.filter((t) => t === T.wood).length > 1
          ? T.wood
          : around.filter((t) => t === T.brick).length > 1
            ? T.brick
            : T.rock;
    }
  const seen = new Uint8Array(walls.length);
  for (let i = 0; i < walls.length; i++) {
    if (!walls[i] || seen[i]) continue;
    const room = [i];
    seen[i] = 1;
    for (let k = 0; k < room.length; k++)
      for (const n of [room[k]! - 1, room[k]! + 1, room[k]! - WIDTH, room[k]! + WIDTH])
        if (walls[n] && !seen[n]) {
          seen[n] = 1;
          room.push(n);
        }
    if (room.length < 30) for (const n of room) walls[n] = 0;
  }
  return walls;
}

const BRICK = R.sand.map((c) => mixRgb(c, hex('5b6f8f'), 0.45)) as unknown as typeof R.sand;

export function paintPiece(sea: Sea, walls: Uint8Array, cx: number, cy: number): Pixels {
  const p = new Pixels(PIECE_PX, PIECE_PX);
  const at = reader(sea);
  const x0 = cx * PIECE;
  const y0 = cy * PIECE;
  const roofAt = (x: number, y: number) => (x < 0 || x >= WIDTH ? 0 : (walls[y * WIDTH + x] ?? 0));
  for (let ty = y0; ty < y0 + PIECE; ty++)
    for (let tx = x0; tx < x0 + PIECE; tx++) {
      const t = at(tx, ty);
      const left = (tx - x0) * TILE;
      const top = (ty - y0) * TILE;
      if (!hard(t)) {
        if (ty > 5) wallBehind(p, at, roofAt, tx, ty, left, top);
        continue;
      }
      const open: [number, number][] = [];
      const reach = t === T.rock ? 2 : 1;
      for (let dy = -reach; dy <= reach; dy++)
        for (let dx = -reach; dx <= reach; dx++) {
          const n = at(tx + dx, ty + dy);
          if (t === T.rock ? !hard(n) : n !== t) open.push([dx, dy]);
        }
      const has = (dx: number, dy: number) => !hard(at(tx + dx, ty + dy));
      const [n, e, s, w] = [has(0, -1), has(1, 0), has(0, 1), has(-1, 0)];
      for (let py = 0; py < TILE; py++)
        for (let px = 0; px < TILE; px++) {
          const wx = tx * TILE + px;
          const wy = ty * TILE + py;
          let far = 99;
          let above = false;
          for (const [dx, dy] of open) {
            const gx = dx < 0 ? px - dx * TILE - TILE : dx > 0 ? dx * TILE - 1 - px : -1;
            const gy = dy < 0 ? py - dy * TILE - TILE : dy > 0 ? dy * TILE - 1 - py : -1;
            const d = Math.max(gx, gy);
            if (d < far || (d === far && dy < 0 && dx === 0)) {
              far = d;
              above = dy < 0 && gy >= gx;
            }
          }
          const color =
            t === T.rock
              ? rock(wx, wy, px, py, far, above, n, e, s, w)
              : t === T.wood
                ? wood(wx, wy, far)
                : brick(wx, wy, far);
          if (color) p.set(left + px, top + py, color);
        }
    }
  return p;
}

function rock(
  wx: number,
  wy: number,
  px: number,
  py: number,
  far: number,
  above: boolean,
  n: boolean,
  e: boolean,
  s: boolean,
  w: boolean,
): RGB | null {
  const [ax, ay] = [TILE - 1 - px, TILE - 1 - py];
  const cut = 3;
  if ((n && w && px + py < cut) || (n && e && ax + py < cut)) return null;
  if ((s && w && px + ay < cut) || (s && e && ax + ay < cut)) return null;
  const rough = hash(wx >> 2, wy >> 2, 21) < 0.45 ? 1 : 0;
  const d = far - rough;
  if (d < 0) return null;
  // Zones flow into each other instead of ending at a line.
  const row = wy / TILE + (noise(wx / 14, wy / 14, 5) - 0.5) * 12;
  const look = ROCKS[zoneAt(Math.max(0, row))]!;
  if (d === 0) return mixRgb(INK, look.ramp[0], 0.35);
  const bump = noise(wx / 7, wy / 5, 11) - 0.5;
  if (above && d < 3 + Math.round(noise(wx / 5, 0, 13) * 3))
    return step(look.crust, 4.3 - d * 0.55 + (dither(wx, wy) - 0.5) * 0.8);
  const tone = 3.1 - d * 0.16 + bump * 2.2 + (above ? 0.3 : 0) + (dither(wx, wy) - 0.5) * 0.7;
  if (d > 8) {
    const deep = clamp((d - 8) / 6 + bump * 0.4);
    if (deep > dither(wx, wy)) return hash(wx >> 1, wy >> 1, 6) < 0.05 ? look.ramp[0] : look.inner;
  }
  return step(look.ramp, Math.max(0, tone));
}

function wood(wx: number, wy: number, far: number): RGB {
  if (far === 0) return INK;
  const moss = far < 3 && noise(wx / 5, wy / 5, 4) > 0.62;
  if (moss) return step(R.oak, 2 + (wx % 2));
  if (wy % 4 === 0) return step(R.timber, 0);
  const nail = wx % 16 === 3 && wy % 4 === 2;
  return nail ? R.iron[2] : step(R.timber, 1.6 + noise(wx / 9, wy >> 2, 5) * 1.5);
}

function brick(wx: number, wy: number, far: number): RGB {
  if (far === 0) return INK;
  const row = wy >> 2;
  const seam = wy % 4 === 0 || (wx + (row % 2) * 4) % 8 === 0;
  const shade = hash((wx + (row % 2) * 4) >> 3, row, 9);
  return step(BRICK, seam ? 0.6 : 2 + shade * 1.6);
}

function wallBehind(
  p: Pixels,
  at: At,
  roofAt: (x: number, y: number) => number,
  tx: number,
  ty: number,
  left: number,
  top: number,
) {
  for (let py = 0; py < TILE; py++)
    for (let px = 0; px < TILE; px++) {
      const wx = tx * TILE + px;
      const wy = ty * TILE + py;
      // A ragged edge where a cave opens into the sea.
      const jx = Math.floor((wx + (noise(wx / 6, wy / 6, 17) - 0.5) * 14) / TILE);
      const kind = at(jx, ty) === T.water ? roofAt(jx, ty) : roofAt(tx, ty);
      if (!kind) continue;
      const sea = waterAt(ty);
      let color: RGB;
      if (kind === T.rock) {
        const look = ROCKS[zoneAt(ty)]!;
        const v = noise(wx / 10, wy / 8, 31) + (dither(wx, wy) - 0.5) * 0.3;
        color = mixRgb(look.inner, sea, v > 0.66 ? 0.5 : v > 0.4 ? 0.36 : 0.24);
      } else if (kind === T.wood) {
        color = mixRgb(step(R.timber, wy % 6 === 0 ? 0 : 1), sea, 0.55);
      } else {
        const row = Math.floor(wy / 5);
        const seam = wy % 5 === 0 || (wx + (row % 2) * 5) % 10 === 0;
        color = mixRgb(step(BRICK, seam ? 0 : 1), sea, 0.62);
      }
      p.set(left + px, top + py, color);
    }
}

export interface Plant {
  kind: 'coral' | 'kelp' | 'mushroom';
  x: number;
  y: number;
  /** Which picture, and for kelp how tall. */
  look: number;
  zone: number;
}

/** Everything that grows, by row. */
export function growPlants(sea: Sea): Map<number, Plant[]> {
  const rows = new Map<number, Plant[]>();
  const at = reader(sea);
  const taken = [...sea.vents, ...sea.clams, ...sea.chests, ...sea.relics, ...sea.horns];
  for (let y = 8; y < DEPTH - 1; y++)
    for (let x = 1; x < WIDTH - 1; x++) {
      if (at(x, y) !== T.water || at(x, y + 1) !== T.rock) continue;
      if (taken.some((t) => Math.abs(t.x - x) < 2 && Math.abs(t.y - y) < 2)) continue;
      const zone = zoneAt(y);
      const h = hash(x, y, sea.seed % 9973);
      let free = 1;
      while (free < 14 && at(x, y - free) === T.water) free++;
      const add = (kind: Plant['kind'], look: number) => {
        const list = rows.get(y);
        const plant = { kind, x, y, look, zone };
        if (list) list.push(plant);
        else rows.set(y, [plant]);
      };
      if (zone === 1 && h < 0.36 && free > 4)
        add('kelp', Math.min(free - 1, 3 + Math.floor(h * 30)));
      else if (zone === 3 && h < 0.13) add('mushroom', Math.floor(h * 100) % 3);
      else if (h > 0.78 && free > 1) add('coral', Math.floor(h * 1000) % 7);
    }
  return rows;
}

export function paintKelp(frame: number, tip: boolean): Pixels {
  const p = new Pixels(14, TILE);
  for (let y = 0; y < TILE; y++) {
    const sway = Math.sin(((y + frame * 2) / 8) * Math.PI) * 1.2;
    const x = 6 + Math.round(sway);
    p.rect(x, y, tip && y < 3 ? 1 : 2, 1, step(R.oak, 2 + (y % 3 === 0 ? 1 : 0)));
    if (y % 4 === 1 && !(tip && y < 2)) {
      const side = (y >> 2) % 2 ? 1 : -1;
      for (let k = 1; k < 5; k++)
        p.set(x + side * k + (side > 0 ? 1 : 0), y - (k >> 1), step(R.oak, 4 - k * 0.4));
    }
  }
  return p;
}

export function paintMushroom(look: number): Pixels {
  const p = new Pixels(16, 16);
  const glow = [hex('7ff0e0'), hex('9fb8ff'), hex('d79bff')][look]!;
  for (const [x, y, r] of [
    [6, 6, 4],
    [11, 10, 3],
  ] as const) {
    p.rect(x, y, 1, 16 - y, mixRgb(glow, INK, 0.45));
    p.ellipse(x, y, r, r * 0.8, (_, ny) =>
      ny > 0.25 ? null : mixRgb(glow, INK, ny > -0.2 ? 0.3 : 0),
    );
  }
  for (let i = 3; i < p.data.length; i += 4) if (p.data[i]) p.data[i] = SHINE;
  return p.outline(mixRgb(INK, glow, 0.2));
}

export function paintDoor(kind: number): Pixels {
  const p = new Pixels(TILE, TILE);
  if (kind === T.boulder) {
    p.ellipse(3.5, 3.5, 4.4, 4.4, (nx, ny, x, y) =>
      step(R.stone, 3.4 - ny * 1.2 - nx * 0.6 - (hash(x >> 1, y >> 1, 2) < 0.25 ? 1 : 0)),
    );
    return p;
  }
  if (kind === T.hatch) {
    p.fill((x, y) => step(R.timber, x % 4 === 0 ? 1 : 3.4 - (y % 5 === 0 ? 1 : 0)));
    p.rect(0, 1, 8, 2, R.iron[3]);
    p.rect(0, 5, 8, 2, R.iron[3]);
    p.set(2, 1, R.iron[5]);
    p.set(6, 5, R.iron[5]);
    return p;
  }
  p.fill((x, y) => step(R.brass, x === 0 || y === 0 ? 1 : 2.4 + (hash(x, y, 3) < 0.2 ? 1 : 0)));
  p.rect(3, 2, 3, 4, R.brass[4]);
  p.rect(4, 3, 1, 2, INK);
  return p;
}

export function paintVent(): Pixels {
  const p = new Pixels(18, 16);
  for (let y = 0; y < 16; y++) {
    const half = 2.5 + y * 0.38;
    for (let x = -Math.round(half); x <= half; x++)
      p.set(9 + x, y, step(R.tileRed, 2.6 - (x / half) * 0.9 - (hash(x, y >> 1, 4) < 0.3 ? 1 : 0)));
  }
  p.rect(7, 0, 5, 2, hex('ff9a4a'), SHINE);
  return p.outline(INK);
}

export const ZONE_LINES = ZONE_TOP.slice(1, 5);
