'use client';

import { useEffect, useRef } from 'react';

import { sheetClass, titleClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import type { Locale } from '../types';
import type { SoloGame, SoloResult } from './define';
import { KIT_TEXTS } from './i18n';

/** Taps that still belong to the game must not press a button of the result. */
const TAP_LOCK_MS = 450;

export interface FinishedRun {
  result: SoloResult<unknown>;
  /** Best value before this run and whether this one beats it. */
  before: number | undefined;
  isBest: boolean;
}

export function ResultPanel({
  game,
  finished: { result, before, isBest },
  locale,
  onAgain,
  onNext,
  onLeave,
}: {
  game: SoloGame;
  finished: FinishedRun;
  locale: Locale;
  onAgain: (() => void) | null;
  onNext: (() => void) | null;
  onLeave: () => void;
}) {
  const t = KIT_TEXTS[locale];
  const heading = useRef<HTMLHeadingElement>(null);
  const shownAt = useRef(Infinity);
  useEffect(() => {
    shownAt.current = performance.now();
    heading.current?.focus({ preventScroll: true });
  }, []);
  const guard = (action: () => void) => () => {
    if (performance.now() - shownAt.current > TAP_LOCK_MS) action();
  };

  const format = (value: number) => game.score?.format(value, locale) ?? String(value);
  let bestLine: string | null = null;
  if (result.score !== undefined) {
    if (!isBest) bestLine = before === undefined ? null : t.best(format(before));
    else if (before !== undefined) bestLine = t.bestBefore(format(before));
    // The first try of a level is always the best one, that is no news.
    else bestLine = result.board === undefined ? t.newBest : null;
  }

  return (
    <div className="absolute inset-0 z-10 flex items-end justify-center bg-[#0b0812]/35 pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] duel-wide:items-center duel-wide:justify-end">
      <section
        aria-labelledby="solo-result"
        className={cn(
          sheetClass,
          'my-auto mb-0 flex max-h-full w-full max-w-md flex-col gap-4 duel-wide:gap-3 motion-safe:animate-[duel-rise_250ms_ease-out] duel-wide:my-auto duel-wide:w-80',
        )}
      >
        {/* Only the facts scroll on a low screen, the buttons stay in sight. */}
        <div className="-m-1.5 flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain p-1.5 duel-wide:gap-3">
          <h2
            id="solo-result"
            ref={heading}
            tabIndex={-1}
            className={cn(
              titleClass,
              'text-3xl leading-tight wrap-break-word outline-none duel-wide:text-2xl',
            )}
          >
            {result.title}
          </h2>
          {result.extra}
          {result.text && <p className="text-lg leading-snug text-pretty">{result.text}</p>}
          {result.score !== undefined && (
            <div className="flex flex-wrap items-baseline gap-x-3">
              <p className={cn(titleClass, 'text-4xl leading-none duel-wide:text-3xl')}>
                {format(result.score)}
              </p>
              {bestLine && <p className="mt-1 text-lg leading-snug font-bold">{bestLine}</p>}
            </div>
          )}
          {result.lines && result.lines.length > 0 && (
            <dl className="flex flex-col gap-1 border-t-2 border-(--px-parchment-dark) pt-3 text-lg leading-snug">
              {result.lines.map((line) => (
                <div key={line.label} className="flex justify-between gap-4">
                  <dt>{line.label}</dt>
                  <dd className="font-bold tabular-nums">{line.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <div className="flex shrink-0 flex-col gap-2">
          {onNext && <ActionButton onClick={guard(onNext)}>{result.next!.label}</ActionButton>}
          <div className="grid auto-cols-fr grid-flow-col gap-2">
            {onAgain && (
              <ActionButton variant={onNext ? 'plain' : 'primary'} onClick={guard(onAgain)}>
                {t.again}
              </ActionButton>
            )}
            <ActionButton variant="plain" onClick={guard(onLeave)}>
              {t.toStart}
            </ActionButton>
          </div>
        </div>
      </section>
    </div>
  );
}
