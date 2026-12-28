import { createRandom, seedOf, shuffled } from '../../kit/random';
import { ATTEMPTS, SUDOKU_DAYS } from './sudoku-attempts';

/**
 * Sudoku on 81 fields. The puzzles are made with the same steps a person uses, so a puzzle that these
 * steps finish has exactly one solution and never needs guessing.
 */
export type Level = 0 | 1 | 2;

/** From easy to hard. `line` and `naked` need more looking than `box`. */
export type Technique = 'box' | 'line' | 'naked' | 'locked' | 'pair' | 'triple' | 'wing';
const RANK: Record<Technique, number> = {
  box: 1,
  line: 1,
  naked: 1,
  locked: 2,
  pair: 3,
  triple: 4,
  wing: 4,
};

export interface Placement {
  kind: 'box' | 'line' | 'naked';
  cell: number;
  digit: number;
}

const ROWS = Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, i) => r * 9 + i));
const COLS = Array.from({ length: 9 }, (_, c) => Array.from({ length: 9 }, (_, i) => i * 9 + c));
const BOXES = Array.from({ length: 9 }, (_, b) =>
  Array.from(
    { length: 9 },
    (_, i) => Math.floor(b / 3) * 27 + (b % 3) * 3 + Math.floor(i / 3) * 9 + (i % 3),
  ),
);
export const UNITS: readonly (readonly number[])[] = [...BOXES, ...ROWS, ...COLS];
export const PEERS: readonly (readonly number[])[] = Array.from({ length: 81 }, (_, cell) =>
  [...new Set(UNITS.filter((unit) => unit.includes(cell)).flat())].filter(
    (other) => other !== cell,
  ),
);

const ALL = 0b111111111;
const bitCount = (mask: number) => {
  let n = 0;
  for (let m = mask; m; m &= m - 1) n++;
  return n;
};
const digitOf = (bit: number) => 32 - Math.clz32(bit);

export type Digits = readonly number[];
export const parseDigits = (text: string): number[] => [...text].map(Number);

/** Candidates of every empty field, 0 for filled ones. */
export function candidatesOf(grid: Digits): number[] {
  return grid.map((digit, cell) => {
    if (digit) return 0;
    let mask = ALL;
    for (const peer of PEERS[cell]!) if (grid[peer]) mask &= ~(1 << (grid[peer]! - 1));
    return mask;
  });
}

function findSingle(grid: Digits, cands: readonly number[]): Placement | null {
  for (let u = 0; u < UNITS.length; u++) {
    const unit = UNITS[u]!;
    let once = 0;
    let twice = 0;
    for (const cell of unit) {
      twice |= once & cands[cell]!;
      once |= cands[cell]!;
    }
    const only = once & ~twice;
    if (!only) continue;
    const bit = only & -only;
    const cell = unit.find((c) => cands[c]! & bit)!;
    return { kind: u < 9 ? 'box' : 'line', cell, digit: digitOf(bit) };
  }
  for (let cell = 0; cell < 81; cell++) {
    if (!grid[cell] && bitCount(cands[cell]!) === 1) {
      return { kind: 'naked', cell, digit: digitOf(cands[cell]!) };
    }
  }
  return null;
}

/**
 * How to explain a placement: `naked` only while all other digits can be seen around the field.
 * After earlier ideas have ruled digits out it is just the `last` one.
 */
export function reasonOf(grid: Digits, { kind, cell }: Placement): Placement['kind'] | 'last' {
  if (kind !== 'naked') return kind;
  const seen = new Set(PEERS[cell]!.map((peer) => grid[peer]).filter(Boolean));
  return seen.size === 8 ? 'naked' : 'last';
}

/** Strikes candidates in `cells`, true when something changed. */
function strike(cands: number[], cells: readonly number[], mask: number): boolean {
  let changed = false;
  for (const cell of cells) {
    if (cands[cell]! & mask) {
      cands[cell]! &= ~mask;
      changed = true;
    }
  }
  return changed;
}

function locked(cands: number[]): boolean {
  for (let a = 0; a < 27; a++) {
    for (let bit = 1; bit < 512; bit <<= 1) {
      const at = UNITS[a]!.filter((cell) => cands[cell]! & bit);
      if (at.length < 2 || at.length > 3) continue;
      // A box points along a line, a line points into a box.
      const [from, to] = a < 9 ? [9, 27] : [0, 9];
      for (let b = from; b < to; b++) {
        const other = UNITS[b]!;
        if (!at.every((cell) => other.includes(cell))) continue;
        if (
          strike(
            cands,
            other.filter((cell) => !at.includes(cell)),
            bit,
          )
        )
          return true;
      }
    }
  }
  return false;
}

function subsets(cands: number[], size: 2 | 3): boolean {
  for (const unit of UNITS) {
    const open = unit.filter((cell) => cands[cell]);
    if (open.length <= size) continue;
    const small = open.filter((cell) => bitCount(cands[cell]!) <= size);
    for (const group of groups(small, size)) {
      const mask = group.reduce((m, cell) => m | cands[cell]!, 0);
      if (bitCount(mask) !== size) continue;
      if (
        strike(
          cands,
          open.filter((cell) => !group.includes(cell)),
          mask,
        )
      )
        return true;
    }
    if (size !== 2) continue;
    const bits = Array.from({ length: 9 }, (_, i) => 1 << i).filter(
      (bit) => open.filter((cell) => cands[cell]! & bit).length === 2,
    );
    for (const [a, b] of groups(bits, 2) as [number, number][]) {
      const cells = open.filter((cell) => cands[cell]! & (a | b));
      if (cells.length === 2 && strike(cands, cells, ALL & ~(a | b))) return true;
    }
  }
  return false;
}

function groups(items: readonly number[], size: number): number[][] {
  if (size === 0) return [[]];
  return items.flatMap((item, i) =>
    groups(items.slice(i + 1), size - 1).map((rest) => [item, ...rest]),
  );
}

function wing(cands: number[]): boolean {
  for (const [lines, crossing] of [
    [ROWS, COLS],
    [COLS, ROWS],
  ] as const) {
    for (let bit = 1; bit < 512; bit <<= 1) {
      const spots = lines.map((line) =>
        line.reduce((m, cell, i) => (cands[cell]! & bit ? m | (1 << i) : m), 0),
      );
      for (let a = 0; a < 9; a++) {
        if (bitCount(spots[a]!) !== 2) continue;
        for (let b = a + 1; b < 9; b++) {
          if (spots[a] !== spots[b]) continue;
          const cells = crossing
            .filter((_, i) => spots[a]! & (1 << i))
            .flatMap((line) => line.filter((_, i) => i !== a && i !== b));
          if (strike(cands, cells, bit)) return true;
        }
      }
    }
  }
  return false;
}

const STRIKES: readonly [Technique, (cands: number[]) => boolean][] = [
  ['locked', locked],
  ['pair', (cands) => subsets(cands, 2)],
  ['triple', (cands) => subsets(cands, 3)],
  ['wing', wing],
];

/**
 * The next field that can be filled for sure, and the hardest idea needed to see it. `cands` is
 * thinned out on the way.
 */
export function nextPlacement(
  grid: Digits,
  cands: number[],
  maxRank = 9,
): (Placement & { via: Technique }) | null {
  let via: Technique | null = null;
  for (;;) {
    const single = findSingle(grid, cands);
    if (single) return { ...single, via: via ?? single.kind };
    const used = STRIKES.find(([name, run]) => RANK[name] <= maxRank && run(cands));
    if (!used) return null;
    if (via === null || RANK[used[0]] > RANK[via]) via = used[0];
  }
}

/** Solves by logic alone. `rank` is the hardest step needed. null when these steps are not enough. */
export function solveByLogic(
  puzzle: Digits,
  maxRank = 9,
): { solution: number[]; rank: number } | null {
  const grid = [...puzzle];
  const cands = candidatesOf(grid);
  let left = grid.filter((digit) => !digit).length;
  let rank = 1;
  while (left > 0) {
    const step = nextPlacement(grid, cands, maxRank);
    if (!step) return null;
    rank = Math.max(rank, RANK[step.via]);
    grid[step.cell] = step.digit;
    cands[step.cell] = 0;
    strike(cands, PEERS[step.cell]!, 1 << (step.digit - 1));
    left--;
  }
  return { solution: grid, rank };
}

function fullGrid(random: () => number): number[] {
  const grid = new Array<number>(81).fill(0);
  const fill = (): boolean => {
    const cands = candidatesOf(grid);
    let best = -1;
    let fewest = 10;
    for (let cell = 0; cell < 81; cell++) {
      if (grid[cell]) continue;
      const n = bitCount(cands[cell]!);
      if (n < fewest) [best, fewest] = [cell, n];
    }
    if (best < 0) return true;
    const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => cands[best]! & (1 << (d - 1)));
    for (const digit of shuffled(random, digits)) {
      grid[best] = digit;
      if (fill()) return true;
    }
    grid[best] = 0;
    return false;
  };
  fill();
  return grid;
}

export const RECIPES: Record<Level, { clues: number; min: number; max: number }> = {
  0: { clues: 38, min: 1, max: 1 },
  1: { clues: 29, min: 2, max: 2 },
  2: { clues: 24, min: 3, max: 4 },
};

export interface Puzzle {
  givens: string;
  solution: string;
}

/** One try. The rank of the result says whether it is hard enough for the level. */
export function trySudoku(level: Level, day: number, attempt: number): Puzzle & { rank: number } {
  const { clues, min, max } = RECIPES[level];
  const random = createRandom(seedOf('sudoku', level, day, attempt));
  const solution = fullGrid(random);
  const grid = [...solution];
  let left = 81;
  let rank = 1;
  // Fields go in pairs across the middle, that looks tidy.
  const order = shuffled(
    random,
    Array.from({ length: 41 }, (_, i) => i),
  );
  for (const cell of order) {
    if (left <= clues && rank >= min) break;
    const pair = [...new Set([cell, 80 - cell])];
    pair.forEach((c) => (grid[c] = 0));
    const solved = solveByLogic(grid, max);
    if (solved) [left, rank] = [left - pair.length, solved.rank];
    else pair.forEach((c) => (grid[c] = solution[c]!));
  }
  return { givens: grid.join(''), solution: solution.join(''), rank };
}

/** The puzzle of day `n`. Which try is a good one was looked up before, that saves phones the search. */
export function makeSudoku(n: number, level: Level): Puzzle {
  const day = ((n % SUDOKU_DAYS) + SUDOKU_DAYS) % SUDOKU_DAYS;
  const attempt = parseInt(ATTEMPTS[level].slice(day * 2, day * 2 + 2), 36);
  const { givens, solution } = trySudoku(level, day, attempt);
  return { givens, solution };
}

/** Counts solutions by trying, stops at `limit`. Only the tests need it. */
export function countSolutions(puzzle: Digits, limit = 2): number {
  const grid = [...puzzle];
  const search = (): number => {
    const cands = candidatesOf(grid);
    let best = -1;
    let fewest = 10;
    for (let cell = 0; cell < 81; cell++) {
      if (grid[cell]) continue;
      const n = bitCount(cands[cell]!);
      if (n === 0) return 0;
      if (n < fewest) [best, fewest] = [cell, n];
    }
    if (best < 0) return 1;
    let found = 0;
    for (let digit = 1; digit <= 9 && found < limit; digit++) {
      if (!(cands[best]! & (1 << (digit - 1)))) continue;
      grid[best] = digit;
      found += search();
      grid[best] = 0;
    }
    return found;
  };
  return search();
}
