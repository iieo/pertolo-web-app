import { createRandom, randomInt, seedOf, shuffled } from '../../kit/random';

/** The order is part of saved games. */
export const KINDS = [
  'tree',
  'flowers',
  'hive',
  'house',
  'pond',
  'field',
  'mill',
  'lantern',
] as const;
export type Kind = (typeof KINDS)[number];
export type Ground = 'grass' | 'rock' | 'spring';

export interface Cell {
  q: number;
  r: number;
  ground: Ground;
  /** The season in which this piece of land rises from the sea. */
  season: number;
}

export interface Plan {
  kinds: readonly Kind[];
  seasons: number;
  /** Tiles to place in every season. */
  perSeason: number;
  /** Cells at the beginning and new ones in every later season. */
  start: number;
  grow: number;
  rocks: number;
  springs: number;
  /** Long islands instead of round ones, 0 to 1. */
  stretch: number;
}

/** Six neighbours, opposite sides are three apart. */
export const SIDES = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
] as const;

export interface Island {
  cells: readonly Cell[];
  /** Positions in `cells` for every side, -1 is the sea. */
  around: readonly (readonly number[])[];
}

/** Grows land piece by piece, always next to what is there. */
export function makeIsland(seed: number, plan: Plan): Island {
  const random = createRandom(seedOf('island', seed));
  const key = (q: number, r: number) => `${q},${r}`;
  const taken = new Map<string, Cell>();
  const add = (q: number, r: number, season: number) => {
    const cell: Cell = { q, r, ground: 'grass', season };
    taken.set(key(q, r), cell);
  };
  add(0, 0, 0);
  const total = plan.start + plan.grow * (plan.seasons - 1);
  while (taken.size < total) {
    const season = Math.max(0, Math.ceil((taken.size - plan.start + 1) / plan.grow));
    let best: [number, number] | null = null;
    let most = -Infinity;
    const seen = new Set<string>();
    for (const cell of taken.values()) {
      for (const [dq, dr] of SIDES) {
        const [q, r] = [cell.q + dq, cell.r + dr];
        if (taken.has(key(q, r)) || seen.has(key(q, r))) continue;
        seen.add(key(q, r));
        const near = SIDES.filter(([a, b]) => taken.has(key(q + a, r + b))).length;
        const x = q + r / 2;
        // Taller than wide, like a phone. Wide screens turn the island.
        const far = Math.hypot(x * (1.15 + plan.stretch * 0.5), r * 0.8 * (1 - plan.stretch * 0.4));
        const value = near * 0.55 - far + random() * 1.5;
        if (value > most && Math.abs(r) <= 4 && Math.abs(x) <= 2.5) [most, best] = [value, [q, r]];
      }
    }
    if (!best) break;
    add(best[0], best[1], season);
  }
  const cells = [...taken.values()];
  // Rocks and springs come spread over the seasons and never touch each other.
  const special = [
    ...Array<Ground>(plan.rocks).fill('rock'),
    ...Array<Ground>(plan.springs).fill('spring'),
  ];
  const touches = (a: Cell, b: Cell) =>
    SIDES.some(([dq, dr]) => a.q + dq === b.q && a.r + dr === b.r);
  shuffled(random, special).forEach((ground, i) => {
    const options = shuffled(
      random,
      cells.filter(
        (cell) =>
          cell.season === i % plan.seasons &&
          cell.ground === 'grass' &&
          !cells.some((other) => other.ground !== 'grass' && touches(cell, other)),
      ),
    );
    if (options[0]) options[0].ground = ground;
  });
  const index = new Map(cells.map((cell, i) => [key(cell.q, cell.r), i]));
  const around = cells.map((cell) =>
    SIDES.map(([dq, dr]) => index.get(key(cell.q + dq, cell.r + dr)) ?? -1),
  );
  return { cells, around };
}

/** What stands where, by position in `cells`. */
export type Board = readonly (Kind | null)[];

/** Points of one tile, from its six neighbours alone. */
export function pointsAt(island: Island, board: Board, at: number): number {
  const kind = board[at];
  if (!kind) return 0;
  const sides = island.around[at]!.map((i) => (i < 0 ? null : (board[i] ?? null)));
  const count = (wanted: Kind) => sides.filter((other) => other === wanted).length;
  switch (kind) {
    case 'tree':
      return count('tree');
    case 'flowers':
      return new Set(sides.filter((other) => other && other !== 'flowers')).size;
    case 'hive':
      return 2 * count('flowers') - 2 * count('hive');
    case 'house':
      return (
        3 * (['tree', 'flowers', 'pond'] as const).filter((k) => count(k) > 0).length -
        2 * count('house')
      );
    case 'pond':
      return (
        count('pond') +
        2 * island.around[at]!.filter((i) => i >= 0 && island.cells[i]!.ground !== 'grass').length
      );
    case 'field': {
      const row = [0, 1, 2].some((i) => sides[i] === 'field' && sides[i + 3] === 'field');
      return count('field') + (row ? 3 : 0);
    }
    case 'mill':
      return 2 * count('field') - count('tree');
    case 'lantern': {
      const full = sides.filter(Boolean).length;
      return full + (full === 6 ? 4 : 0);
    }
  }
}

export const totalOf = (island: Island, board: Board): number =>
  board.reduce((sum, _, i) => sum + pointsAt(island, board, i), 0);

/** Every tile whose points change, and by how much. The new tile comes first. */
export function changes(
  island: Island,
  board: Board,
  at: number,
  kind: Kind,
): { at: number; by: number }[] {
  const next = board.slice();
  next[at] = kind;
  const near = island.around[at]!.filter((i) => i >= 0 && board[i]);
  return [
    { at, by: pointsAt(island, next, at) },
    ...near
      .map((i) => ({ at: i, by: pointsAt(island, next, i) - pointsAt(island, board, i) }))
      .filter(({ by }) => by !== 0),
  ];
}

export type Wish =
  /** So many of a kind in one connected group. */
  | { type: 'group'; kind: Kind; n: number }
  /** So many tiles of a kind with at least one `beside` next to them. */
  | { type: 'beside'; kind: Kind; beside: Kind; n: number }
  /** One tile of the kind with something on all six sides, rocks count too. */
  | { type: 'closed'; kind: Kind }
  /** One tile of the kind worth so many points. */
  | { type: 'worth'; kind: Kind; n: number };

export const WISH_POINTS = 6;

export function groupSize(island: Island, board: Board, kind: Kind): number {
  const seen = new Set<number>();
  let best = 0;
  board.forEach((k, start) => {
    if (k !== kind || seen.has(start)) return;
    const queue = [start];
    seen.add(start);
    for (const i of queue) {
      for (const j of island.around[i]!) {
        if (j >= 0 && board[j] === kind && !seen.has(j)) {
          seen.add(j);
          queue.push(j);
        }
      }
    }
    best = Math.max(best, queue.length);
  });
  return best;
}

/** How far a wish is, never more than it needs. */
export function progressOf(
  island: Island,
  board: Board,
  wish: Wish,
): { have: number; need: number } {
  const all = board.flatMap((kind, i) => (kind === wish.kind ? [i] : []));
  if (wish.type === 'group') {
    return { have: Math.min(wish.n, groupSize(island, board, wish.kind)), need: wish.n };
  }
  if (wish.type === 'beside') {
    const good = all.filter((i) =>
      island.around[i]!.some((j) => j >= 0 && board[j] === wish.beside),
    );
    return { have: Math.min(wish.n, good.length), need: wish.n };
  }
  if (wish.type === 'closed') {
    const sides = all.map(
      (i) =>
        island.around[i]!.filter((j) => j >= 0 && (board[j] || island.cells[j]!.ground !== 'grass'))
          .length,
    );
    return { have: Math.max(0, ...sides), need: 6 };
  }
  const best = Math.max(0, ...all.map((i) => pointsAt(island, board, i)));
  return { have: Math.min(wish.n, best), need: wish.n };
}

const fulfilled = (island: Island, board: Board, wish: Wish) => {
  const { have, need } = progressOf(island, board, wish);
  return have >= need;
};

/** All wishes that make sense with these kinds in this season. */
function wishPool(kinds: readonly Kind[], season: number): Wish[] {
  const has = (...wanted: Kind[]) => wanted.every((kind) => kinds.includes(kind));
  const more = Math.min(2, season);
  const pool: Wish[] = [];
  for (const kind of ['tree', 'field', 'pond'] as const) {
    if (has(kind)) pool.push({ type: 'group', kind, n: 3 + more });
  }
  const pairs: [Kind, Kind][] = [
    ['house', 'tree'],
    ['house', 'pond'],
    ['house', 'flowers'],
    ['hive', 'flowers'],
    ['mill', 'field'],
    ['lantern', 'house'],
    ['tree', 'pond'],
    ['flowers', 'field'],
  ];
  for (const [kind, beside] of pairs) {
    if (has(kind, beside)) pool.push({ type: 'beside', kind, beside, n: 2 + (more > 1 ? 1 : 0) });
  }
  if (season > 0) kinds.forEach((kind) => pool.push({ type: 'closed', kind }));
  if (has('flowers'))
    pool.push({ type: 'worth', kind: 'flowers', n: Math.min(kinds.length - 1, 2 + more) });
  if (has('hive', 'flowers'))
    pool.push({ type: 'worth', kind: 'hive', n: 4 + 2 * (more > 1 ? 1 : 0) });
  if (has('house')) pool.push({ type: 'worth', kind: 'house', n: has('pond') && more > 0 ? 9 : 6 });
  if (has('mill', 'field')) pool.push({ type: 'worth', kind: 'mill', n: 4 + more });
  return pool;
}

export interface Game {
  plan: Plan;
  seed: number;
  island: Island;
  board: Board;
  /** Tiles placed. */
  step: number;
  season: number;
  hand: readonly Kind[];
  /** Tiles taken from the endless bag. */
  drawn: number;
  /** The hand can be changed once in every season. */
  swapped: boolean;
  wishes: readonly { wish: Wish; done: boolean }[];
  /** Fulfilled wishes of the whole game. */
  granted: number;
  over: boolean;
}

export const HAND = 3;
export const stepsOf = (plan: Plan): number => plan.seasons * plan.perSeason;

/** The bag never runs dry: in every round each kind comes twice, in a new order. */
function draw(seed: number, kinds: readonly Kind[], n: number): Kind {
  const size = kinds.length * 2;
  const round = shuffled(createRandom(seedOf('bag', seed, Math.floor(n / size))), [
    ...kinds,
    ...kinds,
  ]);
  return round[n % size]!;
}

function newWishes(game: Omit<Game, 'wishes'>): Game['wishes'] {
  const random = createRandom(seedOf('wish', game.seed, game.season));
  const open = shuffled(random, wishPool(game.plan.kinds, game.season)).filter(
    (wish) => !fulfilled(game.island, game.board, wish),
  );
  const first = open[0];
  const second =
    open.find((wish) => wish.type !== first?.type || wish.kind !== first.kind) ?? open[1];
  // Late on a small island most wishes are fulfilled already, then the biggest group shall grow
  const grow = (kind: Kind): Wish => ({
    type: 'group',
    kind,
    n: groupSize(game.island, game.board, kind) + 2,
  });
  const growable = (['flowers', 'tree', 'field', 'pond'] as const).filter((kind) =>
    game.plan.kinds.includes(kind),
  );
  const one = first ?? grow(growable[0]!);
  const other = growable.find((kind) => kind !== 'flowers' && kind !== one.kind) ?? growable[0]!;
  return [one, second ?? grow(other)].map((wish) => ({ wish, done: false }));
}

export function startGame(seed: number, plan: Plan): Game {
  const island = makeIsland(seed, plan);
  const game = {
    plan,
    seed,
    island,
    board: island.cells.map(() => null),
    step: 0,
    season: 0,
    hand: Array.from({ length: HAND }, (_, i) => draw(seed, plan.kinds, i)),
    drawn: HAND,
    swapped: false,
    granted: 0,
    over: false,
  };
  return { ...game, wishes: newWishes(game) };
}

export type Move = { type: 'place'; slot: number; at: number } | { type: 'swap' };

export const isFree = (game: Game, at: number): boolean => {
  const cell = game.island.cells[at];
  return !!cell && cell.season <= game.season && cell.ground === 'grass' && !game.board[at];
};

/** null when the move is not allowed. */
export function play(game: Game, move: Move): Game | null {
  if (game.over) return null;
  const { plan, seed } = game;
  if (move.type === 'swap') {
    if (game.swapped) return null;
    const hand = Array.from({ length: HAND }, (_, i) => draw(seed, plan.kinds, game.drawn + i));
    return { ...game, hand, drawn: game.drawn + HAND, swapped: true };
  }
  const kind = game.hand[move.slot];
  if (!kind || !isFree(game, move.at)) return null;
  const board = game.board.slice();
  board[move.at] = kind;
  const hand = game.hand.slice();
  hand[move.slot] = draw(seed, plan.kinds, game.drawn);
  const wishes = game.wishes.map((entry) =>
    entry.done || !fulfilled(game.island, board, entry.wish) ? entry : { ...entry, done: true },
  );
  const fresh = wishes.filter((entry, i) => entry.done && !game.wishes[i]!.done).length;
  const step = game.step + 1;
  const next: Game = {
    ...game,
    board,
    hand,
    drawn: game.drawn + 1,
    step,
    wishes,
    granted: game.granted + fresh,
    over: step === stepsOf(plan),
  };
  if (next.over || step % plan.perSeason !== 0) return next;
  const grown = { ...next, season: next.season + 1, swapped: false };
  return { ...grown, wishes: newWishes(grown) };
}

export const scoreOf = (game: Game): number =>
  totalOf(game.island, game.board) + game.granted * WISH_POINTS;

/** Runs are saved as moves only. Moves that do not fit are skipped. */
export const replay = (seed: number, plan: Plan, moves: readonly Move[]): Game =>
  moves.reduce((game, move) => play(game, move) ?? game, startGame(seed, plan));

export type Bot = (game: Game, random: () => number) => Move;

const options = (game: Game) =>
  game.hand.flatMap((_, slot) =>
    game.island.cells.flatMap((_, at) =>
      isFree(game, at) ? [{ type: 'place' as const, slot, at }] : [],
    ),
  );

export const randomBot: Bot = (game, random) => {
  const all = options(game);
  return all[randomInt(random, all.length)]!;
};

function best<T>(items: readonly T[], value: (item: T) => number): T {
  let top = items[0] as T;
  let most = -Infinity;
  for (const item of items) {
    const v = value(item);
    if (v > most) [top, most] = [item, v];
  }
  return top;
}

/** Takes the most points right now. */
export const greedyBot: Bot = (game, random) => {
  const now = scoreOf(game);
  return best(options(game), (move) => scoreOf(play(game, move)!) - now + random() * 0.1);
};

/** Also thinks of the next tile and of the wishes, like somebody who plans. */
export const plannerBot: Bot = (game, random) => {
  const rate = (g: Game) =>
    scoreOf(g) +
    g.wishes.reduce((sum, { wish, done }) => {
      if (done) return sum;
      const { have, need } = progressOf(g.island, g.board, wish);
      return sum + (have / need) ** 2 * WISH_POINTS * 0.6;
    }, 0);
  const firsts = options(game)
    .map((move) => ({ move, next: play(game, move)! }))
    .map((entry) => ({ ...entry, value: rate(entry.next) + random() * 0.05 }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 9);
  return best(firsts, ({ next, value }) => {
    if (next.over) return scoreOf(next);
    const second = Math.max(...options(next).map((move) => rate(play(next, move)!)));
    return second + value * 0.15;
  }).move;
};

export function playOut(seed: number, plan: Plan, bot: Bot, mood = 0): Game {
  const random = createRandom(seedOf('bot', seed, mood));
  let game = startGame(seed, plan);
  while (!game.over) game = play(game, bot(game, random)) ?? { ...game, over: true };
  return game;
}
