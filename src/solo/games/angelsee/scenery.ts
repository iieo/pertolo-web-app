import { paintBush, paintTree, type TreeKind } from '@/components/pixel/art/nature';
import { INK, R } from '@/components/pixel/art/palette';
import { hash, mixRgb, noise, Pixels, step } from '@/components/pixel/art/pixels';
import type { Look } from '@/components/pixel/art/people';

import type { Season, Time, Weather } from './data';

/** Pictures of the shore that change with the season, and the light of the day. */

export const ANGLER_LOOK: Look = {
  skin: 1,
  hair: 0,
  style: 'short',
  hat: 'straw',
  outfit: 'overalls',
  main: 'tileBlue',
  second: 'cream',
  beard: false,
  glasses: false,
} as Look;

export const daylightOf = (time: Time, sky: Weather): number => {
  const base = [0.72, 1, 0.5, 0.06][time]!;
  const less = sky === 'storm' ? 0.16 : sky === 'clear' ? 0 : 0.1;
  return time === 3 ? base : Math.max(0.4, base - less);
};

/** Snow on everything that looks up, blossoms in spring. */
function season(p: Pixels, now: Season, blossom: boolean): Pixels {
  if (now !== 3 && !(now === 0 && blossom)) return p;
  for (let x = 0; x < p.w; x++) {
    let above = 99;
    for (let y = 0; y < p.h; y++) {
      if (!p.alpha(x, y)) {
        above = 0;
        continue;
      }
      const old = p.at(x, y);
      const ink = old[0] === INK[0] && old[1] === INK[1];
      if (now === 3) {
        const deep = noise(x / 5, y / 4, 3);
        if (!ink && above < 5) p.set(x, y, step(R.ice, above < 3 ? 5 : 4));
        else if (!ink && deep > 0.6) p.set(x, y, step(R.ice, 4));
        else if (!ink) p.set(x, y, mixRgb(old, step(R.sky, 2), 0.32));
      } else if (!ink && y < p.h * 0.62 && hash(x >> 1, y >> 1, 9) > 0.62)
        p.set(x, y, step(R.berry, hash(x, y, 2) > 0.4 ? 5 : 4));
      if (!ink) above++;
    }
  }
  return p;
}

export function treeKind(now: Season, seed: number): TreeKind {
  if (seed % 3 === 0) return 'pine';
  if (now === 2) return 'rust';
  return seed % 3 === 1 ? 'oak' : 'birch';
}
export const paintSeasonTree = (kind: TreeKind, variant: number, now: Season): Pixels =>
  season(paintTree(kind, 11 + variant * 6), now, kind === 'birch');
export const paintSeasonBush = (variant: number, now: Season): Pixels =>
  season(paintBush(variant + 3, now === 2 ? 'rust' : 'oak'), now, true);

export function paintRock(seed: number, now: Season): Pixels {
  const p = new Pixels(32, 32);
  return p.fill((x, y) => {
    const n = noise(x / 9, y / 5, seed) * 0.6 + noise(x / 3, y / 2, seed + 1) * 0.4;
    const crack = Math.abs(noise(x / 11, y / 13, seed + 2) - 0.5) < 0.02;
    if (now === 3 && y < 4 + noise(x / 4, 1, seed) * 5) return step(R.ice, y < 3 ? 5 : 4);
    if (now !== 3 && y < 3 + noise(x / 3, 1, seed) * 5) return step(R.grass, 2 + n * 2);
    return step(R.stone, crack ? 1 : 1.6 + n * 2.6);
  });
}
export function paintTop(now: Season): Pixels {
  return new Pixels(32, 32).fill((x, y) =>
    now === 3
      ? step(R.ice, 4 + noise(x / 6, y / 4, 4))
      : step(R.grass, 1.8 + noise(x / 6, y / 4, 4) * 1.8 + (hash(x, y, 2) > 0.85 ? 0.7 : 0)),
  );
}
export function paintSlab(): Pixels {
  return new Pixels(32, 32).fill((x, y) =>
    step(R.stone, x % 16 === 0 || y % 11 === 0 ? 1.2 : 2.6 + noise(x / 5, y / 4, 8) * 1.8),
  );
}

export function paintFloat(): Pixels {
  const p = new Pixels(5, 10);
  p.rect(2, 0, 1, 3, step(R.timber, 4));
  p.rect(1, 2, 3, 3, step(R.berry, 3));
  p.set(1, 2, step(R.berry, 5));
  p.rect(1, 5, 3, 3, step(R.paper, 5));
  p.set(3, 7, step(R.paper, 3));
  p.rect(2, 8, 1, 2, step(R.timber, 2));
  return p;
}

/** Wheel with eight paddles, 2 by 2 units. */
export function paintWheel(): Pixels {
  const p = new Pixels(40, 40);
  p.fill((x, y) => {
    const [dx, dy] = [x - 19.5, y - 19.5];
    const r = Math.hypot(dx, dy);
    const a = ((Math.atan2(dy, dx) / Math.PI) * 4 + 8) % 1;
    const spoke = Math.min(a, 1 - a) * r < 1.5;
    if (r < 3) return step(R.iron, 3);
    if (r > 15 && r < 18) return step(R.timber, 2 + (dy < 0 ? 1.2 : 0));
    if (r >= 18 && r < 20 && spoke) return step(R.timber, 3);
    if (r < 15 && spoke) return step(R.timber, 1.8 + (dy < 0 ? 1 : 0));
    return null;
  });
  return p.outline(INK);
}
