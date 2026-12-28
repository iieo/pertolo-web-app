/** Texels per world unit. Every texture and sprite uses the same size, that holds the look together. */
export const TPU = 16;

export type RGB = readonly [number, number, number];
/** Six colours from the coolest shadow (0) to the warmest light (5). */
export type Ramp = readonly [RGB, RGB, RGB, RGB, RGB, RGB];

/** Alpha of a normal texel. Fully opaque texels shine by themselves when lamps are on. */
export const SOLID = 230;
export const SHINE = 255;

export const hex = (value: string): RGB => {
  const n = parseInt(value, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const ramp = (values: string): Ramp => values.split(' ').map(hex) as unknown as Ramp;

export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const mixRgb = (a: RGB, b: RGB, t: number): RGB => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

/** Colour of a ramp at 0..5, whole steps only. */
export const step = (r: Ramp, i: number): RGB => r[clamp(Math.round(i), 0, 5) as 0];

export function hash(x: number, y: number, seed = 0): number {
  let h =
    Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(seed | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise, 0..1. */
export function noise(x: number, y: number, seed = 0): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  return lerp(
    lerp(hash(ix, iy, seed), hash(ix + 1, iy, seed), u),
    lerp(hash(ix, iy + 1, seed), hash(ix + 1, iy + 1, seed), u),
    v,
  );
}

export function randomFrom(seed: number): () => number {
  let i = 0;
  return () => hash(++i, 7, seed);
}

export function seedFrom(value: string | number): number {
  if (typeof value === 'number') return value | 0;
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 0x01000193);
  return h | 0;
}

/** A small RGBA picture. Row 0 is the top. */
export class Pixels {
  readonly data: Uint8Array;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.data = new Uint8Array(w * h * 4);
  }

  has(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }
  alpha(x: number, y: number): number {
    return this.has(x, y) ? this.data[(y * this.w + x) * 4 + 3]! : 0;
  }
  at(x: number, y: number): RGB {
    const i = (y * this.w + x) * 4;
    return this.has(x, y) ? [this.data[i]!, this.data[i + 1]!, this.data[i + 2]!] : [0, 0, 0];
  }
  set(x: number, y: number, c: RGB, a = SOLID): void {
    x = Math.round(x);
    y = Math.round(y);
    if (!this.has(x, y)) return;
    const i = (y * this.w + x) * 4;
    this.data[i] = c[0];
    this.data[i + 1] = c[1];
    this.data[i + 2] = c[2];
    this.data[i + 3] = a;
  }
  rect(x: number, y: number, w: number, h: number, c: RGB, a = SOLID): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a);
  }
  /** Calls the painter for every texel. Returning null leaves it as it is. */
  fill(paint: (x: number, y: number) => RGB | null, a = SOLID): this {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const c = paint(x, y);
        if (c) this.set(x, y, c, a);
      }
    }
    return this;
  }
  ellipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    paint: RGB | ((nx: number, ny: number, x: number, y: number) => RGB | null),
  ): void {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        const c = typeof paint === 'function' ? paint(nx, ny, x, y) : paint;
        if (c) this.set(x, y, c);
      }
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, width = 1): void {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) {
      const x = Math.round(lerp(x0, x1, i / n));
      const y = Math.round(lerp(y0, y1, i / n));
      this.rect(x, y, width, width, c);
    }
  }
  blit(from: Pixels, dx: number, dy: number, flip = false): void {
    for (let y = 0; y < from.h; y++) {
      for (let x = 0; x < from.w; x++) {
        const a = from.alpha(x, y);
        if (a) this.set(dx + (flip ? from.w - 1 - x : x), dy + y, from.at(x, y), a);
      }
    }
  }
  /** Draws a one texel line around everything painted so far. */
  outline(c: RGB): this {
    const edge: number[] = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.alpha(x, y)) continue;
        if (
          this.alpha(x - 1, y) ||
          this.alpha(x + 1, y) ||
          this.alpha(x, y - 1) ||
          this.alpha(x, y + 1)
        )
          edge.push(x, y);
      }
    }
    for (let i = 0; i < edge.length; i += 2) this.set(edge[i]!, edge[i + 1]!, c);
    return this;
  }
}

/** Puts pictures of the same size next to each other. The sprite batch plays them as frames. */
export function strip(frames: readonly Pixels[]): Pixels {
  const first = frames[0]!;
  const all = new Pixels(first.w * frames.length, first.h);
  frames.forEach((f, i) => all.blit(f, i * first.w, 0));
  return all;
}
