/** Rules of the lighthouse: how light runs over the sea, moves, and a complete solver. */

/** 0 right, 1 down, 2 left, 3 up. */
export type Dir = 0 | 1 | 2 | 3;
export const DX = [1, 0, -1, 0] as const;
export const DY = [0, 1, 0, -1] as const;

/** 0 white, 1 red, 2 green, 3 blue. */
export type Light = 0 | 1 | 2 | 3;

export interface LevelSpec {
  /** Fewest turns, proven by the solver in the tests. */
  par: number;
  /**
   * One letter per field: `.` sea, `#` rock, `> v < ^` lighthouse, `R D L U` lighthouse that can be
   * turned, `N Z` mirror like \ or /, `X Y` half mirror like \ or /, small letters are fixed,
   * `s r g b` ship (any, red, green, blue light), `1 2 3` red, green, blue glass, `w` whale.
   */
  map: readonly string[];
  /** Fields of each raft as [column, row], where it starts comes first. It carries what is there. */
  rafts?: readonly (readonly (readonly [number, number])[])[];
}

export type Tile =
  | { kind: 'rock' | 'whale' }
  | { kind: 'ship'; wants: Light }
  | { kind: 'glass'; color: Light }
  | { kind: 'lamp'; dir: Dir; piece: number }
  /** `lean` 0 is \ and 1 is /. `piece` is -1 when it cannot be turned. */
  | { kind: 'mirror'; lean: 0 | 1; half: boolean; piece: number };

export interface Piece {
  kind: 'mirror' | 'lamp' | 'raft';
  /** Field at the start of the level. */
  at: number;
  /** State at the start: lean, direction, or index in `docks`. */
  start: number;
  states: number;
  docks: readonly number[];
}

export interface Level {
  w: number;
  h: number;
  par: number;
  /** What stands on a field. Fields of rafts are empty here, see `rafts`. */
  tiles: readonly (Tile | null)[];
  pieces: readonly Piece[];
  /** Piece and dock index by field, for all fields a raft can go to. */
  docks: ReadonlyMap<number, { piece: number; dock: number }>;
  cargo: ReadonlyMap<number, Tile>;
  ships: readonly number[];
  whales: readonly number[];
  lamps: readonly number[];
}

/** State of every piece. */
export type Config = readonly number[];

const LAMPS = '>v<^';
const TURN_LAMPS = 'RDLU';

export function parseLevel(spec: LevelSpec): Level {
  const h = spec.map.length;
  const w = spec.map[0]!.length;
  const tiles: (Tile | null)[] = [];
  const pieces: Piece[] = [];
  const add = (kind: Piece['kind'], at: number, start: number, states: number) =>
    pieces.push({ kind, at, start, states, docks: [] }) - 1;

  spec.map.forEach((row, y) => {
    if (row.length !== w) throw new Error(`Row ${y} has ${row.length} fields`);
    [...row].forEach((char, x) => {
      const at = y * w + x;
      const lean = 'NXnx'.includes(char) ? 0 : 1;
      let tile: Tile | null;
      if (char === '.') tile = null;
      else if (char === '#') tile = { kind: 'rock' };
      else if (char === 'w') tile = { kind: 'whale' };
      else if ('srgb'.includes(char)) {
        tile = { kind: 'ship', wants: 'srgb'.indexOf(char) as Light };
      } else if ('123'.includes(char)) tile = { kind: 'glass', color: Number(char) as Light };
      else if (LAMPS.includes(char)) {
        tile = { kind: 'lamp', dir: LAMPS.indexOf(char) as Dir, piece: -1 };
      } else if (TURN_LAMPS.includes(char)) {
        const dir = TURN_LAMPS.indexOf(char) as Dir;
        tile = { kind: 'lamp', dir, piece: add('lamp', at, dir, 4) };
      } else if ('NZXY'.includes(char)) {
        tile = {
          kind: 'mirror',
          lean,
          half: 'XY'.includes(char),
          piece: add('mirror', at, lean, 2),
        };
      } else if ('nzxy'.includes(char)) {
        tile = { kind: 'mirror', lean, half: 'xy'.includes(char), piece: -1 };
      } else throw new Error(`Unknown field ${char}`);
      tiles.push(tile);
    });
  });

  const docks = new Map<number, { piece: number; dock: number }>();
  const cargo = new Map<number, Tile>();
  for (const raft of spec.rafts ?? []) {
    const fields = raft.map(([x, y]) => y * w + x);
    const load = tiles[fields[0]!];
    // A tap on a raft moves it, so its load cannot be turned as well.
    if (!load || !((load.kind === 'mirror' && load.piece < 0) || load.kind === 'glass')) {
      throw new Error('A raft needs a fixed mirror or glass');
    }
    const piece =
      pieces.push({
        kind: 'raft',
        at: fields[0]!,
        start: 0,
        states: fields.length,
        docks: fields,
      }) - 1;
    fields.forEach((field, dock) => {
      if (docks.has(field) || (dock > 0 && tiles[field])) throw new Error('Dock is taken');
      docks.set(field, { piece, dock });
    });
    cargo.set(piece, load);
    tiles[fields[0]!] = null;
  }

  const find = (kind: Tile['kind']) =>
    tiles.flatMap((tile, at) => (tile?.kind === kind ? [at] : []));
  return {
    w,
    h,
    par: spec.par,
    tiles,
    pieces,
    docks,
    cargo,
    ships: find('ship'),
    whales: find('whale'),
    lamps: find('lamp'),
  };
}

export const startConfig = (level: Level): number[] => level.pieces.map((piece) => piece.start);

/** What stands on a field right now. */
export function tileAt(level: Level, config: Config, at: number): Tile | null {
  const dock = level.docks.get(at);
  if (dock) return config[dock.piece] === dock.dock ? level.cargo.get(dock.piece)! : null;
  return level.tiles[at]!;
}

/** Light on one field: where it comes in and where it goes out again (null: it ends here). */
export interface Ray {
  at: number;
  /** Direction it runs in while entering, null at its lighthouse. */
  from: Dir | null;
  to: Dir | null;
  color: Light;
  /** Fields from the lighthouse. */
  far: number;
}

export interface Shine {
  rays: Ray[];
  /** Ships that have the light they need. */
  lit: ReadonlySet<number>;
  /** Whales that were woken up. */
  awake: ReadonlySet<number>;
  solved: boolean;
}

/**
 * Follows the light of all lighthouses. Stops at the first piece whose state is -1 and returns its
 * index, the solver uses that to try only what the light can reach.
 */
function run(level: Level, config: Config, visit: (ray: Ray) => void): number {
  const { w, h } = level;
  const seen = new Set<number>();
  const queue: { at: number; dir: Dir; color: Light; far: number }[] = [];

  for (const at of level.lamps) {
    const lamp = level.tiles[at] as Extract<Tile, { kind: 'lamp' }>;
    const dir = lamp.piece < 0 ? lamp.dir : config[lamp.piece]!;
    if (dir < 0) return lamp.piece;
    visit({ at, from: null, to: dir as Dir, color: 0, far: 0 });
    queue.push({ at, dir: dir as Dir, color: 0, far: 0 });
  }

  for (let i = 0; i < queue.length; i++) {
    const { at: before, dir, color, far } = queue[i]!;
    const x = (before % w) + DX[dir];
    const y = Math.floor(before / w) + DY[dir];
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const at = y * w + x;
    const key = (at * 4 + dir) * 4 + color;
    if (seen.has(key)) continue;
    seen.add(key);

    const dock = level.docks.get(at);
    if (dock && config[dock.piece] === -1) return dock.piece;
    const tile = tileAt(level, config, at);
    const go = (to: Dir | null, next: Light = color) => {
      visit({ at, from: dir, to, color: next, far: far + 1 });
      if (to !== null) queue.push({ at, dir: to, color: next, far: far + 1 });
    };
    if (tile === null || tile.kind === 'ship' || tile.kind === 'whale') go(dir);
    else if (tile.kind === 'glass') {
      go(color === 0 || color === tile.color ? dir : null, color === 0 ? tile.color : color);
    } else if (tile.kind === 'mirror') {
      const lean = tile.piece < 0 ? tile.lean : config[tile.piece]!;
      if (lean < 0) return tile.piece;
      go((lean === 1 ? 3 - dir : dir ^ 1) as Dir);
      if (tile.half) go(dir);
    } else go(null);
  }
  return -1;
}

export function shine(level: Level, config: Config): Shine {
  const rays: Ray[] = [];
  const lit = new Set<number>();
  const awake = new Set<number>();
  run(level, config, (ray) => {
    rays.push(ray);
    const tile = level.tiles[ray.at];
    if (tile?.kind === 'whale') awake.add(ray.at);
    if (tile?.kind === 'ship' && (tile.wants === 0 || tile.wants === ray.color)) lit.add(ray.at);
  });
  return { rays, lit, awake, solved: lit.size === level.ships.length && awake.size === 0 };
}

/** A move is `piece * 8 + state`. Only rafts choose their state, the rest turns one step. */
export type Move = number;
export const MAX_MOVES = 5000;

export function moveFor(level: Level, config: Config, piece: number, dock = 0): Move {
  const { kind, states } = level.pieces[piece]!;
  return piece * 8 + (kind === 'raft' ? dock : (config[piece]! + 1) % states);
}

/** Plays moves from the start. Moves that are not possible are left out, so old saves never break. */
export function replay(level: Level, moves: readonly Move[]): { config: number[]; turns: number } {
  const config = startConfig(level);
  let turns = 0;
  for (const move of moves) {
    const index = Math.floor(move / 8);
    const state = move % 8;
    const piece = level.pieces[index];
    if (!piece || state >= piece.states || config[index] === state) continue;
    if (piece.kind !== 'raft' && state !== (config[index]! + 1) % piece.states) continue;
    config[index] = state;
    turns++;
  }
  return { config, turns };
}

/** Every way the light can solve the level. -1 stands for pieces the light never touches. */
export function solutions(level: Level): { found: number[][]; pictures: number } {
  const found: number[][] = [];
  let pictures = 0;
  const config: number[] = level.pieces.map(() => -1);
  const search = () => {
    const lit = new Set<number>();
    let awake = false;
    const open = run(level, config, (ray) => {
      const tile = level.tiles[ray.at];
      if (tile?.kind === 'whale') awake = true;
      if (tile?.kind === 'ship' && (tile.wants === 0 || tile.wants === ray.color)) lit.add(ray.at);
    });
    if (awake) {
      if (open < 0) pictures++;
      return;
    }
    if (open < 0) {
      pictures++;
      if (lit.size === level.ships.length) found.push([...config]);
      return;
    }
    for (let state = 0; state < level.pieces[open]!.states; state++) {
      config[open] = state;
      search();
    }
    config[open] = -1;
  };
  search();
  return { found, pictures };
}

const turnsFor = (piece: Piece, now: number, wanted: number) => {
  if (wanted < 0 || wanted === now) return 0;
  return piece.kind === 'raft' ? 1 : (wanted - now + piece.states) % piece.states;
};

/** Fewest turns from here and the solution that needs them, or null if there is none. */
export function nearest(
  level: Level,
  config: Config,
  found: readonly (readonly number[])[],
): { turns: number; target: readonly number[] } | null {
  let best: { turns: number; target: readonly number[] } | null = null;
  for (const target of found) {
    const turns = level.pieces.reduce(
      (sum, piece, i) => sum + turnsFor(piece, config[i]!, target[i]!),
      0,
    );
    if (!best || turns < best.turns) best = { turns, target };
  }
  return best;
}

/** The next useful move, preferably at a piece that already has light on it. */
export function hint(
  level: Level,
  config: Config,
  found: readonly (readonly number[])[],
): Move | null {
  const target = nearest(level, config, found)?.target;
  if (!target) return null;
  const wrong = target.flatMap((state, piece) =>
    state >= 0 && state !== config[piece] ? [piece] : [],
  );
  const far = new Map<number, number>();
  for (const ray of shine(level, config).rays) {
    if (!far.has(ray.at)) far.set(ray.at, ray.far);
  }
  const reach = (piece: number) => {
    const { docks, at } = level.pieces[piece]!;
    return Math.min(...[at, ...docks].map((field) => far.get(field) ?? 999));
  };
  const [piece] = wrong.sort((a, b) => reach(a) - reach(b));
  return piece === undefined ? null : moveFor(level, config, piece, target[piece]);
}

/** Seconds without a newly lit ship until the hint button is offered. */
export const NUDGE_AFTER = 40;

/** Three stars for the fewest turns, two for a few more. A hint costs the third star. */
export function starsFor(par: number, turns: number, hinted: boolean): 1 | 2 | 3 {
  if (turns <= par && !hinted) return 3;
  return turns <= par + Math.max(2, Math.ceil(par / 2)) ? 2 : 1;
}
