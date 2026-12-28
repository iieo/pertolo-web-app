import { z } from 'zod';

import {
  addDay,
  dayKeySchema,
  dayNumber,
  NO_STREAK,
  onTimeSchema,
  shiftDay,
  streakSchema,
} from '../../kit/daily';
import type { SaveRules } from '../../kit/save';
import type { DayKey, Locale } from '../../types';
import { crosswordOf } from './crossword';
import { type Level, makeSudoku } from './sudoku';
import { type Lang, TRIES } from './word';

/** The first day with puzzles. */
export const FIRST_DAY: DayKey = '2026-01-01';
/** Days kept in the calendar. */
const MAX_DAYS = 1200;
export const MAX_STEPS = 300;

const lang = z.enum(['de', 'en']);
const level = z.union([z.literal(0), z.literal(1), z.literal(2)]);
const count = z.number().int().min(0).max(999);
const cell = z.number().int().min(0).max(80);
const notes = z.number().int().min(0).max(511);

const wordRun = z.object({
  kind: z.literal('word'),
  day: dayKeySchema,
  onTime: onTimeSchema,
  lang,
  guesses: z.array(z.string().regex(/^[A-ZÄÖÜ]{5}$/)).max(TRIES),
  draft: z.string().regex(/^[A-ZÄÖÜ]{0,5}$/),
});
const sudokuRun = z.object({
  kind: z.literal('sudoku'),
  day: dayKeySchema,
  onTime: onTimeSchema,
  level,
  givens: z.string().regex(/^\d{81}$/),
  solution: z.string().regex(/^[1-9]{81}$/),
  digits: z.string().regex(/^\d{81}$/),
  notes: z.array(notes).length(81),
  /** What every step changed: field, digit and notes before it. */
  steps: z
    .array(z.array(z.tuple([cell, z.number().int().min(0).max(9), notes])).max(21))
    .max(MAX_STEPS),
  hints: count,
});
const crossRun = z.object({
  kind: z.literal('cross'),
  day: dayKeySchema,
  onTime: onTimeSchema,
  lang,
  letters: z.string().regex(/^[A-ZÄÖÜ. ]{25,49}$/),
  /** Fields that were shown as help. */
  shown: z.array(z.number().int().min(0).max(48)).max(49),
});
export type WordRun = z.infer<typeof wordRun>;
export type SudokuRun = z.infer<typeof sudokuRun>;
export type CrossRun = z.infer<typeof crossRun>;

const runSchema = z.discriminatedUnion('kind', [wordRun, sudokuRun, crossRun]);
export type Run = z.infer<typeof runSchema>;

const puzzleKey = z.enum(['w-de', 'w-en', 's0', 's1', 's2', 'c-de', 'c-en']);
export type PuzzleKey = z.infer<typeof puzzleKey>;

const progressSchema = z.object({
  /** Word: marks of all guesses, divided by a bar. The others: how often help was used. */
  done: z.record(dayKeySchema, z.partialRecord(puzzleKey, z.string().max(40))),
  streak: streakSchema,
  /** Show wrong digits right away. */
  check: z.boolean(),
  level,
});
export type Progress = z.infer<typeof progressSchema>;

const save: SaveRules<Progress, Run> = {
  version: 1,
  progress: progressSchema,
  newProgress: () => ({ done: {}, streak: NO_STREAK, check: false, level: 0 }),
  run: runSchema,
  slotOf: (run) => `${run.day}-${keyOf(run)}`,
  isBegun: isTouched,
};

export default save;

export const wordRunFor = (day: DayKey, of: Lang): WordRun => ({
  kind: 'word',
  day,
  lang: of,
  guesses: [],
  draft: '',
});

export function sudokuRunFor(day: DayKey, of: Level): SudokuRun {
  const { givens, solution } = makeSudoku(dayNumber(day), of);
  return {
    kind: 'sudoku',
    day,
    level: of,
    givens,
    solution,
    digits: givens,
    notes: new Array<number>(81).fill(0),
    steps: [],
    hints: 0,
  };
}

export const crossRunFor = (day: DayKey, of: Lang): CrossRun => ({
  kind: 'cross',
  day,
  lang: of,
  letters: crosswordOf(of, dayNumber(day)).solution.replace(/[^.]/g, ' '),
  shown: [],
});

export function keyOf(run: Run): PuzzleKey {
  if (run.kind === 'word') return `w-${run.lang}`;
  return run.kind === 'sudoku' ? `s${run.level}` : `c-${run.lang}`;
}

export function isTouched(run: Run): boolean {
  if (run.kind === 'word') return run.guesses.length > 0 || run.draft !== '';
  if (run.kind === 'sudoku') return run.digits !== run.givens || run.notes.some(Boolean);
  return /[^. ]/.test(run.letters);
}

export function complete(progress: Progress, run: Run, mark: string, today: DayKey): Progress {
  const key = keyOf(run);
  const day = { [key]: mark, ...progress.done[run.day] };
  const done = { ...progress.done, [run.day]: day };
  const days = Object.keys(done).sort();
  for (const old of days.slice(0, Math.max(0, days.length - MAX_DAYS))) delete done[old];
  return {
    ...progress,
    done,
    streak: run.day === today ? addDay(progress.streak, today) : progress.streak,
  };
}

export type Kind = Run['kind'];

/** Which of the three puzzles of a day are finished. Any language and any level counts. */
export function solvedKinds(progress: Progress, day: DayKey): Record<Kind, boolean> {
  const done = progress.done[day] ?? {};
  return {
    word: 'w-de' in done || 'w-en' in done,
    sudoku: 's0' in done || 's1' in done || 's2' in done,
    cross: 'c-de' in done || 'c-en' in done,
  };
}

export const clampDay = (day: DayKey): DayKey => (day < FIRST_DAY ? FIRST_DAY : day);

/** The next open puzzle, today first, then back through the calendar. Always finds one. */
export function nextRun(progress: Progress, today: DayKey, locale: Locale): Run {
  let day = clampDay(today);
  for (let i = 0; i < MAX_DAYS && day >= FIRST_DAY; i++, day = shiftDay(day, -1)) {
    const solved = solvedKinds(progress, day);
    if (!solved.word) return wordRunFor(day, locale);
    if (!solved.sudoku) return sudokuRunFor(day, progress.level);
    if (!solved.cross) return crossRunFor(day, locale);
  }
  return sudokuRunFor(clampDay(today), progress.level);
}

export function newRun({
  progress,
  today,
  locale,
}: {
  progress: Progress;
  today: DayKey;
  locale: Locale;
}): Run {
  return nextRun(progress, today, locale);
}
