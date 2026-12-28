'use client';

import { useId, useMemo, useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { drawIdeas } from '../../kit/seen';
import { playSound } from '../../kit/sound';
import { NextButton } from '../../kit/next-button';
import { ActionButton, textFieldClass } from '../../kit/ui';
import { isLetter, type Mark } from '../../kit/words/letters';
import { Keyboard } from '../../kit/words/keyboard';
import { PixelImage } from '../../kit/pixel-art';
import { LetterTile } from '../../kit/words/tile';
import {
  type HangmanMove,
  type HangmanView,
  MAX_HINT,
  MAX_TEXT,
  readText,
  type TextProblem,
} from './engine';
import texts, { boardTexts } from './i18n';
import { IDEAS } from './ideas';
import { drawScene } from './scene';

export default function Board(props: BoardProps<HangmanView, HangmanMove>) {
  const { view, isActive, locale, onMove } = props;
  const t = boardTexts[locale];
  if (view.phase === 'set') {
    return isActive || props.pending ? (
      <SetWord key={view.finished.length} {...props} />
    ) : (
      <BoardLayout>
        <Scene mistakes={0} lives={view.lives} className="m-auto max-w-2xl" />
      </BoardLayout>
    );
  }

  const left = view.lives - view.mistakes;
  const ended = view.phase !== 'guess';
  const marks = Object.fromEntries(
    view.letters.map(({ letter, hit }): [string, Mark] => [letter, hit ? 'right' : 'absent']),
  );
  const guessing = isActive && view.phase === 'guess';

  const guess = (letter: string) => {
    playSound('place');
    onMove({ type: 'guess', letter });
  };

  return (
    <BoardLayout
      controls={
        view.phase === 'over' || (ended && !isActive) ? null : (
          <div className="w-full max-w-lg duel-wide:w-[min(19rem,38vw)] lg:duel-wide:w-[26rem]">
            {ended ? (
              <NextButton className="w-full" onClick={() => onMove({ type: 'next' })}>
                {t.next}
              </NextButton>
            ) : (
              <Keyboard
                language={view.language}
                label={t.keyboard}
                marks={marks}
                markText={{ right: t.hit, elsewhere: t.hit, absent: t.miss }}
                disabled={!guessing}
                isBlocked={(letter) => letter in marks}
                onLetter={guess}
              />
            )}
          </div>
        )
      }
    >
      <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-col items-center justify-center gap-3">
        <Scene mistakes={view.mistakes} lives={view.lives} className="min-h-0 shrink" />
        <p className="text-center text-base leading-tight font-semibold">
          {left <= 0 ? t.sunk : ended ? t.saved : t.left(left)}
        </p>
        <Pattern
          pattern={view.pattern}
          text={ended || view.setter === props.seat ? view.text : null}
          label={t.word}
          hidden={t.hidden}
          space={t.space}
        />
        {view.hint && (
          <p className="text-center text-base leading-tight wrap-break-word">{t.hint(view.hint)}</p>
        )}
      </div>
    </BoardLayout>
  );
}

function Scene({
  mistakes,
  lives,
  className,
}: {
  mistakes: number;
  lives: number;
  className?: string;
}) {
  const art = useMemo(() => drawScene(mistakes, lives), [mistakes, lives]);
  return (
    <div className={cn('flex w-full justify-center', className)}>
      <PixelImage art={art} className="h-full max-h-[34dvh] w-full" />
    </div>
  );
}

/**
 * The word as squares, wrapped only between words. Letters nobody has found yet are shown to people
 * who know the word as plain letters without a square of parchment.
 */
function Pattern({
  pattern,
  text,
  label,
  hidden,
  space,
}: {
  pattern: readonly (string | null)[];
  text: string | null;
  label: string;
  hidden: string;
  space: string;
}) {
  const words: { char: string | null; secret: string | null }[][] = [[]];
  pattern.forEach((char, i) => {
    if (char === ' ') words.push([]);
    else words.at(-1)!.push({ char, secret: text?.[i] ?? null });
  });
  const longest = Math.max(...words.map((word) => word.length));
  const spoken = pattern
    .map((char, i) => (char === ' ' ? space : (char ?? text?.[i] ?? hidden)))
    .join(', ');
  return (
    <div
      role="img"
      aria-label={`${label}: ${spoken}`}
      className="w-full [container-type:inline-size]"
    >
      <div
        className="flex flex-wrap justify-center gap-x-[1em] gap-y-1.5"
        style={{ fontSize: `min(2.25rem, ${95 / longest}cqw)` }}
      >
        {words.map((word, i) => (
          <span key={i} className="flex">
            {word.map(({ char, secret }, at) => (
              <span key={at} className="relative block w-[1em] p-px">
                {char && !/[A-ZÄÖÜ]/.test(char) ? (
                  <span className="flex h-full items-center justify-center text-[0.8em] leading-none font-bold">
                    {char}
                  </span>
                ) : (
                  <>
                    <LetterTile letter={char} />
                    {!char && secret && (
                      <span className="absolute inset-0 flex items-center justify-center text-[0.55em] leading-none font-bold">
                        {secret}
                      </span>
                    )}
                  </>
                )}
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

function SetWord({ view, isActive, locale, onMove }: BoardProps<HangmanView, HangmanMove>) {
  const t = boardTexts[locale];
  const id = useId();
  const [text, setText] = useState('');
  const [hint, setHint] = useState('');
  const [problem, setProblem] = useState<TextProblem | null>(null);
  const read = readText(text, view.language);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isActive) return;
    if ('problem' in read) {
      setProblem(read.problem);
      return;
    }
    playSound('good');
    onMove({ type: 'set', text, hint });
  };
  const takeIdea = () => {
    const ideas = IDEAS[view.language];
    const idea = ideas[drawIdeas(`galgenmaennchen-ideas-${view.language}`, ideas.length, 1)[0]!]!;
    setText(idea.text);
    setHint(idea.hint);
    setProblem(null);
  };

  return (
    <BoardLayout>
      <form
        onSubmit={submit}
        autoComplete="off"
        className="mx-auto flex w-full max-w-lg flex-col gap-3 pt-2 duel-wide:my-auto duel-wide:pt-0"
      >
        <label htmlFor={`${id}-text`} className="text-base font-semibold">
          {t.wordLabel[view.language]}
        </label>
        <input
          id={`${id}-text`}
          name="duel-word"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setProblem(null);
          }}
          maxLength={MAX_TEXT + 6}
          lang={view.language}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          aria-invalid={problem !== null}
          aria-describedby={problem ? `${id}-problem` : undefined}
          className={cn(textFieldClass, 'shrink-0')}
        />
        {problem && (
          <p id={`${id}-problem`} role="alert" className="text-base font-semibold">
            {texts[locale].errors?.[problem]}
          </p>
        )}
        <label htmlFor={`${id}-hint`} className="text-base font-semibold">
          {t.hintLabel}
        </label>
        <input
          id={`${id}-hint`}
          name="duel-hint"
          value={hint}
          onChange={(e) => setHint(e.target.value)}
          maxLength={MAX_HINT}
          lang={view.language}
          autoComplete="off"
          enterKeyHint="done"
          className={cn(textFieldClass, 'shrink-0')}
        />
        <div className="grid grid-cols-2 gap-2">
          <ActionButton variant="plain" onClick={takeIdea}>
            {t.idea}
          </ActionButton>
          <ActionButton type="submit" disabled={!isActive || text.trim() === ''}>
            {t.done}
          </ActionButton>
        </div>
        {'text' in read && (
          <div className="flex flex-col gap-2 pt-2 duel-wide:hidden lg:duel-wide:flex">
            <p className="text-center text-base">{t.preview}</p>
            <Pattern
              pattern={[...read.text].map((char) => (isLetter(char, view.language) ? null : char))}
              text={read.text}
              label={t.preview}
              hidden={t.hidden}
              space={t.space}
            />
          </div>
        )}
      </form>
    </BoardLayout>
  );
}

const EXAMPLE = ['L', null, 'U', null, 'H', 'T', 'E', null] as const;

export function Illustration() {
  return (
    <div aria-hidden className="flex flex-col gap-3">
      <PixelImage art={drawScene(3, 8)} className="w-full" />
      <div className="grid grid-cols-8 gap-0.5">
        {EXAMPLE.map((letter, i) => (
          <LetterTile key={i} letter={letter} />
        ))}
      </div>
    </div>
  );
}
