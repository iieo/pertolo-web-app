'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { useReducedMotion } from './use-animation';
import type { Seat } from '../types';

/** Time to look at a move before the board turns around on one phone. */
const LOOK_MS = 1000;

/**
 * Who sits at the lower edge. Online that is always the own seat. On one phone the board either
 * stays (`fixed` is at the bottom) or turns to the person whose turn it is.
 */
export function useBottomSeat(
  seat: Seat,
  mode: 'local' | 'online',
  turning: boolean,
  fixed: Seat,
): Seat {
  const [shown, setShown] = useState(seat);
  useEffect(() => {
    if (shown === seat) return;
    const timer = setTimeout(() => setShown(seat), LOOK_MS);
    return () => clearTimeout(timer);
  }, [shown, seat]);
  if (mode === 'online') return seat;
  return turning ? shown : fixed;
}

/**
 * Moves its content along `path` (offsets from the final place, in SVG units) whenever `playKey`
 * changes to something other than null.
 */
export function Slide({
  playKey,
  path,
  stepMs = 220,
  children,
}: {
  playKey: string | number | null;
  path: readonly (readonly [number, number])[];
  stepMs?: number;
  children: React.ReactNode;
}) {
  const element = useRef<SVGGElement>(null);
  const reduced = useReducedMotion();
  const latest = useRef({ path, stepMs, reduced });
  useLayoutEffect(() => {
    latest.current = { path, stepMs, reduced };
  });
  useLayoutEffect(() => {
    const { path: points, stepMs: step, reduced: still } = latest.current;
    if (playKey === null || still || points.length < 1) return;
    const animation = element.current?.animate(
      [...points, [0, 0] as const].map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })),
      { duration: step * points.length, easing: 'ease-in-out' },
    );
    return () => animation?.cancel();
  }, [playKey]);
  return <g ref={element}>{children}</g>;
}
