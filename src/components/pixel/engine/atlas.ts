import { DataTexture, LinearFilter, RGBAFormat } from 'three';
import type { Pixels } from '../art/pixels';

export const ATLAS = 1024;

export interface Art {
  x: number;
  y: number;
  /** Width of one frame. */
  w: number;
  h: number;
  frames: number;
}

/** One texture for all sprites and tiles, so that everything draws in a few calls. */
export class Atlas {
  readonly texture: DataTexture;
  private readonly data = new Uint8Array(ATLAS * ATLAS * 4);
  private readonly known = new Map<string, Art>();
  private readonly shelves: { y: number; h: number; x: number }[] = [];
  private bottom = 0;

  constructor() {
    this.texture = new DataTexture(this.data, ATLAS, ATLAS, RGBAFormat);
    this.texture.magFilter = this.texture.minFilter = LinearFilter;
    this.texture.needsUpdate = true;
  }

  /** Forgets all pictures when little room is left. Only while nothing is drawn with them. */
  tidy(): void {
    if (this.bottom < ATLAS * 0.6) return;
    this.known.clear();
    this.shelves.length = this.bottom = 0;
  }

  /** Paints once per key. */
  add(key: string, paint: () => Pixels, frames = 1): Art {
    const hit = this.known.get(key);
    if (hit) return hit;
    const p = paint();
    const spot = this.place(p.w + 2, p.h + 2);
    if (!spot) {
      // A wrong picture is better than a game that stops
      console.warn(`Pixel atlas is full, no room for ${key}`);
      return [...this.known.values()][0]!;
    }
    // The border repeats the opposite edge, so tiles join without a seam
    for (let y = -1; y <= p.h; y++) {
      for (let x = -1; x <= p.w; x++) {
        const from = (((y + p.h) % p.h) * p.w + ((x + p.w) % p.w)) * 4;
        const to = ((spot.y + 1 + y) * ATLAS + spot.x + 1 + x) * 4;
        for (let i = 0; i < 4; i++) this.data[to + i] = p.data[from + i]!;
      }
    }
    this.texture.needsUpdate = true;
    const art: Art = { x: spot.x + 1, y: spot.y + 1, w: p.w / frames, h: p.h, frames };
    this.known.set(key, art);
    return art;
  }

  private place(w: number, h: number): { x: number; y: number } | null {
    let best: { y: number; h: number; x: number } | undefined;
    for (const s of this.shelves) {
      if (s.h >= h && s.h <= h * 1.5 + 4 && s.x + w <= ATLAS && (!best || s.h < best.h)) best = s;
    }
    if (!best) {
      if (this.bottom + h > ATLAS) return null;
      best = { y: this.bottom, h, x: 0 };
      this.shelves.push(best);
      this.bottom += h;
    }
    const spot = { x: best.x, y: best.y };
    best.x += w;
    return spot;
  }

  dispose(): void {
    this.texture.dispose();
  }
}
