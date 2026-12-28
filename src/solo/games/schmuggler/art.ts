import { HAIR, INK, R, type RampName, SKIN } from '@/components/pixel/art/palette';
import { hash, hex, mixRgb, noise, Pixels, type RGB, step } from '@/components/pixel/art/pixels';

/** Texels of one tile. */
export const T = 16;

export interface Look {
  /** Water from deep to bright. */
  water: readonly [RGB, RGB, RGB];
  rock: RampName;
  roofs: readonly RampName[];
  wall: RampName;
  /** What the night does to everything on land. */
  night: RGB;
}

const look = (rock: RampName, wall: RampName, roofs: RampName[], colors: string): Look => {
  const [a, b, c, night] = colors.split(' ').map(hex) as [RGB, RGB, RGB, RGB];
  return { rock, wall, roofs, water: [a, b, c], night };
};

/** One look for every chapter. */
export const LOOKS: readonly Look[] = [
  look('stone', 'plaster', ['tileRed', 'rust', 'tileBlue'], '16324a 1b3c55 2b5870 8f8ab8'),
  look('stone', 'timber', ['tileMoss'], '15383f 1a444a 2b635f 8fa8a8'),
  look('fur', 'timber', ['tileBlue'], '162a4a 1b3558 2c5078 8a94c4'),
  look('stone', 'timber', ['tileBlue'], '233748 2a4254 426070 a0a8bc'),
  look('plum', 'plaster', ['tileBlue', 'plum'], '141c3e 192550 2b3d74 7f7cc0'),
];

export type Solid = 'rock' | 'house' | 'pier' | null;

/**
 * Colour of land at a texel of the screen. `solid` says what stands at a place, everything is drawn
 * from it, so the land always covers exactly what blocks the boat.
 */
export function paintLand(
  look: Look,
  kind: Exclude<Solid, null>,
  x: number,
  y: number,
  solid: (x: number, y: number) => Solid,
): RGB {
  const depth = (most: number) => {
    let n = 0;
    while (n < most && solid(x, y + n + 1) === kind) n++;
    return n;
  };
  const edge = solid(x - 1, y) !== kind || solid(x + 1, y) !== kind || solid(x, y - 1) !== kind;
  const base = ((): RGB => {
    if (kind === 'pier') {
      const down = depth(4);
      if (down < 3) return step(R.bark, 1 + (x % 8 < 2 ? 1 : 0));
      if (edge) return step(R.timber, 5);
      return step(
        R.timber,
        x % 5 === 0 ? 2 : 3 + hash(Math.floor(x / 5), Math.floor(y / 11)) * 1.4,
      );
    }
    if (kind === 'rock') {
      const down = depth(6);
      const ramp = R[look.rock];
      if (down < 5) return step(ramp, 0.6 + noise(x * 0.4, y * 0.2, 5) * 1.4);
      const n = noise(x * 0.16, y * 0.16, 3) + noise(x * 0.45, y * 0.45, 9) * 0.5;
      if (edge) return step(ramp, 4.4);
      return step(ramp, 1.9 + n * 1.9);
    }
    const [house, block] = [Math.floor(x / 34), Math.floor(y / 46)];
    const roof = R[look.roofs[Math.floor(hash(house, block, 3) * look.roofs.length)]!];
    const down = depth(12);
    if (down < 11) {
      if (down < 1) return step(R.stone, 1);
      const [u, v] = [x % 14, down];
      if (u >= 5 && u <= 8 && v >= 3 && v <= 7)
        return hash(Math.floor(x / 14), Math.floor(y / 60), 7) > 0.45
          ? step(R.honey, v === 5 || u === 6 ? 3 : 4)
          : step(R.water, 0);
      if (x % 14 === 0 || v === 10) return step(R.bark, 1);
      return step(R[look.wall], 1.4 + noise(x * 0.3, y * 0.3, 2));
    }
    if (edge) return step(roof, 4.6);
    if (x % 34 === 0 || y % 46 === 0) return step(roof, 0.3);
    if (x % 34 === 1 || y % 46 === 1) return step(roof, 4);
    const row = Math.floor(y / 4);
    const shift = row % 2 ? 3 : 0;
    if (y % 4 === 3) return step(roof, 0.8);
    if ((x + shift) % 6 === 0) return step(roof, 1.2);
    return step(roof, 2 + hash(Math.floor((x + shift) / 6), row, 4) * 1.6);
  })();
  return base;
}

/** Reeds, null shows the water between the stalks. */
export function paintReed(x: number, y: number, inside: boolean): RGB | null {
  if (!inside) return null;
  const column = hash(x, Math.floor(y / 11), 21);
  const v = (y + Math.floor(hash(x, 0, 3) * 11)) % 11;
  if (column < 0.3) return null;
  if (v < 2 && column > 0.72) return step(R.bark, 3);
  return step(R.oak, v < 3 ? 4 : v < 7 ? 3 : 2);
}

/** Turns a boat drawn along its length into one of 16 directions. */
function turned(size: number, angle: number, paint: (u: number, v: number) => RGB | null): Pixels {
  const p = new Pixels(size, size);
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const mid = (size - 1) / 2;
  p.fill((x, y) => {
    const [dx, dy] = [x - mid, y - mid];
    return paint(dx * c + dy * s, -dx * s + dy * c);
  });
  return p.outline(INK);
}

const hull = (u: number, v: number, long: number, wide: number) => {
  const taper = u > 0 ? 1 - (u / long) ** 2 : 1 - 0.35 * (u / long) ** 2;
  return Math.abs(u) <= long && Math.abs(v) <= wide * Math.sqrt(Math.max(0, taper));
};

export function paintBoat(angle: number, crates: number): Pixels {
  return turned(23, angle, (u, v) => {
    if (!hull(u, v, 9, 4.6)) return null;
    if (!hull(u, v, 7.6, 3.2)) return step(R.timber, 4);
    if (crates > 0 && u < -3.2 && u > -7) return step(R.honey, Math.abs(v) < 0.7 ? 2 : 3);
    // The hood of the smuggler, seen from above.
    const head = Math.hypot(u - 0.4, v);
    if (head < 2.1) return u > 1.4 ? SKIN[1]![2] : step(R.berry, 4);
    if (Math.hypot(u + 0.4, v) < 3.3) return step(R.berry, 2);
    return step(R.bark, 1 + (Math.abs(u) % 3 < 1 ? 1 : 0));
  });
}

export function paintPatrol(angle: number): Pixels {
  return turned(31, angle, (u, v) => {
    if (!hull(u, v, 12.5, 6)) return null;
    if (!hull(u, v, 11, 4.6)) return step(R.cream, 4);
    if (Math.hypot(u - 8, v) < 2) return step(R.honey, 5);
    if (Math.hypot(u - 2, v) < 2.4) return step(R.tileBlue, 4);
    if (Math.hypot(u + 5, v) < 2.4) return step(R.tileBlue, 4);
    if (Math.hypot(u - 2, v) < 3.6 || Math.hypot(u + 5, v) < 3.6) return step(R.tileBlue, 2);
    return step(R.bark, 2);
  });
}

/** Watchman on his base. `back` shows him from behind. */
export function paintWatch(left: boolean, back: boolean): Pixels {
  const p = new Pixels(18, 28);
  p.ellipse(8.5, 22, 7.5, 4.5, (nx, ny) => step(R.stone, 2.6 - ny * 1.2 - nx * 0.6));
  p.rect(5, 14, 7, 8, step(R.tileBlue, 2));
  p.rect(5, 14, 2, 8, step(R.tileBlue, 1));
  p.rect(5, 18, 7, 1, step(R.honey, 3));
  p.rect(5, 8, 7, 6, back ? HAIR[1]![3] : SKIN[0]![1]);
  p.rect(4, 6, 9, 3, step(R.tileBlue, 3));
  p.rect(5, 5, 7, 1, step(R.tileBlue, 4));
  if (!back) {
    p.set(left ? 6 : 10, 10, INK);
    p.set(left ? 8 : 8, 10, INK);
  }
  const x = left ? 1 : 13;
  p.rect(x, 12, 4, 5, step(R.honey, 5));
  p.rect(x, 11, 4, 1, step(R.iron, 2));
  p.rect(x, 17, 4, 1, step(R.iron, 2));
  return p.outline(INK);
}

export function paintCrate(): Pixels {
  const p = new Pixels(13, 13);
  p.rect(1, 2, 11, 9, step(R.honey, 3));
  p.rect(1, 2, 11, 2, step(R.honey, 5));
  p.rect(1, 9, 11, 2, step(R.honey, 1));
  p.line(3, 4, 9, 9, step(R.honey, 2));
  p.rect(1, 2, 1, 9, step(R.honey, 2));
  p.rect(11, 2, 1, 9, step(R.honey, 2));
  return p.outline(INK);
}

export function paintBell(swing: number): Pixels {
  const p = new Pixels(17, 23);
  p.ellipse(8, 18, 6.5, 3.5, (nx, ny) => step(R.berry, 3.6 - ny - nx));
  p.line(4, 17, 7, 4, step(R.iron, 4));
  p.line(12, 17, 9, 4, step(R.iron, 4));
  p.rect(6, 3, 5, 1, step(R.iron, 5));
  const x = 8 + swing;
  p.rect(x - 2, 6, 5, 4, step(R.brass, 4));
  p.rect(x - 3, 10, 7, 2, step(R.brass, 5));
  p.rect(x, 12, 1, 2, step(R.brass, 2));
  return p.outline(INK);
}

export function paintWinch(turnedOn: boolean): Pixels {
  const p = new Pixels(17, 21);
  p.ellipse(8, 17, 6.5, 3, step(R.bark, 2));
  p.rect(6, 8, 5, 9, step(R.timber, 3));
  p.rect(6, 8, 1, 9, step(R.timber, 5));
  p.ellipse(8, 6, 5.2, 5.2, (nx, ny) => {
    const d = Math.hypot(nx, ny);
    const spoke = turnedOn ? Math.abs(nx) - Math.abs(ny) : nx * ny * 2;
    return d > 0.72 || Math.abs(spoke) < 0.2 ? step(R.brass, 4) : null;
  });
  return p.outline(INK);
}

/** The friend at the goal with a small green light. */
export function paintDock(on: boolean): Pixels {
  const p = new Pixels(27, 25);
  p.rect(2, 15, 23, 6, step(R.timber, 3));
  for (let x = 2; x < 25; x += 4) p.rect(x, 15, 1, 6, step(R.timber, 1));
  p.rect(2, 15, 23, 1, step(R.timber, 5));
  p.rect(2, 21, 23, 2, step(R.bark, 1));
  p.rect(8, 7, 6, 8, step(R.plum, 3));
  p.rect(8, 7, 2, 8, step(R.plum, 2));
  p.rect(8, 2, 6, 5, SKIN[2]![1]);
  p.rect(7, 1, 8, 2, HAIR[3]![2]);
  p.set(10, 5, INK);
  p.set(12, 5, INK);
  p.rect(16, 6, 4, 5, on ? hex('b8f29a') : step(R.grass, 3));
  p.rect(16, 5, 4, 1, step(R.iron, 3));
  p.rect(14, 8, 2, 1, SKIN[2]![1]);
  return p.outline(INK);
}

/** Four poles and a net with leaves, the hiding place at the start. */
export function paintPoles(): Pixels {
  const p = new Pixels(27, 27);
  for (const [x, y] of [
    [2, 2],
    [23, 2],
    [2, 21],
    [23, 21],
  ] as const) {
    p.rect(x, y, 2, 5, step(R.timber, 3));
    p.rect(x, y, 2, 1, step(R.timber, 5));
  }
  return p.outline(INK);
}

export function paintNet(): Pixels {
  const p = new Pixels(27, 27);
  p.fill((x, y) => {
    if (x < 2 || y < 2 || x > 24 || y > 22) return null;
    const cord = (x + y) % 6 === 0 || (x - y + 60) % 6 === 0;
    const border = x < 4 || x > 22 || y < 4 || y > 20;
    if (hash(Math.floor(x / 2), Math.floor(y / 2), 5) > (border ? 0.45 : 0.94))
      return step(R.oak, 2 + hash(x, y, 9) * 2);
    return cord && border ? step(R.oak, 2) : null;
  });
  return p;
}

export function paintDecoy(): Pixels {
  const p = new Pixels(11, 13);
  p.ellipse(5, 9, 4.5, 2.5, step(R.timber, 2));
  p.rect(3, 2, 5, 6, step(R.honey, 5));
  p.rect(3, 1, 5, 1, step(R.berry, 3));
  p.rect(3, 8, 5, 1, step(R.berry, 3));
  return p.outline(INK);
}

/** Speech bubble of a watchman who noticed something, filling from below. */
export function paintAlarm(level: number): Pixels {
  const p = new Pixels(11, 15);
  p.rect(1, 1, 9, 11, step(R.cream, 5));
  p.set(5, 12, step(R.cream, 5));
  p.rect(1, 12 - level, 9, level, step(R.berry, 4));
  p.rect(4, 3, 3, 5, INK);
  p.rect(4, 9, 3, 2, INK);
  return p.outline(INK);
}

export const night = (color: RGB, look: Look): RGB => {
  const [r, g, b] = look.night;
  return mixRgb([(color[0] * r) / 255, (color[1] * g) / 255, (color[2] * b) / 255], color, 0.16);
};
