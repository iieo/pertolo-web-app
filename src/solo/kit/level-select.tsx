'use client';

import { panelClass, titleClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

import type { Locale } from '../types';
import { KIT_TEXTS } from './i18n';

const STAR = [
  '....#....',
  '....#....',
  '...###...',
  '#########',
  '.#######.',
  '..#####..',
  '..#####..',
  '.###.###.',
  '.#.....#.',
];

/** Earned stars are filled, the others only have a dark shape. */
export function Stars({
  count,
  of = 3,
  size = 16,
  locale,
}: {
  count: number;
  of?: number;
  size?: number;
  /** With a language the stars are read out loud, without one they are decoration. */
  locale?: Locale;
}) {
  return (
    <span
      className="flex gap-0.5"
      role={locale && 'img'}
      aria-label={locale && KIT_TEXTS[locale].stars(count, of)}
      aria-hidden={locale ? undefined : true}
    >
      {Array.from({ length: of }, (_, i) => (
        <svg key={i} viewBox="0 0 9 9" width={size} height={size} shapeRendering="crispEdges">
          {STAR.flatMap((row, y) =>
            [...row].map((dot, x) =>
              dot === '#' ? (
                <rect
                  key={`${x}${y}`}
                  x={x}
                  y={y}
                  width={1}
                  height={1}
                  fill={i < count ? (y < 4 ? '#f8d26c' : '#e5ad42') : '#1d1416'}
                />
              ) : null,
            ),
          )}
        </svg>
      ))}
    </span>
  );
}

export interface LevelTile {
  id: string;
  /** Short text on the tile, usually a number. */
  label: string;
  state: 'open' | 'locked' | 'solved';
  stars?: number;
  /** Where the next game would start. */
  current?: boolean;
}

/**
 * One chapter with its levels as tiles, folded unless `open`. Give all chapters the same `group`, so
 * only one is open at a time. Locked levels stay visible and say so.
 */
export function LevelGroup({
  title,
  text,
  levels,
  locale,
  open = true,
  group,
  onSelect,
}: {
  open?: boolean;
  group?: string;
  title: string;
  text?: string;
  levels: readonly LevelTile[];
  locale: Locale;
  onSelect: (id: string) => void;
}) {
  const t = KIT_TEXTS[locale];
  const rated = levels.some((level) => level.stars !== undefined);
  const earned = levels.reduce((sum, level) => sum + (level.stars ?? 0), 0);
  return (
    <details open={open} name={group} className={cn(panelClass, 'group')}>
      <summary className="-m-2 flex min-h-11 cursor-pointer list-none items-center gap-3 p-2 focus-visible:outline-3 focus-visible:outline-(--px-moon) [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden
          className="size-3 shrink-0 -rotate-45 border-r-[3px] border-b-[3px] border-(--px-honey) group-open:rotate-45"
        />
        <span className={cn(titleClass, 'min-w-0 flex-1 text-xl leading-tight')}>{title}</span>
        {rated && (
          <span className="flex shrink-0 items-center gap-1.5 text-base font-bold">
            <Stars count={1} of={1} />
            {t.starsOf(earned, levels.length * 3)}
          </span>
        )}
      </summary>
      {text && <p className="mt-2 text-base leading-snug text-(--px-on-wood-soft)">{text}</p>}
      <ul className="mt-3 grid grid-cols-5 gap-2">
        {levels.map((level) => {
          const locked = level.state === 'locked';
          const state = locked
            ? t.locked
            : level.state === 'open'
              ? t.open
              : level.stars === undefined
                ? t.solved
                : t.stars(level.stars, 3);
          return (
            <li key={level.id}>
              <button
                type="button"
                disabled={locked}
                aria-current={level.current ? 'step' : undefined}
                aria-label={`${t.level(level.label)}, ${state}`}
                onClick={() => onSelect(level.id)}
                className={cn(
                  titleClass,
                  'flex h-14 w-full flex-col items-center justify-center gap-1 text-xl leading-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--px-moon)',
                  locked
                    ? 'cursor-not-allowed bg-(--px-wood-dark)/60 text-[#b39a80]'
                    : 'cursor-pointer active:translate-y-0.5',
                  level.state === 'solved' && 'bg-(--px-wood-dark) text-(--px-on-wood)',
                  level.state === 'open' && 'bg-(--px-parchment) text-(--px-ink)',
                  level.current && 'ring-3 ring-(--px-honey)',
                )}
              >
                {level.label}
                {level.state === 'solved' && level.stars !== undefined && (
                  <Stars count={level.stars} size={12} />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
