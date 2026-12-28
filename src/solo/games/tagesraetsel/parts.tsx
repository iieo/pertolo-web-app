'use client';

import { useState } from 'react';
import { Delete, Share2 } from 'lucide-react';

import { panelClass, titleClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import { playAreaClass } from '../../kit/layout';
import type { Locale } from '../../types';
import { Desk } from './desk';
import { gameTexts } from './i18n';
import type { Kind } from './save';
import type { Lang } from './word';

/** Board on the left and everything else beside it on wide screens, below each other on phones. */
export function PuzzleLayout({
  title,
  bar,
  aside,
  message,
  controls,
  children,
}: {
  title: string;
  /** Buttons in place of the visible title. */
  bar?: React.ReactNode;
  aside?: React.ReactNode;
  message: React.ReactNode;
  controls: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <>
      <Desk />
      <div
        className={cn(
          playAreaClass,
          'absolute inset-0 grid grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto] gap-2.5 duel-wide:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] duel-wide:grid-rows-[minmax(2.5rem,1fr)_auto_auto_minmax(0,1fr)] duel-wide:gap-x-4 duel-wide:pt-[max(0.75rem,env(safe-area-inset-top))] duel-wide:pl-[calc(env(safe-area-inset-left)+7.25rem)] lg:duel-wide:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:duel-wide:pt-16',
        )}
      >
        <div
          className={cn(
            panelClass,
            'mx-auto w-full max-w-xl px-3 py-2 duel-wide:col-start-2 duel-wide:row-start-2',
          )}
        >
          <div className="flex min-h-7 items-center justify-between gap-3">
            <h1 className={cn(titleClass, 'text-xl leading-tight', bar && 'sr-only')}>{title}</h1>
            {bar ?? aside}
          </div>
          <div
            className={cn(
              'flex items-center text-base leading-snug text-(--px-on-wood)',
              bar ? 'mt-1 min-h-[1lh]' : 'min-h-[2lh]',
            )}
          >
            {message}
          </div>
        </div>
        <div className="relative min-h-0 min-w-0 [container-type:size] duel-wide:col-start-1 duel-wide:row-span-4 duel-wide:row-start-1">
          {children}
        </div>
        <div className="mx-auto w-full max-w-xl duel-wide:col-start-2 duel-wide:row-start-3">
          {controls}
        </div>
      </div>
    </>
  );
}

const ROWS: Record<Lang, readonly string[]> = {
  de: ['QWERTZUIOPÜ', 'ASDFGHJKLÖÄ', 'YXCVBNM'],
  en: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'],
};

/** Keeps the focus where it is, or Enter would press the last letter again. */
const keepFocus = (e: React.MouseEvent) => e.preventDefault();

const KEY =
  // The invisible edge fills the gaps, so there is no dead place between two keys.
  'relative before:absolute before:-inset-x-1 before:-inset-y-[5px] before:content-[""] flex h-12 [@media(max-height:37.5rem)_and_(orientation:portrait)]:h-10 min-w-0 flex-1 cursor-pointer items-center justify-center border-2 border-(--px-wood-dark) text-xl font-bold focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-(--px-moon) active:translate-y-0.5 duel-wide:h-11 lg:duel-wide:h-14';

export function Keyboard({
  lang,
  locale,
  marks,
  onKey,
  onDelete,
  onEnter,
}: {
  lang: Lang;
  locale: Locale;
  marks?: Readonly<Record<string, number>>;
  onKey: (letter: string) => void;
  onDelete: () => void;
  onEnter?: () => void;
}) {
  const t = gameTexts[locale];
  return (
    <div
      role="group"
      aria-label={t.keyboard}
      className="-mx-2 flex flex-col gap-1.5 sm:mx-0 duel-wide:mx-0"
      onMouseDown={keepFocus}
    >
      {ROWS[lang].map((row, i) => (
        <div key={row} className={cn('flex gap-1', i === 1 && lang === 'en' && 'px-[5%]')}>
          {i === 2 && onEnter && (
            <button
              type="button"
              onClick={onEnter}
              className={cn(
                KEY,
                titleClass,
                'flex-[1.8] bg-(--px-leaf) text-lg text-(--px-on-leaf)',
              )}
            >
              {t.ok}
            </button>
          )}
          {[...row].map((letter) => {
            const mark = marks?.[letter];
            return (
              <button
                key={letter}
                type="button"
                onClick={() => onKey(letter)}
                aria-label={mark === undefined ? letter : `${letter}, ${t.marks[mark]}`}
                className={cn(
                  KEY,
                  mark === undefined && 'bg-(--px-parchment) text-(--px-ink)',
                  mark === 0 && 'bg-[#2f2330] text-[#c9b8ac]',
                  mark === 1 && 'bg-(--px-honey) text-(--px-ink)',
                  mark === 2 && 'bg-(--px-leaf) text-white',
                )}
              >
                {letter}
                <MarkSign mark={mark} small />
              </button>
            );
          })}
          <button
            type="button"
            hidden={i !== 2}
            onClick={onDelete}
            aria-label={t.del}
            className={cn(
              KEY,
              'flex-[1.8] bg-(--px-parchment-dark) text-(--px-ink)',
              i !== 2 && 'hidden',
            )}
          >
            <Delete size={24} aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}

/** Second sign next to the colour: bar for the right place, dot for another place. */
export function MarkSign({ mark, small }: { mark: number | undefined; small?: boolean }) {
  if (!mark) return null;
  return (
    <span
      aria-hidden
      className={cn(
        'absolute left-1/2 -translate-x-1/2',
        small ? 'bottom-0.5' : 'bottom-[9%]',
        mark === 2 ? 'h-[3px] w-1/2 bg-white' : 'size-1.5 bg-(--px-ink)',
      )}
    />
  );
}

const ICONS: Record<Kind, readonly string[]> = {
  word: [
    'WWWW.YYYY.GGGG',
    'WWWW.YYYY.GGGG',
    'WWWW.YYYY.GGGG',
    'WWWW.YYYY.GGGG',
    '..............',
    'GGGG.GGGG.GGGG',
    'GGGG.GGGG.GGGG',
    'GGGG.GGGG.GGGG',
    'GGGG.GGGG.GGGG',
  ],
  sudoku: [
    'PPP.PPPYPPP',
    'PKP.PPP.PKP',
    'PPP.PPP.PPP',
    '...........',
    'PPP.YYY.PPP',
    'PPP.YKY.PPP',
    'PPP.YYY.PPP',
    '...........',
    'PKP.PPP.PPP',
    'PPP.PPP.PKP',
    'PPP.PPP.PPP',
  ],
  cross: [
    'PPP.....PPP',
    'PKP.....PPP',
    'PPP.....PPP',
    '...........',
    'PPP.YYY.PPP',
    'PPP.YYY.PKP',
    'PPP.YYY.PPP',
    '...........',
    'PPP.....PPP',
    'PPP.....PPP',
    'PPP.....PPP',
  ],
};
const INKS: Record<string, string> = {
  W: '#8a6f62',
  Y: '#eeb947',
  G: '#6c9a53',
  P: '#f4e3bf',
  K: '#36232a',
};

export function PuzzleIcon({ kind, size = 44 }: { kind: Kind; size?: number }) {
  const rows = ICONS[kind];
  const w = rows[0]!.length;
  return (
    <svg
      viewBox={`0 0 ${w} ${rows.length}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden
      className="shrink-0"
    >
      {rows.flatMap((row, y) =>
        [...row].map(
          (dot, x) =>
            INKS[dot] && (
              <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={INKS[dot]} />
            ),
        ),
      )}
    </svg>
  );
}

export function ShareButton({ text, locale }: { text: string; locale: Locale }) {
  const t = gameTexts[locale];
  const [state, setState] = useState<'copied' | 'shareFailed' | null>(null);
  const share = async () => {
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ text });
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('shareFailed');
    }
  };
  return (
    <div>
      <ActionButton variant="plain" className="w-full" onClick={() => void share()}>
        <Share2 size={20} aria-hidden />
        {t.share}
      </ActionButton>
      <p role="status" className="text-base leading-snug empty:hidden not-empty:mt-2">
        {state && t[state]}
      </p>
    </div>
  );
}
