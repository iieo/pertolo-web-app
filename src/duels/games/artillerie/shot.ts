import type { Seat } from '../../types';

/** Everything that flies, explodes and digs. Units are pixels of the picture, y points down. */

export const WIDTH = 320;
export const HEIGHT = 256;
export const FULL_HP = 100;
export const MAX_CURRENT = 5;

export const WEAPONS = ['torpedo', 'heavy', 'triple', 'drill'] as const;
export type Weapon = (typeof WEAPONS)[number];

/** `count` is null for the torpedo that never runs out. */
export const WEAPON_DATA: Record<
  Weapon,
  { radius: number; damage: number; count: number | null; digs?: number }
> = {
  torpedo: { radius: 22, damage: 40, count: null },
  heavy: { radius: 36, damage: 55, count: 2 },
  triple: { radius: 16, damage: 25, count: 2 },
  drill: { radius: 22, damage: 40, count: 2, digs: 40 },
};

export interface Sub {
  x: number;
  y: number;
}

export interface Blast {
  x: number;
  y: number;
  r: number;
  damage: number;
  /** Seconds after the shot. */
  time: number;
}

export interface Flight {
  start: number;
  /** x and y in turns, one pair every SAMPLE seconds. */
  points: number[];
}

export interface ShotResult {
  flights: Flight[];
  blasts: Blast[];
}

const STEP = 1 / 60;
const STEPS_PER_SAMPLE = 3;
export const SAMPLE = STEP * STEPS_PER_SAMPLE;
const GRAVITY = 60;
const CURRENT = 3.6;
/** Speed at full power. Reaches the far edge even at a steep angle. */
const SPEED = 168;
const MAX_TIME = 16;
/** Sand steeper than this slides down. */
const MAX_SLOPE = 2;

const HULL = { half: 9, r: 6 };
/** A little outside the hull, or a flat shot would hit the own submarine at once. */
const MUZZLE = HULL.half + HULL.r + 1;

/** Distance from the hull, 0 when it touches. */
export function hullDistance(sub: Sub, x: number, y: number): number {
  const dx = Math.max(0, Math.abs(x - sub.x) - HULL.half);
  return Math.max(0, Math.hypot(dx, y - sub.y) - HULL.r);
}

export function damageOf(blast: Blast, sub: Sub): number {
  const share = 1 - hullDistance(sub, blast.x, blast.y) / blast.r;
  return share <= 0 ? 0 : Math.round(blast.damage * share);
}

/** Where a submarine lies on the sand. */
export function restingY(terrain: readonly number[], x: number): number {
  let sum = 0;
  for (let dx = -6; dx <= 6; dx++) sum += terrain[x + dx]!;
  return Math.round(sum / 13) - 7;
}

/** Sand slides until no slope is too steep. Nothing gets lost, so holes get wider, not deeper. */
export function settle(terrain: number[]): number[] {
  const t = [...terrain];
  for (let pass = 0; pass < 600; pass++) {
    let moved = false;
    for (let i = 0; i < t.length - 1; i++) {
      const drop = t[i + 1]! - t[i]!;
      const over = Math.abs(drop) - MAX_SLOPE;
      if (over <= 0) continue;
      const part = Math.sign(drop) * Math.max(1, Math.floor(over / 2));
      t[i] = t[i]! + part;
      t[i + 1] = t[i + 1]! - part;
      moved = true;
    }
    if (!moved) break;
  }
  return t;
}

/** Takes the sand inside the circle away, what was above it falls down. */
export function carve(terrain: readonly number[], blast: Pick<Blast, 'x' | 'y' | 'r'>): number[] {
  const t = [...terrain];
  for (let x = Math.ceil(blast.x - blast.r); x <= blast.x + blast.r; x++) {
    if (x < 0 || x >= WIDTH) continue;
    const reach = Math.sqrt(blast.r * blast.r - (x - blast.x) ** 2);
    const top = Math.max(t[x]!, blast.y - reach);
    const gone = blast.y + reach - top;
    if (gone > 0) t[x] = Math.min(HEIGHT - 4, Math.round(t[x]! + gone));
  }
  return settle(t);
}

interface Shell {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** Runs the whole shot. `angle` is in degrees above the sea floor, towards the other submarine. */
export function fire(
  world: { terrain: readonly number[]; subs: readonly [Sub, Sub]; current: number },
  seat: Seat,
  shot: { weapon: Weapon; angle: number; power: number },
): ShotResult {
  const { terrain, subs, current } = world;
  const { radius, damage, digs = 0 } = WEAPON_DATA[shot.weapon];
  const side = seat === 0 ? 1 : -1;
  const turn = (shot.angle * Math.PI) / 180;
  const cos = Math.cos(turn) * side;
  const sin = Math.sin(turn);
  const speed = (shot.power / 100) * SPEED;
  const result: ShotResult = { flights: [], blasts: [] };

  const fly = (shell: Shell, startStep: number, splits: boolean) => {
    const points = [Math.round(shell.x), Math.round(shell.y)];
    const flight: Flight = { start: startStep * STEP, points };
    result.flights.push(flight);
    let dug = 0;
    const end = (step: number, boom: boolean) => {
      points.push(Math.round(shell.x), Math.round(shell.y));
      if (boom) {
        result.blasts.push({
          x: Math.round(shell.x),
          y: Math.round(shell.y),
          r: radius,
          damage,
          time: Math.round(step * STEP * 1000) / 1000,
        });
      }
    };
    for (let step = startStep + 1; step * STEP <= MAX_TIME; step++) {
      const sand = terrain[Math.max(0, Math.min(WIDTH - 1, Math.round(shell.x)))]!;
      const inSand = shell.y >= sand && shell.x >= 0 && shell.x < WIDTH;
      if (inSand) {
        dug += Math.hypot(shell.vx, shell.vy) * STEP;
        if (dug > digs) return end(step, true);
      }
      if (subs.some((sub) => hullDistance(sub, shell.x, shell.y) === 0)) return end(step, true);
      if (splits && shell.vy >= 0) {
        end(step, false);
        for (const push of [-13, 0, 13]) fly({ ...shell, vx: shell.vx + push }, step, false);
        return;
      }
      if (shell.x < -90 || shell.x > WIDTH + 90 || shell.y > HEIGHT) return end(step, false);
      shell.vx += current * CURRENT * STEP;
      shell.vy += GRAVITY * STEP;
      shell.x += shell.vx * STEP;
      shell.y += shell.vy * STEP;
      if ((step - startStep) % STEPS_PER_SAMPLE === 0) {
        points.push(Math.round(shell.x), Math.round(shell.y));
      }
    }
    end(Math.floor(MAX_TIME / STEP), false);
  };

  const from = subs[seat];
  fly(
    { x: from.x + cos * MUZZLE, y: from.y - sin * MUZZLE, vx: cos * speed, vy: -sin * speed },
    0,
    shot.weapon === 'triple',
  );
  result.blasts.sort((a, b) => a.time - b.time);
  return result;
}

/** Sand with a hill in the middle and a flat place for each submarine. */
export function createTerrain(random: () => number, places: readonly [number, number]): number[] {
  const middle = WIDTH / 2 + (random() - 0.5) * 60;
  const hill = 45 + random() * 60;
  const wide = 38 + random() * 26;
  const second = random() < 0.5 ? 0 : 20 + random() * 25;
  const secondAt = middle + (random() < 0.5 ? -1 : 1) * (45 + random() * 20);
  const base = 214 + random() * 10;
  const waves = [0, 1, 2].map((i) => ({
    size: [8, 4, 2][i]! * (0.5 + random()),
    length: [70, 31, 13][i]!,
    shift: random() * 7,
  }));
  const bump = (x: number, at: number, height: number, width: number) =>
    height * Math.exp(-(((x - at) / width) ** 2));
  const terrain = Array.from({ length: WIDTH }, (_, x) => {
    const wave = waves.reduce((sum, w) => sum + w.size * Math.sin(x / w.length + w.shift), 0);
    return base + wave - bump(x, middle, hill, wide) - bump(x, secondAt, second, 22);
  });
  for (const place of places) {
    const level = terrain[place]!;
    for (let x = Math.max(0, place - 22); x <= Math.min(WIDTH - 1, place + 22); x++) {
      const share = Math.max(0, Math.min(1, (22 - Math.abs(x - place)) / 10));
      terrain[x] = terrain[x]! + (level - terrain[x]!) * share;
    }
  }
  return settle(terrain.map((y) => Math.round(Math.max(90, Math.min(HEIGHT - 14, y)))));
}
