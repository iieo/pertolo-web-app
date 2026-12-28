import { useEffect, useSyncExternalStore } from 'react';
import { z } from 'zod';

import type { DayKey, Locale } from '../types';

const DAY_MS = 86_400_000;

/** The calendar day on this phone. Days change at local midnight, also when the clocks change. */
export function dayKey(date: Date = new Date()): DayKey {
  const pad = (n: number, length = 2) => String(n).padStart(length, '0');
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Whole days since 2026-01-01. Good as the number of a daily puzzle. */
export function dayNumber(key: DayKey): number {
  const [year, month, day] = key.split('-').map(Number) as [number, number, number];
  return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(2026, 0, 1)) / DAY_MS);
}

/** The day `by` days later, or earlier with a negative number. */
export function shiftDay(key: DayKey, by: number): DayKey {
  const [year, month, day] = key.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(year, month - 1, day + by)).toISOString().slice(0, 10);
}

/** 1 on Monday, 7 on Sunday. */
export const weekdayOf = (key: DayKey): number =>
  ((new Date(`${key}T12:00:00Z`).getUTCDay() + 6) % 7) + 1;

/** Date for people, for example `formatDay(day, locale, { weekday: 'long' })`. */
export const formatDay = (
  key: DayKey,
  locale: Locale,
  options: Intl.DateTimeFormatOptions,
): string =>
  new Date(`${key}T12:00:00Z`).toLocaleDateString(locale === 'de' ? 'de-DE' : 'en-GB', {
    timeZone: 'UTC',
    ...options,
  });

export const dayKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Days in a row. Keep it in the progress of the game. */
export const streakSchema = z.object({
  last: dayKeySchema.nullable(),
  count: z.number().int().min(0),
  best: z.number().int().min(0),
});
export type Streak = z.infer<typeof streakSchema>;

export const NO_STREAK: Streak = { last: null, count: 0, best: 0 };

/**
 * Call it when the puzzle of `today` is done. A day counts once. One day back happens on journeys
 * and changes nothing. Further back means the clock was wrong before, so the streak goes on from
 * the real day instead of waiting for a day that is years away.
 */
export function addDay(streak: Streak, today: DayKey): Streak {
  if (streak.last === null) return { last: today, count: 1, best: Math.max(1, streak.best) };
  const gap = dayNumber(today) - dayNumber(streak.last);
  if (gap === 0 || gap === -1) return streak;
  if (gap < 0) return { ...streak, last: today };
  const count = gap === 1 ? streak.count + 1 : 1;
  return { last: today, count, best: Math.max(count, streak.best) };
}

/** What to show: a missed day ends the streak, today still being open does not. */
export function currentStreak(streak: Streak, today: DayKey): number {
  if (streak.last === null) return 0;
  return dayNumber(today) - dayNumber(streak.last) <= 1 ? streak.count : 0;
}

/** Marks a run whose daily puzzle was opened on its own day. Goes into the schema of the run. */
export const onTimeSchema = z.literal(true).optional();

/**
 * The day a daily puzzle counts for: its own when it was opened in time, even if it is solved after
 * midnight. A streak that is already further must not go back.
 */
export const countedDay = (
  run: { day: DayKey | null; onTime?: true },
  streak: Streak,
  now: DayKey = dayKey(),
): DayKey =>
  run.day && run.onTime && (streak.last === null || run.day >= streak.last) ? run.day : now;

/** Sets the mark while the day of the puzzle is today. It is saved, so a reload does not lose it. */
export function useOnTime<R extends { day: DayKey | null; onTime?: true }>(
  run: R,
  setRun: (change: (old: R) => R) => void,
): void {
  const { day, onTime } = run;
  useEffect(() => {
    if (day && !onTime && day === dayKey()) setRun((old) => ({ ...old, onTime: true }));
  }, [day, onTime, setRun]);
}

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 30_000);
  document.addEventListener('visibilitychange', onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onChange);
  };
}

/** Today, also after midnight with the page open. null on the server and in the first picture. */
export function useToday(): DayKey | null {
  return useSyncExternalStore(
    subscribe,
    () => dayKey(),
    () => null,
  );
}
