import { randomInt, type SavableRandom } from '../../kit/random';
import type { Course, Surface, SurfaceKind } from './course';
import { districtAt, DISTRICTS, heightOn, jumpHeight, speedAt } from './engine';

/** Full jump from edge to edge at the same height, in seconds. */
export const FULL_AIR = 0.675;
/** Quiet roof at both ends of every piece, so any two of them fit together. */
const RUN_IN = 0.42;
const RUN_OUT = 0.34;
const LANE_LOW = -34;
const LANE_HIGH = 52;

export const CATS_PER_DISTRICT = 3;
export const CATS = DISTRICTS * CATS_PER_DISTRICT;

export interface Piece {
  id: string;
  /** Appears after this many districts of running. */
  from: number;
  /** The district that brings it in and has the most of it. */
  home?: number;
  weight: number;
  make: (b: Builder) => void;
}

/**
 * Builds the course from left to right. Lengths are seconds of running, so a gap asks for the same
 * jump at every speed.
 */
export class Builder {
  x: number;
  /** Height of the roof being built. */
  h = 0;
  private v: number;
  private id = 1;
  /** The roof grows until the next gap or step. */
  private roofFrom: number;
  private slope = 0;

  constructor(
    private readonly course: Course,
    readonly random: SavableRandom,
    from: number,
  ) {
    this.x = from - 260;
    this.roofFrom = this.x;
    this.v = speedAt(from);
  }

  start() {
    this.x += 260;
    this.run(1.5);
  }
  begin() {
    this.v = speedAt(this.x);
    this.run(RUN_IN);
  }
  finish() {
    this.run(RUN_OUT);
  }

  /** 0 at the beginning, close to 1 after two rounds. */
  get hard() {
    return 1 - Math.exp(-this.x / 16_000);
  }
  between(easy: number, hard: number) {
    const t = Math.min(1, Math.max(0, this.hard + (this.random() - 0.5) * 0.4));
    return easy + (hard - easy) * t;
  }
  chance(p: number) {
    return this.random() < p;
  }
  private get look() {
    return this.random();
  }

  private surface(kind: SurfaceKind, x0: number, x1: number, h0: number, h1 = h0, floor = -999) {
    const list = this.course.surfaces;
    const s: Surface = { id: this.id++, kind, x0, x1, h0, h1, floor, look: this.look };
    let at = list.length;
    while (at > 0 && list[at - 1]!.x0 > x0) at--;
    list.splice(at, 0, s);
    return s;
  }

  private close() {
    if (this.x > this.roofFrom + 0.5) {
      const from = this.h - this.slope * (this.x - this.roofFrom);
      const before = this.course.surfaces.findLast((s) => s.kind === 'roof');
      const s = this.surface('roof', this.roofFrom, this.x, from, this.h);
      // One house with several slopes, not several houses.
      if (before && Math.abs(before.x1 - s.x0) < 0.01 && Math.abs(before.h1 - s.h0) < 0.01)
        s.look = before.look;
    }
    this.roofFrom = this.x;
    this.slope = 0;
  }

  run(seconds: number) {
    // Very long roofs are split, that keeps the search for them short.
    let left = seconds * this.v;
    while (left > 0) {
      const part = Math.min(left, 420 - (this.x - this.roofFrom));
      this.x += part;
      left -= part;
      if (left > 0) this.close();
    }
  }
  /** A roof that rises or falls. */
  ramp(seconds: number, rise: number) {
    this.close();
    const way = seconds * this.v;
    this.slope = rise / way;
    this.x += way;
    this.h += rise;
    this.close();
  }
  /** Keeps the way inside the lane, so it never wanders off. */
  private keep(change: number) {
    const next = this.h + change;
    return next < LANE_LOW || next > LANE_HIGH ? -change : change;
  }
  gap(seconds: number, change = 0) {
    this.close();
    this.x += seconds * this.v;
    this.h += change;
    this.roofFrom = this.x;
  }
  /** A step up or down without a gap. */
  step(change: number) {
    this.close();
    this.h += change;
  }
  /** Step in either direction, whatever the lane allows. Returns the change. */
  stepAny(size: number) {
    const change = this.keep(this.chance(0.5) ? size : -size);
    this.step(change);
    return change;
  }
  gapAny(level: number, change: number) {
    const to = this.keep(this.chance(0.5) ? change : -change);
    // Upwards the jump is over sooner, downwards later.
    this.gap(level * (to > 0 ? 1 - to / 62 : 1 + -to / 130), to);
  }

  private at(back = 0) {
    return this.x - back * this.v;
  }

  /** Something standing on the roof, `wide` in units. Can be stood on. */
  block(height: number, wide = 11) {
    const x = this.x;
    this.surface('block', x, x + wide, this.h + height, this.h + height, this.h);
    this.x += wide;
  }
  /** Something hanging low: slide. */
  over(wide = 14, high = 64) {
    const h = this.h;
    this.hazard('over', this.x + wide / 2, wide, h + 13, h + high);
    this.x += wide;
  }
  barrel() {
    this.hazard('barrel', this.x, 13, this.h, this.h + 13, 1.1 * this.v);
  }
  crow() {
    this.hazard('crow', this.x, 13, this.h + 14, this.h + 25);
  }
  icicle() {
    this.hazard('icicle', this.x, 8, this.h, this.h + 14);
  }
  private hazard(
    kind: 'over' | 'barrel' | 'crow' | 'icicle',
    x: number,
    w: number,
    lo: number,
    hi: number,
    reach = 0,
  ) {
    const list = this.course.hazards;
    let at = list.length;
    while (at > 0 && list[at - 1]!.x > x) at--;
    list.splice(at, 0, { kind, x, w, lo, hi, reach, look: this.look });
  }

  loose(seconds: number) {
    this.close();
    const x = this.x;
    this.x += seconds * this.v;
    this.surface('loose', x, this.x, this.h);
    this.roofFrom = this.x;
  }
  awning(seconds: number) {
    this.close();
    const x = this.x;
    this.x += seconds * this.v;
    this.surface('awning', x, this.x, this.h);
    this.roofFrom = this.x;
  }
  /** A tight rope down to the next roof. */
  rope(seconds: number, drop: number) {
    this.close();
    const x = this.x;
    this.x += seconds * this.v;
    this.surface('rope', x - 2, this.x + 2, this.h, this.h - drop);
    this.h -= drop;
    this.roofFrom = this.x;
  }
  /** A board above the roof, reached with a good jump, safe to miss. */
  high(back: number, seconds: number, above: number) {
    const x = this.at(back);
    this.surface('thin', x, x + seconds * this.v, this.h + above);
    return { x, end: x + seconds * this.v, h: this.h + above };
  }

  private lantern(x: number, h: number, cat?: number) {
    const list = this.course.pickups;
    const item = cat === undefined ? { id: this.id++, x, h } : { id: this.id++, x, h, cat };
    let at = list.length;
    while (at > 0 && list[at - 1]!.x > x) at--;
    list.splice(at, 0, item);
  }
  /** Lanterns along a full jump that starts `lead` seconds ahead of here. */
  arc(lead: number, count = 5, air = FULL_AIR, power?: number, base = this.h) {
    for (let i = 0; i < count; i++) {
      const time = air * (0.14 + (0.72 * i) / Math.max(1, count - 1));
      this.lantern(this.x + (time - lead) * this.v, base + 12 + jumpHeight(time, power));
    }
  }
  /** Lanterns in a row that ends here. */
  row(count: number, above = 11, back = 0) {
    for (let i = 0; i < count; i++)
      this.lantern(this.x - back * this.v - (count - 1 - i) * 16, this.h + above);
  }
  rowOn(place: { x: number; end: number; h: number }, count: number) {
    for (let i = 0; i < count; i++)
      this.lantern(place.x + ((i + 0.5) / count) * (place.end - place.x), place.h + 11);
  }
  cat(x: number, h: number) {
    const home = districtAt(x) % DISTRICTS;
    this.lantern(x, h + 7, home * CATS_PER_DISTRICT + randomInt(this.random, CATS_PER_DISTRICT));
  }
  /** Last roof that was finished, for lanterns on ropes. */
  rowOnSurface(count: number) {
    const s = this.course.surfaces.findLast((one) => one.x1 >= this.x - 3 && one.kind === 'rope')!;
    for (let i = 1; i <= count; i++) {
      const x = s.x0 + ((s.x1 - s.x0) * i) / (count + 1);
      this.lantern(x, heightOn(s, x) + 11);
    }
  }
}

/** The first run: three lessons, far apart. */
export const WELCOME: Piece = {
  id: 'welcome',
  from: 0,
  weight: 0,
  make: (b) => {
    b.run(0.7);
    b.arc(0.1, 5);
    b.gap(0.26);
    b.run(1.9);
    b.arc(0.08, 6);
    b.gap(0.5);
    b.run(1.9);
    b.over(16);
    b.run(1.2);
    b.row(4);
    b.run(0.5);
  },
};

export const PIECES: readonly Piece[] = [
  {
    id: 'gap',
    from: 0,
    weight: 3,
    make: (b) => {
      if (b.chance(0.6)) b.arc(0.07);
      b.gap(b.between(0.26, 0.46));
    },
  },
  {
    id: 'gap-step',
    from: 0.12,
    weight: 3,
    make: (b) => {
      b.gapAny(b.between(0.28, 0.44), 10 + b.random() * 12);
      if (b.chance(0.4)) {
        b.run(0.5);
        b.row(3);
      }
    },
  },
  {
    id: 'chimney',
    from: 0,
    weight: 3,
    make: (b) => {
      if (b.chance(0.5)) b.arc(0.27, 5);
      b.block(14, 11);
    },
  },
  {
    id: 'line',
    from: 0,
    weight: 3,
    make: (b) => {
      b.over(14 + b.random() * 6);
      if (b.chance(0.5)) {
        b.run(0.12);
        b.row(4, 6);
      }
    },
  },
  {
    id: 'gable',
    from: 0,
    weight: 2,
    make: (b) => {
      const rise = 16 + b.random() * 10;
      b.ramp(0.5, rise);
      if (b.chance(0.5)) b.arc(0, 4);
      b.ramp(0.5, -rise);
    },
  },
  {
    id: 'two-gaps',
    from: 0.3,
    weight: 2,
    make: (b) => {
      b.gap(b.between(0.26, 0.4));
      b.run(b.between(0.75, 0.55));
      b.arc(0.07);
      b.gap(b.between(0.26, 0.4));
    },
  },
  {
    id: 'tall',
    from: 0.35,
    weight: 2,
    make: (b) => {
      b.arc(0.24, 5);
      b.block(27, 12);
    },
  },
  {
    id: 'stairs-up',
    from: 0.4,
    weight: 1.6,
    make: (b) => {
      const n = b.h > 10 ? -1 : 1;
      for (let i = 0; i < 3; i++) {
        b.step(n * 17);
        b.run(b.between(0.62, 0.5));
        if (i === 1) b.row(3);
      }
    },
  },
  {
    id: 'chimney-line',
    from: 0.5,
    weight: 2,
    make: (b) => {
      b.block(14, 11);
      b.run(b.between(1, 0.76));
      b.over(15);
    },
  },
  {
    id: 'line-gap',
    from: 0.5,
    weight: 2,
    make: (b) => {
      b.over(15);
      b.run(b.between(0.72, 0.5));
      b.arc(0.07);
      b.gap(b.between(0.3, 0.42));
    },
  },
  {
    id: 'high-road',
    from: 0.5,
    weight: 2,
    make: (b) => {
      b.run(0.3);
      const board = b.high(0, b.between(1.1, 0.9), 33);
      b.rowOn(board, 6);
      b.run(0.45);
      b.over(16, 30);
      b.run(0.75);
    },
  },
  {
    id: 'chimney-gap',
    from: 0.7,
    weight: 2,
    make: (b) => {
      b.block(14, 11);
      b.run(b.between(0.8, 0.62));
      b.gap(b.between(0.3, 0.42));
    },
  },
  {
    id: 'twins',
    from: 0.8,
    weight: 1.6,
    make: (b) => {
      b.block(14, 11);
      b.run(b.between(0.85, 0.72));
      b.arc(0.27, 5);
      b.block(14, 11);
    },
  },
  {
    id: 'hop-tops',
    from: 1.4,
    weight: 1.4,
    make: (b) => {
      // Three stacks in a gap, the way leads over their tops.
      b.gap(0.34);
      b.run(0.36);
      b.row(2);
      b.gap(0.34);
      b.run(0.36);
      b.row(2);
      b.gap(0.34);
    },
  },
  // Harbour: things roll
  {
    id: 'barrel',
    from: 0.6,
    home: 1,
    weight: 2,
    make: (b) => {
      b.run(0.7);
      if (b.chance(0.5)) b.arc(0.3, 5);
      b.barrel();
      b.run(0.7);
    },
  },
  {
    id: 'barrel-line',
    from: 1.2,
    home: 1,
    weight: 1.4,
    make: (b) => {
      b.run(0.6);
      b.barrel();
      b.run(b.between(1.15, 0.92));
      b.over(15);
    },
  },
  {
    id: 'two-barrels',
    from: 1.6,
    home: 1,
    weight: 1.2,
    make: (b) => {
      b.run(0.6);
      b.barrel();
      b.run(b.between(1.1, 0.92));
      b.barrel();
      b.run(0.72);
    },
  },
  // Dyers' lane: awnings throw the runner up
  {
    id: 'awning',
    from: 1,
    home: 2,
    weight: 2,
    make: (b) => {
      b.step(-14);
      b.awning(0.82);
      b.arc(0.25, 6, 0.95, 330);
      b.gap(b.between(0.42, 0.56), 14);
      b.run(0.3);
    },
  },
  {
    id: 'awning-high',
    from: 1.6,
    home: 2,
    weight: 1.4,
    make: (b) => {
      if (b.h > 12) b.step(-24);
      b.run(0.4);
      b.step(-14);
      b.awning(0.82);
      b.gap(b.between(0.2, 0.3), 46);
      b.run(0.4);
      b.row(4);
    },
  },
  // Church square: crows
  {
    id: 'crow',
    from: 1.2,
    home: 3,
    weight: 2,
    make: (b) => {
      b.run(0.6);
      b.crow();
      b.run(0.5);
      if (b.chance(0.4)) b.row(3);
    },
  },
  {
    id: 'crow-chimney',
    from: 2,
    home: 3,
    weight: 1.4,
    make: (b) => {
      b.run(0.6);
      b.crow();
      b.run(b.between(1.15, 0.95));
      b.block(14, 11);
    },
  },
  {
    id: 'two-crows',
    from: 2.2,
    home: 3,
    weight: 1.2,
    make: (b) => {
      b.run(0.6);
      b.crow();
      b.run(b.between(1.2, 0.95));
      b.crow();
      b.run(0.4);
    },
  },
  // Winter hill: nothing holds
  {
    id: 'loose',
    from: 2,
    home: 4,
    weight: 2,
    make: (b) => {
      b.gap(0.28);
      b.loose(b.between(0.85, 0.7));
      b.arc(0.35, 4);
      b.gap(b.between(0.26, 0.34));
    },
  },
  {
    id: 'loose-row',
    from: 2.6,
    home: 4,
    weight: 1.3,
    make: (b) => {
      b.gap(0.26);
      b.loose(0.7);
      b.gap(0.28);
      b.loose(0.7);
      b.gap(0.28);
    },
  },
  {
    id: 'icicle',
    from: 1.8,
    home: 4,
    weight: 2,
    make: (b) => {
      b.run(0.4);
      b.icicle();
      if (b.chance(0.5)) {
        b.run(b.between(0.98, 0.86));
        b.icicle();
      }
      b.run(0.3);
    },
  },
  // Observatory: ropes over the deep
  {
    id: 'rope',
    from: 2.2,
    home: 5,
    weight: 2,
    make: (b) => {
      if (b.h < 6) {
        b.step(19);
        b.run(0.6);
      }
      b.rope(b.between(1.1, 1.4), 30);
      b.rowOnSurface(5);
    },
  },
  {
    id: 'rope-crow',
    from: 3,
    home: 5,
    weight: 1.3,
    make: (b) => {
      if (b.h < 6) {
        b.step(19);
        b.run(0.6);
      }
      b.rope(1.3, 26);
      b.run(0.35);
      b.crow();
      b.run(0.5);
    },
  },
  {
    id: 'rope-gap',
    from: 3,
    home: 5,
    weight: 1.3,
    make: (b) => {
      if (b.h < 0) {
        b.step(18);
        b.run(0.6);
      }
      b.rope(0.9, 18);
      b.arc(0.07, 4);
      b.gap(0.36);
      b.run(0.62);
      b.rope(0.7, 8);
    },
  },
  {
    id: 'cat',
    from: 0,
    weight: 0,
    make: (b) => {
      b.run(0.35);
      const board = b.high(0, 0.95, 33);
      b.cat(board.x + (board.end - board.x) * 0.72, board.h);
      b.run(1.1);
    },
  },
];
