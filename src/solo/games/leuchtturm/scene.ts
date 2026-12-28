import { R } from '@/components/pixel/art/palette';
import { hash, lerp, noise, Pixels, SHINE, type RGB } from '@/components/pixel/art/pixels';

import {
  BEAMS,
  paintDock,
  paintGlass,
  paintLamp,
  paintMirror,
  paintRock,
  paintShip,
  paintWhale,
  T,
} from './art';
import { type Config, type Dir, type Level, type Ray, type Shine, tileAt } from './engine';

/** Where the board lies in the picture. `flip` swaps rows and columns for low, wide screens. */
export interface Placement {
  /** Size of the picture and position of the board, in texels. */
  w: number;
  h: number;
  x: number;
  y: number;
  flip: boolean;
}

/** Fields per second at which new light runs along its way. */
const LIGHT_SPEED = 34;
const TILE = 64;
const SX = [1, 0, -1, 0] as const;
const SY = [0, 1, 0, -1] as const;
/** 4 by 4 Bayer matrix, -0.5 to 0.5. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (v) => (v + 0.5) / 16 - 0.5,
);

let waves: Float32Array | null = null;
/** Seamless noise, so it can wander forever. */
function waveTable(): Float32Array {
  if (waves) return waves;
  waves = new Float32Array(TILE * TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const at = (dx: number, dy: number) => noise((x + dx) / 7, (y + dy) / 2.6, 11);
      const [u, v] = [x / TILE, y / TILE];
      waves[y * TILE + x] = lerp(
        lerp(at(TILE, TILE), at(0, TILE), u),
        lerp(at(TILE, 0), at(0, 0), u),
        v,
      );
    }
  }
  return waves;
}

const sameRay = (a: Ray, b: Ray) =>
  a.at === b.at && a.from === b.from && a.to === b.to && a.color === b.color;

/** Paints the sea at night texel by texel, with real light: what a beam touches gets its colours. */
export class SeaPainter {
  private place: Placement = { w: 0, h: 0, x: 0, y: 0, flip: false };
  private image: ImageData | null = null;
  /** Red, green and blue light for every texel. */
  private light = new Float32Array(0);
  private sprites = new Map<string, Pixels>();
  private rays: readonly Ray[] = [];
  private fresh = new Set<Ray>();
  private front = Infinity;
  private last = 0;

  constructor(
    private readonly context: CanvasRenderingContext2D,
    private readonly level: Level,
  ) {}

  resize(place: Placement) {
    this.place = place;
    this.image = this.context.createImageData(Math.max(1, place.w), Math.max(1, place.h));
    this.light = new Float32Array(place.w * place.h * 3);
  }

  /** New rays run out from where they differ from the old ones. */
  show(shine: Shine, atOnce: boolean) {
    const old = this.rays;
    this.fresh = new Set(shine.rays.filter((ray) => !old.some((other) => sameRay(ray, other))));
    this.rays = shine.rays;
    const starts = [...this.fresh].map((ray) => ray.far);
    this.front = atOnce || starts.length === 0 ? Infinity : Math.min(...starts);
  }

  get running() {
    return this.front < Infinity;
  }

  /** `time` in seconds, it only moves the water, ships and lamps. */
  paint(time: number, config: Config, shine: Shine) {
    const { image, place } = this;
    if (!image || place.w === 0) return;
    const dt = Math.min(0.1, Math.max(0, time - this.last));
    this.last = time;
    if (this.running) {
      this.front += dt * LIGHT_SPEED;
      if (this.front > Math.max(...this.rays.map((ray) => ray.far)) + 2) this.front = Infinity;
    }
    this.spread(time);
    this.sea(image.data, time);
    this.pieces(image.data, time, config, shine);
    this.context.putImageData(image, 0, 0);
  }

  private corner(at: number): [number, number] {
    const { x, y, flip } = this.place;
    const col = at % this.level.w;
    const row = Math.floor(at / this.level.w);
    return flip ? [x + row * T, y + col * T] : [x + col * T, y + row * T];
  }

  private spread(time: number) {
    const { light, place, level } = this;
    light.fill(0);
    const turn = (dir: Dir) => (place.flip ? ((dir ^ 1) as Dir) : dir);
    for (const ray of this.rays) {
      const reach = this.fresh.has(ray) ? Math.min(1, this.front - ray.far + 1) : 1;
      if (reach <= 0) continue;
      const [cx, cy] = this.corner(ray.at);
      const flicker = 1 + Math.sin(time * 2.3 + ray.far * 0.7) * 0.05;
      const color = BEAMS[ray.color];
      if (ray.from !== null) {
        const dir = turn(ray.from);
        this.beam(
          cx,
          cy,
          SX[dir],
          SY[dir],
          -T / 2,
          Math.min(0, -T / 2 + reach * T),
          color,
          flicker,
        );
      }
      if (ray.to !== null && reach > 0.5) {
        const dir = turn(ray.to);
        const x = (ray.at % level.w) + SX[ray.to];
        const y = Math.floor(ray.at / level.w) + SY[ray.to];
        const leaves = x < 0 || y < 0 || x >= level.w || y >= level.h;
        this.beam(cx, cy, SX[dir], SY[dir], 0, T / 2, color, flicker);
        if (leaves && reach === 1) {
          this.beam(cx, cy, SX[dir], SY[dir], T / 2, T * 2.5, color, flicker, true);
        }
      }
      if (ray.from === null) this.glow(cx + T / 2, cy + T / 2, 20, color, 0.75 * flicker);
    }
    for (const at of level.ships) {
      if (!this.rays.some((ray) => ray.at === at)) continue;
      const [cx, cy] = this.corner(at);
      this.glow(cx + T / 2, cy + T / 2, 15, BEAMS[0], 0.35);
    }
  }

  /** One straight piece of light from `from` to `to`, measured from the middle of the field. */
  private beam(
    cx: number,
    cy: number,
    dx: number,
    dy: number,
    from: number,
    to: number,
    color: RGB,
    power: number,
    fades = false,
  ) {
    const { w, h } = this.place;
    const { light } = this;
    for (let along = Math.round(from); along < to; along++) {
      const fade = fades ? 1 - (along - from) / (to - from) : 1;
      for (let side = -9; side < 9; side++) {
        // Both directions of a line have to hit the same texels.
        const a = dx + dy > 0 ? along : -along - 1;
        const x = cx + T / 2 + (dx !== 0 ? a : side);
        const y = cy + T / 2 + (dx !== 0 ? side : a);
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const d = Math.abs(side + 0.5);
        const strength =
          (d < 1 ? 1 : d < 2 ? 0.86 : 0.62 * Math.exp(-(d - 2) / 2.8)) * power * fade;
        const i = (y * w + x) * 3;
        for (let c = 0; c < 3; c++) {
          const value = (color[c as 0] / 255) * strength;
          if (light[i + c]! < value) light[i + c] = value;
        }
      }
    }
  }

  private glow(mx: number, my: number, radius: number, color: RGB, power: number) {
    const { w, h } = this.place;
    for (let y = Math.max(0, my - radius); y < Math.min(h, my + radius); y++) {
      for (let x = Math.max(0, mx - radius); x < Math.min(w, mx + radius); x++) {
        const d = Math.hypot(x + 0.5 - mx, y + 0.5 - my) / radius;
        if (d >= 1) continue;
        const i = (y * w + x) * 3;
        const strength = (1 - d) * (1 - d) * power;
        for (let c = 0; c < 3; c++) this.light[i + c]! += (color[c as 0] / 255) * strength;
      }
    }
  }

  private sea(data: Uint8ClampedArray, time: number) {
    const { w, h, x: bx, y: by, flip } = this.place;
    const { light, level } = this;
    const table = waveTable();
    const bw = (flip ? level.h : level.w) * T;
    const bh = (flip ? level.w : level.h) * T;
    const s1 = Math.floor(time * 2.2);
    const s2 = Math.floor(time * 1.3);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const at = y * w + x;
        const wave =
          table[(y & (TILE - 1)) * TILE + ((x + s1) & (TILE - 1))]! * 0.6 +
          table[((y + 23) & (TILE - 1)) * TILE + ((x - s2 + 4096) & (TILE - 1))]! * 0.4;
        const dither = BAYER[(y & 3) * 4 + (x & 3)]!;
        const [u, v] = [x - bx, y - by];
        const inside = u >= 0 && v >= 0 && u < bw && v < bh;
        const tone = wave + dither * 0.12;
        const base = tone > 0.68 ? R.water[2] : tone > 0.54 ? R.water[1] : R.water[0];
        const night = inside ? 0.72 : 0.42;
        // Small marks at the corners of the fields help to judge a straight line.
        const cu = ((u + 2) % T) - 2;
        const cv = ((v + 2) % T) - 2;
        const mark =
          u >= -1 &&
          v >= -1 &&
          u <= bw &&
          v <= bh &&
          ((Math.abs(cu + 0.5) < 1 && Math.abs(cv + 0.5) < 2) ||
            (Math.abs(cv + 0.5) < 1 && Math.abs(cu + 0.5) < 2));
        const foam = tone > 0.62 ? 1.5 : tone > 0.5 ? 1.15 : 0.95;
        // Steps of brightness, never of single channels, or white light gets green and pink spots.
        const i = at * 3;
        const raw = Math.max(light[i]!, light[i + 1]!, light[i + 2]!);
        const lit = raw <= 0.02 ? 0 : Math.max(0, Math.round((raw + dither * 0.14) * 8) / 8);
        const scale = raw > 0 ? lit / raw : 0;
        for (let c = 0; c < 3; c++) {
          const own = light[i + c]! * scale;
          data[at * 4 + c] =
            base[c as 0] * (night + own * 0.8 * foam) +
            (mark ? 34 : 0) +
            250 * own * lit * (0.7 + 0.12 * foam);
        }
        data[at * 4 + 3] = 255;
      }
    }
  }

  private pieces(data: Uint8ClampedArray, time: number, config: Config, shine: Shine) {
    const { level } = this;
    const still = this.sprite('dock', paintDock);
    level.pieces.forEach((piece, i) => {
      if (piece.kind !== 'raft') return;
      this.rope(data, piece.docks);
      piece.docks.forEach((at, dock) => {
        if (config[i] !== dock) this.stamp(data, still, at, 0);
      });
    });
    for (let at = 0; at < level.w * level.h; at++) {
      const tile = tileAt(level, config, at);
      if (!tile) continue;
      const raft = level.docks.has(at);
      const bob = Math.sin(time * 1.7 + hash(at, 3) * 6.3) > 0.35 ? 1 : 0;
      if (tile.kind === 'rock') {
        this.stamp(
          data,
          this.sprite(`rock${at}`, () => paintRock(at + level.w * 31)),
          at,
          0,
        );
      } else if (tile.kind === 'ship') {
        const lit = shine.lit.has(at);
        this.stamp(
          data,
          this.sprite(`ship${tile.wants}${lit}`, () => paintShip(tile.wants, lit)),
          at,
          bob,
          true,
        );
      } else if (tile.kind === 'whale') {
        const awake = shine.awake.has(at);
        this.stamp(
          data,
          this.sprite(`whale${awake}`, () => paintWhale(awake)),
          at,
          bob,
        );
      } else if (tile.kind === 'glass') {
        this.stamp(
          data,
          this.sprite(`glass${tile.color}${raft}`, () => paintGlass(tile.color, raft)),
          at,
          0,
        );
      } else if (tile.kind === 'lamp') {
        const turns = tile.piece >= 0;
        this.stamp(
          data,
          this.sprite(`lamp${turns}`, () => paintLamp(turns)),
          at,
          0,
        );
      } else if (tile.kind === 'mirror') {
        const lean = (tile.piece >= 0 ? config[tile.piece]! : tile.lean) as 0 | 1;
        const base = raft ? 'raft' : tile.piece >= 0 ? 'float' : 'rock';
        this.stamp(
          data,
          this.sprite(`mirror${lean}${tile.half}${base}`, () => paintMirror(lean, tile.half, base)),
          at,
          0,
        );
      }
    }
  }

  private sprite(key: string, paint: () => Pixels): Pixels {
    let sprite = this.sprites.get(key);
    if (!sprite) this.sprites.set(key, (sprite = paint()));
    return sprite;
  }

  /** `clear` keeps the beam from washing out what has to stay readable. */
  private stamp(data: Uint8ClampedArray, sprite: Pixels, at: number, down: number, clear = false) {
    const { w, h } = this.place;
    const [cx, cy] = this.corner(at);
    for (let y = 0; y < sprite.h; y++) {
      for (let x = 0; x < sprite.w; x++) {
        const from = (y * sprite.w + x) * 4;
        const alpha = sprite.data[from + 3]!;
        if (!alpha) continue;
        const [px, py] = [cx + x, cy + y + down];
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const to = py * w + px;
        for (let c = 0; c < 3; c++) {
          const own = sprite.data[from + c]!;
          const lit = Math.round(Math.min(1.2, this.light[to * 3 + c]!) * 6) / 6;
          const night = c === 2 ? 0.68 : 0.56;
          data[to * 4 + c] =
            alpha === SHINE
              ? own
              : own * Math.min(1.15, night + lit * 0.65) + (clear ? 0 : lit * 26);
        }
      }
    }
  }

  private rope(data: Uint8ClampedArray, docks: readonly number[]) {
    const { w, h } = this.place;
    const spots = docks.map((at) => this.corner(at));
    const xs = spots.map((spot) => spot[0] + T / 2);
    const ys = spots.map((spot) => spot[1] + T / 2);
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
      for (let x = Math.min(...xs); x <= Math.max(...xs); x++) {
        if (x < 0 || y < 0 || x >= w || y >= h || (x + y) % 6 > 3) continue;
        const to = (y * w + x) * 4;
        for (let c = 0; c < 3; c++) data[to + c] = R.timber[4][c as 0] * 0.85;
      }
    }
  }
}
