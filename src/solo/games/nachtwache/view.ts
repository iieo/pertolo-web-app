import { paintBush, paintTree, paintTuft } from '@/components/pixel/art/nature';
import { paintPerson } from '@/components/pixel/art/people';
import { hash, type Pixels, type RGB } from '@/components/pixel/art/pixels';
import { paintFire } from '@/components/pixel/art/things';

import * as art from './art';
import { type BuildingKind, COLS, type HelperId, ROWS, TORCH, type WolfKind } from './data';
import { colOf, fireCell, isSolid, buildingAt, rowOf, storeCell } from './field';
import { isLit } from './night';
import type { Gate, Run } from './types';

/**
 * What stands where. The 3D scene and the flat plan both show exactly this list, so nothing that
 * matters can be seen in only one of them.
 */
export interface Thing {
  /** Name for `spriteOf`. */
  art: string;
  /** Fields, with the ground below the feet. */
  x: number;
  y: number;
  /** Height above the ground in fields. */
  lift: number;
  flip: boolean;
  fps: number;
  phase: number;
  scale: number;
  turn: number;
  /** Outline: red before a bite, honey for what was hit. */
  mark: 'none' | 'danger' | 'hit' | 'held';
  bright: number;
  /** Half width of the shadow in fields, 0 for none. */
  shade: number;
}

const thing = (name: string, x: number, y: number, more: Partial<Thing> = {}): Thing => ({
  art: name,
  x,
  y,
  lift: 0,
  flip: false,
  fps: 0,
  phase: 0,
  scale: 1,
  turn: 0,
  mark: 'none',
  bright: 1,
  shade: 0.25,
  ...more,
});

export interface Sprite {
  paint: () => Pixels;
  frames: number;
}

const frames4 = (paint: () => Pixels): Sprite => ({ paint, frames: 4 });
const one = (paint: () => Pixels): Sprite => ({ paint, frames: 1 });

/** `wolf:grey:run`, `build:tower:2:on`, `fence:1:10`, `rock:3` and so on. */
export function spriteOf(name: string): Sprite {
  const [kind, a = '', b = '', c = ''] = name.split(':');
  switch (kind) {
    case 'wolf':
      return frames4(() => art.paintWolf(a as WolfKind | 'dog', b as art.WolfPose));
    case 'build':
      return one(() => art.paintBuilding(a as BuildingKind, Number(b), c === 'on'));
    case 'fence':
      return one(() => art.paintFence(Number(a), Number(b)));
    case 'helper':
      return {
        paint: () => paintPerson(art.HELPER_LOOKS[a as HelperId], 'front', 'stand'),
        frames: 2,
      };
    case 'rock':
      return one(() => art.paintRock(Number(a)));
    case 'apple':
      return one(() => art.paintAppleTree(Number(a)));
    case 'oak':
      return one(() => paintTree('oak', 11 + Number(a) * 6));
    case 'pine':
      return one(() => paintTree('pine', 11 + Number(a) * 6));
    case 'bush':
      return one(() => paintBush(Number(a) + 3));
    case 'tuft':
      return one(() => paintTuft(Number(a) + 1));
    case 'fire':
      return { paint: () => paintFire(Number(a)), frames: 6 };
    case 'house':
      return one(() => art.paintCottage(Number(a), Number(b)));
    case 'mound':
      return one(art.paintMound);
    case 'eyes':
      return one(art.paintEyes);
    case 'torch':
      return one(() => art.paintIcon('torch'));
    case 'stone':
      return one(art.paintPebble);
    default:
      return one(art.paintStores);
  }
}

/** Point on the edge of the forest in front of a gate. */
export function gatePoint(gate: Gate, out = 1): { x: number; y: number } {
  if (gate.side === 'n') return { x: gate.at, y: -out };
  if (gate.side === 's') return { x: gate.at, y: ROWS - 1 + out };
  return { x: gate.side === 'w' ? -out : COLS - 1 + out, y: gate.at };
}

/** What never moves: stones, trees, stores. */
export function ground(run: Run): Thing[] {
  const list: Thing[] = [];
  [...run.tiles].forEach((tile, at) => {
    const x = colOf(at);
    const y = rowOf(at);
    if (tile === 'r') list.push(thing(`rock:${at % 3}`, x, y + 0.3, { shade: 0.42 }));
    if (tile === 't') list.push(thing(`apple:${at % 2}`, x, y + 0.32, { shade: 0.36 }));
    if (tile === 'm')
      list.push(
        thing(`tuft:${at % 3}`, x + hash(at, 1) * 0.5 - 0.25, y + 0.3, { shade: 0 }),
        thing(`tuft:${(at + 1) % 3}`, x + hash(at, 2) * 0.6 - 0.3, y - 0.1, { shade: 0 }),
      );
  });
  const store = storeCell(run.tiles);
  list.push(thing('stores', colOf(store), rowOf(store) + 0.3, { shade: 0.42 }));
  return list;
}

/** Everything else. `flip`: rows and columns are swapped in the picture. */
export function moving(run: Run, flip: boolean): Thing[] {
  const list: Thing[] = [];
  const { night } = run;
  // Left and right of the picture are up and down of the board when it is swapped.
  const [up, right, down, left] = flip
    ? ([-1, COLS, 1, -COLS] as const)
    : ([-COLS, 1, COLS, -1] as const);
  const beside = (at: number, by: number) => {
    if (at + by < 0 || Math.abs(colOf(at + by) - colOf(at)) > 1) return false;
    const b = buildingAt(run, at + by);
    return b?.kind === 'fence' || (isSolid(b) && b?.kind === 'tower');
  };
  for (const b of run.buildings) {
    const x = colOf(b.at);
    const y = rowOf(b.at);
    if (b.kind === 'fence') {
      const sides = (beside(b.at, right) ? 2 : 0) + (beside(b.at, left) ? 8 : 0);
      const across = beside(b.at, up) || beside(b.at, down);
      // A row that runs away from the camera shows single posts, one behind the other.
      if (across && sides === 0) {
        for (const d of [-0.3, 0.05, 0.4])
          list.push(front(thing(`fence:${b.level}:0`, x, y, { scale: 0.62 }), d, flip));
      } else list.push(front(thing(`fence:${b.level}:${sides}`, x, y, { shade: 0.4 }), 0.18, flip));
      continue;
    }
    const lit =
      b.kind === 'lantern'
        ? !night || b.glow > 0 || night.freeLight > 0 || (b.on && run.oil > 0)
        : b.kind !== 'trap' || !night || b.uses > 0;
    const flat = b.kind === 'trap' || b.kind === 'thorns';
    list.push(
      front(
        thing(`build:${b.kind}:${b.level}:${lit ? 'on' : 'off'}`, x, y, {
          shade: flat ? 0 : b.kind === 'tower' ? 0.4 : 0.22,
        }),
        flat ? 0.12 : 0.3,
        flip,
      ),
    );
  }
  for (const h of run.helpers) {
    if (h.hp <= 0) continue;
    const at = front(thing(`helper:${h.who}`, colOf(h.at), rowOf(h.at)), 0.3, flip);
    // One little hop with every throw.
    const hop = night && h.wait > 0 ? Math.max(0, 0.2 - Math.abs(h.wait - 0.6)) * 0.4 : 0;
    list.push({ ...at, fps: 1.6, phase: h.at, lift: hop, shade: 0.24 });
  }
  if (!night) {
    const fire = fireCell(run.tiles);
    list.push(thing('wolf:dog:run', colOf(fire) - 0.7, rowOf(fire) + 0.2, { shade: 0.2 }));
    return list;
  }
  for (const w of night.wolves) {
    if (w.state === 'gone') continue;
    if (w.under) {
      list.push(thing('mound', w.x, w.y, { shade: 0, phase: 0 }));
      continue;
    }
    const howls = w.kind === 'howler' && w.state === 'wind' && w.goal < 0;
    const pose = howls ? 'howl' : w.state === 'wind' ? 'wind' : 'run';
    const walks = w.state === 'run' || w.state === 'flee' || w.state === 'leap';
    const speed = w.state === 'flee' ? 14 : w.kind === 'runner' ? 12 : 7;
    const jump =
      w.state === 'leap' ? 0.45 : w.hurt < 0.18 ? 0.08 * Math.sin((w.hurt / 0.18) * Math.PI) : 0;
    list.push(
      thing(`wolf:${w.kind}:${pose}`, w.x, w.y + (flip ? 0 : 0.18), {
        fps: w.held > 0 ? 0 : walks ? speed : howls ? 4 : 0,
        phase: w.id * 0.7,
        lift: jump,
        flip: w.left,
        mark: w.hurt < 0.16 ? 'hit' : w.state === 'wind' ? 'danger' : w.held > 0 ? 'held' : 'none',
        bright: isLit(run, w.x, w.y) ? 1.25 : 2.3,
        shade: w.kind === 'giant' ? 0.5 : 0.3,
      }),
    );
  }
  for (const d of night.dogs)
    list.push(
      thing('wolf:dog:run', d.x, d.y, {
        fps: d.state === 'home' || d.state === 'rest' ? 0 : 12,
        flip: d.tx < d.x,
        bright: d.state === 'rest' ? 0.7 : 1.2,
        lift: d.state === 'hold' ? 0.05 * Math.abs(Math.sin(d.wait * 9)) : 0,
        shade: 0.2,
      }),
    );
  for (const s of night.shots)
    list.push(thing('stone', s.x, s.y, { lift: 0.3, shade: 0, bright: 1.6 }));
  for (const t of night.torches) {
    if (t.flight > 0) {
      const part = 1 - t.flight / TORCH.flight;
      const fire = fireCell(run.tiles);
      list.push(
        thing(
          'torch',
          colOf(fire) + (t.x - colOf(fire)) * part,
          rowOf(fire) + (t.y - rowOf(fire)) * part,
          { lift: 0.3 + Math.sin(part * Math.PI) * 1.4, turn: part * 9, shade: 0 },
        ),
      );
    } else if (t.left > 0)
      list.push(
        thing('fire:0.6', t.x, t.y, { fps: 9, shade: 0, scale: Math.min(1, 0.4 + t.left / 3) }),
      );
  }
  return list;
}

/** Things stand at the front edge of their field, whichever way the board lies. */
function front(t: Thing, by: number, flip: boolean): Thing {
  return flip ? { ...t, x: t.x + by } : { ...t, y: t.y + by };
}

export interface Forest {
  art: string;
  x: number;
  y: number;
  flip: boolean;
  scale: number;
}

/** Trees around the board in fields of the picture, `w` by `h` fields. */
export function forest(w: number, h: number, seed: number): Forest[] {
  const list: Forest[] = [];
  for (let ring = 0; ring < 5; ring++) {
    const away = 1.95 + ring * 0.85;
    const around = 2 * (w + h + away * 4);
    const count = Math.round(around / (0.72 + ring * 0.12));
    for (let i = 0; i < count; i++) {
      let p = (i / count) * around + hash(i, ring, seed) * 0.4;
      const wide = w - 1 + away * 2;
      const tall = h - 1 + away * 2;
      let x: number;
      let y: number;
      if (p < wide) [x, y] = [p - away, -away];
      else if ((p -= wide) < tall) [x, y] = [w - 1 + away, p - away];
      else if ((p -= tall) < wide) [x, y] = [w - 1 + away - p, h - 1 + away];
      else [x, y] = [-away, h - 1 + away - (p - wide)];
      x += (hash(i, ring + 9, seed) - 0.5) * 0.5;
      y += (hash(i, ring + 5, seed) - 0.5) * 0.4;
      const kind = hash(i, ring + 2, seed);
      // Tall trees in front would hide the lower edge of the village.
      const south = y > h - 0.2;
      const name =
        south && ring < 4
          ? kind < 0.6
            ? `bush:${i % 3}`
            : `tuft:${i % 3}`
          : ring === 0 && kind < 0.35
            ? `bush:${i % 3}`
            : kind < 0.72
              ? `pine:${i % 2}`
              : `oak:${i % 2}`;
      list.push({
        art: name,
        x,
        y,
        flip: i % 3 === 0,
        scale: 0.9 + hash(i, ring + 7, seed) * 0.35,
      });
    }
  }
  return list;
}

// From fields to the screen

export interface Point {
  x: number;
  y: number;
}
type M = readonly [number, number, number, number, number, number, number, number];

/** Maps fields of the board to CSS pixels and back, for a board seen at an angle. */
export class Plane {
  private readonly to: M;
  private readonly back: M;

  /** Corners of the board clockwise from the field in the upper left of the picture. */
  constructor(
    readonly corners: readonly [Point, Point, Point, Point],
    readonly flip: boolean,
  ) {
    const w = (flip ? ROWS : COLS) - 0.5;
    const h = (flip ? COLS : ROWS) - 0.5;
    const plan = [
      { x: -0.5, y: -0.5 },
      { x: w, y: -0.5 },
      { x: w, y: h },
      { x: -0.5, y: h },
    ];
    this.to = solve(plan, corners);
    this.back = solve(corners, plan);
  }

  screen(x: number, y: number): Point {
    return this.flip ? apply(this.to, y, x) : apply(this.to, x, y);
  }

  board(px: number, py: number): Point {
    const p = apply(this.back, px, py);
    return this.flip ? { x: p.y, y: p.x } : p;
  }

  /** CSS pixels of one field at this place, across the picture. */
  size(x: number, y: number): number {
    const a = this.screen(x, y);
    const b = this.flip ? this.screen(x, y + 1) : this.screen(x + 1, y);
    return Math.hypot(b.x - a.x, b.y - a.y);
  }
}

function apply(m: M, x: number, y: number): Point {
  const d = m[6] * x + m[7] * y + 1;
  return { x: (m[0] * x + m[1] * y + m[2]) / d, y: (m[3] * x + m[4] * y + m[5]) / d };
}

/** Projective map that takes four points to four others. */
function solve(from: readonly Point[], to: readonly Point[]): M {
  const rows: number[][] = [];
  from.forEach((p, i) => {
    const q = to[i]!;
    rows.push([p.x, p.y, 1, 0, 0, 0, -p.x * q.x, -p.y * q.x, q.x]);
    rows.push([0, 0, 0, p.x, p.y, 1, -p.x * q.y, -p.y * q.y, q.y]);
  });
  for (let c = 0; c < 8; c++) {
    let best = c;
    for (let r = c + 1; r < 8; r++)
      if (Math.abs(rows[r]![c]!) > Math.abs(rows[best]![c]!)) best = r;
    [rows[c], rows[best]] = [rows[best]!, rows[c]!];
    const row = rows[c]!;
    const by = row[c]! || 1e-9;
    for (let k = c; k < 9; k++) row[k]! /= by;
    rows.forEach((other, r) => {
      if (r === c) return;
      const f = other[c]!;
      if (f) for (let k = c; k < 9; k++) other[k]! -= f * row[k]!;
    });
  }
  return rows.map((r) => r[8]!) as unknown as M;
}

export const LIGHT: RGB = [255, 196, 92];
