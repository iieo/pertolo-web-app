import { createRandom, type SavableRandom, shuffled } from '../../kit/random';
import {
  type Kind as Kinded,
  ANIMAL,
  type AnimalId,
  ANIMALS,
  BOAT_X,
  DEPTH,
  EFFECT,
  type FindId,
  HORNS,
  HURT,
  type Levels,
  type Manner,
  PEACEFUL,
  RELICS,
  SOFTER,
  sizeOf,
  TREASURE,
  type TreasureId,
  TREASURES,
  WIDTH,
  type Zone,
  zoneAt,
} from './data';
import { cellOf, type Den, NEVER, type Sea, T } from './world';

export type Mood = 'calm' | 'warn' | 'strike' | 'back' | 'rest';

export interface Animal {
  id: AnimalId;
  x: number;
  y: number;
  hx: number;
  hy: number;
  dir: -1 | 1;
  phase: number;
  mood: Mood;
  /** Seconds in this mood. */
  t: number;
  vx: number;
  vy: number;
  /** How far an eel is out, how round a puffer is, 0 to 1 or in tiles. */
  out: number;
  /** Seconds it keeps away after a flash. */
  shy: number;
  /** Rows a jellyfish may rise and sink. */
  span: number;
}

export interface Loot {
  id: number;
  kind: TreasureId;
  x: number;
  y: number;
  how: 'lie' | 'chest' | 'clam';
}

export type DiveEvent =
  | { kind: 'take'; item: TreasureId; swapped: TreasureId[] }
  | { kind: 'full' }
  | { kind: 'find'; id: FindId }
  | { kind: 'relic'; index: number }
  | { kind: 'horn'; index: number }
  | { kind: 'door'; index: number }
  | { kind: 'needs'; what: 'bar' | 'drill' | 'horns' }
  | { kind: 'hurt'; by: AnimalId | 'vent' }
  | { kind: 'warn'; by: AnimalId }
  | { kind: 'ink'; lost: TreasureId | null }
  | { kind: 'flash' }
  | { kind: 'breathe' }
  | { kind: 'bell' }
  | { kind: 'over' };

export interface Input {
  /** Direction with a length of 0 to 1. */
  x: number;
  y: number;
  flash: boolean;
}

export interface DiveStart {
  sea: Sea;
  seed: number;
  levels: Levels;
  /** Finds that are in the book already. */
  known: readonly FindId[];
  relics: readonly number[];
  horns: readonly number[];
  doors: readonly number[];
  rung: boolean;
  /** Dive of the day: no story, own amounts. */
  daily?: { loot: number; hunters: number; push: number };
}

/** What a reload needs. Animals start at home again. */
export interface DiveSave {
  x: number;
  y: number;
  air: number;
  time: number;
  flashes: number;
  deepest: number;
  hits: number;
  left: boolean;
  cargo: TreasureId[];
  taken: number[];
  loose: { kind: TreasureId; x: number; y: number }[];
  pockets: number[];
  /** Opened doors. The dive of the day has no other place for them. */
  doors?: number[];
}

export interface Dive extends Omit<DiveSave, 'doors'> {
  sea: Sea;
  tiles: Uint8Array;
  levels: Levels;
  daily: DiveStart['daily'] | null;
  loot: Loot[];
  gone: Set<number>;
  known: Set<FindId>;
  relics: Set<number>;
  horns: Set<number>;
  doors: Set<number>;
  rung: boolean;
  vx: number;
  vy: number;
  dir: -1 | 1;
  animals: Animal[];
  /** Seconds left of being hurt, in ink, of a flash. */
  hurt: number;
  ink: number;
  flash: number;
  /** Something that takes a moment: a chest, a door, the bell. */
  hold: { what: 'chest' | 'door' | 'bell'; id: number; t: number; needs: number } | null;
  asked: number;
  breathing: boolean;
  pressure: number;
  bellTime: number;
  over: 'home' | 'drowned' | 'bell' | null;
  tick: number;
}

export const POCKET_AIR = 34;
export const BODY = 0.42;
export const VENT = { quiet: 3, rumble: 1.2, blow: 1.8, high: 8 } as const;
const VENT_ALL = VENT.quiet + VENT.rumble + VENT.blow;
const CLAM = 5.2;

const len = Math.hypot;
export const tankOf = (levels: Levels) => EFFECT.tank[levels.tank as 0]!;
export const roomOf = (levels: Levels) => EFFECT.net[levels.net as 0]!;
export const deepOf = (levels: Levels) => EFFECT.suit[levels.suit as 0]!;
export const lampOf = (levels: Levels) => EFFECT.lamp[levels.lamp as 0]!;

export const usedOf = (cargo: readonly TreasureId[]) =>
  cargo.reduce((sum, id) => sum + sizeOf(id), 0);
export const valueOf = (cargo: readonly TreasureId[]) =>
  cargo.reduce((sum, id) => sum + TREASURE[id].value, 0);

/** Daylight that is left down there, 1 at the top. */
export function lightAt(y: number): number {
  const points = [
    [0, 1],
    [64, 0.86],
    [140, 0.6],
    [225, 0.34],
    [245, 0.12],
    [420, 0.03],
  ] as const;
  for (let i = 1; i < points.length; i++) {
    const [y1, l1] = points[i]!;
    const [y0, l0] = points[i - 1]!;
    if (y <= y1) return l0 + ((l1 - l0) * Math.max(0, y - y0)) / (y1 - y0);
  }
  return 0.03;
}

export function ventState(index: number, time: number): 'quiet' | 'rumble' | 'blow' {
  const t = (time + index * 1.7) % VENT_ALL;
  return t < VENT.quiet ? 'quiet' : t < VENT.quiet + VENT.rumble ? 'rumble' : 'blow';
}
/** 0 closed to 1 open. */
export function clamOpen(id: number, time: number): number {
  const t = (time + id * 1.3) % CLAM;
  if (t < 0.4) return t / 0.4;
  if (t < 3) return 1;
  return t < 3.5 ? 1 - (t - 3) / 0.5 : 0;
}

// Building a dive

function weighted(random: SavableRandom, zone: Zone, rich: boolean): TreasureId {
  const kinds = TREASURES.filter((t) => t.zone === zone && t.often > 0);
  const weight = (often: number) => (rich ? 11 - often : often);
  let left = random() * kinds.reduce((sum, t) => sum + weight(t.often), 0);
  for (const t of kinds) if ((left -= weight(t.often)) <= 0) return t.id;
  return kinds[0]!.id;
}

const PRIZE: readonly TreasureId[] = ['pearl', 'ring', 'chest', 'black', 'sapphire'];

function layLoot(sea: Sea, random: SavableRandom, more: number): Loot[] {
  const loot: Loot[] = [];
  const add = (kind: TreasureId, x: number, y: number, how: Loot['how']) =>
    loot.push({ id: loot.length, kind, x: x + 0.5, y: y + 0.5, how });
  for (const zone of [0, 1, 2, 3, 4] as const) {
    for (const rich of [false, true]) {
      const spots = shuffled(
        random,
        sea.spots.filter((s) => s.zone === zone && s.rich === rich),
      );
      const chosen: typeof spots = [];
      const count = Math.round((rich ? 10 : 20) * more);
      for (const s of spots) {
        if (chosen.length >= count) break;
        if (chosen.some((c) => Math.abs(c.x - s.x) < 2 && Math.abs(c.y - s.y) < 3)) continue;
        chosen.push(s);
      }
      for (const s of chosen) add(weighted(random, zone, rich), s.x, s.y, 'lie');
    }
  }
  for (const c of sea.chests) {
    const zone = zoneAt(c.y);
    const there = random() < 0.55;
    if (there) add(PRIZE[zone]!, c.x, c.y, zone === 2 ? 'chest' : 'lie');
  }
  for (const c of sea.clams) {
    const there = random() < 0.7;
    if (there) add(PRIZE[zoneAt(c.y)]!, c.x, c.y, 'clam');
  }
  return loot;
}

function settle(sea: Sea, tiles: Uint8Array, random: SavableRandom, hunters: number): Animal[] {
  const animals: Animal[] = [];
  const free = (x: number, y: number, r: number) => {
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -r; dx <= r; dx++) if (solid(tiles, x + dx, y + dy)) return false;
    return true;
  };
  const dens = {
    1: shuffled(
      random,
      sea.dens.filter((d) => zoneAt(d.y) === 1),
    ),
    2: shuffled(
      random,
      sea.dens.filter((d) => zoneAt(d.y) === 2),
    ),
  };
  const floors = shuffled(random, sea.spots);
  for (const kind of ANIMALS as readonly Kinded[]) {
    const more = kind.manner === 'hunter' || kind.manner === 'lure' ? hunters : 1;
    const from = [0, 64, 140, 225, 315][kind.zone]!;
    const to = [64, 140, 225, 315, 398][kind.zone]!;
    for (let n = 0; n < Math.round(kind.count * more); n++) {
      let place: { x: number; y: number; dir: -1 | 1 } | null = null;
      if (kind.manner === 'eel') {
        const den: Den | undefined = dens[kind.zone as 1].pop();
        if (den) place = { x: den.x + 0.5, y: den.y + 0.5, dir: den.dir };
      } else if (kind.manner === 'rest' && kind.id !== 'seahorse') {
        const i = floors.findIndex(
          (s) => s.zone === kind.zone && !sea.vents.some((v) => Math.abs(v.x - s.x) < 3),
        );
        const spot = i < 0 ? null : floors.splice(i, 1)[0]!;
        if (spot) place = { x: spot.x + 0.5, y: spot.y + 1 - kind.h, dir: 1 };
      } else {
        for (let i = 0; i < 200 && !place; i++) {
          const x = 3 + Math.floor(random() * (WIDTH - 6));
          const y = from + 9 + Math.floor(random() * (to - from - 12));
          if (!free(x, y, Math.ceil(kind.w) + 1)) continue;
          if (animals.some((a) => len(a.x - x, a.y - y) < (kind.manner === 'hunter' ? 13 : 6)))
            continue;
          if (kind.zone === 0 && y < 12) continue;
          place = { x: x + 0.5, y: y + 0.5, dir: random() < 0.5 ? -1 : 1 };
        }
      }
      if (!place) continue;
      let span = 0;
      if (kind.manner === 'jelly')
        while (
          span < 4 &&
          !solid(tiles, place.x, place.y + span + 2) &&
          !solid(tiles, place.x, place.y - span - 2)
        )
          span++;
      animals.push({
        id: kind.id as AnimalId,
        x: place.x,
        y: place.y,
        hx: place.x,
        hy: place.y,
        dir: place.dir,
        phase: random() * 10,
        mood: 'calm',
        t: 0,
        vx: 0,
        vy: 0,
        out: 0,
        shy: 0,
        span,
      });
    }
  }
  return animals;
}

export function startDive(start: DiveStart, saved: DiveSave | null = null): Dive {
  const { sea, levels, seed } = start;
  const random = createRandom(seed);
  const tiles = sea.tiles.slice();
  const doors = new Set([...start.doors, ...(saved?.doors ?? [])]);
  for (const i of doors) for (const c of sea.doors[i]?.cells ?? []) tiles[c] = T.water;
  const loot = layLoot(sea, random, start.daily?.loot ?? 1);
  const animals = settle(sea, tiles, random, start.daily?.hunters ?? 1);
  const fresh: DiveSave = {
    x: BOAT_X + 0.5,
    y: 1.6,
    air: tankOf(levels),
    time: 0,
    flashes: EFFECT.flash[levels.flash as 0]!,
    deepest: 0,
    hits: 0,
    left: false,
    cargo: [],
    taken: [],
    loose: [],
    pockets: sea.pockets.map(() => POCKET_AIR),
  };
  const state = saved ? structuredClone(saved) : fresh;
  if (blocked(tiles, state.x, state.y)) Object.assign(state, freeNear(tiles, state));
  // Nobody who waits below the diver gets a free bite after a reload.
  const calm = saved ? animals.filter((a) => len(a.x - state.x, a.y - state.y) > 7) : animals;
  return {
    ...state,
    pockets: sea.pockets.map((_, i) => state.pockets[i] ?? POCKET_AIR),
    sea,
    tiles,
    levels,
    daily: start.daily ?? null,
    loot,
    gone: new Set(state.taken),
    known: new Set(start.known),
    relics: new Set(start.relics),
    horns: new Set(start.horns),
    doors,
    rung: start.rung,
    vx: 0,
    vy: 0,
    dir: 1,
    animals: calm,
    hurt: 0,
    ink: 0,
    flash: 0,
    hold: null,
    asked: 0,
    breathing: false,
    pressure: 0,
    bellTime: 0,
    over: null,
    tick: 0,
  };
}

/** The nearest place where the whole body fits. The middle of an open tile always does. */
function freeNear(tiles: Uint8Array, { x, y }: { x: number; y: number }) {
  let best = { x: BOAT_X + 0.5, y: 1.6 };
  let near = Infinity;
  const offer = (px: number, py: number) => {
    const far = len(px - x, py - y);
    if (far >= near || blocked(tiles, px, py)) return;
    near = far;
    best = { x: px, y: py };
  };
  // Mostly only a corner touches, then a tiny shift is enough.
  for (let dy = -0.1; dy <= 0.1; dy += 0.01)
    for (let dx = -0.1; dx <= 0.1; dx += 0.01) offer(x + dx, y + dy);
  if (near === Infinity)
    for (let cy = 0; cy < DEPTH; cy++) for (let cx = 0; cx < WIDTH; cx++) offer(cx + 0.5, cy + 0.5);
  return best;
}

const round = (v: number) => Math.round(v * 100) / 100;
export function saveDive(d: Dive): DiveSave {
  return {
    // Not rounded, that could push the body into a wall.
    x: d.x,
    y: d.y,
    air: round(d.air),
    time: round(d.time),
    flashes: d.flashes,
    deepest: round(d.deepest),
    hits: d.hits,
    left: d.left,
    cargo: [...d.cargo],
    taken: [...d.gone],
    loose: d.loose.map((l) => ({ kind: l.kind, x: round(l.x), y: round(l.y) })),
    pockets: d.pockets.map(round),
    doors: [...d.doors],
  };
}

// Space

export function solid(tiles: Uint8Array, x: number, y: number): boolean {
  if (y < 0) return false;
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  if (cx < 0 || cx >= WIDTH) return true;
  return (tiles[cellOf(cx, cy)] ?? 1) !== T.water;
}
const blocked = (tiles: Uint8Array, x: number, y: number, r = BODY) =>
  solid(tiles, x - r, y - r) ||
  solid(tiles, x + r, y - r) ||
  solid(tiles, x - r, y + r) ||
  solid(tiles, x + r, y + r);

export function sees(tiles: Uint8Array, x0: number, y0: number, x1: number, y1: number): boolean {
  const n = Math.ceil(len(x1 - x0, y1 - y0) * 1.5);
  for (let i = 1; i < n; i++)
    if (solid(tiles, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)) return false;
  return true;
}

/** Moves along both axes. At a corner the diver slips past, but never against his own way. */
function swim(d: Dive, dx: number, dy: number) {
  const { tiles } = d;
  // Faster than any current, or it would hold people at corners.
  const slip = 0.09;
  if (dx !== 0) {
    if (!blocked(tiles, d.x + dx, d.y)) d.x += dx;
    else {
      // Only what runs into the wall. A current must not hold somebody who swims away from it.
      if (d.vx * dx > 0) d.vx *= 0.5;
      for (const s of [slip, -slip])
        if (
          s * d.vy > -0.05 &&
          !blocked(tiles, d.x + dx, d.y + s * 5) &&
          !blocked(tiles, d.x, d.y + s)
        ) {
          d.y += s;
          break;
        }
    }
  }
  if (dy !== 0) {
    if (!blocked(tiles, d.x, d.y + dy)) d.y += dy;
    else {
      if (d.vy * dy > 0) d.vy *= 0.5;
      for (const s of [slip, -slip])
        if (
          s * d.vx > -0.05 &&
          !blocked(tiles, d.x + s * 5, d.y + dy) &&
          !blocked(tiles, d.x + s, d.y)
        ) {
          d.x += s;
          break;
        }
    }
  }
}

export function streamAt(d: Dive, x: number, y: number): { x: number; y: number } {
  const push = d.daily?.push ?? 1;
  for (const s of d.sea.streams)
    if (x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h) {
      // Weaker at the edges, so nobody is thrown around.
      const edge = Math.min(1, (y - s.y) / 1.2, (s.y + s.h - y) / 1.2);
      return { x: s.fx * push * edge, y: s.fy * push * edge };
    }
  return { x: 0, y: 0 };
}

// One step

type Emit = (event: DiveEvent) => void;

export function step(d: Dive, input: Input, dt: number, emit: Emit = () => {}): void {
  if (d.over) return;
  d.time += dt;
  d.tick++;
  for (const key of ['hurt', 'ink', 'flash', 'asked'] as const)
    if (d[key] > 0) d[key] = Math.max(0, d[key] - dt);

  if (d.rung && d.bellTime > 0) {
    d.bellTime += dt;
    if (d.bellTime > 6) {
      d.over = 'bell';
      emit({ kind: 'over' });
      return;
    }
  }

  const fins = EFFECT.fins[d.levels.fins as 0]!;
  const vest = EFFECT.vest[d.levels.vest as 0]!;
  const long = Math.max(1, len(input.x, input.y));
  const wx = (input.x / long) * fins;
  const wy = (input.y / long) * fins * (input.y < 0 ? vest : 1);
  const grip = Math.min(1, dt * (d.hurt > 1.2 ? 1.5 : 7));
  d.vx += (wx - d.vx) * grip;
  d.vy += (wy - d.vy) * grip;
  if (Math.abs(input.x) > 0.15) d.dir = input.x < 0 ? -1 : 1;
  const stream = streamAt(d, d.x, d.y);
  swim(d, (d.vx + stream.x) * dt, (d.vy + stream.y) * dt);
  d.y = Math.max(0.4, d.y);
  d.deepest = Math.max(d.deepest, d.y);
  if (d.y > 5) d.left = true;

  breathe(d, dt, emit);
  if (d.over) return;
  if (input.flash) fireFlash(d, emit);
  grab(d, emit);
  reach(d, dt, emit);
  for (const a of d.animals) {
    if (Math.abs(a.y - d.y) > 40) continue;
    live(d, a, dt, emit);
  }
  for (let i = 0; i < d.sea.vents.length; i++) {
    const v = d.sea.vents[i]!;
    if (Math.abs(v.x + 0.5 - d.x) > 1.1 || d.y > v.y + 1 || d.y < v.y - VENT.high) continue;
    if (ventState(i, d.time) !== 'blow') continue;
    if (hit(d, 'vent', v.x + 0.5, d.y + 1, emit)) d.vy = -12;
  }
  if (d.tick % 10 === 0) look(d, emit);
}

function breathe(d: Dive, dt: number, emit: Emit) {
  const full = tankOf(d.levels);
  if (d.y < 1.5) {
    d.air = Math.min(full, d.air + 60 * dt);
    if (d.left && Math.abs(d.x - BOAT_X - 0.5) < 3.6) {
      d.over = 'home';
      emit({ kind: 'over' });
    }
    return;
  }
  if (d.bellTime > 0) return;
  let breathing = false;
  for (let i = 0; i < d.sea.pockets.length; i++) {
    const p = d.sea.pockets[i]!;
    if (d.pockets[i]! <= 0 || Math.abs(p.x + 0.5 - d.x) > 2.4 || Math.abs(p.y + 0.8 - d.y) > 1.7)
      continue;
    breathing = d.air < full;
    const gain = Math.min(d.pockets[i]!, full - d.air, 14 * dt);
    d.pockets[i]! -= gain;
    d.air += gain;
  }
  if (breathing && !d.breathing) emit({ kind: 'breathe' });
  d.breathing = breathing;
  if (breathing) return;
  const deep = d.y - deepOf(d.levels);
  d.pressure = deep > 0 ? Math.min(1, deep / 8) : 0;
  d.air -= dt * (1 + (deep > 0 ? 1 + d.pressure * 4 : 0));
  if (d.air > 0) return;
  d.air = 0;
  d.over = 'drowned';
  emit({ kind: 'over' });
}

function fireFlash(d: Dive, emit: Emit) {
  if (d.flashes <= 0 || d.flash > 0) return;
  d.flashes--;
  d.flash = 0.7;
  emit({ kind: 'flash' });
  for (const a of d.animals)
    if (len(a.x - d.x, a.y - d.y) < 9) {
      a.shy = 5;
      a.mood = 'rest';
      a.t = 0;
      if (ANIMAL[a.id].manner === 'puffer') a.out = 0;
    }
}

/** Makes room by leaving cheaper things behind. null when it is not worth it. */
export function stow(
  cargo: readonly TreasureId[],
  item: TreasureId,
  room: number,
): { cargo: TreasureId[]; dropped: TreasureId[] } | null {
  const sorted = [...cargo].sort((a, b) => TREASURE[a].value - TREASURE[b].value);
  const dropped: TreasureId[] = [];
  while (usedOf(sorted) + sizeOf(item) > room && sorted.length > 0) dropped.push(sorted.shift()!);
  if (usedOf(sorted) + sizeOf(item) > room) return null;
  if (dropped.length > 0 && valueOf(dropped) >= TREASURE[item].value) return null;
  const left = [...cargo];
  for (const id of dropped) left.splice(left.indexOf(id), 1);
  return { cargo: [...left, item], dropped };
}

/** How many things the boat still saves when the air runs out, by the deepest zone of the dive. */
export const SAVED = [3, 3, 5, 8, 10] as const;
/** The cheapest ones, so a bad dive pays a little. */
export const rescued = (cargo: readonly TreasureId[], deepest: number): TreasureId[] =>
  [...cargo].sort((a, b) => TREASURE[a].value - TREASURE[b].value).slice(0, SAVED[zoneAt(deepest)]);

function take(d: Dive, item: TreasureId, emit: Emit): boolean {
  const done = stow(d.cargo, item, roomOf(d.levels));
  if (!done) {
    if (d.asked <= 0) {
      d.asked = 4;
      emit({ kind: 'full' });
    }
    return false;
  }
  d.cargo = done.cargo;
  for (const kind of done.dropped) d.loose.push({ kind, x: d.x, y: d.y });
  emit({ kind: 'take', item, swapped: done.dropped });
  find(d, item, emit);
  return true;
}

function find(d: Dive, id: FindId, emit: Emit) {
  if (d.known.has(id)) return;
  d.known.add(id);
  emit({ kind: 'find', id });
}

const REACH = 1.15;

function grab(d: Dive, emit: Emit) {
  for (const l of d.loot) {
    if (l.how === 'chest' || Math.abs(l.y - d.y) > REACH || Math.abs(l.x - d.x) > REACH) continue;
    if (d.gone.has(l.id) || (l.how === 'clam' && clamOpen(l.id, d.time) < 0.6)) continue;
    if (take(d, l.kind, emit)) d.gone.add(l.id);
  }
  for (let i = d.loose.length - 1; i >= 0; i--) {
    const l = d.loose[i]!;
    if (!solid(d.tiles, l.x, l.y + 0.45)) l.y += 0.02;
    if (d.hurt > 0.6 || Math.abs(l.y - d.y) > REACH || Math.abs(l.x - d.x) > REACH) continue;
    if (usedOf(d.cargo) + sizeOf(l.kind) > roomOf(d.levels)) continue;
    d.loose.splice(i, 1);
    take(d, l.kind, emit);
  }
  if (d.daily) return;
  d.sea.relics.forEach((r, i) => {
    if (d.relics.has(i) || len(r.x + 0.5 - d.x, r.y + 0.5 - d.y) > REACH + 0.2) return;
    d.relics.add(i);
    emit({ kind: 'relic', index: i });
    find(d, RELICS[i]!.id, emit);
  });
  d.sea.horns.forEach((h, i) => {
    if (d.horns.has(i) || len(h.x + 0.5 - d.x, h.y + 0.5 - d.y) > REACH + 0.2) return;
    d.horns.add(i);
    emit({ kind: 'horn', index: i });
  });
}

/** Things that take a moment while the diver stays close. */
function reach(d: Dive, dt: number, emit: Emit) {
  let now: { what: 'chest' | 'door' | 'bell'; id: number; needs: number } | null = null;
  for (const l of d.loot)
    if (l.how === 'chest' && !d.gone.has(l.id) && len(l.x - d.x, l.y - d.y) < 1.7)
      now = { what: 'chest', id: l.id, needs: 0.9 };
  for (let i = 0; i < d.sea.doors.length && !now; i++) {
    const door = d.sea.doors[i]!;
    if (d.doors.has(i) || Math.abs(door.y - d.y) > 9 || Math.abs(door.x - d.x) > 5) continue;
    const near = door.cells.some(
      (c) => len((c % WIDTH) + 0.5 - d.x, Math.floor(c / WIDTH) + 0.5 - d.y) < 1.45,
    );
    if (!near) continue;
    const { tool } = d.levels;
    const wants =
      door.kind === T.gate
        ? d.horns.size < HORNS && !d.daily && 'horns'
        : door.kind === T.boulder
          ? tool < 2 && 'drill'
          : tool < 1 && 'bar';
    if (wants) {
      if (d.asked <= 0) emit({ kind: 'needs', what: wants });
      d.asked = 5;
      continue;
    }
    now = { what: 'door', id: i, needs: door.kind === T.hatch ? 0.9 : 1.5 };
  }
  const { bell } = d.sea;
  if (!now && !d.rung && !d.daily && len(bell.x + 0.5 - d.x, bell.y + 0.5 - d.y) < 2.6)
    now = { what: 'bell', id: 0, needs: 1.8 };
  if (!now) {
    d.hold = null;
    return;
  }
  if (d.hold?.what !== now.what || d.hold.id !== now.id) d.hold = { ...now, t: 0 };
  d.hold.t += dt;
  if (d.hold.t < now.needs) return;
  d.hold = null;
  if (now.what === 'chest') {
    if (take(d, 'chest', emit)) d.gone.add(now.id);
  } else if (now.what === 'door') {
    d.doors.add(now.id);
    for (const c of d.sea.doors[now.id]!.cells) d.tiles[c] = T.water;
    emit({ kind: 'door', index: now.id });
  } else {
    d.rung = true;
    d.bellTime = dt;
    emit({ kind: 'bell' });
  }
}

function hit(d: Dive, by: AnimalId | 'vent', fromX: number, fromY: number, emit: Emit): boolean {
  if (d.hurt > 0 || d.bellTime > 0) return false;
  d.hurt = 1.7;
  d.hits++;
  d.air = Math.max(0.5, d.air - HURT[zoneAt(d.y)] * SOFTER[d.levels.suit as 0]!);
  const far = Math.max(0.3, len(d.x - fromX, d.y - fromY));
  d.vx = ((d.x - fromX) / far) * 9;
  d.vy = ((d.y - fromY) / far) * 9;
  emit({ kind: 'hurt', by });
  return true;
}

const lit = (d: Dive, a: Animal, far: number) =>
  lightAt(a.y) >= 0.3 || far < lampOf(d.levels) || ANIMAL[a.id].shines === true;

function look(d: Dive, emit: Emit) {
  for (const a of d.animals) {
    if (d.known.has(a.id)) continue;
    const far = len(a.x - d.x, a.y - d.y);
    if (far < 6.5 && lit(d, a, far) && sees(d.tiles, d.x, d.y, a.x, a.y)) find(d, a.id, emit);
  }
}

// Animals

const mood = (a: Animal, next: Mood) => {
  a.mood = next;
  a.t = 0;
};

function drift(d: Dive, a: Animal, kind: Kinded, dt: number, speed: number) {
  const ahead = a.x + a.dir * (kind.w + 0.7);
  if (solid(d.tiles, ahead, a.y) || (Math.abs(a.x - a.hx) > 15 && (a.x - a.hx) * a.dir > 0))
    a.dir = a.dir === 1 ? -1 : 1;
  else a.x += a.dir * speed * dt;
  const y = a.hy + Math.sin(d.time * 0.7 + a.phase) * 0.8;
  const ny = a.y + Math.max(-2 * dt, Math.min(2 * dt, y - a.y));
  if (!solid(d.tiles, a.x, ny + Math.sign(ny - a.y) * kind.h)) a.y = ny;
}

/** Flies on in a straight line until something is in the way. */
function dash(d: Dive, a: Animal, dt: number): boolean {
  const nx = a.x + a.vx * dt;
  const ny = a.y + a.vy * dt;
  if (solid(d.tiles, nx + Math.sign(a.vx) * 0.6, ny) || solid(d.tiles, nx, ny)) return false;
  a.x = nx;
  a.y = Math.max(3, ny);
  return true;
}

const aim = (a: Animal, d: Dive, speed: number) => {
  const far = Math.max(0.1, len(d.x - a.x, d.y - a.y));
  a.vx = ((d.x - a.x) / far) * speed;
  a.vy = ((d.y - a.y) / far) * speed;
  if (Math.abs(a.vx) > 0.3) a.dir = a.vx < 0 ? -1 : 1;
};

function goHome(a: Animal, dt: number, speed: number) {
  const far = len(a.hx - a.x, a.hy - a.y);
  if (far < 0.2) return true;
  const s = Math.min(1, (speed * dt) / far);
  a.x += (a.hx - a.x) * s;
  a.y += (a.hy - a.y) * s;
  return false;
}

/** Reach, warning, speed and length of a hunt. */
export const HUNT: Partial<Record<AnimalId, readonly [number, number, number, number]>> = {
  shark: [10, 0.85, 13, 0.95],
  viper: [8, 0.7, 14, 0.7],
  squid: [12, 1.15, 12, 1.2],
};

const touches = (d: Dive, a: Animal, kind: Kinded, x = a.x) =>
  Math.abs(x - d.x) < kind.w * 0.8 + BODY && Math.abs(a.y - d.y) < kind.h * 0.8 + BODY;

function live(d: Dive, a: Animal, dt: number, emit: Emit) {
  const kind = ANIMAL[a.id];
  a.t += dt;
  if (a.shy > 0) a.shy -= dt;
  const dx = d.x - a.x;
  const dy = d.y - a.y;
  const far = len(dx, dy);
  const awake = a.shy <= 0 && d.hurt <= 0 && d.y > 4 && d.bellTime === 0;
  const manner: Manner = kind.manner;
  const warn = () => {
    mood(a, 'warn');
    emit({ kind: 'warn', by: a.id });
  };

  if (manner === 'roam' || manner === 'shoal') {
    if (manner === 'shoal' && far < 3 && a.mood === 'calm') {
      mood(a, 'strike');
      a.dir = dx > 0 ? -1 : 1;
    }
    if (a.mood === 'strike' && a.t > 1.1) mood(a, 'calm');
    drift(d, a, kind, dt, kind.speed * (a.mood === 'strike' ? 3 : 1));
  } else if (manner === 'jelly') {
    a.y = a.hy + Math.sin((d.time * kind.speed) / 1.6 + a.phase) * a.span;
    if (!PEACEFUL.includes(a.id) && a.shy <= 0 && touches(d, a, kind)) hit(d, a.id, a.x, a.y, emit);
  } else if (manner === 'puffer') {
    const near = far < 4 && a.shy <= 0;
    if (near && a.out === 0) emit({ kind: 'warn', by: a.id });
    a.out = Math.max(0, Math.min(1, a.out + (near ? dt / 0.7 : -dt / 2)));
    if (a.out < 0.2) drift(d, a, kind, dt, kind.speed);
    if (a.out > 0.7 && far < 0.9 + BODY) hit(d, a.id, a.x, a.y, emit);
  } else if (manner === 'eel') {
    if (a.mood === 'calm') {
      const front = dx * a.dir;
      if (awake && front > 0 && front < 5.6 && Math.abs(dy) < 1.7 && a.t > 0.4) warn();
    } else if (a.mood === 'warn') {
      if (a.t > 0.7) mood(a, 'strike');
    } else if (a.mood === 'strike') {
      a.out += kind.speed * dt;
      const open = !solid(d.tiles, a.x + a.dir * (a.out + 0.6), a.y);
      if (a.shy <= 0 && Math.abs(a.x + a.dir * a.out - d.x) < 0.9 && Math.abs(dy) < 0.95)
        hit(d, a.id, a.x, a.y, emit);
      if (a.out > 4.6 || !open) mood(a, 'back');
    } else {
      a.out = Math.max(0, a.out - 3 * dt);
      if (a.out === 0 && a.t > 2.6) mood(a, 'calm');
    }
  } else if (manner === 'octopus') {
    if (a.mood === 'calm') {
      if (awake && far < 3.6 && sees(d.tiles, a.x, a.y, d.x, d.y)) warn();
    } else if (a.mood === 'warn') {
      if (a.t > 0.7) {
        mood(a, 'back');
        a.dir = dx > 0 ? -1 : 1;
        a.vx = a.dir * 8;
        a.vy = -2;
        if (far < 4.4) {
          d.ink = 2.6;
          const lost =
            [...d.cargo].sort((p, q) => TREASURE[p].value - TREASURE[q].value)[0] ?? null;
          if (lost) {
            d.cargo.splice(d.cargo.indexOf(lost), 1);
            d.loose.push({ kind: lost, x: a.x, y: a.y });
          }
          emit({ kind: 'ink', lost });
        }
      }
    } else if (a.mood === 'back') {
      dash(d, a, dt);
      a.vx *= 0.97;
      a.vy *= 0.97;
      if (a.t > 1.2) mood(a, 'rest');
    } else if (a.t > 12 && goHome(a, dt, 2)) mood(a, 'calm');
  } else if (manner === 'hunter') {
    const [range, wait, speed, long] = HUNT[a.id]!;
    if (a.mood === 'calm') {
      drift(d, a, kind, dt, kind.speed);
      if (awake && far < range && dx * a.dir > 0 && a.t > 1 && sees(d.tiles, a.x, a.y, d.x, d.y))
        warn();
    } else if (a.mood === 'warn') {
      if (Math.abs(dx) > 0.5) a.dir = dx < 0 ? -1 : 1;
      // It aims a moment before it starts, so a side step helps.
      if (a.t < wait - 0.2) aim(a, d, speed);
      if (a.t > wait) mood(a, 'strike');
    } else if (a.mood === 'strike') {
      const goes = dash(d, a, dt);
      if (a.shy <= 0 && touches(d, a, kind) && hit(d, a.id, a.x, a.y, emit)) mood(a, 'rest');
      else if (!goes || a.t > long) mood(a, 'rest');
    } else if (a.t > 2.2) {
      if (goHome(a, dt, 3.4) || a.t > 14) mood(a, 'calm');
    }
  } else if (manner === 'lure') {
    if (a.mood === 'calm') {
      if (Math.abs(dx) > 0.4 && far < 8) a.dir = dx < 0 ? -1 : 1;
      if (awake && far < 3 && sees(d.tiles, a.x, a.y, d.x, d.y)) {
        warn();
      }
    } else if (a.mood === 'warn') {
      if (a.t < 0.4) aim(a, d, kind.speed);
      if (a.t > 0.55) mood(a, 'strike');
    } else if (a.mood === 'strike') {
      const goes = dash(d, a, dt);
      if (a.shy <= 0 && touches(d, a, kind)) hit(d, a.id, a.x, a.y, emit);
      if (!goes || a.t > 0.32) mood(a, 'rest');
    } else if (a.t > 1.6 && goHome(a, dt, 1.6)) mood(a, 'calm');
  } else if (manner === 'gulper') {
    if (a.mood === 'calm') {
      drift(d, a, kind, dt, kind.speed);
      if (awake && far < 7 && a.t > 1.5 && sees(d.tiles, a.x, a.y, d.x, d.y)) warn();
    } else if (a.mood === 'warn') {
      a.dir = dx < 0 ? -1 : 1;
      if (a.t > 0.9) mood(a, 'strike');
    } else if (a.mood === 'strike') {
      if (a.shy <= 0 && far < 8 && dx * a.dir > -0.5) {
        const pull = 5.6 * (1 - far / 10);
        swim(d, (-dx / Math.max(0.5, far)) * pull * dt, (-dy / Math.max(0.5, far)) * pull * dt);
        if (touches(d, a, kind) && hit(d, a.id, a.x, a.y, emit)) mood(a, 'rest');
      }
      if (a.t > 1.7) mood(a, 'rest');
    } else if (a.t > 3) mood(a, 'calm');
  }
}

/** Where the sonar points: the closest thing worth a trip. */
export function sonar(d: Dive): { x: number; y: number; story: boolean } | null {
  const range = EFFECT.sonar[d.levels.sonar as 0]!;
  if (range === 0) return null;
  let best: { x: number; y: number; story: boolean } | null = null;
  let score = Infinity;
  const offer = (x: number, y: number, bonus: number, story: boolean) => {
    const far = len(x - d.x, y - d.y);
    if (far > range || far < 2 || far - bonus >= score) return;
    score = far - bonus;
    best = { x, y, story };
  };
  const zone = zoneAt(d.y);
  if (!d.daily && d.levels.sonar > 1) {
    d.sea.horns.forEach((h, i) => !d.horns.has(i) && offer(h.x + 0.5, h.y + 0.5, 30, true));
    d.sea.relics.forEach((r, i) => !d.relics.has(i) && offer(r.x + 0.5, r.y + 0.5, 20, true));
  }
  const room = usedOf(d.cargo) < roomOf(d.levels);
  if (room)
    for (const l of d.loot)
      if (!d.gone.has(l.id) && TREASURE[l.kind].zone >= Math.min(zone, 3))
        offer(l.x, l.y, 0, false);
  return best;
}

/**
 * Seconds of air the way home takes. People turn back when the bar says so, so it holds in nine of
 * ten cases even with currents and animals in the way. `home` holds the steps to the boat.
 */
export function wayHome(d: Dive, home: Uint16Array): number {
  const steps = home[cellOf(Math.floor(d.x), Math.floor(d.y))] ?? 0;
  if (steps === NEVER) return 0;
  const fins = EFFECT.fins[d.levels.fins as 0]!;
  const vest = EFFECT.vest[d.levels.vest as 0]!;
  const up = d.y / (fins * vest);
  const rest = Math.max(0, steps - d.y) / fins;
  const deep = Math.max(0, d.y - deepOf(d.levels));
  return (up + rest * 0.9) * 1.35 + 3 + (deep * 4) / (fins * vest);
}

/** Direction of the way home, a few steps ahead. */
export function homeward(d: Dive, home: Uint16Array): number | null {
  let x = Math.floor(d.x);
  let y = Math.floor(d.y);
  for (let i = 0; i < 9; i++) {
    let best = home[cellOf(x, y)] ?? NEVER;
    let next: [number, number] | null = null;
    for (const [dx, dy] of [
      [0, -1],
      [-1, 0],
      [1, 0],
      [0, 1],
    ] as const) {
      const far = home[cellOf(x + dx, y + dy)] ?? NEVER;
      if (far < best) {
        best = far;
        next = [x + dx, y + dy];
      }
    }
    if (!next) break;
    [x, y] = next;
    if (y < 1) break;
  }
  const [dx, dy] = [x + 0.5 - d.x, y + 0.5 - d.y];
  return Math.abs(dx) + Math.abs(dy) < 0.6 ? null : Math.atan2(dy, dx);
}
