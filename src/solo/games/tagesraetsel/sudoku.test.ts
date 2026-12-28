import { expect, it } from 'vitest';

import {
  candidatesOf,
  countSolutions,
  type Level,
  makeSudoku,
  nextPlacement,
  parseDigits,
  PEERS,
  reasonOf,
  RECIPES,
  solveByLogic,
  UNITS,
} from './sudoku';
import { SUDOKU_DAYS } from './sudoku-attempts';

it.each([0, 1, 2] as Level[])(
  'level %i: every day is solved by logic, as hard as promised',
  (level) => {
    const { min, max } = RECIPES[level];
    const seen = new Set<string>();
    for (let day = 0; day < SUDOKU_DAYS; day++) {
      const { givens, solution } = makeSudoku(day, level);
      seen.add(givens);
      const puzzle = parseDigits(givens);
      const solved = solveByLogic(puzzle, max);
      expect(solved?.solution.join('')).toBe(solution);
      expect(solved!.rank).toBeGreaterThanOrEqual(min);
      for (const unit of UNITS) expect(new Set(unit.map((cell) => solution[cell])).size).toBe(9);
      // Logic already proves that there is one solution, trying everything confirms it.
      if (day % 10 === 0) expect(countSolutions(puzzle)).toBe(1);
    }
    expect(seen.size).toBe(SUDOKU_DAYS);
  },
);

it('repeats after two years and takes days before the first one', () => {
  expect(makeSudoku(SUDOKU_DAYS + 3, 0)).toEqual(makeSudoku(3, 0));
  expect(makeSudoku(-1, 0)).toEqual(makeSudoku(SUDOKU_DAYS - 1, 0));
});

it('gives reasons that can be checked on the board', () => {
  const reasons = new Set<string>();
  for (let day = 0; day < SUDOKU_DAYS; day += 20) {
    const puzzle = makeSudoku(day, 2);
    const grid = parseDigits(puzzle.givens);
    while (grid.includes(0)) {
      const next = nextPlacement(grid, candidatesOf(grid))!;
      const reason = reasonOf(grid, next);
      reasons.add(reason);
      const around = new Set(PEERS[next.cell]!.map((cell) => grid[cell]).filter(Boolean));
      if (reason === 'naked') expect(around.size).toBe(8);
      if (reason === 'last') expect(next.via).not.toBe('naked');
      grid[next.cell] = next.digit;
    }
  }
  expect([...reasons].sort()).toEqual(['box', 'last', 'line', 'naked']);
});
