'use client';

import { useEffect, useRef } from 'react';

import { PixelBackdrop } from '@/components/pixel';
import { useScrollLock, useThemeColor } from '@/components/game/hooks';
import { cn } from '@/lib/utils';

import type { Locale, Seat } from '../types';
import { KIT_TEXTS } from './i18n';
import { bigButtonClass, NIGHT, sheetClass, titleClass } from './look';
import { NextButton } from './next-button';
import { SEAT_COLORS, SEAT_FG, SeatMark } from './seats';

/** Hides everything until the right person holds the phone. */
export function Cover({
  seat,
  name,
  locale,
  onReady,
}: {
  seat: Seat;
  name: string;
  locale: Locale;
  onReady: () => void;
}) {
  useScrollLock();
  useThemeColor(NIGHT);
  const t = KIT_TEXTS[locale];
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    <main
      lang={locale}
      className="fixed inset-0 z-30 flex h-dvh touch-manipulation flex-col items-center justify-center overflow-hidden px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-center select-none"
      // Opaque before the picture is painted, so nothing of the last turn shines through.
      style={{ backgroundColor: NIGHT }}
    >
      <div className="absolute inset-0">
        <PixelBackdrop skyline={0.66} />
      </div>
      <div
        className={cn(
          sheetClass,
          'flex max-h-full w-full max-w-md flex-col items-center gap-5 duel-wide:gap-3',
        )}
      >
        <span
          className="flex size-20 items-center justify-center border-4 border-(--px-ink) duel-wide:size-14 lg:duel-wide:size-20"
          style={{ backgroundColor: SEAT_COLORS[seat] }}
        >
          <SeatMark seat={seat} size={44} fill={SEAT_FG} />
        </span>
        <h1
          ref={heading}
          tabIndex={-1}
          className={cn(
            titleClass,
            'max-w-full text-3xl leading-tight text-balance wrap-break-word outline-none md:text-4xl',
          )}
        >
          {t.coverTitle(name)}
        </h1>
        <p className="text-lg leading-snug text-balance">{t.coverHint(name)}</p>
        <NextButton
          onClick={onReady}
          className={cn(bigButtonClass, 'w-full max-w-full wrap-anywhere')}
        >
          {t.coverButton(name)}
        </NextButton>
      </div>
    </main>
  );
}
