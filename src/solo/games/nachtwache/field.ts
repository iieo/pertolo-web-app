import type { SavableRandom } from '../../kit/random';
import { pick, randomInt, shuffled } from '../../kit/random';
import {
  type BuildingKind,
  BUILDINGS,
  CELLS,
  COLS,
  LANTERN,
  type PlaceId,
  ROWS,
  type Side,
  TORCH,
  TRAP,
  type WolfKind,
  WOLVES,
} from './data';
import type { Building, Run } from './types';

/**
 * Wolves walk on nodes: the fields and one ring of meadow around them. Fields count from 0 to 62,
 * nodes from 0 to 98. The middle of field (x, y) lies at x, y.
 */
export const NW = COLS + 2;
export const NH = ROWS + 2;
export const NODES = NW * NH;

export const colOf = (cell: number) => cell % COLS;
export const rowOf = (cell: number) => Math.floor(cell / COLS);
export const cellAt = (x: number, y: number) =>
  x >= 0 && y >= 0 && x < COLS && y < ROWS ? y * COLS + x : -1;
export const nodeAt = (x: number, y: number) =>
  Math.min(NH - 1, Math.max(0, Math.round(y) + 1)) * NW +
  Math.min(NW - 1, Math.max(0, Math.round(x) + 1));
export const nodeOfCell = (cell: number) => (rowOf(cell) + 1) * NW + colOf(cell) + 1;
export const nodeX = (node: number) => (node % NW) - 1;
export const nodeY = (node: number) => Math.floor(node / NW) - 1;
export const cellOfNode = (node: number) => cellAt(nodeX(node), nodeY(node));

export const distance = (ax: number, ay: number, bx: number, by: number) =>
  Math.hypot(ax - bx, ay - by);
export const cellDistance = (a: number, b: number) =>
  distance(colOf(a), rowOf(a), colOf(b), rowOf(b));

const NEAR4 = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

export function neighbours(cell: number): number[] {
  return NEAR4.map(([dx, dy]) => cellAt(colOf(cell) + dx, rowOf(cell) + dy)).filter((c) => c >= 0);
}

// Map

const PATTERNS: readonly (readonly (readonly [number, number])[])[] = [
  [
    [2, 3],
    [4, 3],
    [2, 5],
    [4, 5],
  ],
  [
    [3, 2],
    [5, 4],
    [3, 6],
    [1, 4],
  ],
  [
    [2, 2],
    [4, 3],
    [2, 5],
    [4, 6],
  ],
  [
    [1, 3],
    [4, 2],
    [2, 6],
    [5, 5],
  ],
  [
    [2, 3],
    [4, 2],
    [5, 5],
    [2, 6],
  ],
];

const FIRE = 4 * COLS + 3;

const OBSTACLES: Record<PlaceId, readonly { tile: string; count: number }[]> = {
  clearing: [{ tile: 'r', count: 3 }],
  pond: [
    { tile: 'w', count: 7 },
    { tile: 'r', count: 1 },
  ],
  quarry: [{ tile: 'r', count: 7 }],
  moor: [
    { tile: 'm', count: 5 },
    { tile: 'w', count: 5 },
  ],
  hamlet: [{ tile: 'r', count: 7 }],
  orchard: [{ tile: 't', count: 7 }],
};

function grow(tiles: string[], random: SavableRandom, tile: string, count: number, solid: boolean) {
  const houses = tiles.flatMap((t, i) => (t === 'H' ? [i] : []));
  // Water and mist lie together, stones and trees stand alone.
  const joined = tile === 'w' || tile === 'm';
  let left = count;
  let last = -1;
  for (let tries = 0; left > 0 && tries < 400; tries++) {
    const cell =
      joined && last >= 0 && random() < 0.8
        ? pick(random, neighbours(last))
        : randomInt(random, CELLS);
    if (tiles[cell] !== '.') continue;
    if (solid && houses.some((h) => cellDistance(h, cell) < 1.1)) continue;
    if (solid && cellDistance(FIRE, cell) < 1.5) continue;
    tiles[cell] = tile;
    if (solid && !connected(tiles)) {
      tiles[cell] = '.';
      continue;
    }
    last = cell;
    left--;
  }
}

/** Every free field can be reached from the edge without squeezing through corners. */
export function connected(tiles: readonly string[]): boolean {
  const open = (c: number) => tiles[c] === '.' || tiles[c] === 'm';
  const seen = new Set<number>();
  const queue: number[] = [];
  for (let c = 0; c < CELLS; c++) {
    const edge = colOf(c) === 0 || rowOf(c) === 0 || colOf(c) === COLS - 1 || rowOf(c) === ROWS - 1;
    if (edge && open(c)) {
      seen.add(c);
      queue.push(c);
    }
  }
  while (queue.length > 0) {
    for (const n of neighbours(queue.pop()!)) {
      if (seen.has(n) || !open(n)) continue;
      seen.add(n);
      queue.push(n);
    }
  }
  return tiles.every((_, c) => !open(c) || seen.has(c));
}

export function drawMap(place: PlaceId, random: SavableRandom, first: boolean): string {
  const tiles: string[] = Array.from({ length: CELLS }, () => '.');
  tiles[FIRE] = 'F';
  const pattern = first ? PATTERNS[0]! : pick(random, PATTERNS);
  const flipX = !first && random() < 0.5;
  const flipY = !first && random() < 0.5;
  for (const [x, y] of pattern)
    tiles[cellAt(flipX ? COLS - 1 - x : x, flipY ? ROWS - 1 - y : y)] = 'H';
  if (place === 'hamlet') {
    const spots = tiles.flatMap((t, c) =>
      t === '.' &&
      cellDistance(c, FIRE) > 1.5 &&
      cellDistance(c, FIRE) < 2.7 &&
      tiles.every((h, i) => h !== 'H' || cellDistance(c, i) > 1.5)
        ? [c]
        : [],
    );
    if (spots.length > 0) tiles[pick(random, spots)] = 'H';
  }
  const store = shuffled(random, neighbours(FIRE)).find((c) => tiles[c] === '.');
  if (store !== undefined) tiles[store] = 'S';
  for (const { tile, count } of OBSTACLES[place]) grow(tiles, random, tile, count, tile !== 'm');
  return tiles.join('');
}

export const fireCell = (tiles: string) => tiles.indexOf('F');
export const storeCell = (tiles: string) => tiles.indexOf('S');

export function gateNode(side: Side, at: number): number {
  if (side === 'n') return nodeAt(at, -1);
  if (side === 's') return nodeAt(at, ROWS);
  return side === 'w' ? nodeAt(-1, at) : nodeAt(COLS, at);
}

// Buildings

export const buildingAt = (run: Pick<Run, 'buildings'>, cell: number) =>
  run.buildings.find((b) => b.at === cell);
export const helperAt = (run: Pick<Run, 'helpers'>, cell: number) =>
  run.helpers.find((h) => h.at === cell && h.hp > 0);
export const houseAt = (run: Pick<Run, 'houses'>, cell: number) =>
  run.houses.find((h) => h.at === cell);
export const isFree = (run: Run, cell: number) =>
  (run.tiles[cell] === '.' || run.tiles[cell] === 'm') &&
  !buildingAt(run, cell) &&
  !run.helpers.some((h) => h.at === cell);

export function newBuilding(kind: BuildingKind, at: number): Building {
  return {
    at,
    kind,
    level: 1,
    hp: BUILDINGS[kind].hp[0]!,
    paid: 0,
    fresh: 0,
    on: true,
    uses: kind === 'trap' ? TRAP.uses[0]! : 0,
    wait: 0,
    glow: 0,
    shots: 0,
  };
}

// Light

export interface Light {
  /** Courage a wolf loses per second on this node, 0 in the dark. Lit nodes are above 0. */
  burn: Float32Array;
  key: string;
}

export function lanternRadius(run: Pick<Run, 'finds'>, level: number): number {
  return LANTERN.radius[level - 1]! + (run.finds.includes('mirrorplate') ? 0.8 : 0);
}

const EPS = 0.01;

/** Everything that shines right now. By day it shows the coming night with every lantern lit. */
export function lightOf(run: Run): Light {
  const { night, finds } = run;
  const burn = new Float32Array(NODES);
  const more = finds.includes('moonglass') ? 2.5 : 1;
  const shine = (x: number, y: number, radius: number, power: number) => {
    const reach = Math.ceil(radius);
    for (let j = -reach; j <= reach; j++) {
      for (let i = -reach; i <= reach; i++) {
        const nx = Math.round(x) + i;
        const ny = Math.round(y) + j;
        if (nx < -1 || ny < -1 || nx > COLS || ny > ROWS) continue;
        const d = distance(x, y, nx, ny);
        if (d > radius) continue;
        // Mist swallows light that comes from further away than the next field.
        const cell = cellAt(nx, ny);
        if (cell >= 0 && run.tiles[cell] === 'm' && d > 1.05) continue;
        const node = nodeAt(nx, ny);
        burn[node] = Math.max(burn[node]!, power * more, EPS);
      }
    }
  };
  if (night && finds.includes('fullmoon') && night.t < 20) burn.fill(EPS);
  const fire = fireCell(run.tiles);
  if (!run.omen.noFire) shine(colOf(fire), rowOf(fire), finds.includes('bigfire') ? 2.6 : 1.5, 0.3);
  const lamps: Building[] = [];
  for (const b of run.buildings) {
    const x = colOf(b.at);
    const y = rowOf(b.at);
    if (b.kind === 'lantern') {
      const lit = !night || b.glow > 0 || night.freeLight > 0 || (b.on && run.oil > 0);
      if (!lit) continue;
      lamps.push(b);
      shine(x, y, lanternRadius(run, b.level), LANTERN.burn[b.level - 1]!);
    } else if (b.kind === 'brazier') {
      lamps.push(b);
      shine(x, y, b.level > 1 ? 2.3 : 1.5, b.level > 2 ? 1.3 : 0.4);
    } else if (b.kind === 'tower' && finds.includes('beacon')) shine(x, y, 1, 0.3);
  }
  for (const b of run.buildings) {
    if (b.kind !== 'mirror') continue;
    const near = b.level > 1 ? 2.3 : 1.5;
    if (lamps.some((l) => cellDistance(l.at, b.at) <= near))
      shine(colOf(b.at), rowOf(b.at), b.level > 2 ? 2.3 : 1.5, 0.4);
  }
  if (finds.includes('hearth'))
    for (const h of run.houses) if (h.hp >= h.max) shine(colOf(h.at), rowOf(h.at), 1.5, 0.3);
  if (night) {
    for (const t of night.torches)
      if (t.flight <= 0 && t.left > 0)
        shine(t.x, t.y, finds.includes('widefire') ? 2.3 : TORCH.light, 0.8);
    for (const n of night.worms) burn[n] = Math.max(burn[n]!, 0.3 * more);
    if (finds.includes('collar'))
      for (const d of night.dogs)
        if (d.state !== 'home' && d.state !== 'rest') shine(d.x, d.y, 1.5, 0.3);
  }
  let key = '';
  for (let n = 0; n < NODES; n++) key += burn[n]! > 0 ? '1' : '0';
  return { burn, key };
}

// Ways

export type Way = WolfKind | 'dug' | 'home';
export interface Ways {
  /** Next node on the way, -1 without one. */
  next: Int16Array;
  far: Float32Array;
}

const DIRS = [
  [0, -1, 1],
  [1, 0, 1],
  [0, 1, 1],
  [-1, 0, 1],
  [1, -1, 1.42],
  [1, 1, 1.42],
  [-1, 1, 1.42],
  [-1, -1, 1.42],
] as const;

export const isSolid = (b: Building | undefined) => b !== undefined && !BUILDINGS[b.kind].open;

/** Shortest ways from everywhere to the targets of one kind, with everything he likes and hates. */
export function waysFor(run: Run, light: Light, way: Way): Ways {
  const spec = WOLVES[way === 'dug' || way === 'home' ? 'grey' : way];
  const enter = new Float32Array(NODES);
  const solid = new Uint8Array(NODES);
  const far = new Float32Array(NODES).fill(1e9);
  const next = new Int16Array(NODES).fill(-1);
  const free = way === 'digger' || way === 'home';
  for (let n = 0; n < NODES; n++) {
    let cost = 1;
    const cell = cellOfNode(n);
    if (cell >= 0) {
      const tile = run.tiles[cell]!;
      if (tile !== '.' && tile !== 'm') {
        cost = 1e6;
        solid[n] = 1;
      } else if (!free) {
        const b = buildingAt(run, cell);
        const h = helperAt(run, cell);
        if (isSolid(b) || h) {
          solid[n] = 1;
          const hp = h ? h.hp : b!.hp;
          const chew = (hp / spec.bite) * (spec.wind + 0.5) * spec.speed * 0.7;
          if (way === 'jumper' && b?.kind === 'fence') cost = 2;
          else cost = way === 'runner' && b?.kind === 'fence' ? 30 : 1 + chew;
        }
      }
    }
    if (light.burn[n]! > 0 && way !== 'home') cost += Math.max(-0.6, spec.shy);
    enter[n] = Math.max(0.2, cost);
  }
  const add = (cell: number, bias = 0) => {
    far[nodeOfCell(cell)] = bias;
  };
  if (way === 'home') {
    for (let n = 0; n < NODES; n++) {
      const x = nodeX(n);
      const y = nodeY(n);
      if (x < 0 || y < 0 || x === COLS || y === ROWS) far[n] = 0;
    }
  } else if (way === 'thief') add(storeCell(run.tiles));
  else {
    if (way === 'shadow')
      for (const b of run.buildings) if (b.kind === 'lantern' && b.on && run.oil > 0) add(b.at);
    if (!far.some((d) => d === 0)) {
      for (const h of run.houses) if (h.hp > 0) add(h.at);
      if (way !== 'digger') for (const b of run.buildings) if (b.kind === 'decoy') add(b.at, 1.5);
    }
  }
  const done = new Uint8Array(NODES);
  for (;;) {
    let best = -1;
    for (let n = 0; n < NODES; n++)
      if (!done[n] && far[n]! < 1e8 && (best < 0 || far[n]! < far[best]!)) best = n;
    if (best < 0) break;
    done[best] = 1;
    // Nobody walks through a house to get to the next one, he stops at the first.
    const through = enter[best]!;
    const x = nodeX(best);
    const y = nodeY(best);
    const target = far[best]! <= 1.5 && next[best] === -1;
    if (through >= 1e6 && !target) continue;
    for (const [dx, dy, long] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < -1 || ny < -1 || nx > COLS || ny > ROWS) continue;
      const n = nodeAt(nx, ny);
      if (done[n]) continue;
      if (long > 1 && (target || solid[best] || solid[nodeAt(nx, y)] || solid[nodeAt(x, ny)]))
        continue;
      const cost = far[best]! + (target ? 1 : through) * long;
      if (cost < far[n]!) {
        far[n] = cost;
        next[n] = best;
      }
    }
  }
  return { next, far };
}
