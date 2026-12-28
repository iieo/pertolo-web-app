import { ANSWERS } from './words';

export type Lang = 'de' | 'en';
export const TRIES = 6;
export const LENGTH = 5;

const around = (n: number, length: number) => ((n % length) + length) % length;

export const answerOf = (lang: Lang, day: number): string =>
  ANSWERS[lang][around(day, ANSWERS[lang].length)]!;

/** Per letter: 2 right place, 1 somewhere else, 0 not in the word (or not that often). */
export function judge(guess: string, answer: string): string {
  const left = [...answer];
  const marks = [...guess].map((letter, i): number => {
    if (letter !== answer[i]) return 0;
    left[i] = '';
    return 2;
  });
  [...guess].forEach((letter, i) => {
    const at = marks[i] === 2 ? -1 : left.indexOf(letter);
    if (at < 0) return;
    marks[i] = 1;
    left[at] = '';
  });
  return marks.join('');
}

/** Best mark of every letter so far, for the keyboard. */
export function keyMarks(guesses: readonly string[], answer: string): Record<string, number> {
  const marks: Record<string, number> = {};
  for (const guess of guesses) {
    const row = judge(guess, answer);
    [...guess].forEach((letter, i) => {
      marks[letter] = Math.max(marks[letter] ?? 0, Number(row[i]));
    });
  }
  return marks;
}

/** What a pressed key means: letters in capitals, ß as SS, null for everything else. */
export function lettersOf(key: string): string | null {
  if (key === 'ß' || key === 'ẞ') return 'SS';
  const letter = key.length === 1 ? key.toUpperCase() : '';
  return /^[A-ZÄÖÜ]$/.test(letter) ? letter : null;
}
