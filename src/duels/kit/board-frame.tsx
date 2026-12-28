'use client';

import { type RefObject, useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

/**
 * Fills the room the game screen gives to the board. `controls` (buttons, dice, hand cards) sit
 * below the board on upright screens and beside it on low, wide ones. `aside` works the same way on
 * the other side, for example a small second board.
 */
export function BoardLayout({
  aside,
  controls,
  children,
  className,
}: {
  aside?: React.ReactNode;
  controls?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex h-full min-h-0 w-full min-w-0 flex-col items-stretch gap-2 duel-wide:flex-row duel-wide:gap-4',
        className,
      )}
    >
      {aside && <div className="flex shrink-0 flex-col items-center justify-center">{aside}</div>}
      <div className="flex min-h-0 min-w-0 flex-1">{children}</div>
      {controls && (
        <div className="flex shrink-0 flex-col items-center justify-center gap-2">{controls}</div>
      )}
    </div>
  );
}

/**
 * Keeps its content at a fixed aspect ratio and as large as the remaining space allows, centred, in
 * portrait and landscape. The parent needs a height, which BoardLayout and the game screen give.
 * Inside, 1cqw is one percent of the board width.
 */
export function BoardFrame({
  ratio = 1,
  maxWidth = 720,
  className,
  children,
}: {
  /** Width divided by height. */
  ratio?: number;
  /** In px. */
  maxWidth?: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-full min-h-0 w-full min-w-0 flex-1 items-center justify-center [container-type:size]">
      <div
        className={cn('relative shrink-0 [container-type:inline-size]', className)}
        style={{
          width: `min(100cqw, calc(100cqh * ${ratio}), ${maxWidth}px)`,
          aspectRatio: String(ratio),
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** Size of an element in px, for canvas boards. Zero before the first measurement. */
export function useSize(ref: RefObject<HTMLElement | null>): { width: number; height: number } {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setSize((old) => (old.width === width && old.height === height ? old : { width, height }));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}
