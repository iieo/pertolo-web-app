import { INK, R } from '@/components/pixel/art/palette';
import { hash, hex, Pixels, type RGB, step as tone } from '@/components/pixel/art/pixels';

import {
  BAYER,
  FAR_W,
  FOOT,
  paintBarrel,
  paintBlock,
  paintCat,
  paintCrow,
  paintGlow,
  paintIcicle,
  paintLantern,
  paintOver,
  paintRoof,
  paintRunner,
  paintSky,
  paintSkyline,
  paintUmbrella,
  paintWall,
  type Pose,
  ROOF_H,
  RUN_FRAMES,
  RUNNER_H,
  RUNNER_W,
  type Theme,
  themeAt,
  TILE_W,
  toCanvas,
  WALL_H,
} from './art';
import type { Course, Surface } from './course';
import {
  DISTRICT,
  districtAt,
  type GameEvent,
  heightOn,
  placeOf,
  type Runner,
  speedAt,
  sunk,
} from './engine';
import type { Outfit } from './wardrobe';

const css = ([r, g, b]: RGB, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
const WARM = hex('ffc56a');
const MID_H = 120;

interface Place {
  theme: Theme;
  sky: Pixels;
  skyDone: HTMLCanvasElement | null;
  far: HTMLCanvasElement | null;
  near: HTMLCanvasElement | null;
  roofs: HTMLCanvasElement[];
  walls: HTMLCanvasElement[];
  jobs: (() => void)[];
}

interface Spark {
  x: number;
  h: number;
  vx: number;
  vh: number;
  left: number;
  color: string;
  size: number;
}

export interface View {
  /** Size in texels and pieces per texel, so slow movement stays smooth. */
  w: number;
  h: number;
  fine: number;
  /** Row of the roof the runner stands on, and his column. */
  ground: number;
  column: number;
}

/** Draws the town from the side. Pictures are painted once, afterwards they are only copied. */
export class RoofPainter {
  private view: View = { w: 0, h: 0, fine: 1, ground: 0, column: 0 };
  private places = new Map<number, Place>();
  private sprites = new Map<string, HTMLCanvasElement>();
  private fade: HTMLCanvasElement | null = null;
  private fog: HTMLCanvasElement | null = null;
  private camera = 0;
  private started = false;
  private sparks: Spark[] = [];
  private trail: number[] = [];
  private shake = 0;
  private legs = 0;
  private time = 0;
  private bump = 0;

  constructor(
    private readonly context: CanvasRenderingContext2D,
    private readonly outfit: Outfit,
  ) {}

  resize(view: View) {
    this.view = view;
    this.places.clear();
    this.fade = null;
    this.fog = null;
  }

  private sprite(key: string, paint: () => Pixels, light?: RGB, power?: number) {
    let sprite = this.sprites.get(key);
    if (!sprite) this.sprites.set(key, (sprite = toCanvas(paint(), light, power)));
    return sprite;
  }

  private place(district: number): Place {
    let place = this.places.get(district);
    if (place) return place;
    const { w, h } = this.view;
    const theme = themeAt(district);
    const horizon = this.view.ground + 6;
    const made: Place = {
      theme,
      sky: new Pixels(w, h),
      skyDone: null,
      far: null,
      near: null,
      roofs: [],
      walls: [],
      jobs: [],
    };
    const rows = 48;
    for (let y = 0; y < h; y += rows) {
      made.jobs.push(() => paintSky(made.sky, theme, horizon, district + 1, y, y + rows));
    }
    made.jobs.push(
      () => (made.skyDone = toCanvas(made.sky)),
      () => (made.far = toCanvas(paintSkyline(theme, 0, MID_H, district + 3))),
      () => (made.near = toCanvas(paintSkyline(theme, 1, MID_H, district + 9))),
      () =>
        (made.roofs = [false, true].map((two) =>
          toCanvas(paintRoof(theme, two), theme.light, 1.12),
        )),
    );
    for (let kind = 0; kind < 3; kind++)
      made.jobs.push(() => made.walls.push(toCanvas(paintWall(theme, kind), theme.light, 0.72)));
    this.places.set(district, (place = made));
    if (this.places.size > 4) this.places.delete(Math.min(...this.places.keys()));
    return place;
  }

  private ready(district: number): Place {
    const place = this.place(district);
    while (place.jobs.length > 0) place.jobs.shift()!();
    return place;
  }

  /** Reacts to what happened in the rules. */
  show(event: GameEvent, run: Runner, calm: boolean) {
    if (event.kind === 'dead' && !calm) this.shake = 0.3;
    if (event.kind === 'land' || event.kind === 'bounce') this.bump = 0.12;
    if (calm) return;
    const puff = (n: number, color: RGB, power: number, up = 30, size = 2) => {
      for (let i = 0; i < n; i++) {
        this.sparks.push({
          x: run.x - 3 + Math.random() * 6,
          h: run.h + 1,
          vx: speedAt(run.x) * 0.3 + (Math.random() - 0.6) * power,
          vh: Math.random() * up,
          left: 0.25 + Math.random() * 0.3,
          color: css(color),
          size,
        });
      }
    };
    if (event.kind === 'land') puff(5, tone(R.cream, 2), 60);
    if (event.kind === 'jump') puff(3, tone(R.cream, 2), 50, 16, 1);
    if (event.kind === 'double') puff(8, tone(R.honey, 5), 90, 10);
    if (event.kind === 'bounce') puff(8, tone(R.berry, 4), 90, 60);
    if (event.kind === 'crack') puff(7, tone(R.ice, 4), 80, 40);
    if (event.kind === 'dead') puff(14, tone(R.honey, 4), 160, 120);
    if (event.kind === 'rescue') puff(22, tone(R.honey, 5), 180, 160);
    if (event.kind === 'cat') puff(12, tone(R.berry, 4), 100, 90);
    if (event.kind === 'lantern') {
      for (let i = 0; i < 5; i++)
        this.sparks.push({
          x: event.x,
          h: event.h,
          vx: speedAt(run.x) * 0.7 + (Math.random() - 0.5) * 90,
          vh: (Math.random() - 0.2) * 90,
          left: 0.2 + Math.random() * 0.2,
          color: css(tone(R.honey, 5)),
          size: 1,
        });
    }
    if (this.sparks.length > 90) this.sparks.splice(0, this.sparks.length - 90);
  }

  paint(run: Runner, course: Course, rest: number, dt: number, calm: boolean) {
    const { context: c, view } = this;
    const { w, fine } = view;
    if (w === 0) return;
    this.time += dt;
    const speed = speedAt(run.x);
    const x = run.dead ? run.x : run.x + (speed * rest) / 60;
    const feet = run.h + (run.ground ? 0 : (run.vy * rest) / 60);
    const goal = run.ground ? run.h : Math.max(run.h - 26, Math.min(this.camera, run.h + 8));
    if (!this.started) {
      this.camera = run.h;
      this.started = true;
    }
    if (!run.dead) this.camera += (goal - this.camera) * Math.min(1, dt * 4);
    this.shake = Math.max(0, this.shake - dt);
    this.bump = Math.max(0, this.bump - dt);
    if (run.ground && !run.dead) this.legs += (dt * speed) / 6.6;

    const snap = (v: number) => Math.round(v * fine) / fine;
    const jolt = this.shake > 0 ? Math.round(Math.sin(this.time * 90) * this.shake * 9) : 0;
    const left = snap(x - view.column);
    const sx = (wx: number) => snap(wx - left);
    const base = view.ground + this.camera + jolt;
    const sy = (wh: number) => snap(base - wh);

    c.setTransform(fine, 0, 0, fine, 0, 0);
    c.imageSmoothingEnabled = false;
    const district = districtAt(x);
    const here = this.ready(district);
    const next = this.place(district + 1);
    if ((x % DISTRICT) / DISTRICT > 0.5) next.jobs.shift()?.();
    this.backdrop(here, 1, x, calm);
    const inside = x - district * DISTRICT;
    if (district > districtAt(course.from) && inside < 320)
      this.backdrop(this.ready(district - 1), 1 - inside / 320, x, calm);

    this.town(run, course, left, sx, sy);
    this.fades(here.theme);
    this.things(run, course, x, left, sx, sy, calm);
    this.runner(run, sx(x), sy(feet), feet, calm);
    this.dust(dt, sx, sy);
    this.weather(here.theme, x, calm);
  }

  private backdrop(place: Place, alpha: number, x: number, calm: boolean) {
    const { context: c, view } = this;
    if (alpha <= 0) return;
    c.globalAlpha = Math.round(alpha * 12) / 12;
    c.drawImage(place.skyDone!, 0, 0);
    const layer = (image: HTMLCanvasElement, way: number, y: number) => {
      const off = calm ? 40 : Math.round(x * way * view.fine) / view.fine;
      for (let at = -(off % FAR_W); at < view.w; at += FAR_W) c.drawImage(image, at, y);
      c.fillStyle = css(image === place.far ? place.theme.far : place.theme.near);
      c.fillRect(0, y + MID_H, view.w, view.h);
    };
    layer(place.far!, 0.05, view.ground - 104);
    layer(place.near!, 0.18, view.ground - 62);
    c.globalAlpha = 1;
  }

  private town(
    run: Runner,
    course: Course,
    left: number,
    sx: (x: number) => number,
    sy: (h: number) => number,
  ) {
    const { w } = this.view;
    const right = left + w + 20;
    const blocks: Surface[] = [];
    let wasJoined = false;
    for (let i = course.firstSurface(left - 20); i < course.surfaces.length; i++) {
      const s = course.surfaces[i]!;
      if (s.x0 > right) break;
      if (s.x1 < left - 20) continue;
      if (s.kind === 'roof') {
        const next = course.surfaces.slice(i + 1, i + 8).find((one) => one.kind === 'roof');
        const joined = !!next && next.look === s.look;
        this.house(s, sx, sy, wasJoined, joined);
        wasJoined = joined;
      } else blocks.push(s);
    }
    for (const s of blocks) this.extra(run, s, sx, sy);
  }

  /** Copies a picture that repeats every TILE_W texels, also cut and bent. */
  private repeat(
    image: HTMLCanvasElement,
    from: number,
    to: number,
    y: number,
    tall: number,
    shift: number,
  ) {
    const { context: c, view } = this;
    let at = Math.max(from, -TILE_W);
    const end = Math.min(to, view.w + 8);
    while (at < end) {
      const inside = (((at - from + shift) % TILE_W) + TILE_W) % TILE_W;
      const wide = Math.min(TILE_W - inside, end - at);
      c.drawImage(image, inside, 0, wide, tall, at, y, wide, tall);
      at += wide;
    }
  }

  private house(
    s: Surface,
    sx: (x: number) => number,
    sy: (h: number) => number,
    before: boolean,
    after: boolean,
  ) {
    const { context: c } = this;
    const { roofs, walls } = this.ready(districtAt(s.x0 + 1));
    const roof = roofs[s.look > 0.66 ? 1 : 0]!;
    const wall = walls[Math.floor(s.look * 9) % 3]!;
    const [a, b] = [sx(s.x0), sx(s.x1)];
    const shift = Math.floor(s.look * 96) + s.x0;
    const [l, r] = [before ? 0 : 1, after ? 0 : 1];
    c.fillStyle = css(INK);
    if (s.h0 === s.h1) {
      const y = sy(s.h0);
      c.fillRect(a + 3 * l, y + ROOF_H, b - a - 3 * l - 3 * r, WALL_H);
      this.repeat(wall, a + 4 * l, b - 4 * r, y + ROOF_H, WALL_H, shift + 4 * l);
      c.fillRect(a - l, y - 1, b - a + l + r, ROOF_H + 4);
      this.repeat(roof, a, b, y, ROOF_H + 4, shift);
      return;
    }
    const piece = 4;
    for (let x = a; x < b; x += piece) {
      if (x > this.view.w || x < -piece) continue;
      const wide = Math.min(piece, b - x);
      const y = sy(heightOn(s, s.x0 + (x - a) + wide / 2));
      this.repeat(wall, x, x + wide, y + ROOF_H, WALL_H, shift + (x - a));
      c.fillRect(x, y - 1, wide, 2);
      this.repeat(roof, x, x + wide, y, ROOF_H + 4, shift + (x - a));
    }
  }

  private extra(run: Runner, s: Surface, sx: (x: number) => number, sy: (h: number) => number) {
    const { context: c } = this;
    const district = districtAt(s.x0 + 1) % 6;
    const [a, b] = [sx(s.x0), sx(s.x1)];
    const y = sy(s.h0);
    const wide = b - a;
    const wood = (n: number) => css(tone(R.timber, n));
    if (s.kind === 'block') {
      const tall = Math.round(s.h0 - s.floor);
      const image = this.sprite(`block${district}${Math.round(s.x1 - s.x0)}/${tall}`, () =>
        paintBlock(district, Math.round(s.x1 - s.x0), tall),
      );
      c.drawImage(image, a - 3, y - 3);
    } else if (s.kind === 'thin') {
      c.fillStyle = css(INK);
      c.fillRect(a - 1, y - 1, wide + 2, 7);
      c.fillStyle = wood(4);
      c.fillRect(a, y, wide, 2);
      c.fillStyle = wood(2);
      c.fillRect(a, y + 2, wide, 3);
      for (const x of [a + 5, b - 9]) {
        c.fillStyle = css(INK);
        c.fillRect(x - 1, y + 5, 5, 29);
        c.fillStyle = wood(2);
        c.fillRect(x, y + 5, 3, 28);
      }
      for (let x = a + 12; x < b - 10; x += 14) {
        c.fillStyle = wood(1);
        c.fillRect(x, y + 1, 1, 4);
      }
    } else if (s.kind === 'rope') {
      for (let x = a; x < b; x += 2) {
        const sag = Math.sin(((x - a) / wide) * Math.PI) * 1.5;
        const at = sy(s.h0 + ((s.h1 - s.h0) * (x - a)) / wide) + Math.round(sag);
        c.fillStyle = css(INK);
        c.fillRect(x, at - 1, 2, 4);
        c.fillStyle = css(tone(R.cream, (x >> 2) % 2 ? 4 : 2));
        c.fillRect(x, at, 2, 2);
        const flag = Math.floor((x - a) / 2) % 10;
        if (flag < 3) {
          c.fillStyle = css(tone([R.berry, R.honey, R.sky][Math.floor((x - a) / 20) % 3]!, 4));
          c.fillRect(x, at + 3, 2, 6 - flag * 2);
        }
      }
    } else if (s.kind === 'awning') {
      const low = run.air < 0.12 && run.x > s.x0 && run.x < s.x1 + 20 && run.vy > 200 ? 3 : 0;
      for (let i = 0; i < wide; i += 1) {
        const stripe = Math.floor(i / 8) % 2;
        const near = Math.max(0, 1 - Math.abs(s.x0 + i - run.x) / 16);
        const top = y + Math.round(near * low);
        c.fillStyle = css(INK);
        c.fillRect(a + i, top - 1, 1, 15);
        c.fillStyle = css(stripe ? tone(R.cream, 4) : tone(R.berry, 3));
        c.fillRect(a + i, top, 1, 11 + (i % 8 > 1 && i % 8 < 7 ? 2 : 0));
        c.fillStyle = css(stripe ? tone(R.cream, 5) : tone(R.berry, 4));
        c.fillRect(a + i, top, 1, 2);
      }
      const { walls } = this.ready(districtAt(s.x0 + 1));
      this.repeat(walls[1]!, a + 6, b - 6, y + 14, WALL_H, 0);
    } else if (s.kind === 'loose') {
      const down = sunk(run, s) ?? 0;
      const touched = run.loose === s.id;
      const shiver = touched && down === 0 ? Math.round(Math.sin(this.time * 60)) : 0;
      const top = y + Math.round(down);
      c.fillStyle = css(INK);
      c.fillRect(a - 1, top - 1, wide + 2, 17);
      for (let i = 0; i < wide; i += 12) {
        const drop = touched ? Math.round(hash(i, s.id) * Math.min(14, down)) : 0;
        c.fillStyle = css(tone(R.ice, 5));
        c.fillRect(a + i + shiver, top + drop, Math.min(11, wide - i), 4);
        c.fillStyle = css(tone(R.ice, 3));
        c.fillRect(a + i + shiver, top + 4 + drop, Math.min(11, wide - i), 3);
        c.fillStyle = wood(i % 24 === 0 ? 3 : 2);
        c.fillRect(a + i, top + 7 + drop, Math.min(11, wide - i), 7);
      }
      // Cracks say it without colour.
      c.fillStyle = css(INK);
      for (let i = 9; i < wide - 6; i += 17) {
        c.fillRect(a + i, top, 1, 3);
        c.fillRect(a + i + 1, top + 3, 1, 3);
        c.fillRect(a + i - 1, top + 5, 1, 4);
      }
      if (down === 0) {
        c.fillStyle = css(INK);
        for (const x of [a + 4, b - 7]) c.fillRect(x, top + 14, 3, 200);
      }
    }
  }

  /** The street far below disappears in the dark. */
  private fades(theme: Theme) {
    const { context: c, view } = this;
    const from = view.ground + 34;
    if (!this.fade) {
      const canvas = document.createElement('canvas');
      canvas.width = 16;
      canvas.height = Math.max(1, view.h - from);
      const paint = canvas.getContext('2d')!;
      for (let y = 0; y < canvas.height; y++)
        for (let x = 0; x < 16; x++) {
          const v = Math.floor((y / 120) * 7 + BAYER[(y & 3) * 4 + (x & 3)]!) / 7;
          paint.fillStyle = `rgba(18,12,28,${Math.min(0.94, v)})`;
          paint.fillRect(x, y, 1, 1);
        }
      this.fade = canvas;
    }
    for (let x = 0; x < view.w; x += 16) c.drawImage(this.fade, x, from);
    if (theme.weather !== 'fog') return;
    if (!this.fog) {
      const p = new Pixels(192, 46);
      p.fill((x, y) => {
        const a = Math.sin((x / 192) * Math.PI * 2) * 5 + Math.sin((x / 192) * Math.PI * 6) * 3;
        const v = 1 - Math.abs(y - 23 + a) / 17;
        return v * 0.8 > BAYER[(y & 3) * 4 + (x & 3)]! ? [190, 218, 214] : null;
      }, 90);
      this.fog = toCanvas(p);
    }
    const drift = (this.time * 6) % 192;
    for (let x = -drift; x < view.w; x += 192) c.drawImage(this.fog, x, view.ground + 30);
  }

  private things(
    run: Runner,
    course: Course,
    x: number,
    left: number,
    sx: (x: number) => number,
    sy: (h: number) => number,
    calm: boolean,
  ) {
    const { context: c, view } = this;
    const right = left + view.w;
    for (let i = course.firstHazard(left - 80); i < course.hazards.length; i++) {
      const hazard = course.hazards[i]!;
      if (hazard.x > right + 90) break;
      const district = districtAt(hazard.x) % 6;
      const at = placeOf(hazard, x);
      if (hazard.kind === 'over') {
        const wide = Math.round(hazard.w);
        const tall = Math.round(hazard.hi - hazard.lo);
        const look = Math.floor(hazard.look * 10) / 10;
        const image = this.sprite(`over${district}/${wide}/${tall}/${look}`, () =>
          paintOver(district, wide, tall, look),
        );
        c.drawImage(image, sx(at.x) - wide / 2 - 8, sy(hazard.lo) - tall);
      } else if (hazard.kind === 'barrel') {
        if (at.x - hazard.x < -40) continue;
        const turn = ((Math.floor(at.x / 3) % 4) + 4) % 4;
        c.drawImage(
          this.sprite(`barrel${turn}`, () => paintBarrel(3 - turn)),
          sx(at.x) - 8,
          sy(hazard.lo) - 15,
        );
      } else if (hazard.kind === 'crow') {
        const up = Math.floor(this.time * 9) % 2 === 0;
        const wave = calm ? 0 : Math.round(Math.sin(this.time * 7) * 1.4);
        const px = sx(at.x);
        c.drawImage(
          this.sprite(`crow${up}`, () => paintCrow(up)),
          px - 10,
          sy(hazard.lo) - 14 + wave,
        );
        if (px > view.w - 4) this.warn(sy(hazard.lo) - 10);
      } else {
        const ahead = (hazard.x - x) / speedAt(x);
        const fall = Math.max(0, ahead - 0.75) * 420;
        const image = this.sprite('icicle', paintIcicle);
        c.drawImage(image, sx(at.x) - 6, sy(hazard.lo) - 16 - fall);
        if (fall > 0) {
          c.fillStyle = css(INK, 0.55);
          c.fillRect(sx(at.x) - 5, sy(hazard.lo) - 1, 10, 2);
        }
      }
    }
    const bob = calm ? 0 : Math.sin(this.time * 4);
    const blink = calm ? 0 : Math.floor(this.time * 3) % 2;
    const lantern = this.sprite(`lantern${blink}`, () => paintLantern(blink));
    const glow = this.glow('small', 13, 0.5);
    for (let i = course.firstPickup(left - 12); i < course.pickups.length; i++) {
      const item = course.pickups[i]!;
      if (item.x > right + 12) break;
      if (run.taken.includes(item.id)) continue;
      const y = sy(item.h) + Math.round(Math.sin(item.id) * bob);
      if (item.cat !== undefined) {
        const cat = item.cat;
        c.drawImage(
          this.sprite(`cat${cat}`, () => paintCat(cat)),
          sx(item.x) - 10,
          y - 8,
        );
        continue;
      }
      c.globalCompositeOperation = 'lighter';
      c.drawImage(glow, sx(item.x) - 13, y - 13);
      c.globalCompositeOperation = 'source-over';
      c.drawImage(lantern, sx(item.x) - 4, y - 6);
    }
  }

  private glow(key: string, radius: number, power: number) {
    let glow = this.sprites.get(`glow${key}`);
    if (!glow) this.sprites.set(`glow${key}`, (glow = paintGlow(radius, WARM, power)));
    return glow;
  }

  private warn(y: number) {
    const { context: c, view } = this;
    const x = view.w - 13;
    c.fillStyle = css(INK);
    c.fillRect(x - 1, y - 7, 11, 15);
    c.fillStyle = css(tone(R.honey, 4));
    c.fillRect(x, y - 6, 9, 13);
    c.fillStyle = css(INK);
    c.fillRect(x + 4, y - 4, 2, 5);
    c.fillRect(x + 4, y + 3, 2, 2);
  }

  private runner(run: Runner, x: number, y: number, feet: number, calm: boolean) {
    const { context: c, outfit } = this;
    let pose: Pose = 'run';
    let frame = 0;
    if (run.dead) pose = 'hurt';
    else if (run.slide > 0) pose = 'slide';
    else if (run.rescue > 0) pose = 'glide';
    else if (!run.ground)
      pose = run.glide > 0 && run.vy > -60 && run.vy < 0 ? 'glide' : run.vy > 20 ? 'jump' : 'fall';
    else frame = Math.floor(this.legs) % RUN_FRAMES;
    const glow = this.glow('runner', 44, 0.34);
    c.globalCompositeOperation = 'lighter';
    c.drawImage(glow, x - 44, y - 56);
    c.globalCompositeOperation = 'source-over';

    // The scarf remembers where the neck was.
    const neck = run.slide > 0 ? 7 : 17;
    this.trail.unshift(feet + neck);
    if (this.trail.length > 24) this.trail.pop();
    const scarf = R[outfit.scarf];
    const wave = calm ? 0 : 1;
    if (!run.dead || calm) {
      for (let pass = 0; pass < 2; pass++)
        for (let i = 13; i >= 0; i--) {
          const old = this.trail[Math.min(this.trail.length - 1, i)] ?? feet + neck;
          const lift = Math.max(-14, Math.min(14, old - (feet + neck)));
          const sway = Math.sin(this.time * 16 - i * 0.8) * (i / 7) * wave;
          const px = x - 4 - i * 1.4;
          const py = y - neck - lift * 0.8 + sway + i * 0.12;
          const thick = 4 - (i > 9 ? 1 : 0);
          if (pass === 0) {
            c.fillStyle = css(INK);
            c.fillRect(px - 1, py - 1, 4, thick + 2);
          } else {
            c.fillStyle = css(tone(scarf, i % 4 < 2 ? 4 : 3));
            c.fillRect(px, py, 2, thick);
          }
        }
    }
    const image = this.sprite(`runner${pose}${frame}`, () => paintRunner(outfit, pose, frame));
    if (run.safe > 0 && Math.floor(this.time * 12) % 2 === 0) c.globalAlpha = 0.55;
    const squash = this.bump > 0 && run.ground ? 2 : 0;
    if (run.dead && !calm) {
      const turn = Math.floor(this.time * 8) % 4;
      c.save();
      c.translate(x, y - 14);
      c.rotate((turn * Math.PI) / 2);
      c.drawImage(image, -FOOT.x, -FOOT.y + 14);
      c.restore();
    } else {
      c.drawImage(
        image,
        0,
        0,
        RUNNER_W,
        RUNNER_H,
        x - FOOT.x,
        y - FOOT.y + squash,
        RUNNER_W,
        RUNNER_H - squash,
      );
    }
    if (pose === 'glide') c.drawImage(this.sprite('umbrella', paintUmbrella), x - 12, y - 44);
    c.fillStyle = css(tone(scarf, 4));
    if (!run.dead && run.slide <= 0) c.fillRect(x - 4, y - neck - 1, 8, 3);
    c.globalAlpha = 1;
  }

  private dust(dt: number, sx: (x: number) => number, sy: (h: number) => number) {
    const { context: c } = this;
    this.sparks = this.sparks.filter((spark) => (spark.left -= dt) > 0);
    for (const spark of this.sparks) {
      spark.x += spark.vx * dt;
      spark.h += spark.vh * dt;
      spark.vh -= 160 * dt;
      c.fillStyle = spark.color;
      c.fillRect(sx(spark.x), sy(spark.h), spark.size, spark.size);
    }
  }

  private weather(theme: Theme, x: number, calm: boolean) {
    if (calm) return;
    const { context: c, view, time } = this;
    const { w, h } = view;
    const wrap = (v: number, size: number) => ((v % size) + size) % size;
    if (theme.weather === 'rain') {
      c.fillStyle = 'rgba(196,206,232,0.5)';
      for (let i = 0; i < 60; i++) {
        const px = wrap(hash(i, 1) * w - x * 0.8 - time * 40, w);
        const py = wrap(hash(i, 2) * h + time * (260 + hash(i, 3) * 80), h);
        c.fillRect(Math.round(px), Math.round(py), 1, 6);
      }
    } else if (theme.weather === 'snow') {
      c.fillStyle = 'rgba(244,250,255,0.85)';
      for (let i = 0; i < 55; i++) {
        const px = wrap(hash(i, 1) * w - x * 0.45 + Math.sin(time + i) * 6, w);
        const py = wrap(hash(i, 2) * h + time * (24 + hash(i, 3) * 30), h);
        const size = i % 5 === 0 ? 2 : 1;
        c.fillRect(Math.round(px), Math.round(py), size, size);
      }
    } else if (theme.weather === 'stars') {
      const part = time % 5;
      if (part < 0.6) {
        const n = Math.floor(time / 5);
        const px = hash(n, 4) * w * 0.8 + part * 120;
        const py = view.ground * (0.1 + hash(n, 5) * 0.3) + part * 50;
        c.fillStyle = 'rgba(255,250,225,0.9)';
        for (let i = 0; i < 9; i++)
          c.fillRect(Math.round(px - i * 2), Math.round(py - i * 0.8), 2, 1);
      }
    }
  }
}
