'use client';

import { cn } from '@/lib/utils';

import type { Locale } from '../types';
import { boxPath } from './pixel-path';

const INK = '#241A30';

const PIPS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [26, 26],
    [50, 50],
    [74, 74],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [27, 27],
    [73, 27],
    [50, 50],
    [27, 73],
    [73, 73],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

const LABELS = {
  de: { die: 'Würfel', hidden: 'Würfel, verdeckt', held: 'behalten' },
  en: { die: 'Die', hidden: 'Die, hidden', held: 'kept' },
};

/**
 * One die. `value` null shows it face down. With `onClick` it is a toggle button for keeping it;
 * a kept die gets a frame and moves up, so colour is not the only sign. Change `rollKey` with every
 * throw to make it tumble.
 */
export function Die({
  value,
  size = 56,
  held = false,
  disabled = false,
  rollKey,
  fill = '#FFFBEF',
  onClick,
  locale,
  className,
}: {
  value: number | null;
  size?: number;
  held?: boolean;
  disabled?: boolean;
  rollKey?: string | number;
  fill?: string;
  onClick?: () => void;
  locale: Locale;
  className?: string;
}) {
  const t = LABELS[locale];
  const label = value === null ? t.hidden : `${t.die} ${value}${held ? `, ${t.held}` : ''}`;
  const face = (
    <svg
      key={rollKey}
      viewBox="0 0 100 100"
      width="100%"
      height="100%"
      shapeRendering="crispEdges"
      role={onClick ? undefined : 'img'}
      aria-label={onClick ? undefined : label}
      aria-hidden={onClick ? true : undefined}
      className={
        rollKey === undefined ? undefined : 'motion-safe:animate-[duel-roll_420ms_ease-out]'
      }
    >
      <path d={boxPath(2, 2, 96, 96, 5)} fill={INK} />
      <path d={boxPath(7, 7, 86, 86, 5)} fill={fill} />
      <path d="M17 88h66v5h-66z" fill={INK} opacity="0.25" />
      {value === null ? (
        <text x="50" y="68" textAnchor="middle" fontSize="52" fontWeight="700" fill={INK}>
          ?
        </text>
      ) : (
        (PIPS[value] ?? []).map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x - 9} y={y - 9} width="18" height="18" fill={INK} />
        ))
      )}
    </svg>
  );
  const box = cn(
    'block shrink-0 transition-transform duration-150 motion-reduce:transition-none',
    held && '-translate-y-1.5 outline-4 outline-offset-2 outline-white outline-solid',
    className,
  );
  if (!onClick) {
    return (
      <span className={box} style={{ width: size, height: size }}>
        {face}
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-label={value === null ? t.hidden : `${t.die} ${value}`}
      aria-pressed={held}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        box,
        'focus-visible:outline-4 focus-visible:outline-dashed focus-visible:outline-white',
      )}
      style={{ width: size, height: size }}
    >
      {face}
    </button>
  );
}
