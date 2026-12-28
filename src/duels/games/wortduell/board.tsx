'use client';

import { useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { drawIdeas } from '../../kit/seen';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { otherSeat } from '../../types';
import {
  type Guess,
  isListed,
  letterMarks,
  markGuess,
  WORD_LENGTH,
  type WordMove,
  type WordView,
} from './engine';
import { boardTexts } from './i18n';
import styles from './board.module.css';
import { Keyboard } from '../../kit/words/keyboard';
import { LetterTile } from '../../kit/words/tile';
import { WORDS } from './words';

const PLACES = Array.from({ length: WORD_LENGTH }, (_, i) => i);
const IDEAS = 6;
const controlsClass = 'w-full max-w-lg duel-wide:w-[min(19rem,38vw)] lg:duel-wide:w-[26rem]';

export default function Board(props: BoardProps<WordView, WordMove>) {
  return props.view.phase === 'set' && props.view.ownWord === null ? (
    <SetWord {...props} />
  ) : (
    <Guessing {...props} />
  );
}

function SetWord({ view, isActive, locale, onMove }: BoardProps<WordView, WordMove>) {
  const t = boardTexts[locale];
  const { language } = view;
  const [word, setWord] = useState('');
  const [ideas, setIdeas] = useState<readonly string[] | null>(null);
  const [asking, setAsking] = useState(false);
  const full = word.length === WORD_LENGTH;

  const newIdeas = () => {
    const words = WORDS[language];
    const ids = drawIdeas(`wortduell-ideas-${language}`, words.length, IDEAS);
    setIdeas(ids.map((id) => words[id]!));
  };
  const submit = (sure: boolean) => {
    if (!full || !isActive) return;
    if (!sure && !isListed(word, language)) {
      setAsking(true);
      return;
    }
    playSound('good');
    onMove({ type: 'set', word, sure });
  };

  return (
    <BoardLayout
      controls={
        <div className={cn('flex flex-col gap-2', controlsClass)}>
          <Keyboard
            language={language}
            label={t.keyboard}
            deleteLabel={t.remove}
            enterLabel={t.done}
            disabled={asking || !isActive}
            onLetter={(letter) => setWord((old) => (old + letter).slice(0, WORD_LENGTH))}
            onDelete={() => setWord((old) => old.slice(0, -1))}
            onEnter={() => submit(false)}
          />
        </div>
      }
    >
      <div className="m-auto flex w-full max-w-md flex-col items-center gap-4 text-center">
        <div>
          <h2 className="text-xl leading-tight font-bold">{t.setTitle[language]}</h2>
          <p className="text-base">{t.setNote[language]}</p>
        </div>
        <Entry word={word} label={t.entry(word)} className="max-w-72" />
        {asking ? (
          <div role="alert" className="flex w-full flex-col gap-3">
            <p className="text-base leading-snug font-medium">{t.unknown(word)}</p>
            <div className="grid grid-cols-2 gap-2">
              <ActionButton onClick={() => submit(true)}>{t.yesReal}</ActionButton>
              <ActionButton variant="plain" onClick={() => setAsking(false)}>
                {t.change}
              </ActionButton>
            </div>
          </div>
        ) : (
          <div className="flex w-full flex-col gap-2">
            {ideas && (
              <div className="grid grid-cols-3 gap-2">
                {ideas.map((idea) => (
                  <ActionButton
                    key={idea}
                    variant="plain"
                    className="px-1"
                    onClick={() => setWord(idea)}
                  >
                    {idea}
                  </ActionButton>
                ))}
              </div>
            )}
            <ActionButton variant="plain" className="self-center" onClick={newIdeas}>
              {ideas ? t.otherIdeas : t.ideas}
            </ActionButton>
          </div>
        )}
      </div>
    </BoardLayout>
  );
}

function Entry({ word, label, className }: { word: string; label: string; className?: string }) {
  return (
    <div role="img" aria-label={label} className={cn('grid w-full grid-cols-5 gap-1', className)}>
      {PLACES.map((i) => (
        <LetterTile key={i} letter={word[i] ?? null} />
      ))}
    </div>
  );
}

function Guessing({
  view,
  seat,
  isActive,
  names,
  locale,
  mode,
  onMove,
}: BoardProps<WordView, WordMove>) {
  const t = boardTexts[locale];
  const [typed, setTyped] = useState('');
  const other = otherSeat(seat);
  const over = view.phase === 'over';
  const canGuess = isActive && view.phase === 'guess';
  const describe = (guess: Guess, i: number) =>
    t.row(
      i + 1,
      guess.word,
      [...guess.word].map((letter, at) => `${letter} ${t.marks[guess.marks[at]!]}`).join(', '),
    );

  const submit = () => {
    if (!canGuess || typed.length < WORD_LENGTH) return;
    playSound('flip');
    onMove({ type: 'guess', word: typed });
    setTyped('');
  };

  return (
    <BoardLayout
      controls={
        !over && (
          <Keyboard
            className={controlsClass}
            language={view.language}
            marks={letterMarks(view.own)}
            markText={t.marks}
            label={t.keyboard}
            deleteLabel={t.remove}
            enterLabel={t.guess}
            disabled={!canGuess && mode === 'local'}
            onLetter={(letter) => setTyped((old) => (old + letter).slice(0, WORD_LENGTH))}
            onDelete={() => setTyped((old) => old.slice(0, -1))}
            onEnter={submit}
          />
        )
      }
    >
      <div className="mx-auto flex min-h-0 w-full max-w-2xl gap-3">
        <section className="flex min-w-0 flex-[5] flex-col gap-1">
          <h2 className="truncate text-center text-base leading-tight font-semibold">
            {t.yourGuesses(names[other])}
            {view.otherWord && `: ${view.otherWord}`}
          </h2>
          <Rows
            guesses={view.own}
            tries={view.tries}
            typed={over ? null : typed}
            entryLabel={t.entry(typed)}
            describe={describe}
          />
        </section>
        <section className="flex min-w-0 flex-[2.6] flex-col gap-1">
          <h2 className="truncate text-center text-base leading-tight font-semibold">
            {t.theirGuesses(names[other])}
          </h2>
          <div className="mx-auto w-full max-w-44 shrink-0">
            <Entry word={view.ownWord ?? ''} label={t.saved(view.ownWord ?? '')} />
          </div>
          {view.other.length === 0 && (
            <p className="mt-1 text-center text-sm leading-tight">{t.noGuess}</p>
          )}
          <Rows guesses={view.other} tries={view.tries} typed={null} describe={describe} />
        </section>
      </div>
    </BoardLayout>
  );
}

function Rows({
  guesses,
  tries,
  typed,
  entryLabel,
  describe,
}: {
  guesses: readonly Guess[];
  tries: number;
  /** Letters of the row being filled in. `null` hides everything that is still empty. */
  typed: string | null;
  entryLabel?: string;
  describe: (guess: Guess, index: number) => string;
}) {
  return (
    <BoardFrame ratio={WORD_LENGTH / tries} maxWidth={420} className="self-start">
      <ol className="flex flex-col gap-[1cqw]">
        {guesses.map((guess, i) => (
          <li
            key={guess.word}
            aria-label={describe(guess, i)}
            className={cn('grid grid-cols-5 gap-[1cqw]', i === guesses.length - 1 && styles.fresh)}
          >
            {PLACES.map((at) => (
              <LetterTile key={at} letter={guess.word[at] ?? null} mark={guess.marks[at]} />
            ))}
          </li>
        ))}
        {typed !== null && guesses.length < tries && (
          <li aria-label={entryLabel} className="grid grid-cols-5 gap-[1cqw]">
            {PLACES.map((at) => (
              <LetterTile key={at} letter={typed[at] ?? null} />
            ))}
          </li>
        )}
        {typed !== null &&
          Array.from({ length: Math.max(0, tries - guesses.length - 1) }, (_, i) => (
            <li key={i} aria-hidden className="grid grid-cols-5 gap-[1cqw] opacity-45">
              {PLACES.map((at) => (
                <LetterTile key={at} letter={null} />
              ))}
            </li>
          ))}
      </ol>
    </BoardFrame>
  );
}

export function Illustration() {
  const rows = ['KATZE', 'TAUBE', 'TABAK'].map((word) => ({
    word,
    marks: markGuess(word, 'TABAK'),
  }));
  return (
    <div aria-hidden className="flex w-full flex-col gap-1">
      {rows.map((row) => (
        <div key={row.word} className="grid grid-cols-5 gap-1">
          {PLACES.map((at) => (
            <LetterTile key={at} letter={row.word[at] ?? null} mark={row.marks[at]} />
          ))}
        </div>
      ))}
    </div>
  );
}
