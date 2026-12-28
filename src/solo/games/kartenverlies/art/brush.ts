import { INK, R, type RampName } from '@/components/pixel/art/palette';
import { hash, Pixels, SHINE, step, type RGB } from '@/components/pixel/art/pixels';

export const shade = (name: RampName, i: number): RGB => step(R[name], i);

/** Pixels with a few round and soft tools. The light always comes from the upper left. */
export class Brush extends Pixels {
  ball(cx: number, cy: number, rx: number, ry: number, name: RampName, low = 1, high = 4): this {
    this.ellipse(cx, cy, rx, ry, (nx, ny, x, y) => {
      const light = 0.5 - nx * 0.32 - ny * 0.5 + (hash(x, y, 5) - 0.5) * 0.16;
      return shade(name, low + (high - low) * light);
    });
    return this;
  }
  override rect(x: number, y: number, w: number, h: number, c: RGB, a?: number): this {
    super.rect(x, y, w, h, c, a);
    return this;
  }
  /** Shines in the dark. */
  glow(x: number, y: number, w: number, h: number, name: RampName = 'honey', tone = 5): this {
    this.rect(x, y, w, h, shade(name, tone), SHINE);
    return this;
  }
  eyes(cx: number, y: number, gap: number, size = 2, name: RampName = 'honey'): this {
    this.glow(cx - gap - size + 1, y, size, size, name);
    this.glow(cx + gap, y, size, size, name);
    return this;
  }
  block(x: number, y: number, w: number, h: number, name: RampName, tone = 3): this {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const edge = j === 0 || i === 0 ? 1 : j === h - 1 || i === w - 1 ? -1 : 0;
        const grain = hash(x + i, y + j, 3) > 0.86 ? -1 : 0;
        this.set(x + i, y + j, shade(name, tone + edge + grain));
      }
    }
    return this;
  }
  stroke(points: readonly number[], name: RampName, tone = 3, width = 2): this {
    for (let i = 0; i + 3 < points.length; i += 2) {
      this.line(
        points[i]!,
        points[i + 1]!,
        points[i + 2]!,
        points[i + 3]!,
        shade(name, tone),
        width,
      );
    }
    return this;
  }
  /** Filled shape between two edges per row, mirrored around `cx`. */
  taper(
    cx: number,
    y0: number,
    y1: number,
    w0: number,
    w1: number,
    name: RampName,
    low = 1,
    high = 4,
  ): this {
    for (let y = y0; y <= y1; y++) {
      const half = w0 + ((w1 - w0) * (y - y0)) / Math.max(1, y1 - y0);
      for (let x = Math.ceil(cx - half); x <= cx + half; x++) {
        const side = half ? (x - cx) / half : 0;
        const grain = (hash(x, y, 8) - 0.5) * 0.5;
        this.set(x, y, shade(name, high - ((side + 1) / 2) * (high - low) + grain));
      }
    }
    return this;
  }
  flame(cx: number, bottom: number, size: number, f = 0): this {
    const lean = f ? 1 : -1;
    for (let y = 0; y < size * 2; y++) {
      const t = y / (size * 2);
      const half = size * Math.sin(Math.PI * Math.min(1, (1 - t) * 0.62 + 0.1)) * (1 - t * 0.55);
      const shift = Math.round(lean * t * t * size * 0.5);
      for (let x = -Math.round(half); x <= half; x++) {
        const core = 1 - Math.abs(x) / (half + 0.6) - t * 0.35;
        this.set(
          cx + x + shift,
          bottom - y,
          core > 0.45 ? shade('honey', 5) : core > 0.15 ? shade('honey', 4) : shade('rust', 3),
          SHINE,
        );
      }
    }
    return this;
  }
  ink(): this {
    this.outline(INK);
    return this;
  }
}
