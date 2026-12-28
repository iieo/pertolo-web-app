import { describe, expect, it } from 'vitest';

import { countedDay, dayNumber, shiftDay } from '../../kit/daily';
import { emptySave, readSave, savedRun, withRun, writeSave } from '../../kit/save';
import { checkSave, playRandomRuns } from '../../testing';
import { CROSSWORD_DAYS, crosswordOf } from './crossword';
import * as deCross from './crosswords-de';
import * as enCross from './crosswords-en';
import { gameTexts } from './i18n';
import { shareText } from './results';
import save, {
  complete,
  crossRunFor,
  nextRun,
  type Run,
  solvedKinds,
  sudokuRunFor,
  wordRunFor,
} from './save';
import { answerOf, judge, keyMarks, lettersOf } from './word';
import { ANSWERS, isKnown } from './words';

const DAY = '2026-12-28';

describe('word', () => {
  it.each([
    ['TASSE', 'TASSE', '22222'],
    ['SESSE', 'TASSE', '00222'],
    ['SAUNA', 'HASEN', '12010'],
    ['ANANA', 'TANNE', '11020'],
    ['EEEEE', 'EBENE', '20202'],
    ['ÜBUNG', 'ÜBUNG', '22222'],
    ['UBUNG', 'ÜBUNG', '02222'],
    ['ALLES', 'LEISE', '01011'],
    ['LEVEL', 'HELLO', '12001'],
  ])('%s for %s', (guess, answer, marks) => expect(judge(guess, answer)).toBe(marks));

  it('never marks a letter more often than the word has it', () => {
    for (const lang of ['de', 'en'] as const) {
      const words = ANSWERS[lang];
      words.forEach((answer, i) => {
        const guess = words[(i * 37 + 11) % words.length]!;
        const marks = judge(guess, answer);
        for (const letter of new Set(guess)) {
          const marked = [...guess].filter((l, k) => l === letter && marks[k] !== '0').length;
          const there = [...answer].filter((l) => l === letter).length;
          const asked = [...guess].filter((l) => l === letter).length;
          expect(marked).toBe(Math.min(there, asked));
        }
        [...guess].forEach((l, k) => expect(marks[k] === '2').toBe(l === answer[k]));
      });
    }
  });

  it('has long lists without repeats', () => {
    for (const lang of ['de', 'en'] as const) {
      const words = ANSWERS[lang];
      expect(new Set(words).size).toBe(words.length);
      expect(words.length).toBeGreaterThan(600);
      for (const word of words) {
        expect(word).toMatch(lang === 'de' ? /^[A-ZÄÖÜ]{5}$/ : /^[A-Z]{5}$/);
        expect(isKnown(lang, word)).toBe(true);
      }
      expect(answerOf(lang, words.length)).toBe(answerOf(lang, 0));
      expect(answerOf(lang, -1)).toBe(words.at(-1));
    }
    expect(isKnown('de', 'QQQQQ')).toBe(false);
  });

  it('reads keys', () => {
    expect(['a', 'ä', 'ß', 'Enter', '1', 'é'].map(lettersOf)).toEqual([
      'A',
      'Ä',
      'SS',
      null,
      null,
      null,
    ]);
    expect(keyMarks(['SAUNA', 'HASEN'], 'HASEN')).toMatchObject({ S: 2, A: 2, U: 0 });
  });
});

describe.each([
  ['de', deCross],
  ['en', enCross],
] as const)('crosswords %s', (lang, { GRIDS, CLUES }) => {
  it('has a whole year of different grids made of clued words', () => {
    expect(GRIDS.length).toBe(CROSSWORD_DAYS);
    expect(new Set(GRIDS).size).toBe(GRIDS.length);
    expect(GRIDS.length).toBeGreaterThanOrEqual(366);
    for (let day = 0; day < GRIDS.length; day++) {
      const { size, solution, entries } = crosswordOf(lang, day);
      expect(size).toBeGreaterThanOrEqual(5);
      expect(size).toBeLessThanOrEqual(7);
      expect(solution).toHaveLength(size * size);
      expect(entries.length).toBeGreaterThanOrEqual(5);
      expect(new Set(entries.map((e) => e.answer)).size).toBe(entries.length);
      for (const entry of entries) expect(CLUES[entry.answer], entry.answer).toBeDefined();
      // One connected grid: every word hangs on the others.
      const seen = new Set(entries[0]!.cells);
      for (let i = 0; i < entries.length; i++) {
        for (const e of entries)
          if (e.cells.some((c) => seen.has(c))) e.cells.forEach((c) => seen.add(c));
      }
      expect(seen.size).toBe([...solution].filter((l) => l !== '.').length);
    }
  });

  it('never gives the answer away in the clue', () => {
    const all = Object.entries(CLUES).flatMap(([answer, clues]) =>
      clues.map((clue) => [answer, clue] as const),
    );
    expect(new Set(all.map(([, clue]) => clue)).size).toBe(all.length);
    for (const [answer, clue] of all) {
      expect(clue).not.toMatch(/[\u2013\u2014]| - /);
      expect(clue.toUpperCase().replace(/ß/g, 'SS')).not.toContain(answer);
    }
  });
});

describe('progress', () => {
  it('survives saving', () => {
    const word: Run = { ...wordRunFor(DAY, 'de'), guesses: ['TASSE'], draft: 'ÜB' };
    const sudoku = sudokuRunFor(DAY, 2);
    const progress = complete(save.newProgress(), word, '00000|22222', DAY);
    for (const run of [word, sudoku, crossRunFor(DAY, 'en')]) checkSave(save, { progress, run });
  });

  it('puts puzzles aside and finds them again', () => {
    const word: Run = { ...wordRunFor(DAY, 'de'), guesses: ['TASSE'] };
    const old = withRun(save, withRun(save, emptySave(save), word), wordRunFor(DAY, 'en'));
    expect(savedRun(save, old, wordRunFor(DAY, 'de'))).toEqual(word);
    // A puzzle without a try is not worth a place.
    expect(withRun(save, old, sudokuRunFor(DAY, 0)).parked).toEqual([word]);
  });

  it('goes through the day and then back', () => {
    let progress = save.newProgress();
    const kinds: string[] = [];
    for (let i = 0; i < 4; i++) {
      const run = nextRun(progress, DAY, 'de');
      kinds.push(`${run.day} ${run.kind}`);
      progress = complete(progress, run, '0', DAY);
    }
    expect(kinds).toEqual([`${DAY} word`, `${DAY} sudoku`, `${DAY} cross`, '2026-12-27 word']);
    expect(progress.streak.count).toBe(1);
    expect(solvedKinds(progress, DAY)).toEqual({ word: true, sudoku: true, cross: true });
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('still counts for its day when it is opened in time and reloaded after midnight', () => {
    const [day, next] = ['2026-12-28', '2026-12-29'];
    const reload = (run: Run) => {
      const text = writeSave(save, withRun(save, emptySave(save), run));
      return readSave(save, text).data.run!;
    };
    for (const start of [wordRunFor(day, 'de'), sudokuRunFor(day, 0), crossRunFor(day, 'de')]) {
      const streak = { last: '2026-12-27', count: 3, best: 3 };
      const progress = { ...save.newProgress(), streak };
      const after = (run: Run) =>
        complete(progress, reload(run), '0', countedDay(reload(run), streak, next));
      expect(after({ ...start, onTime: true }).streak).toEqual({ last: day, count: 4, best: 4 });
      expect(after(start).streak).toEqual(streak);
    }
  });

  it('shares without spoilers', () => {
    const word: Run = { ...wordRunFor(DAY, 'de'), guesses: [] };
    const progress = complete(save.newProgress(), word, '01200|22222', DAY);
    const text = shareText(progress, DAY, 'de', ['w-de', 's0'], 'x');
    expect(text).toBe('Tagesrätsel, 28. Dezember 2026\nWort: 2/6\n□◇■□□\n■■■■■\nx');
    expect(text).not.toContain(answerOf('de', dayNumber(DAY)));
  });

  it('survives random word games', () => {
    playRandomRuns<Run>({
      start: (seed) => wordRunFor(shiftDay(DAY, -seed), seed % 2 ? 'de' : 'en'),
      schema: save.run,
      isOver: (run) => run.kind === 'word' && run.guesses.length === 6,
      act: (run, random) =>
        run.kind === 'word'
          ? { ...run, guesses: [...run.guesses, answerOf(run.lang, Math.floor(random() * 600))] }
          : null,
    });
  });
});

it('has texts without dashes', () => {
  for (const t of Object.values(gameTexts)) {
    expect(JSON.stringify(t)).not.toMatch(/[\u2013\u2014]| - /);
  }
});
