'use client';

import { useState } from 'react';

import { bigButtonClass, sheetClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import type { Locale } from '../../types';
import { CHAPTERS, foeDef } from './data/foes';
import { bossOf, reachable, type Run } from './engine';
import { gameTexts } from './i18n';
import { COLS, ROWS } from './map';
import { FoePicture, focusRing, Icon } from './ui';

/** Bottom to top on tall screens, left to right on wide ones. Always completely visible. */
export function MapView({
  run,
  locale,
  hint,
  onGo,
}: {
  run: Run;
  locale: Locale;
  hint: string | null;
  onGo: (room: number) => void;
}) {
  const t = gameTexts[locale];
  const open = reachable(run);
  // Every room can be looked at, so people can plan ahead.
  const [chosen, setChosen] = useState<number | null>(null);
  const sel = chosen !== null && chosen < run.map.length ? chosen : null;
  const chapter = CHAPTERS[run.chapter]!;
  const boss = foeDef(bossOf(run));
  const here = run.path.at(-1);
  const jitter = (i: number) => (((i * 37 + run.seed) % 7) - 3) * 0.9;
  const along = (row: number) => ((row + 0.5) / (ROWS + 1)) * 100;
  const across = (col: number, i: number) => ((col + 0.5) / COLS) * 100 + jitter(i);
  const lines = (wide: boolean) =>
    run.map.flatMap((room, i) =>
      room.next.map((n) => {
        const to = run.map[n]!;
        const a = [across(room.col, i), along(room.row)] as const;
        const b = [across(to.col, n), along(to.row)] as const;
        const walked = run.path.includes(i) && run.path.includes(n);
        const now = (i === here || (here === undefined && room.row === 0)) && open.includes(n);
        const p = wide ? [a[1], a[0], b[1], b[0]] : [a[0], 100 - a[1], b[0], 100 - b[1]];
        return (
          <line
            key={`${i}-${n}`}
            x1={p[0]}
            y1={p[1]}
            x2={p[2]}
            y2={p[3]}
            vectorEffect="non-scaling-stroke"
            className={cn(
              walked || now ? 'stroke-[#241a30]' : 'stroke-[#241a30]/55',
              walked ? 'stroke-[5]' : 'stroke-[3] [stroke-dasharray:5_5]',
            )}
          />
        );
      }),
    );
  const info = sel === null ? null : run.map[sel]!;
  const nameOf = (kind: keyof typeof t.rooms) =>
    kind === 'boss' ? `${t.rooms.boss}: ${boss.name[locale]}` : t.rooms[kind];

  return (
    <div className="absolute inset-0 grid grid-rows-[auto_minmax(0,1fr)_auto] gap-2">
      <h2
        data-game-focus
        tabIndex={-1}
        className="text-center outline-none text-lg leading-6 font-bold text-(--px-on-wood)"
      >
        {t.chapter(run.chapter + 1)}: {chapter.name[locale]}
      </h2>
      <div className={cn(sheetClass, 'min-h-0 px-1 py-2.5')}>
        <div className="relative size-full">
          {[false, true].map((wide) => (
            <svg
              key={String(wide)}
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              className={cn(
                'absolute inset-0 size-full',
                wide ? 'hidden duel-wide:block' : 'duel-wide:hidden',
              )}
            >
              {lines(wide)}
            </svg>
          ))}
          {run.map.map((room, i) => {
            const can = open.includes(i);
            const been = run.path.includes(i);
            const state = been ? t.roomDone : can ? t.roomInfo[room.kind] : t.roomFar;
            return (
              <button
                key={i}
                type="button"
                tabIndex={can ? 0 : -1}
                aria-pressed={sel === i}
                aria-label={`${t.row(room.row + 1)}, ${nameOf(room.kind)}, ${state}`}
                onClick={() => {
                  if (can && sel === i) onGo(i);
                  else setChosen(i);
                }}
                style={
                  {
                    '--a': `${across(room.col, i)}%`,
                    '--b': `${100 - along(room.row)}%`,
                    '--c': `${along(room.row)}%`,
                  } as React.CSSProperties
                }
                className={cn(
                  'absolute top-(--b) left-(--a) flex size-11 -translate-1/2 items-center justify-center rounded-full border-3 duel-wide:top-(--a) duel-wide:left-(--c)',
                  focusRing,
                  room.kind === 'boss' && 'size-14',
                  can
                    ? 'cursor-pointer border-[#241a30] bg-[#fff0b0] shadow-[0_0_0_4px_#e5ad42]'
                    : 'cursor-pointer border-transparent',
                  been && 'border-[#241a30] bg-[#b89f80]',
                  !can && !been && 'bg-[#d9bf98]',
                  sel === i && 'scale-115 bg-white shadow-[0_0_0_5px_#a63148]',
                )}
              >
                <Icon name={room.kind} scale={room.kind === 'boss' ? 1.8 : 1.4} />
              </button>
            );
          })}
        </div>
      </div>
      <div className={cn(sheetClass, 'flex min-h-22 items-center gap-3 p-3')}>
        {info ? (
          <>
            {info.kind === 'boss' && (
              <FoePicture id={bossOf(run)} className="max-h-16 w-auto! max-w-20" />
            )}
            <p className="min-w-0 flex-1 leading-snug">
              <b className="block">{nameOf(info.kind)}</b>
              {t.roomInfo[info.kind]}{' '}
              {open.includes(sel!)
                ? ''
                : run.path.includes(sel!)
                  ? `(${t.roomDone})`
                  : `(${t.roomFar})`}
            </p>
            {open.includes(sel!) && (
              <ActionButton className={cn(bigButtonClass, 'shrink-0')} onClick={() => onGo(sel!)}>
                {t.go}
              </ActionButton>
            )}
          </>
        ) : (
          <p className="leading-snug">
            <b className="block">{t.mapTitle}</b>
            {hint ?? chapter.text[locale]}
          </p>
        )}
      </div>
    </div>
  );
}
