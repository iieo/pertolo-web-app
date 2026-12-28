import * as de from './crosswords-de';
import * as en from './crosswords-en';
import type { Lang } from './word';

const DATA = { de, en };
export const CROSSWORD_DAYS = de.GRIDS.length;

export interface Entry {
  number: number;
  across: boolean;
  cells: readonly number[];
  answer: string;
  clue: string;
}
export interface Crossword {
  size: number;
  /** Letters row by row, a dot for the dark fields. */
  solution: string;
  entries: readonly Entry[];
  /** Number in the corner by field. */
  numbers: Readonly<Record<number, number>>;
}

export function parseGrid(grid: string, clue: (answer: string) => string): Crossword {
  const rows = grid.split('/');
  const size = rows.length;
  const solution = rows.join('');
  const filled = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < size && y < size && solution[y * size + x] !== '.';
  const entries: Entry[] = [];
  const numbers: Record<number, number> = {};
  let number = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!filled(x, y)) continue;
      const starts = [
        !filled(x - 1, y) && filled(x + 1, y),
        !filled(x, y - 1) && filled(x, y + 1),
      ] as const;
      if (!starts[0] && !starts[1]) continue;
      numbers[y * size + x] = ++number;
      starts.forEach((start, down) => {
        if (!start) return;
        const cells: number[] = [];
        for (let i = 0; down ? filled(x, y + i) : filled(x + i, y); i++) {
          cells.push(down ? (y + i) * size + x : y * size + x + i);
        }
        const answer = cells.map((cell) => solution[cell]).join('');
        entries.push({ number, across: !down, cells, answer, clue: clue(answer) });
      });
    }
  }
  entries.sort((a, b) => Number(b.across) - Number(a.across) || a.number - b.number);
  return { size, solution, entries, numbers };
}

export function crosswordOf(lang: Lang, day: number): Crossword {
  const { GRIDS, CLUES } = DATA[lang];
  const at = ((day % GRIDS.length) + GRIDS.length) % GRIDS.length;
  return parseGrid(GRIDS[at]!, (answer) => {
    const clues = CLUES[answer] ?? [];
    return clues[at % clues.length] ?? '';
  });
}
