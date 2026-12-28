import { INK, R } from '@/components/pixel/art/palette';
import { hash, hex, Pixels, type RGB, SHINE } from '@/components/pixel/art/pixels';

import {
  ANIMAL_ART,
  coral,
  DIVER_W,
  eelOpen,
  paintBell,
  paintBoat,
  paintClam,
  paintDiver,
  paintFar,
  paintHorn,
  paintLight,
  paintRelic,
  paintTreasure,
} from './art';
import { ANIMAL, BOAT_X, DEPTH, type Levels, RELICS, TILE, WIDTH } from './data';
import {
  type Animal,
  clamOpen,
  type Dive,
  type DiveEvent,
  lampOf,
  lightAt,
  POCKET_AIR,
  VENT,
  ventState,
} from './engine';
import {
  findWalls,
  growPlants,
  paintDark,
  paintDoor,
  paintKelp,
  paintMushroom,
  paintPiece,
  paintSky,
  paintVent,
  paintWater,
  PIECE,
  PIECE_PX,
  type Plant,
  SKY_H,
} from './ground';
import { type Sea, T } from './world';

export function toCanvas(p: Pixels, exact = false): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = p.w;
  canvas.height = p.h;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(p.w, p.h);
  image.data.set(p.data);
  if (!exact)
    for (let i = 3; i < image.data.length; i += 4) if (image.data[i]! >= 200) image.data[i] = 255;
  context.putImageData(image, 0, 0);
  return canvas;
}

export interface View {
  /** Size in texels, and pieces per texel so that slow movement stays smooth. */
  w: number;
  h: number;
  fine: number;
}

interface Bubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  left: number;
  color: string;
  size: number;
}

export interface Signs {
  /** Direction to the next treasure, and whether it belongs to the story. */
  sonar: { angle: number; story: boolean } | null;
  /** Direction home, only while the air is short. */
  home: number | null;
}

const css = ([r, g, b]: RGB, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
const FAR_H = 256;
const TILTS = [-60, -30, 0, 30, 60] as const;
const LIGHT_STEP = 8;

/** Turns a strip of pictures, for the diver who swims up or down. */
function turned(strip: Pixels, w: number, degrees: number): Pixels {
  if (degrees === 0) return strip;
  const frames = strip.w / w;
  const size = Math.max(w, strip.h);
  const out = new Pixels(size * frames, size);
  const a = (-degrees / 180) * Math.PI;
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  const mid = (size - 1) / 2;
  for (let f = 0; f < frames; f++)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const sx = Math.round((x - mid) * cos - (y - mid) * sin + (w - 1) / 2);
        const sy = Math.round((x - mid) * sin + (y - mid) * cos + (strip.h - 1) / 2);
        if (sx < 0 || sx >= w) continue;
        const alpha = strip.alpha(sx + f * w, sy);
        if (alpha) out.set(x + f * size, y, strip.at(sx + f * w, sy), alpha);
      }
  return out;
}

function arrow(angle: number, story: boolean, home: boolean): Pixels {
  const p = new Pixels(15, 15);
  const color = home ? R.cream[5] : story ? R.berry[4] : R.honey[4];
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  for (let y = 1; y < 14; y++)
    for (let x = 1; x < 14; x++) {
      const u = (x - 7) * cos + (y - 7) * sin;
      const v = Math.abs(-(x - 7) * sin + (y - 7) * cos);
      const tip = u > -4 && u < 5 && v < (5 - u) * 0.75;
      // Home is a double hook, treasure a full arrow, the story a hollow one.
      if (!tip) continue;
      if (home && (v < (2 - u) * 0.75 - 0.6 || (u > -1.5 && u < 0))) continue;
      if (story && u > -2.5 && v < (2 - u) * 0.75) continue;
      p.set(x, y, color, SHINE);
    }
  return p.outline(INK);
}

function paintMark(): Pixels {
  const p = new Pixels(9, 13);
  p.rect(2, 1, 5, 11, R.honey[5]);
  p.rect(1, 2, 7, 9, R.honey[5]);
  p.rect(4, 3, 1, 5, R.berry[1]);
  p.rect(4, 9, 1, 1, R.berry[1]);
  return p.outline(INK);
}

function paintGlint(): Pixels {
  const p = new Pixels(5, 5);
  p.rect(2, 0, 1, 5, [255, 250, 220], SHINE);
  p.rect(0, 2, 5, 1, [255, 250, 220], SHINE);
  return p;
}

/** Draws the sea from the side. Every picture is painted once and only copied afterwards. */
export class SeaPainter {
  private view: View = { w: 0, h: 0, fine: 1 };
  private sprites = new Map<string, HTMLCanvasElement>();
  private pieces = new Map<number, HTMLCanvasElement>();
  private plants: Map<number, Plant[]>;
  private walls: Uint8Array;
  private water: CanvasPattern;
  private darkness: CanvasPattern;
  private shade = document.createElement('canvas');
  private shadeContext = this.shade.getContext('2d')!;
  private bubbles: Bubble[] = [];
  private camera: { x: number; y: number } | null = null;
  private time = 0;
  private legs = 0;
  private breath = 0;
  private near: { x: number; y: number; r: number }[] = [];

  constructor(
    private readonly context: CanvasRenderingContext2D,
    private readonly sea: Sea,
    private readonly levels: Levels,
  ) {
    this.plants = growPlants(sea);
    this.walls = findWalls(sea);
    this.water = context.createPattern(toCanvas(paintWater()), 'repeat-x')!;
    this.darkness = this.shadeContext.createPattern(toCanvas(paintDark(1), true), 'repeat-x')!;
  }

  resize(view: View) {
    this.view = view;
    this.shade.width = view.w + 2;
    this.shade.height = view.h + 2;
  }

  /** The next picture starts at the diver instead of gliding there. */
  jump() {
    this.camera = null;
  }

  private sprite(key: string, paint: () => Pixels, exact = false) {
    let sprite = this.sprites.get(key);
    if (!sprite) this.sprites.set(key, (sprite = toCanvas(paint(), exact)));
    return sprite;
  }

  private piece(cx: number, cy: number, now: boolean): HTMLCanvasElement | null {
    const key = cy * 100 + cx;
    let piece = this.pieces.get(key) ?? null;
    if (!piece && now) {
      piece = toCanvas(paintPiece(this.sea, this.walls, cx, cy));
      if (this.pieces.size > 70) this.pieces.delete(this.pieces.keys().next().value!);
      this.pieces.set(key, piece);
    }
    return piece;
  }

  show(event: DiveEvent, d: Dive, calm: boolean) {
    const burst = (n: number, color: RGB, power: number, size = 1) => {
      if (calm) n = Math.ceil(n / 3);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 7;
        this.bubbles.push({
          x: d.x * TILE,
          y: d.y * TILE,
          vx: Math.cos(a) * power * Math.random(),
          vy: Math.sin(a) * power * Math.random(),
          left: 0.3 + Math.random() * 0.4,
          color: css(color),
          size,
        });
      }
    };
    if (event.kind === 'take') burst(7, R.honey[5], 60);
    if (event.kind === 'find' || event.kind === 'relic') burst(12, R.cream[5], 70);
    if (event.kind === 'horn') burst(26, R.berry[5], 90, 2);
    if (event.kind === 'hurt') burst(18, R.ice[5], 90, 2);
    if (event.kind === 'door') burst(20, R.timber[4], 80, 2);
  }

  paint(d: Dive, rest: number, dt: number, calm: boolean, signs: Signs) {
    const { context: c, view } = this;
    const { w, h, fine } = view;
    if (w === 0) return;
    this.time += dt;
    const speed = Math.hypot(d.vx, d.vy);
    this.legs += dt * (2.5 + speed * 0.9);
    const ahead = d.over || rest === 0 ? 0 : rest / 60;
    const x = (d.x + d.vx * ahead) * TILE;
    const y = (d.y + d.vy * ahead) * TILE;

    const goal = {
      x: x + (calm ? 0 : d.vx * 2.6),
      y: y + (calm ? 0 : d.vy * 3),
    };
    if (!this.camera) this.camera = { x, y };
    const pull = calm ? 1 : Math.min(1, dt * 4);
    this.camera.x += (goal.x - this.camera.x) * pull;
    this.camera.y += (goal.y - this.camera.y) * pull;
    const snap = (v: number) => Math.round(v * fine) / fine;
    const clampTo = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
    const left = snap(
      w >= WIDTH * TILE
        ? (WIDTH * TILE - w) / 2
        : clampTo(this.camera.x - w / 2, 0, WIDTH * TILE - w),
    );
    const top = snap(clampTo(this.camera.y - h / 2, -h * 0.42, DEPTH * TILE - h));
    const sx = (v: number) => snap(v - left);
    const sy = (v: number) => snap(v - top);

    c.setTransform(fine, 0, 0, fine, 0, 0);
    c.imageSmoothingEnabled = false;
    c.globalAlpha = 1;
    this.near = [];
    this.backdrop(left, top, calm);
    this.ground(left, top);
    this.streams(d, left, top, calm);
    this.growth(left, top, sx, sy, calm);
    this.places(d, left, top, sx, sy, calm);
    for (const a of d.animals) this.animal(d, a, left, top, sx, sy, calm);
    this.diver(d, sx(x), sy(y), dt, calm);
    this.drift(dt, sx, sy);
    this.dark(d, x, y, left, top);
    this.marks(d, sx, sy, left, top, calm);
    if (d.ink > 0) this.ink(d, sx(x), sy(y));
    if (d.flash > 0) {
      const r = 72;
      c.globalAlpha = (d.flash / 0.7) * (calm ? 0.35 : 0.7);
      c.drawImage(this.light(r), sx(x) - r, sy(y) - r);
      c.globalAlpha = 1;
    }
    this.signs(d, sx(x), sy(y), signs);
  }

  private light(radius: number) {
    const r = Math.max(LIGHT_STEP, Math.round(radius / LIGHT_STEP) * LIGHT_STEP);
    return this.sprite(`light${r}`, () => paintLight(r, 0.75), true);
  }

  private backdrop(left: number, top: number, calm: boolean) {
    const { context: c, view } = this;
    const { w, h } = view;
    if (top < 0) {
      const sky = this.sprite('sky', paintSky);
      c.fillStyle = '#141a3c';
      c.fillRect(0, 0, w, h);
      const wide = WIDTH * TILE;
      for (let x = -left; x < w; x += wide) c.drawImage(sky, x, -top - SKY_H);
      if (left < 0) c.drawImage(sky, -left - wide, -top - SKY_H);
    }
    c.save();
    c.translate(-left, -top);
    c.fillStyle = this.water;
    c.fillRect(left, Math.max(0, top), w, h);
    c.restore();
    for (const [i, way, alpha] of [
      [0, 0.35, 0.16],
      [1, 0.6, 0.22],
    ] as const) {
      const wide = 460;
      const far = this.sprite(`far${i}`, () => paintFar(wide, FAR_H, 40 + i, [10, 14, 40]));
      const x = Math.round((w - wide) / 2 - (left + w / 2 - (WIDTH * TILE) / 2) * way * 0.5);
      const shift = top * way;
      c.globalAlpha = alpha;
      for (let k = Math.floor(shift / FAR_H); k * FAR_H - shift < h; k++) {
        const y = Math.round(k * FAR_H - shift);
        // Not above the surface.
        const cut = Math.max(0, Math.ceil(-top + 60 - y));
        if (cut < FAR_H) c.drawImage(far, 0, cut, wide, FAR_H - cut, x, y + cut, wide, FAR_H - cut);
        c.fillStyle = 'rgb(10,14,40)';
        const from = Math.max(y, Math.ceil(-top + 60));
        if (from < y + FAR_H) {
          if (x > 0) c.fillRect(0, from, x, y + FAR_H - from);
          if (x + wide < w) c.fillRect(x + wide, from, w - x - wide, y + FAR_H - from);
        }
      }
      c.globalAlpha = 1;
    }
    if (top < 60 * TILE) {
      // Rays of the evening sun, fading with the depth.
      for (let i = 0; i < 7; i++) {
        const x = 60 + i * 104 + (calm ? 0 : Math.sin(this.time / 5 + i) * 10) - left * 0.9;
        if (x < -160 || x > w + 60) continue;
        const ray = this.sprite(
          `ray${i % 3}`,
          () => {
            const p = new Pixels(150, 300);
            for (let y = 0; y < 300; y++) {
              const wide = 10 + (i % 3) * 6 + y * 0.05;
              for (let k = 0; k < wide; k++)
                p.set(100 - y * 0.32 + k, y, [255, 226, 170], Math.round(38 * (1 - y / 300)));
            }
            return p;
          },
          true,
        );
        c.drawImage(ray, Math.round(x), Math.round(-top));
      }
    }
    if (top < 4) {
      const y = Math.round(-top);
      c.fillStyle = css(hex('ffd9a0'), 0.8);
      for (let x = -(Math.round(left) % 24); x < w; x += 12) {
        const at = Math.round((x + left) / 12);
        const lift = calm ? at % 2 : Math.round(Math.sin(this.time * 1.4 + at * 1.3));
        c.fillRect(x, y + lift, 7 + (at % 3) * 2, 1);
      }
      c.fillStyle = css(hex('bfe8e0'), 0.5);
      c.fillRect(0, y + 2, w, 1);
    }
  }

  private ground(left: number, top: number) {
    const { context: c, view } = this;
    const x0 = Math.max(0, Math.floor(left / PIECE_PX));
    const x1 = Math.min(WIDTH / PIECE - 1, Math.floor((left + view.w) / PIECE_PX));
    const y0 = Math.max(0, Math.floor(top / PIECE_PX));
    const y1 = Math.min(Math.ceil(DEPTH / PIECE) - 1, Math.floor((top + view.h) / PIECE_PX));
    for (let cy = y0; cy <= y1; cy++)
      for (let cx = x0; cx <= x1; cx++)
        c.drawImage(this.piece(cx, cy, true)!, cx * PIECE_PX - left, cy * PIECE_PX - top);
    // One piece ahead per picture, so nothing stutters at the edge.
    for (const cy of [y1 + 1, y0 - 1])
      for (let cx = x0; cx <= x1; cx++)
        if (cy >= 0 && cy < Math.ceil(DEPTH / PIECE) && !this.pieces.has(cy * 100 + cx)) {
          this.piece(cx, cy, true);
          return;
        }
    c.fillStyle = css(INK);
    if (left < 0) {
      c.fillRect(0, -top, -left, view.h + top + view.h);
      c.fillRect(WIDTH * TILE - left, -top, view.w, view.h * 2);
    }
  }

  private streams(d: Dive, left: number, top: number, calm: boolean) {
    const { context: c, view } = this;
    for (const s of this.sea.streams) {
      const y0 = s.y * TILE - top;
      if (y0 > view.h || y0 + s.h * TILE < 0) continue;
      const [w, h] = [s.w * TILE, s.h * TILE];
      const count = Math.round((s.w * s.h) / 9);
      const push = calm ? 0 : this.time * TILE;
      c.fillStyle = 'rgba(200,240,235,0.55)';
      for (let i = 0; i < count; i++) {
        const u = ((hash(i, s.y, 1) * w + push * s.fx * 1.3) % w) + (s.fx < 0 ? w : 0);
        const v = ((hash(i, s.y, 2) * h + push * s.fy * 1.3) % h) + (s.fy < 0 ? h : 0);
        const x = s.x * TILE + (u % w);
        const y = s.y * TILE + (v % h);
        const tile = d.tiles[Math.floor(y / TILE) * WIDTH + Math.floor(x / TILE)];
        if (tile !== T.water) continue;
        const [px, py] = [Math.round(x - left), Math.round(y - top)];
        // Small hooks that point where the water goes.
        if (Math.abs(s.fx) >= Math.abs(s.fy)) {
          const f = Math.sign(s.fx);
          c.fillRect(px - (f > 0 ? 6 : 0), py, 7, 1);
          c.fillRect(px - f, py - 1, 1, 3);
        } else {
          const f = Math.sign(s.fy);
          c.fillRect(px, py - (f > 0 ? 6 : 0), 1, 7);
          c.fillRect(px - 1, py - f, 3, 1);
        }
      }
    }
  }

  private growth(
    left: number,
    top: number,
    sx: (v: number) => number,
    sy: (v: number) => number,
    calm: boolean,
  ) {
    const { context: c, view } = this;
    const from = Math.floor(top / TILE) - 1;
    const to = Math.ceil((top + view.h) / TILE) + 12;
    for (let row = from; row <= to; row++)
      for (const plant of this.plants.get(row) ?? []) {
        const px = plant.x * TILE + 4;
        if (px < left - 20 || px > left + view.w + 20) continue;
        const foot = (plant.y + 1) * TILE + 1;
        if (plant.kind === 'coral') {
          const image = this.sprite(`coral${plant.zone}-${plant.look}`, () =>
            coral(plant.look * 13 + plant.zone * 7, plant.zone),
          );
          c.drawImage(image, sx(px - 10), sy(foot - 20));
        } else if (plant.kind === 'mushroom') {
          const image = this.sprite(`mushroom${plant.look}`, () => paintMushroom(plant.look));
          c.drawImage(image, sx(px - 8), sy(foot - 16));
          this.near.push({ x: px, y: foot - 9, r: 26 });
        } else {
          for (let k = 0; k < plant.look; k++) {
            const tip = k === plant.look - 1;
            const beat = calm ? 0 : this.time * 1.6;
            const frame = (((Math.floor(beat + k * 0.6 + plant.x) + k * 4) % 8) + 8) % 8;
            const image = this.sprite(`kelp${frame}${tip}`, () => paintKelp(frame, tip));
            c.drawImage(image, sx(px - 7), sy(foot - (k + 1) * TILE));
          }
        }
      }
  }

  private places(
    d: Dive,
    left: number,
    top: number,
    sx: (v: number) => number,
    sy: (v: number) => number,
    calm: boolean,
  ) {
    const { context: c, view, sea } = this;
    const inView = (x: number, y: number, far = 40) =>
      x > left - far && x < left + view.w + far && y > top - far && y < top + view.h + far;
    const put = (image: HTMLCanvasElement, x: number, y: number) =>
      c.drawImage(image, sx(x - image.width / 2), sy(y - image.height / 2));

    if (top < 40) {
      const bob = calm ? 0 : Math.round(Math.sin(this.time * 1.1));
      const boat = this.sprite('boat', paintBoat);
      const [bx, by] = [(BOAT_X + 0.5) * TILE, bob];
      c.drawImage(boat, sx(bx - 42), sy(by - 48));
      c.fillStyle = css(R.cream[3]);
      for (let k = 0; k < 3; k++) {
        c.fillRect(sx(bx - 4), sy(by + 5 + k * 4), 8, 1);
        c.fillRect(sx(bx - 4), sy(by + 5 + k * 4 - 3), 1, 4);
        c.fillRect(sx(bx + 3), sy(by + 5 + k * 4 - 3), 1, 4);
      }
    }

    sea.pockets.forEach((p, i) => {
      const [px, py] = [(p.x + 0.5) * TILE, p.y * TILE];
      if (!inView(px, py) || d.pockets[i]! <= 0) return;
      const deep = Math.max(2, Math.round((d.pockets[i]! / POCKET_AIR) * 13));
      for (let k = -19; k < 19; k++) {
        const tall = Math.round(deep * Math.sqrt(1 - (k / 19) ** 2));
        const tile = d.tiles[p.y * WIDTH + Math.floor((px + k) / TILE)];
        if (tall < 1 || tile !== T.water) continue;
        c.fillStyle = 'rgba(190,232,240,0.5)';
        c.fillRect(sx(px + k), sy(py), 1, tall);
        c.fillStyle = 'rgba(240,252,255,0.95)';
        c.fillRect(sx(px + k), sy(py + tall), 1, 1);
      }
      this.near.push({ x: px, y: py + 6, r: 32 });
    });

    for (const door of sea.doors) {
      if (!inView(door.x * TILE, door.y * TILE, 60)) continue;
      const image = this.sprite(`door${door.kind}`, () => paintDoor(door.kind));
      for (const cell of door.cells)
        if (d.tiles[cell] !== T.water)
          c.drawImage(image, sx((cell % WIDTH) * TILE), sy(Math.floor(cell / WIDTH) * TILE));
    }

    sea.vents.forEach((v, i) => {
      const [px, py] = [(v.x + 0.5) * TILE, (v.y + 1) * TILE];
      if (!inView(px, py, 90)) return;
      const state = ventState(i, d.time);
      const shake = state === 'rumble' && !calm ? Math.round(Math.sin(this.time * 40)) : 0;
      c.drawImage(this.sprite('vent', paintVent), sx(px - 9 + shake), sy(py - 15));
      this.near.push({ x: px, y: py - 14, r: state === 'quiet' ? 20 : 34 });
      if (state === 'quiet') return;
      const high = state === 'blow' ? VENT.high * TILE : 14;
      for (let k = 0; k < (state === 'blow' ? 26 : 5); k++) {
        const run = (hash(k, i) + this.time * (state === 'blow' ? 1.5 : 0.8)) % 1;
        const wide = 2 + run * 8;
        const s = 3 + Math.round(run * 3);
        c.fillStyle = k % 3 === 0 ? 'rgba(255,190,120,0.85)' : 'rgba(120,105,130,0.85)';
        c.fillRect(
          sx(px + Math.round((hash(k, 7) - 0.5) * wide) - s / 2),
          sy(py - 15 - Math.round(run * high)),
          s,
          s,
        );
      }
      if (state === 'blow') this.near.push({ x: px, y: py - 44, r: 40 });
    });

    for (const clam of sea.clams) {
      const [px, py] = [(clam.x + 0.5) * TILE, (clam.y + 0.5) * TILE];
      if (!inView(px, py)) continue;
      const loot = d.loot.find(
        (l) => l.how === 'clam' && l.x === clam.x + 0.5 && l.y === clam.y + 0.5,
      );
      const open = loot ? clamOpen(loot.id, d.time) : 0;
      put(
        this.sprite(open > 0.5 ? 'clam1' : 'clam0', () => paintClam(open > 0.5)),
        px,
        py - 3,
      );
      if (loot && open > 0.5 && !d.gone.has(loot.id)) {
        put(
          this.sprite(loot.kind, () => paintTreasure(loot.kind)),
          px,
          py - 3,
        );
        this.glint(loot.id, sx(px), sy(py - 3), calm);
      }
    }
    const lie = (id: number, kind: Parameters<typeof paintTreasure>[0], x: number, y: number) => {
      const [px, py] = [x * TILE, y * TILE];
      if (!inView(px, py)) return;
      put(
        this.sprite(kind, () => paintTreasure(kind)),
        px,
        py - 1,
      );
      if (kind === 'crystal') this.near.push({ x: px, y: py, r: 22 });
      this.glint(id, sx(px), sy(py - 1), calm);
    };
    for (const l of d.loot) if (l.how !== 'clam' && !d.gone.has(l.id)) lie(l.id, l.kind, l.x, l.y);
    d.loose.forEach((l, i) => lie(900 + i, l.kind, l.x, l.y));
    if (d.daily) return;
    sea.relics.forEach((r, i) => {
      const [px, py] = [(r.x + 0.5) * TILE, (r.y + 0.5) * TILE];
      if (d.relics.has(i) || !inView(px, py)) return;
      put(
        this.sprite(RELICS[i]!.id, () => paintRelic(RELICS[i]!.id)),
        px,
        py - 1,
      );
      this.near.push({ x: px, y: py, r: 18 });
      this.glint(700 + i, sx(px), sy(py - 1), calm);
    });
    sea.horns.forEach((r, i) => {
      const [px, py] = [(r.x + 0.5) * TILE, (r.y + 0.5) * TILE];
      if (d.horns.has(i) || !inView(px, py)) return;
      const lift = calm ? 0 : Math.sin(this.time * 2) * 1.5;
      c.globalAlpha = 0.5;
      put(this.light(16), px, py - 2);
      c.globalAlpha = 1;
      put(this.sprite('horn', paintHorn), px, py - 3 + lift);
      this.near.push({ x: px, y: py, r: 40 });
    });
    const [bx, by] = [(sea.bell.x + 0.5) * TILE, (sea.bell.y + 0.5) * TILE];
    if (inView(bx, by, 200)) {
      const swing = d.bellTime > 0 && !calm ? Math.sin(d.bellTime * 5) * 4 : 0;
      put(this.sprite('bell', paintBell), bx + swing, by - 4);
      this.near.push({ x: bx, y: by, r: 44 });
    }
  }

  private glint(id: number, x: number, y: number, calm: boolean) {
    const t = (this.time + id * 0.73) % 2.6;
    if (calm ? id % 2 : t > 0.35) return;
    const image = this.sprite('glint', paintGlint);
    this.context.drawImage(image, x - 1 + ((id * 3) % 5), y - 6 + ((id * 5) % 4));
  }

  private animal(
    d: Dive,
    a: Animal,
    left: number,
    top: number,
    sx: (v: number) => number,
    sy: (v: number) => number,
    calm: boolean,
  ) {
    const { context: c, view } = this;
    const [px, py] = [a.x * TILE, a.y * TILE];
    if (px < left - 60 || px > left + view.w + 60 || py < top - 40 || py > top + view.h + 40)
      return;
    const kind = ANIMAL[a.id];
    if (kind.manner === 'eel') return this.eel(d, a, sx, sy);
    const sheet = ANIMAL_ART[a.id];
    const image = this.sprite(`animal-${a.id}`, sheet.paint);
    const wide = image.width / sheet.frames;
    const rate = calm ? 2 : a.mood === 'strike' ? 14 : 4 + kind.speed;
    let frame = Math.floor(this.time * rate + a.phase) % sheet.frames;
    if (a.id === 'puffer') frame = Math.min(3, Math.floor(a.out * 3.99));
    if (a.id === 'angler') frame = a.mood === 'warn' ? 2 : a.mood === 'strike' ? 3 : frame % 2;
    if (a.id === 'gulper') frame = a.mood === 'warn' ? 1 : a.mood === 'strike' ? 2 : 0;
    const lift = kind.manner === 'rest' ? image.height / 2 - kind.h * TILE + 1 : 0;
    c.save();
    c.translate(sx(px), sy(py - lift));
    if (a.dir < 0) c.scale(-1, 1);
    c.drawImage(
      image,
      frame * wide,
      0,
      wide,
      image.height,
      -wide / 2,
      -image.height / 2,
      wide,
      image.height,
    );
    c.restore();
    if (a.id === 'angler') this.near.push({ x: px + a.dir * 12, y: py - 9, r: 22 });
    else if (kind.shines) this.near.push({ x: px, y: py, r: 18 });
    if (a.id === 'gulper' && a.mood === 'strike' && !calm) {
      c.fillStyle = 'rgba(200,220,240,0.6)';
      for (let k = 0; k < 9; k++) {
        const run = 1 - ((hash(k, 3) + this.time * 1.4) % 1);
        c.fillRect(sx(px + a.dir * (14 + run * 44)), sy(py + (hash(k, 5) - 0.5) * 60 * run), 4, 1);
      }
    }
  }

  private eel(d: Dive, a: Animal, sx: (v: number) => number, sy: (v: number) => number) {
    const { context: c } = this;
    const id = a.id as 'moray' | 'conger';
    const open = a.mood === 'warn' || a.mood === 'strike';
    const image = open
      ? this.sprite(`${id}-open`, eelOpen[id])
      : this.sprite(`animal-${id}`, ANIMAL_ART[id].paint);
    const base = (a.x - a.dir * 0.5) * TILE;
    const y = a.y * TILE;
    c.fillStyle = css(INK);
    c.fillRect(sx(base) - 3, sy(y) - 6, 6, 12);
    c.fillRect(sx(base) - 2, sy(y) - 7, 4, 14);
    const shown = Math.min(64, Math.round(12 + a.out * TILE + (a.shy > 0 ? -7 : 0)));
    c.save();
    c.translate(sx(base), sy(y - 8));
    if (a.dir < 0) c.scale(-1, 1);
    c.drawImage(image, 64 - shown, 0, shown, 16, 0, 0, shown, 16);
    c.restore();
  }

  private diver(d: Dive, x: number, y: number, dt: number, calm: boolean) {
    const { context: c } = this;
    const speed = Math.hypot(d.vx, d.vy);
    const angle = speed < 1.2 ? 0 : (Math.atan2(d.vy, Math.abs(d.vx)) * 180) / Math.PI;
    const tilt = TILTS.reduce((a, b) => (Math.abs(b - angle) < Math.abs(a - angle) ? b : a));
    const image = this.sprite(`diver${tilt}`, () => turned(paintDiver(this.levels), DIVER_W, tilt));
    const wide = image.width / 4;
    const frame = Math.floor(this.legs) % 4;
    c.save();
    c.translate(x, y);
    if (d.dir < 0) c.scale(-1, 1);
    c.globalAlpha = d.hurt > 0 ? 0.6 : 1;
    c.drawImage(
      image,
      frame * wide,
      0,
      wide,
      image.height,
      -wide / 2,
      -image.height / 2,
      wide,
      image.height,
    );
    c.restore();

    this.breath += dt;
    if (this.breath > 1.5 && d.y > 1.5 && d.over !== 'home') {
      this.breath = 0;
      for (let i = 0; i < (calm ? 2 : 4); i++)
        this.bubbles.push({
          x: d.x * TILE + d.dir * 8 + i * 2,
          y: d.y * TILE - 3 - i * 3,
          vx: (hash(i, this.legs) - 0.5) * 8,
          vy: -26 - i * 5,
          left: 1.6,
          color: 'rgba(215,240,245,0.85)',
          size: i % 2 ? 2 : 1,
        });
    }
  }

  private drift(dt: number, sx: (v: number) => number, sy: (v: number) => number) {
    const { context: c } = this;
    if (this.bubbles.length > 140) this.bubbles.splice(0, this.bubbles.length - 140);
    this.bubbles = this.bubbles.filter((b) => {
      b.left -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.left <= 0 || b.y < 0) return false;
      c.fillStyle = b.color;
      c.fillRect(sx(b.x), sy(b.y), b.size, b.size);
      return true;
    });
  }

  private dark(d: Dive, x: number, y: number, left: number, top: number) {
    const bottom = lightAt((top + this.view.h) / TILE);
    if (bottom > 0.86) return;
    const s = this.shadeContext;
    const { w, h } = this.view;
    const [ox, oy] = [Math.floor(left), Math.floor(top)];
    s.globalCompositeOperation = 'copy';
    s.save();
    s.translate(-ox, -oy);
    s.fillStyle = this.darkness;
    s.fillRect(ox, oy, w + 2, h + 2);
    s.restore();
    s.globalCompositeOperation = 'destination-out';
    const hole = (hx: number, hy: number, r: number, power = 1) => {
      const image = this.light(r);
      const size = image.width / 2;
      s.globalAlpha = power;
      s.drawImage(image, Math.round(hx - ox - size), Math.round(hy - oy - size));
    };
    if (d.bellTime > 0) {
      s.globalAlpha = Math.min(0.75, d.bellTime / 4);
      s.fillStyle = '#fff';
      s.fillRect(0, 0, w + 2, h + 2);
    }
    const lamp = lampOf(d.levels) * TILE;
    // The lamp points ahead a little.
    hole(x + d.dir * lamp * 0.12, y, lamp * 1.25, 1);
    for (const l of this.near) hole(l.x, l.y, l.r, 0.85);
    s.globalAlpha = 1;
    const { context: c } = this;
    c.drawImage(this.shade, ox - left, oy - top);
    if (this.levels.lamp > 0 && lightAt(d.y) < 0.5) {
      const r = Math.round((lamp * 0.8) / LIGHT_STEP) * LIGHT_STEP;
      const warm = this.sprite(`warm${r}`, () => paintLight(r, 0.9, [255, 205, 120], 0.16), true);
      c.drawImage(warm, x - left + d.dir * 6 - r, y - top - r);
    }
  }

  /** Warnings and progress stay visible in the dark. */
  private marks(
    d: Dive,
    sx: (v: number) => number,
    sy: (v: number) => number,
    left: number,
    top: number,
    calm: boolean,
  ) {
    const { context: c, view } = this;
    for (const a of d.animals) {
      const puffed = a.id === 'puffer' && a.out > 0.15;
      if (a.mood !== 'warn' && !puffed) continue;
      const [px, py] = [a.x * TILE, a.y * TILE];
      if (px < left - 10 || px > left + view.w + 10 || py < top || py > top + view.h) continue;
      const lift = ANIMAL[a.id].h * TILE + 16 + (calm ? 0 : Math.round(Math.sin(a.t * 14)));
      const mark = this.sprite('mark', paintMark);
      c.drawImage(
        mark,
        sx(px + (ANIMAL[a.id].manner === 'eel' ? a.dir * 8 : 0) - 4),
        sy(py - lift),
      );
    }
    if (d.hold) {
      const share = Math.min(1, d.hold.t / d.hold.needs);
      const [x, y] = [Math.round(sx(d.x * TILE)) - 13, Math.round(sy(d.y * TILE)) - 20];
      c.fillStyle = css(INK);
      c.fillRect(x, y, 26, 6);
      c.fillStyle = css(R.honey[4]);
      c.fillRect(x + 1, y + 1, Math.round(24 * share), 4);
    }
    if (d.bellTime > 0) {
      const { bell } = this.sea;
      const [x, y] = [sx((bell.x + 0.5) * TILE), sy((bell.y + 0.5) * TILE)];
      c.strokeStyle = css(R.honey[5], 0.5);
      c.lineWidth = 2;
      for (let k = 0; k < 4; k++) {
        const r = calm ? 30 + k * 26 : ((d.bellTime * 46 + k * 45) % 180) + 10;
        c.globalAlpha = Math.max(0, 1 - r / 190);
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
  }

  private ink(d: Dive, x: number, y: number) {
    const { context: c } = this;
    const image = this.sprite('ink', () => paintLight(64, 0.8, [16, 10, 28], 0.97), true);
    c.globalAlpha = Math.min(1, d.ink / 0.8);
    for (const [dx, dy] of [
      [0, 0],
      [-34, 12],
      [30, -16],
      [12, 34],
    ] as const)
      c.drawImage(image, x - 64 + dx, y - 64 + dy);
    c.globalAlpha = 1;
  }

  private signs(d: Dive, x: number, y: number, signs: Signs) {
    const { context: c } = this;
    const put = (angle: number, far: number, story: boolean, home: boolean) => {
      const turn = Math.round((angle / (Math.PI * 2)) * 16);
      const a = (turn / 16) * Math.PI * 2;
      const image = this.sprite(`arrow${(turn + 16) % 16}${story}${home}`, () =>
        arrow(a, story, home),
      );
      c.drawImage(
        image,
        Math.round(x + Math.cos(a) * far) - 7,
        Math.round(y + Math.sin(a) * far) - 7,
      );
    };
    if (d.over) return;
    if (signs.home !== null) put(signs.home, 27, false, true);
    else if (signs.sonar) put(signs.sonar.angle, 25, signs.sonar.story, false);
  }
}
