'use client';

import { cn } from '@/lib/utils';

import { SEATS, type Seat } from '../types';
import { nameFieldClass, titleClass } from './look';
import { SEAT_COLORS, SEAT_FG, SeatMark } from './seats';

/** Both names with shape and score. Whoever may act has a filled field in their colour. */
export function TurnBar({
  names,
  active,
  scores,
  status,
  spoken = null,
  hideStatus = false,
  statusRef,
}: {
  names: readonly [string, string];
  active: readonly Seat[];
  scores: readonly [number | string, number | string] | null;
  status: string;
  spoken?: string | null;
  hideStatus?: boolean;
  statusRef?: React.Ref<HTMLParagraphElement>;
}) {
  return (
    <div className="flex w-full flex-col gap-1 duel-wide:gap-2">
      <div className="grid grid-cols-2 gap-2 duel-wide:grid-cols-1 [@media(max-height:32rem)]:duel-wide:group-has-data-result/side:grid-cols-2">
        {SEATS.map((seat) => {
          const on = active.includes(seat);
          return (
            <div
              key={seat}
              data-active={on || undefined}
              className={nameFieldClass}
              style={
                on
                  ? ({ '--face': SEAT_COLORS[seat], color: SEAT_FG } as React.CSSProperties)
                  : undefined
              }
            >
              <SeatMark seat={seat} size={18} fill={on ? SEAT_FG : SEAT_COLORS[seat]} />
              <span className="min-w-0 flex-1 truncate">{names[seat]}</span>
              {scores && <span className={cn(titleClass, 'shrink-0 text-xl')}>{scores[seat]}</span>}
            </div>
          );
        })}
      </div>
      <p
        ref={statusRef}
        tabIndex={-1}
        role="status"
        className={
          hideStatus
            ? 'sr-only'
            : 'flex min-h-7 items-center justify-center text-center text-base leading-tight font-medium text-balance text-white outline-none duel-wide:min-h-10 duel-wide:justify-start duel-wide:text-left'
        }
      >
        {spoken === null ? (
          status
        ) : (
          <>
            <span className="sr-only">{spoken}</span>
            <span aria-hidden>{status}</span>
          </>
        )}
      </p>
    </div>
  );
}
