'use client';

import { useEffect, useRef, useState } from 'react';

import { titleClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

import { dayNumber } from '../../kit/daily';
import type { PlayProps } from '../../kit/define';
import { playSound } from '../../kit/settings';
import { gameTexts } from './i18n';
import { Keyboard, MarkSign, PuzzleLayout } from './parts';
import type { Done } from './play';
import type { Progress, WordRun } from './save';
import { answerOf, judge, keyMarks, LENGTH, lettersOf, TRIES } from './word';
import { isKnown } from './words';

type Props = Omit<PlayProps<Progress, WordRun>, 'finish' | 'setRun' | 'registerSnapshot'> & {
  setRun: (next: WordRun) => void;
  done: Done;
};

export function WordPlay({ locale, run, setRun, paused, calm, done }: Props) {
  const t = gameTexts[locale];
  const { lang } = run;
  const answer = answerOf(lang, dayNumber(run.day));
  const [message, setMessage] = useState<string | null>(null);
  const [doubt, setDoubt] = useState<string | null>(null);
  const over = run.guesses.length === TRIES || run.guesses.at(-1) === answer;

  const type = (letters: string) => {
    if (over || paused || run.draft.length >= LENGTH) return;
    setMessage(null);
    setRun({ ...run, draft: (run.draft + letters).slice(0, LENGTH) });
  };
  const erase = () => {
    if (over || paused) return;
    setMessage(null);
    setRun({ ...run, draft: run.draft.slice(0, -1) });
  };
  const enter = () => {
    if (over || paused) return;
    const word = run.draft;
    const refuse = (text: string) => {
      playSound('bad');
      setMessage(text);
    };
    if (word.length < LENGTH) return refuse(t.tooShort);
    if (run.guesses.includes(word)) return refuse(t.repeated);
    if (!isKnown(lang, word) && doubt !== word) {
      setDoubt(word);
      return refuse(t.unknown(word));
    }
    const guesses = [...run.guesses, word];
    const next: WordRun = { ...run, guesses, draft: '' };
    setRun(next);
    const marks = judge(word, answer);
    setMessage(null);
    const won = word === answer;
    if (!won && guesses.length < TRIES) return playSound(marks.includes('2') ? 'good' : 'flip');
    done({
      run: next,
      mark: guesses.map((guess) => judge(guess, answer)).join('|'),
      title: won ? t.wonTitles[guesses.length - 1]! : t.lostTitle,
      text: t.answerWas(answer),
      lost: !won,
    });
  };

  const actions = useRef({ type, erase, enter });
  useEffect(() => {
    actions.current = { type, erase, enter };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
      const onButton = e.target instanceof HTMLElement && e.target.closest('button, a');
      const letters = lettersOf(e.key);
      if (letters) actions.current.type(letters);
      else if (e.key === 'Backspace') actions.current.erase();
      else if (e.key === 'Enter' && !onButton) actions.current.enter();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const last = run.guesses.at(-1);
  const read = (word: string) =>
    [...word].map((l, i) => `${l} ${t.marks[Number(judge(word, answer)[i])]}`).join(', ');

  return (
    <PuzzleLayout
      title={t.word}
      aside={
        <p className="text-base font-bold tabular-nums">
          {t.triesLeft(TRIES - run.guesses.length)}
        </p>
      }
      message={
        <p role="status">
          {message ?? (last ? t.wordAgain : t.wordHow)}
          {last && message === null && <span className="sr-only">{read(last)}</span>}
        </p>
      }
      controls={
        <Keyboard
          lang={lang}
          locale={locale}
          marks={keyMarks(run.guesses, answer)}
          onKey={type}
          onDelete={erase}
          onEnter={enter}
        />
      }
    >
      <div className="absolute inset-0 grid place-items-center">
        <ol
          data-game-focus
          tabIndex={-1}
          aria-label={t.board}
          className="focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-(--px-moon) grid max-w-88 grid-rows-6 gap-1.5"
          style={{ width: 'min(100cqw, calc(100cqh * 5 / 6))', aspectRatio: '5 / 6' }}
        >
          {Array.from({ length: TRIES }, (_, row) => {
            const guess = run.guesses[row];
            const word = guess ?? (row === run.guesses.length ? run.draft : '');
            const marks = guess && judge(guess, answer);
            return (
              <li
                key={row}
                className="grid grid-cols-5 gap-1.5"
                aria-label={`${t.row(row + 1)}: ${guess ? read(guess) : word ? [...word].join(' ') : t.empty}`}
              >
                {Array.from({ length: LENGTH }, (_, i) => {
                  const mark = marks ? Number(marks[i]) : undefined;
                  return (
                    <span
                      key={i}
                      aria-hidden
                      style={!calm && marks ? { animationDelay: `${i * 90}ms` } : undefined}
                      className={cn(
                        titleClass,
                        'relative flex items-center justify-center border-3 text-[clamp(1.4rem,8cqh,2.4rem)] leading-none',
                        !word[i] && 'border-[#7d6353] bg-[#1c1420]/75',
                        word[i] &&
                          !marks &&
                          'border-(--px-honey) bg-(--px-parchment) text-(--px-ink)',
                        marks && 'border-(--px-wood-dark)',
                        marks &&
                          !calm &&
                          row === run.guesses.length - 1 &&
                          'motion-safe:animate-[duel-rise_260ms_ease-out_backwards]',
                        mark === 0 && 'bg-[#4a3b46] text-[#eadfd2]',
                        mark === 1 && 'bg-(--px-honey) text-(--px-ink)',
                        mark === 2 && 'bg-(--px-leaf) text-white',
                      )}
                    >
                      {word[i]}
                      <MarkSign mark={mark} />
                    </span>
                  );
                })}
              </li>
            );
          })}
        </ol>
      </div>
    </PuzzleLayout>
  );
}
