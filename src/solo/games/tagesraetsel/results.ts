import { formatDay } from '../../kit/daily';
import type { DayKey, Locale } from '../../types';
import { gameTexts } from './i18n';
import { nextRun, type Progress, type PuzzleKey, type Run, solvedKinds } from './save';

export function dateText(day: DayKey, locale: Locale, withYear = false): string {
  return formatDay(day, locale, {
    day: 'numeric',
    month: 'long',
    year: withYear ? 'numeric' : undefined,
  });
}

export const isWon = (mark: string) => mark.endsWith('22222');

/** One finished puzzle in words. */
export function markText(key: PuzzleKey, mark: string, locale: Locale): string {
  const t = gameTexts[locale];
  if (!key.startsWith('w')) return t.helped(Number(mark) || 0);
  return isWon(mark) ? t.wordWon(mark.split('|').length) : t.wordLost;
}

const SIGNS = ['□', '◇', '■'];

/** Shows how it went without giving anything away. */
export function shareText(
  progress: Progress,
  day: DayKey,
  locale: Locale,
  keys: readonly PuzzleKey[],
  address: string,
): string {
  const t = gameTexts[locale];
  const done = progress.done[day] ?? {};
  const lines = [`${t.shareTitle}, ${dateText(day, locale, true)}`];
  for (const key of keys) {
    const mark = done[key];
    if (mark === undefined) continue;
    if (key.startsWith('w')) {
      const rows = mark.split('|');
      lines.push(`${t.word}: ${isWon(mark) ? rows.length : 'X'}/6`);
      lines.push(...rows.map((row) => [...row].map((m) => SIGNS[Number(m)]).join('')));
    } else {
      const name = key.startsWith('s') ? `${t.sudoku} (${t.levels[Number(key[1])]})` : t.cross;
      lines.push(`${name}: ${markText(key, mark, locale)}`);
    }
  }
  return [...lines, address].filter(Boolean).join('\n');
}

/** Button to the next open puzzle of the same day, or null when all three are done. */
export function nextOf(
  progress: Progress,
  day: DayKey,
  locale: Locale,
): { label: string; run: Run } | null {
  const solved = solvedKinds(progress, day);
  if (solved.word && solved.sudoku && solved.cross) return null;
  const run = nextRun(progress, day, locale);
  return { label: gameTexts[locale].nextPuzzle[run.kind], run };
}
