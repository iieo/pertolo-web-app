'use client';

import { useEffect, useState } from 'react';

import { cn } from '@/lib/utils';

import { titleOnNightClass } from './look';

function format(seconds: number) {
  if (seconds < 60) return String(seconds);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Whole seconds until `deadline`, or null before the first tick. */
export function useSecondsLeft(deadline: number | null, clock: () => number): number | null {
  const [seconds, setSeconds] = useState<number | null>(null);
  useEffect(() => {
    if (deadline === null) return;
    const update = () => setSeconds(Math.max(0, Math.ceil((deadline - clock()) / 1000)));
    const first = setTimeout(update, 0);
    const timer = setInterval(update, 250);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [deadline, clock]);
  return deadline === null ? null : seconds;
}

/** Remaining time as large digits. The engine ends the time itself with `deadline` and `expire`. */
export function Countdown({
  deadline,
  clock,
  className,
}: {
  deadline: number | null;
  clock: () => number;
  className?: string;
}) {
  const seconds = useSecondsLeft(deadline, clock);
  return (
    <span role="timer" className={cn(titleOnNightClass, 'text-3xl leading-none', className)}>
      {seconds === null ? '' : format(seconds)}
    </span>
  );
}
