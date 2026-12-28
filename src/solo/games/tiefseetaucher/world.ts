import { hash, noise } from '@/components/pixel/art/pixels';

import { createRandom } from '../../kit/random';
import { BOAT_X, DEPTH, RELICS, WIDTH, ZONE_TOP, type Zone, zoneAt } from './data';

/** Tiles of the sea. Everything above 0 stops the diver. */
export const T = {
  water: 0,
  rock: 1,
  wood: 2,
  brick: 3,
  hatch: 4,
  boulder: 5,
  gate: 6,
} as const;

export interface Point {
  x: number;
  y: number;
}
export interface Spot extends Point {
  zone: Zone;
  /** In a cave or a wreck: more valuable. */
  rich: boolean;
}
export interface Stream {
  x: number;
  y: number;
  w: number;
  h: number;
  fx: number;
  fy: number;
}
/** A lid of planks, stones or the great gate. All its tiles open together. */
export interface Door {
  kind: 4 | 5 | 6;
  cells: number[];
  x: number;
  y: number;
}
export interface Den extends Point {
  /** Where the head points. */
  dir: -1 | 1;
}
export interface Sea {
  seed: number;
  tiles: Uint8Array;
  spots: Spot[];
  /** Places for chests, always on the ground. */
  chests: Point[];
  clams: Point[];
  relics: Point[];
  horns: Point[];
  bell: Point;
  pockets: Point[];
  streams: Stream[];
  vents: Point[];
  dens: Den[];
  doors: Door[];
  caves: Point[];
  /** Steps to the boat for every open tile, 65535 for closed ones. Doors count as open. */
  home: Uint16Array;
}

export const cellOf = (x: number, y: number) => y * WIDTH + x;
export const NEVER = 65535;

const BIG_WRECK = [
  '            W              ',
  '   W        W         W    ',
  'WWWWWWWWWHHWWWWWW..WWWWWW  ',
  'W.......W...W........W..WW ',
  'W..s....W...W........H...W ',
  'W.......H...W..s.....H.c.W ',
  'WWW..WWWW...WWWWWW..WWWWWWW',
  'W....W......W....W.......W ',
  'W....W......H....W......W  ',
  ' W.r.W..s...H..h.W..c..W   ',
  '  WWWWWWWWWWWWWWWWWWWWW    ',
];
const OLD_WRECK = [
  '        W            ',
  '  W     W      W     ',
  ' WW..WWWWWWWWW.WWWWW ',
  'WW......W......W...W ',
  'W...s...W......H.c.WW',
  'W.......W..s...H...W ',
  'WWWWW...H......WWWWW ',
  ' W..W...H.....W      ',
  ' W.c....W..r.W       ',
  '  WWWWWWWWWWW        ',
];
const SMALL_BOAT = ['W         W ', 'WW..s....WW ', ' WW.....WW  ', '  WWWWWWW   '];
const HOUSES = [
  ['  BBB  ', ' BBBBB ', 'BB...BB', 'B.....B', 'B..s...', 'BBBBBBB'],
  ['BB BB BB', 'BBBBBBBB', 'B......B', '...s...B', 'BBBBBBBB'],
  [' BBBB ', 'B....B', 'B.....', 'BBB..B', 'B....B', 'B.s..B', 'BBBBBB'],
];
const TOWER = [
  '         B         ',
  '        BBB        ',
  '       BBBBB       ',
  '      BB...BB      ',
  '      B.....B      ',
  '   BBBB.....BBBB   ',
  '   B...........B   ',
  '   B...........B   ',
  '   G.....b.....G   ',
  '   G...........G   ',
  '   G...........G   ',
  ' BBBBBBBBBBBBBBBBB ',
];

const HALF = [27, 19, 24, 11, 25] as const;

/** The whole sea from one number. The same seed gives the same sea on every device. */
export function buildSea(seed: number): Sea {
  const random = createRandom(seed);
  const salt = Math.floor(random() * 100000);
  const tiles = new Uint8Array(WIDTH * DEPTH).fill(T.rock);
  const at = (x: number, y: number) =>
    x < 0 || x >= WIDTH || y >= DEPTH ? T.rock : y < 0 ? T.water : tiles[cellOf(x, y)]!;
  const put = (x: number, y: number, t: number) => {
    if (x > 0 && x < WIDTH - 1 && y >= 0 && y < DEPTH - 3) tiles[cellOf(x, y)] = t;
  };
  const sea: Sea = {
    seed,
    tiles,
    spots: [],
    chests: [],
    clams: [],
    relics: [],
    horns: [],
    bell: { x: 0, y: 0 },
    pockets: [],
    streams: [],
    vents: [],
    dens: [],
    doors: [],
    caves: [],
    home: new Uint16Array(0),
  };

  const middle = (y: number) =>
    BOAT_X + (noise(y / 34, 1, salt) - 0.5) * 34 * Math.min(1, y / 26) * (y > 385 ? 0.3 : 1);
  const half = (y: number) => {
    const z = zoneAt(y);
    const top = ZONE_TOP[z];
    const near = Math.min(1, (y - top) / 14);
    const before = z === 0 ? 40 : HALF[(z - 1) as Zone];
    return before + (HALF[z] - before) * near;
  };

  for (let y = 0; y < ZONE_TOP[5]; y++) {
    const cx = middle(y);
    const hw = half(y);
    const lane = cx + (noise(y / 11, 8, salt) - 0.5) * hw;
    for (let x = 1; x < WIDTH - 1; x++) {
      const edge = hw + (noise(x / 5, y / 5, salt + 2) - 0.5) * 7;
      if (Math.abs(x - cx) > edge) continue;
      // Rocks in the open water, with a lane that always stays free.
      const rock =
        noise(x / 7, y / 4.2, salt + 3) * 0.75 + noise(x / 2.6, y / 2.2, salt + 4) * 0.25;
      const calm = y < 9 || Math.abs(x - lane) < 3.2;
      if (!calm && rock > 0.63) continue;
      put(x, y, T.water);
    }
  }

  // Caves branch off to both sides and end in a chamber.
  const chambers: (Point & { zone: Zone; dir: -1 | 1 })[] = [];
  for (let z = 0 as Zone; z < 5; z++) {
    const zone = z as Zone;
    const top = ZONE_TOP[zone] + (zone === 0 ? 20 : 9);
    const room = (ZONE_TOP[(zone + 1) as 1] - 8 - top) / 6;
    for (let i = 0; i < 6; i++) {
      const dir = (i + zone) % 2 === 0 ? -1 : 1;
      let y = top + room * (i + 0.2 + random() * 0.6);
      let x = middle(y) + dir * (half(y) - 8);
      const long = 14 + random() * 9;
      let slope = (random() - 0.5) * 0.6;
      for (let s = 0; s < long && x > 9 && x < WIDTH - 9; s++) {
        dig(put, x, y, 1.7, 1.6);
        x += dir;
        y += slope;
        slope = Math.max(-0.8, Math.min(0.8, slope + (random() - 0.5) * 0.5));
        y = Math.max(ZONE_TOP[zone] + 6, Math.min(ZONE_TOP[(zone + 1) as 1] - 5, y));
      }
      x = Math.max(7, Math.min(WIDTH - 8, x + dir * 2));
      dig(put, x, y, 4.6 + random() * 1.6, 2.7 + random());
      chambers.push({ x: Math.round(x), y: Math.round(y), zone, dir });
    }
  }
  sea.caves = chambers.map(({ x, y }) => ({ x, y }));

  // Built things
  const doors = new Map<number, 4 | 5 | 6>();
  const marks: { mark: string; x: number; y: number }[] = [];
  const stamp = (rows: readonly string[], cx: number, bottom: number, flip: boolean) => {
    const w = rows[0]!.length;
    const x0 = Math.round(Math.max(3, Math.min(WIDTH - w - 3, cx - w / 2)));
    const y0 = bottom - rows.length;
    for (let y = y0 - 4; y < bottom; y++)
      for (let x = x0 - 3; x < x0 + w + 3; x++) {
        const far = Math.hypot((x - x0 - w / 2) / (w / 2 + 3), (y - bottom) / (rows.length + 5));
        if (far < 1) put(x, y, T.water);
      }
    rows.forEach((row, j) =>
      [...row].forEach((sign, i) => {
        const x = x0 + (flip ? w - 1 - i : i);
        const y = y0 + j;
        if (sign === ' ') return;
        const tile =
          sign === 'W'
            ? T.wood
            : sign === 'B'
              ? T.brick
              : sign === 'H'
                ? T.hatch
                : sign === 'G'
                  ? T.gate
                  : T.water;
        put(x, y, tile);
        if (tile === T.hatch || tile === T.gate) doors.set(cellOf(x, y), tile);
        if (tile === T.water && sign !== '.') marks.push({ mark: sign, x, y });
      }),
    );
    for (let x = x0 - 2; x < x0 + w + 2; x++)
      for (let y = bottom; y < bottom + 2 + ((x * 7) % 3); y++) put(x, y, T.rock);
  };
  const side = random() < 0.5;
  stamp(SMALL_BOAT, middle(118) + (side ? -8 : 8), 118, side);
  stamp(OLD_WRECK, middle(176) + (side ? 9 : -9), 176, side);
  stamp(BIG_WRECK, middle(212) + (side ? -6 : 6), 212, !side);
  stamp(HOUSES[0]!, middle(344) - 13, 344, false);
  stamp(HOUSES[1]!, middle(360) + 13, 360, true);
  stamp(HOUSES[2]!, middle(377) - 14, 377, false);
  stamp(TOWER, middle(407), 407, false);

  // Rocks and wrecks can close a way. What people have to reach gets a tunnel then.
  for (const [points, throughDoors] of [
    [chambers, false],
    [marks, true],
  ] as const) {
    let far = distances(tiles, BOAT_X, 0, throughDoors);
    for (const p of points) {
      if (far[cellOf(p.x, p.y)] !== NEVER) continue;
      connect(tiles, p, throughDoors);
      far = distances(tiles, BOAT_X, 0, throughDoors);
    }
  }

  // Stones in front of two caves of the fourth zone. The horn lies behind the second.
  const cleft = chambers.filter((c) => c.zone === 3);
  const closed = new Set<Point>();
  for (const c of [cleft[1]!, cleft[4]!]) {
    const x = c.x - c.dir * 6;
    const cells: number[] = [];
    for (let dy = -7; dy <= 7; dy++)
      for (const dx of [0, 1]) {
        const cell = cellOf(x + dx, c.y + dy);
        if (tiles[cell] === T.water) cells.push(cell);
      }
    for (const cell of cells) tiles[cell] = T.boulder;
    // They may close this one cave, never the way down.
    const free = distances(tiles, BOAT_X, 0, false);
    if (chambers.some((o) => o !== c && !closed.has(o) && free[cellOf(o.x, o.y)] === NEVER))
      for (const cell of cells) tiles[cell] = T.water;
    else {
      closed.add(c);
      for (const cell of cells) doors.set(cell, T.boulder);
    }
  }

  // Whatever nobody could reach becomes rock, doors count as open.
  sea.home = distances(tiles, BOAT_X, 0, true);
  for (let i = 0; i < tiles.length; i++)
    if (sea.home[i] === NEVER && tiles[i] === T.water) tiles[i] = T.rock;

  sea.doors = group(doors);

  // Places
  const floor = (x: number, y: number) =>
    at(x, y) === T.water && at(x, y + 1) !== T.water && at(x, y - 1) === T.water;
  const drop = (p: Point): Point => {
    let { y } = p;
    while (at(p.x, y + 1) === T.water) y++;
    return { x: p.x, y };
  };
  const nearChamber = (x: number, y: number) =>
    chambers.some((c) => Math.abs(c.x - x) < 7 && Math.abs(c.y - y) < 5);
  for (let y = 10; y < ZONE_TOP[5]; y++)
    for (let x = 2; x < WIDTH - 2; x++) {
      if (!floor(x, y) || hash(x, y, salt + 9) > 0.55) continue;
      sea.spots.push({ x, y, zone: zoneAt(y), rich: nearChamber(x, y) });
    }
  for (const m of marks) {
    const p = drop(m);
    if (m.mark === 's') sea.spots.push({ ...p, zone: zoneAt(p.y), rich: true });
    if (m.mark === 'c') sea.chests.push(p);
  }
  const mark = (sign: string) => marks.filter((m) => m.mark === sign);

  const chamber = (zone: Zone, i: number) => drop(chambers.filter((c) => c.zone === zone)[i]!);
  const free = (p: Point, dx: number): Point => {
    for (const d of [dx, -dx, 2 * dx, 0])
      if (at(p.x + d, p.y) === T.water) return drop({ x: p.x + d, y: p.y });
    return p;
  };
  sea.relics = RELICS.map((r, i) => {
    if (r.zone === 2) return drop(mark('r')[i % 2]!);
    return free(chamber(r.zone, i % 2 === 0 ? 1 : 3), 2);
  });
  sea.horns = [chamber(0, 5), chamber(1, 4), drop(mark('h')[0]!), chamber(3, 4)];
  sea.bell = mark('b')[0]!;
  // The two chambers in between hold air under their ceiling.
  for (const zone of [1, 2, 3, 4] as const)
    for (const i of [0, 2, 5]) {
      const c = chambers.filter((o) => o.zone === zone)[i]!;
      if (at(c.x, c.y) !== T.water) continue;
      let { y } = c;
      while (at(c.x, y - 1) === T.water && c.y - y < 6) y--;
      sea.pockets.push({ x: c.x, y });
    }
  for (const [zone, i] of [
    [1, 1],
    [2, 1],
    [2, 4],
    [3, 1],
    [3, 3],
    [4, 0],
    [4, 4],
  ] as const)
    sea.chests.push(free(chamber(zone, i), -2));

  const pickFar = (all: readonly Point[], count: number, apart: number): Point[] => {
    const chosen: Point[] = [];
    for (let i = 0; i < 900 && chosen.length < count && all.length > 0; i++) {
      const p = all[Math.floor(random() * all.length)]!;
      if (chosen.every((c) => Math.hypot(c.x - p.x, c.y - p.y) > apart)) chosen.push(p);
    }
    return chosen;
  };
  const clear = (x: number, y: number, up: number) => {
    for (let i = 0; i < up; i++) if (at(x, y - i) !== T.water) return false;
    return true;
  };
  const taken = (p: Point) =>
    [...sea.relics, ...sea.horns, ...sea.chests].some(
      (o) => Math.abs(o.x - p.x) < 3 && Math.abs(o.y - p.y) < 3,
    );
  const bottom = sea.spots.filter((s) => !taken(s));
  sea.spots = bottom;
  sea.clams = pickFar(
    bottom.filter((s) => s.zone === 0 && s.y > 18),
    7,
    6,
  );
  sea.clams.push(
    ...pickFar(
      bottom.filter((s) => s.zone === 1),
      4,
      8,
    ),
  );
  sea.vents = [
    ...pickFar(
      bottom.filter((s) => s.zone === 3 && !s.rich && clear(s.x, s.y, 9)),
      3,
      14,
    ),
    ...pickFar(
      bottom.filter(
        (s) => s.zone === 4 && !s.rich && clear(s.x, s.y, 9) && Math.abs(s.x - sea.bell.x) > 12,
      ),
      11,
      7,
    ),
  ];
  const holes: Den[] = [];
  for (let y = ZONE_TOP[1] + 8; y < ZONE_TOP[3] - 4; y++)
    for (let x = 4; x < WIDTH - 5; x++) {
      if (at(x, y) !== T.water) continue;
      for (const dir of [-1, 1] as const) {
        if (at(x - dir, y) !== T.rock || at(x - 2 * dir, y) !== T.rock) continue;
        let long = 0;
        while (long < 6 && at(x + dir * long, y) === T.water) long++;
        if (long >= 5) holes.push({ x, y, dir });
      }
    }
  const den = (zone: Zone, count: number) =>
    pickFar(
      holes.filter((h) => zoneAt(h.y) === zone && !taken(h)),
      count,
      9,
    ) as Den[];
  sea.dens = [...den(1, 14), ...den(2, 10)];

  const stream = (y: number, h: number, fx: number, fy = 0) => {
    const cx = middle(y);
    const hw = half(y) + 3;
    sea.streams.push({ x: Math.round(cx - hw), y, w: Math.round(hw * 2), h, fx, fy });
  };
  const s = random() < 0.5 ? 1 : -1;
  stream(76, 6, 3.6 * s);
  stream(93, 6, -4 * s);
  stream(110, 5, 4.2 * s);
  stream(127, 6, -4.4 * s, 1);
  stream(152, 6, 4.4 * s);
  stream(190, 5, -4.8 * s);
  stream(246, 12, 0, -3.2);
  stream(284, 12, 0, 3);
  return sea;
}

function dig(
  put: (x: number, y: number, t: number) => void,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) put(x, y, T.water);
}

/** Digs the shortest way through rock from the open water to a place. Buildings stay whole. */
function connect(tiles: Uint8Array, to: Point, throughDoors: boolean) {
  const goal = cellOf(to.x, to.y);
  const cost = (c: number) =>
    tiles[c] === T.water || (throughDoors && tiles[c]! >= T.hatch)
      ? 0
      : tiles[c] === T.rock
        ? 1
        : NEVER;
  const from = new Int32Array(tiles.length).fill(-1);
  const seen = new Uint8Array(tiles.length);
  const start = cellOf(BOAT_X, 0);
  from[start] = start;
  // First everything that costs nothing, then one tile of rock further.
  let now = [start];
  while (now.length > 0 && !seen[goal]) {
    const later: number[] = [];
    for (let i = 0; i < now.length; i++) {
      const c = now[i]!;
      if (seen[c]) continue;
      seen[c] = 1;
      const x = c % WIDTH;
      for (const n of [c - 1, c + 1, c - WIDTH, c + WIDTH]) {
        const nx = n % WIDTH;
        if (n < 0 || n >= tiles.length - 4 * WIDTH || Math.abs(nx - x) > 1) continue;
        if (nx < 2 || nx > WIDTH - 3 || seen[n]) continue;
        const k = cost(n);
        if (k === NEVER) continue;
        if (k === 0) {
          from[n] = c;
          now.push(n);
        } else if (from[n] === -1) {
          from[n] = c;
          later.push(n);
        }
      }
    }
    now = later;
  }
  if (!seen[goal]) return;
  for (let c = goal; c !== start; c = from[c]!) {
    if (tiles[c] !== T.rock) continue;
    for (const n of [c, c - 1, c + 1, c - WIDTH, c + WIDTH])
      if (tiles[n] === T.rock) tiles[n] = T.water;
  }
}

function group(cells: Map<number, 4 | 5 | 6>): Door[] {
  const doors: Door[] = [];
  const left = new Set(cells.keys());
  for (const first of cells.keys()) {
    if (!left.delete(first)) continue;
    const kind = cells.get(first)!;
    const all = [first];
    for (let i = 0; i < all.length; i++)
      for (const d of [1, -1, WIDTH, -WIDTH])
        if (cells.get(all[i]! + d) === kind && left.delete(all[i]! + d)) all.push(all[i]! + d);
    doors.push({
      kind,
      cells: all,
      x: all.reduce((sum, c) => sum + (c % WIDTH) + 0.5, 0) / all.length,
      y: all.reduce((sum, c) => sum + Math.floor(c / WIDTH) + 0.5, 0) / all.length,
    });
  }
  return doors;
}

/** Steps from one tile to all others. */
export function distances(
  tiles: Uint8Array,
  x: number,
  y: number,
  doorsOpen: boolean,
): Uint16Array {
  const far = new Uint16Array(tiles.length).fill(NEVER);
  const open = (c: number) => tiles[c] === T.water || (doorsOpen && tiles[c]! >= T.hatch);
  const queue = new Int32Array(tiles.length);
  let end = 0;
  const start = cellOf(x, y);
  if (!open(start)) return far;
  far[start] = 0;
  queue[end++] = start;
  for (let i = 0; i < end; i++) {
    const c = queue[i]!;
    const d = far[c]! + 1;
    const cx = c % WIDTH;
    for (const n of [cx > 0 ? c - 1 : -1, cx < WIDTH - 1 ? c + 1 : -1, c - WIDTH, c + WIDTH]) {
      if (n < 0 || n >= tiles.length || far[n] !== NEVER || !open(n)) continue;
      far[n] = d;
      queue[end++] = n;
    }
  }
  return far;
}
