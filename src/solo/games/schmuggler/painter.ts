import { R } from '@/components/pixel/art/palette';
import { hash, hex, mixRgb, noise, Pixels, type RGB, step } from '@/components/pixel/art/pixels';

import {
  dangerOf,
  flowOf,
  GOAL_REACH,
  isCalling,
  isHidden,
  isSheltered,
  type Level,
  lightReach,
  poseOf,
  SEEN,
  tileAt,
  type World,
} from './engine';
import {
  type Look,
  LOOKS,
  night,
  paintAlarm,
  paintBell,
  paintBoat,
  paintCrate,
  paintDecoy,
  paintDock,
  paintLand,
  paintNet,
  paintPatrol,
  paintPoles,
  paintReed,
  paintWatch,
  paintWinch,
  type Solid,
  T,
} from './art';

export interface View {
  /** Size of the picture in texels. */
  w: number;
  h: number;
  /** Where the map starts. */
  x: number;
  y: number;
  /** On wide screens the way leads to the right instead of up. */
  turned: boolean;
}

const pack = (c: RGB) => ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
const css = (c: RGB) => `rgb(${c[0]},${c[1]},${c[2]})`;
const HONEY = hex('f8d26c');
const RED = hex('ff8a5c');
const WAVE = 64;

const solidOf = (tile: string): Solid =>
  tile === '#' ? 'rock' : tile === 'H' ? 'house' : tile === '=' ? 'pier' : null;

/** Draws one level texel by texel, so light and shadow fall exactly where the rules put them. */
export class NightPainter {
  private view: View = { w: 1, h: 1, x: 0, y: 0, turned: false };
  private image: ImageData;
  private out: Uint32Array;
  /** Land and reeds: colour in the dark, in light and in the light of an alarmed guard. */
  private land: [Uint32Array, Uint32Array, Uint32Array];
  private isLand: Uint8Array;
  private flow: Int8Array;
  private light: Uint8Array;
  private readonly waves: Uint8Array;
  private readonly sprites = new Map<string, HTMLCanvasElement>();
  private look: Look = LOOKS[0]!;
  private level: Level | null = null;
  private wake: { x: number; y: number; left: number }[] = [];
  private rings: { x: number; y: number; age: number; color: RGB; size: number }[] = [];
  private clock = 0;

  constructor(private readonly c: CanvasRenderingContext2D) {
    this.image = c.createImageData(1, 1);
    this.out = new Uint32Array(1);
    this.land = [this.out, this.out, this.out];
    this.isLand = new Uint8Array(1);
    this.flow = new Int8Array(1);
    this.light = new Uint8Array(1);
    this.waves = new Uint8Array(WAVE * WAVE);
    for (let y = 0; y < WAVE; y++)
      for (let x = 0; x < WAVE; x++) {
        const a = Math.sin(((x + 9 * Math.sin((y / WAVE) * 4 * Math.PI)) / WAVE) * 4 * Math.PI);
        const b = Math.sin(((y * 3 + x) / WAVE) * 4 * Math.PI);
        const v = a * 0.45 + b * 0.8 + (hash(x, y, 8) - 0.5) * 0.9;
        this.waves[y * WAVE + x] = v > 1.08 ? 2 : v > 0.25 ? 1 : 0;
      }
  }

  /** Screen texel of a place in the level. */
  spot(x: number, y: number): [number, number] {
    const v = this.view;
    return v.turned ? [v.x + (this.level!.h - y) * T, v.y + x * T] : [v.x + x * T, v.y + y * T];
  }
  /** Place in the level under a screen texel. */
  place(px: number, py: number): { x: number; y: number } {
    const v = this.view;
    return v.turned
      ? { x: (py - v.y) / T, y: this.level!.h - (px - v.x) / T }
      : { x: (px - v.x) / T, y: (py - v.y) / T };
  }

  open(level: Level, chapter: number, view: View) {
    this.level = level;
    this.look = LOOKS[chapter]!;
    this.view = view;
    this.wake = [];
    this.rings = [];
    const size = view.w * view.h;
    this.image = this.c.createImageData(view.w, view.h);
    this.out = new Uint32Array(this.image.data.buffer);
    this.land = [new Uint32Array(size), new Uint32Array(size), new Uint32Array(size)];
    this.isLand = new Uint8Array(size);
    this.flow = new Int8Array(size).fill(-1);
    this.light = new Uint8Array(size);

    // Beyond the map the last tile goes on, so the picture fills every screen.
    const tile = (px: number, py: number) => {
      const at = this.place(px + 0.5, py + 0.5);
      const x = Math.min(level.w - 0.01, Math.max(0, at.x));
      const y = Math.min(level.h - 0.01, Math.max(0, at.y));
      return tileAt(level, x, y);
    };
    const solids = new Array<Solid>(size);
    const tiles = new Array<string>(size);
    for (let y = 0; y < view.h; y++)
      for (let x = 0; x < view.w; x++) {
        const one = tile(x, y);
        tiles[y * view.w + x] = one;
        let solid = solidOf(one);
        if (solid === 'rock') {
          // Broken edges, only ever inwards.
          const bite = 1 + Math.floor(noise(x * 0.35, y * 0.35, 6) * 2.6);
          for (const [dx, dy] of [
            [bite, 0],
            [-bite, 0],
            [0, bite],
            [0, -bite],
          ] as const)
            if (solidOf(tile(x + dx, y + dy)) === null) solid = null;
        }
        solids[y * view.w + x] = solid;
      }
    const solid = (x: number, y: number): Solid =>
      solids[Math.min(view.h - 1, Math.max(0, y)) * view.w + Math.min(view.w - 1, Math.max(0, x))]!;

    const put = (i: number, color: RGB, dim: number) => {
      const dark = mixRgb(night(color, this.look), [12, 16, 36], dim);
      this.isLand[i] = 1;
      this.land[0][i] = pack(dark);
      this.land[1][i] = pack(mixRgb(color, HONEY, 0.22));
      this.land[2][i] = pack(mixRgb(color, RED, 0.35));
    };
    for (let y = 0; y < view.h; y++)
      for (let x = 0; x < view.w; x++) {
        const i = y * view.w + x;
        const at = this.place(x + 0.5, y + 0.5);
        const away = Math.max(-at.x, at.x - level.w, -at.y, at.y - level.h, 0);
        const dim = Math.min(0.55, away * 0.5);
        const kind = solids[i]!;
        if (kind) {
          put(i, paintLand(this.look, kind, x, y, solid), dim);
          continue;
        }
        if (tiles[i] === '~') {
          const reed = paintReed(x, y, true);
          if (reed) {
            put(i, reed, dim);
            continue;
          }
        }
        const shore =
          solid(x - 1, y) ||
          solid(x + 1, y) ||
          solid(x, y - 1) ||
          solid(x, y + 1) ||
          solid(x, y - 2);
        const flow = flowOf(tiles[i]!);
        if (flow && away === 0) {
          const [fx, fy] = view.turned ? [-flow[1], flow[0]] : flow;
          this.flow[i] = fx === 1 ? 0 : fy === 1 ? 1 : fx === -1 ? 2 : 3;
        }
        if (shore && (x + y) % 3 !== 0)
          put(i, mixRgb(this.look.water[2], step(R.water, 4), 0.35), dim);
        else if (away > 0) {
          const wave = this.waves[(y % WAVE) * WAVE + (x % WAVE)]!;
          put(i, mixRgb(this.look.water[wave]!, [0, 0, 0], 0.18), Math.max(0.3, dim));
          // Floats show where the open water ends.
          if (away < 1 / T + 0.01 && (view.turned ? x + y : x + y) % 9 < 2)
            put(i, step(R.berry, 4), 0);
        }
      }
  }

  private sprite(key: string, paint: () => Pixels): HTMLCanvasElement {
    let made = this.sprites.get(key);
    if (made) return made;
    const p = paint();
    made = document.createElement('canvas');
    made.width = p.w;
    made.height = p.h;
    const c = made.getContext('2d')!;
    const image = c.createImageData(p.w, p.h);
    for (let i = 0; i < p.w * p.h; i++) {
      for (let k = 0; k < 3; k++) image.data[i * 4 + k] = p.data[i * 4 + k]!;
      image.data[i * 4 + 3] = p.data[i * 4 + 3]! ? 255 : 0;
    }
    c.putImageData(image, 0, 0);
    this.sprites.set(key, made);
    return made;
  }

  private stamp(key: string, paint: () => Pixels, x: number, y: number, foot = 0.5) {
    const image = this.sprite(key, paint);
    this.c.drawImage(image, Math.round(x - image.width / 2), Math.round(y - image.height * foot));
  }

  ring(x: number, y: number, kind: 'calm' | 'loud', size = 40) {
    this.rings.push({ x, y, age: 0, color: kind === 'loud' ? HONEY : step(R.water, 5), size });
  }

  paint(world: World, dt: number, calm: boolean, target: { x: number; y: number } | null) {
    const level = this.level;
    if (!level) return;
    const { c, view, out, light, look } = this;
    if (!calm) this.clock += dt;
    const now = this.clock;

    light.fill(0);
    level.guards.forEach((guard, i) => {
      const pose = poseOf(level, world, i);
      const notice = world.guards[i]!.notice;
      this.cone(level, pose.x, pose.y, pose.aim, guard.half, guard.range, notice > 0.02 ? 2 : 1);
    });

    const water = [0, 1, 2].map((lit) =>
      look.water.map((color) =>
        pack(lit === 0 ? color : mixRgb(color, lit === 1 ? HONEY : RED, 0.42)),
      ),
    );
    const hatch = [
      0,
      pack(mixRgb(look.water[1], HONEY, 0.68)),
      pack(mixRgb(look.water[1], RED, 0.8)),
    ];
    const edge = [0, pack(hex('fff0b0')), pack(hex('ffd0b0'))];
    const arrow = pack(step(R.water, 4));
    const [drift, sway] = [Math.floor(now * 5), Math.floor(Math.sin(now * 0.7) * 3)];
    const slide = Math.floor(now * 9);
    const { w, h } = view;
    for (let y = 0; y < h; y++) {
      const row = ((y + drift) & (WAVE - 1)) * WAVE;
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const lit = light[i]!;
        const nearby = (x > 0 && light[i - 1] !== lit) || (y > 0 && light[i - w] !== lit);
        if (nearby) {
          const strong = Math.max(lit, light[i - 1] ?? 0, light[i - w] ?? 0);
          out[i] = this.isLand[i] ? this.land[strong as 1][i]! : edge[strong]!;
          continue;
        }
        if (this.isLand[i]) {
          out[i] = this.land[lit as 0][i]!;
          continue;
        }
        if (lit && (x + y) % 7 === 0) {
          out[i] = hatch[lit]!;
          continue;
        }
        const flow = this.flow[i]!;
        if (flow >= 0) {
          // Small arrow heads that swim with the current.
          const along =
            flow === 0 ? x - slide : flow === 1 ? y - slide : flow === 2 ? -x - slide : -y - slide;
          const across = (((flow % 2 === 0 ? y - view.y : x - view.x) % T) + T) % T;
          const lane = Math.abs(across - 8);
          const shift = Math.floor((flow % 2 === 0 ? y - view.y : x - view.x) / T) * 7;
          if (lane < 4 && (((along + lane + shift) % 20) + 20) % 20 < 2) {
            out[i] = arrow;
            continue;
          }
        }
        out[i] = water[lit]![this.waves[row + ((x + sway) & (WAVE - 1))]!]!;
      }
    }
    c.putImageData(this.image, 0, 0);
    this.things(level, world, dt, calm, target);
  }

  /** Marks everything a lamp reaches. Shadows come from the same rays as in the rules. */
  private cone(
    level: Level,
    x: number,
    y: number,
    aim: number,
    half: number,
    range: number,
    value: 1 | 2,
  ) {
    const n = Math.ceil((half * 2) / 0.018);
    const xs: number[] = [];
    const ys: number[] = [];
    const add = (px: number, py: number) => {
      const [sx, sy] = this.spot(px, py);
      xs.push(sx);
      ys.push(sy);
    };
    add(x, y);
    for (let i = 0; i <= n; i++) {
      const angle = aim - half + (i / n) * half * 2;
      const free = lightReach(level, x, y, angle, range);
      // A stopped ray still brightens the wall it hits.
      const [ex, ey] = [x + Math.cos(angle) * (free + 0.3), y + Math.sin(angle) * (free + 0.3)];
      const inside = ex > 0 && ey > 0 && ex < level.w && ey < level.h;
      const long = free < range - 0.01 && inside ? Math.min(range, free + 0.3) : free;
      add(x + Math.cos(angle) * long, y + Math.sin(angle) * long);
    }
    const { w, h } = this.view;
    const from = Math.max(0, Math.floor(Math.min(...ys)));
    const to = Math.min(h - 1, Math.ceil(Math.max(...ys)));
    const cuts: number[] = [];
    for (let row = from; row <= to; row++) {
      cuts.length = 0;
      const line = row + 0.5;
      for (let a = xs.length - 1, b = 0; b < xs.length; a = b++) {
        const [ya, yb] = [ys[a]!, ys[b]!];
        if (ya <= line === yb <= line) continue;
        cuts.push(xs[a]! + ((line - ya) / (yb - ya)) * (xs[b]! - xs[a]!));
      }
      cuts.sort((p, q) => p - q);
      for (let k = 0; k + 1 < cuts.length; k += 2) {
        const end = Math.min(w, Math.round(cuts[k + 1]!));
        for (let px = Math.max(0, Math.round(cuts[k]!)); px < end; px++) {
          const i = row * w + px;
          if (this.light[i]! < value) this.light[i] = value;
        }
      }
    }
  }

  private things(
    level: Level,
    world: World,
    dt: number,
    calm: boolean,
    target: { x: number; y: number } | null,
  ) {
    const { c, look } = this;
    const now = this.clock;
    const bob = (seed: number) => (calm ? 0 : Math.round(Math.sin(now * 2 + seed) * 0.8));
    const turn = this.view.turned ? Math.PI / 2 : 0;
    const dir = (angle: number) => ((Math.round(((angle + turn) / Math.PI) * 8) % 16) + 16) % 16;

    c.fillStyle = css(step(R.cream, 2));
    for (const guard of level.guards) {
      const stops = guard.closed ? [...guard.way, guard.way[0]!] : guard.way;
      for (let i = 0; i + 1 < stops.length; i++) {
        const [a, b] = [this.spot(...stops[i]!), this.spot(...stops[i + 1]!)];
        const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8);
        for (let k = 0; k < n; k++)
          c.fillRect(
            Math.round(a[0] + ((b[0] - a[0]) * k) / n),
            Math.round(a[1] + ((b[1] - a[1]) * k) / n),
            1,
            1,
          );
      }
    }

    [...level.tiles].forEach((tile, i) => {
      if (tile !== '|') return;
      const [x, y] = this.spot((i % level.w) + 0.5, Math.floor(i / level.w) + 0.5);
      c.fillStyle = css(step(R.iron, world.open ? 2 : 5));
      for (let k = -8; k < 8; k += 4) {
        if (world.open && k % 8 !== 0) continue;
        const [dx, dy] = this.view.turned ? [0, k] : [k, 0];
        const [lw, lh] = this.view.turned ? [4, 3] : [3, 4];
        c.fillRect(Math.round(x + dx), Math.round(y + dy - 1), lw, lh);
        if (!world.open) {
          c.fillStyle = css(step(R.iron, 1));
          c.fillRect(Math.round(x + dx) + 1, Math.round(y + dy), 1, 1);
          c.fillStyle = css(step(R.iron, 5));
        }
      }
    });

    const [gx, gy] = this.spot(level.goal.x, level.goal.y);
    const blink = calm || Math.sin(now * 4) > -0.5;
    c.fillStyle = css(hex('b8f29a'));
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2 + (calm ? 0 : now * 0.4);
      c.fillRect(
        Math.round(gx + Math.cos(a) * GOAL_REACH * T),
        Math.round(gy + Math.sin(a) * GOAL_REACH * T),
        2,
        2,
      );
    }
    this.stamp(`dock${blink}`, () => paintDock(blink), gx, gy, 0.72);

    level.crates.forEach((crate, i) => {
      if (world.crates & (1 << i)) return;
      const [x, y] = this.spot(crate.x, crate.y);
      this.stamp('crate', paintCrate, x, y + bob(i * 2));
    });
    level.bells.forEach((bell, i) => {
      const rings = world.call?.bell === i && world.time < world.call.until;
      const swing = rings && !calm ? Math.round(Math.sin(world.time * 16) * 2) : rings ? 1 : 0;
      const [x, y] = this.spot(bell.x, bell.y);
      this.stamp(`bell${swing}`, () => paintBell(swing), x, y, 0.75);
      if (rings) this.arcs(x, y - 6);
    });
    if (level.winch) {
      const [x, y] = this.spot(level.winch.x, level.winch.y);
      this.stamp(`winch${world.open}`, () => paintWinch(world.open), x, y, 0.75);
    }
    if (world.call && world.call.bell < 0 && world.time < world.call.until) {
      const [x, y] = this.spot(world.call.x, world.call.y);
      this.stamp('decoy', paintDecoy, x, y + bob(3), 0.7);
      if (isCalling(world)) this.arcs(x, y - 2);
    }

    if (target) {
      const [x, y] = this.spot(target.x, target.y).map(Math.round) as [number, number];
      c.fillStyle = css(step(R.cream, 5));
      for (const [dx, dy] of [
        [-4, 0],
        [3, 0],
        [0, -4],
        [0, 3],
      ] as const)
        c.fillRect(x + dx, y + dy, 2, 2);
    }

    const [nx, ny] = this.spot(level.start.x, level.start.y);
    this.stamp('poles', paintPoles, nx, ny);
    this.boat(level, world, dt, calm, dir(world.bow));
    this.stamp('net', paintNet, nx, ny);

    level.guards.forEach((guard, i) => {
      const pose = poseOf(level, world, i);
      const [x, y] = this.spot(pose.x, pose.y);
      if (guard.kind === 'boat') {
        const d = dir(pose.aim);
        this.stamp(`patrol${d}`, () => paintPatrol((d / 8) * Math.PI), x, y + bob(i));
      } else {
        const aim = pose.aim + turn;
        const left = Math.cos(aim) < 0;
        const back = Math.sin(aim) < -0.75;
        this.stamp(`watch${left}${back}`, () => paintWatch(left, back), x, y, 0.78);
      }
    });

    for (const [k, fog] of level.fogs.entries()) {
      const at = fog.at(world.time);
      const [x, y] = this.spot(at.x, at.y);
      const size = Math.round(fog.range * T * 2 + 6);
      this.stamp(`fog${size}`, () => paintFog(size), x + bob(k), y);
    }
    if (level.fogs.length > 0 && isHidden(level, world.x, world.y, world.time))
      this.hull(world, dir(world.bow), 0.75);

    // Bubbles come last, nothing may cover them.
    level.guards.forEach((_, i) => {
      const { notice } = world.guards[i]!;
      if (notice < 0.04) return;
      const pose = poseOf(level, world, i);
      const [x, y] = this.spot(pose.x, pose.y);
      const fill = Math.min(11, Math.round(notice * 11));
      this.stamp(`alarm${fill}`, () => paintAlarm(fill), x, Math.max(9, y - 24));
    });

    this.rings = this.rings.filter((ring) => (ring.age += dt) < 0.7);
    if (!calm)
      for (const ring of this.rings) {
        const [x, y] = this.spot(ring.x, ring.y);
        const radius = 5 + (ring.age / 0.7) * ring.size;
        c.fillStyle = css(mixRgb(ring.color, look.water[1], ring.age / 0.7));
        const n = Math.round(radius * 1.6);
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2;
          c.fillRect(
            Math.round(x + Math.cos(a) * radius),
            Math.round(y + Math.sin(a) * radius),
            1,
            1,
          );
        }
      }
  }

  /** Sound marks left and right of something noisy. */
  private arcs(x: number, y: number) {
    this.c.fillStyle = css(step(R.cream, 5));
    for (const side of [-1, 1])
      for (const [dx, dy] of [
        [10, -4],
        [11, -2],
        [11, 0],
        [11, 2],
        [10, 4],
        [14, -6],
        [15, -3],
        [15, 0],
        [15, 3],
        [14, 6],
      ] as const)
        this.c.fillRect(Math.round(x + side * dx), Math.round(y + dy), 1, 1);
  }

  private hull(world: World, d: number, alpha: number) {
    const [x, y] = this.spot(world.x, world.y);
    const load = world.crates > 0 ? 1 : 0;
    this.c.globalAlpha = alpha;
    this.stamp(`boat${d}${load}`, () => paintBoat((d / 8) * Math.PI, load), x, y);
    this.c.globalAlpha = 1;
  }

  private boat(level: Level, world: World, dt: number, calm: boolean, d: number) {
    const { c } = this;
    const [x, y] = this.spot(world.x, world.y);
    if (!calm) {
      const speed = Math.hypot(world.vx, world.vy);
      const last = this.wake.at(-1);
      if (speed > 0.7 && (!last || Math.hypot(last.x - x, last.y - y) > 5))
        this.wake.push({ x, y, left: 0.9 });
      this.wake = this.wake.filter((one) => (one.left -= dt) > 0);
      c.fillStyle = css(step(R.water, 4));
      const [nx, ny] = [-Math.sin(world.bow), Math.cos(world.bow)];
      const [sx, sy] = this.view.turned ? [-ny, nx] : [nx, ny];
      for (const one of this.wake) {
        const wide = 3 + (0.9 - one.left) * 6;
        c.fillRect(Math.round(one.x + sx * wide), Math.round(one.y + sy * wide), 1, 1);
        c.fillRect(Math.round(one.x - sx * wide), Math.round(one.y - sy * wide), 1, 1);
      }
    }
    const hidden = isHidden(level, world.x, world.y, world.time);
    this.hull(world, d, hidden && !isSheltered(level, world.x, world.y) ? 0.6 : 1);
    const danger = dangerOf(world);
    if (danger > 0.04) {
      // The ring closes around the boat, when it is full the boat is caught.
      const n = 24;
      for (let k = 0; k < n; k++) {
        const on = k / n < danger;
        const a = (k / n) * Math.PI * 2 - Math.PI / 2;
        c.fillStyle = css(on ? (danger >= SEEN ? step(R.berry, 4) : HONEY) : step(R.iron, 1));
        c.fillRect(
          Math.round(x + Math.cos(a) * 15) - 1,
          Math.round(y + Math.sin(a) * 15) - 1,
          3,
          3,
        );
      }
    } else if (hidden) {
      c.fillStyle = css(step(R.cream, 5));
      for (let k = 0; k < 16; k += 2) {
        const a = (k / 16) * Math.PI * 2;
        c.fillRect(Math.round(x + Math.cos(a) * 13), Math.round(y + Math.sin(a) * 13), 2, 1);
      }
    }
  }
}

/** Dots that get closer towards the middle, so the water stays visible below. */
function paintFog(size: number): Pixels {
  const p = new Pixels(size, size);
  const mid = (size - 1) / 2;
  return p.fill((x, y) => {
    const d = Math.hypot(x - mid, y - mid) / mid;
    const wobble = noise(x * 0.12, y * 0.12, 4) * 0.22;
    if (d + wobble > 1.02) return null;
    const dense = 1.15 - d * 0.75;
    const grid =
      [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(y & 3) * 4 + (x & 3)]! / 16;
    if (dense < grid + 0.12) return null;
    return step(R.fur, 3.4 + noise(x * 0.09, y * 0.16, 2) * 1.4);
  });
}
