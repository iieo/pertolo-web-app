'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { panelClass, titleClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

import { currentStreak, formatDay, shiftDay } from '../../kit/daily';
import type { HomeProps } from '../../kit/define';
import { EntryButton } from '../../kit/entry';
import { KIT_TEXTS } from '../../kit/i18n';
import type { DayKey } from '../../types';
import { gameTexts } from './i18n';
import { PuzzleIcon, ShareButton } from './parts';
import { dateText, markText, shareText } from './results';
import {
  clampDay,
  crossRunFor,
  FIRST_DAY,
  isTouched,
  type Progress,
  type PuzzleKey,
  type Run,
  solvedKinds,
  sudokuRunFor,
  wordRunFor,
} from './save';
import type { Level } from './sudoku';

const focus =
  'focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-(--px-moon)';

export default function Home({
  locale,
  progress,
  setProgress,
  today,
  saved,
  open,
}: HomeProps<Progress, Run>) {
  const t = gameTexts[locale];
  const [picked, setPicked] = useState<DayKey | null>(null);
  if (!today) return <div className={cn(panelClass, 'h-96')} />;
  const now = clampDay(today);
  const day = picked && picked <= now ? picked : now;
  const done = progress.done[day] ?? {};
  const streak = currentStreak(progress.streak, today);

  /** Only the slot of `fresh` counts, so a sudoku need not be made for it. */
  const isStarted = (fresh: Run) => {
    const run = saved(fresh);
    return run !== null && isTouched(run);
  };
  const stateOf = (key: PuzzleKey, fresh: () => Run) => {
    const mark = done[key];
    if (mark !== undefined) return markText(key, mark, locale);
    return isStarted(fresh()) ? t.started : t.open;
  };
  const keys = (['w-', 's0', 's1', 's2', 'c-'] as const).map(
    (key) => (key.length === 2 && key.endsWith('-') ? `${key}${locale}` : key) as PuzzleKey,
  );

  return (
    <>
      <section className={cn(panelClass, 'flex flex-col gap-3')}>
        <div>
          <h2 className={cn(titleClass, 'text-2xl leading-tight')}>
            {day === today ? `${t.today}, ${dateText(day, locale)}` : dateText(day, locale, true)}
          </h2>
          <p className="mt-1 text-base leading-snug text-(--px-on-wood-soft)">
            {streak > 0 ? KIT_TEXTS[locale].streak(streak) : t.noStreak}
            {progress.streak.best > Math.max(1, streak) &&
              `. ${t.bestStreak(progress.streak.best)}`}
          </p>
        </div>
        {(['word', 'cross'] as const).map((kind) => {
          const key: PuzzleKey = `${kind === 'word' ? 'w' : 'c'}-${locale}`;
          const fresh = () =>
            kind === 'word' ? wordRunFor(day, locale) : crossRunFor(day, locale);
          const finished = done[key] !== undefined;
          return (
            <EntryButton
              key={kind}
              icon={<PuzzleIcon kind={kind} />}
              title={t[kind]}
              text={stateOf(key, fresh)}
              onClick={finished ? undefined : () => open(fresh())}
              className={kind === 'word' ? 'order-1' : 'order-3'}
            />
          );
        })}
        <div style={{ order: 2 }} className="flex flex-col gap-2 bg-(--px-wood-dark) p-2.5">
          <div className="flex items-center gap-3 px-0.5">
            <PuzzleIcon kind="sudoku" />
            <h3 className={cn(titleClass, 'text-xl')}>{t.sudoku}</h3>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {([0, 1, 2] as Level[]).map((level) => {
              const key: PuzzleKey = `s${level}`;
              const finished = done[key] !== undefined;
              return (
                <button
                  key={level}
                  type="button"
                  disabled={finished}
                  onClick={() => {
                    setProgress((old) => ({ ...old, level }));
                    open(sudokuRunFor(day, level));
                  }}
                  className={cn(tile(finished), 'flex-col gap-0.5 px-1 py-2 text-center')}
                >
                  <Label
                    title={t.levels[level]!}
                    state={
                      finished
                        ? markText(key, done[key]!, locale)
                        : isStarted({ kind: 'sudoku', day, level } as Run)
                          ? t.started
                          : t.open
                    }
                  />
                </button>
              );
            })}
          </div>
        </div>
        {keys.some((key) => done[key] !== undefined) && (
          <div style={{ order: 4 }}>
            <ShareButton
              locale={locale}
              text={shareText(
                progress,
                day,
                locale,
                keys,
                `${window.location.origin}/solo/tagesraetsel`,
              )}
            />
          </div>
        )}
      </section>
      <Calendar locale={locale} progress={progress} now={now} day={day} onPick={setPicked} />
    </>
  );
}

const tile = (finished: boolean) =>
  cn(
    'flex min-h-16 w-full items-center gap-3 px-3 py-2 text-left',
    focus,
    finished
      ? 'bg-(--px-wood-dark) text-(--px-on-wood)'
      : 'cursor-pointer bg-(--px-parchment) text-(--px-ink) active:translate-y-0.5',
  );

function Label({ title, state }: { title: string; state: string }) {
  return (
    <span className="min-w-0 flex-1">
      <span className={cn(titleClass, 'block text-xl leading-tight')}>{title}</span>
      <span className="block text-base leading-tight">{state}</span>
    </span>
  );
}

function Calendar({
  locale,
  progress,
  now,
  day,
  onPick,
}: {
  locale: HomeProps<Progress, Run>['locale'];
  progress: Progress;
  now: DayKey;
  day: DayKey;
  onPick: (day: DayKey) => void;
}) {
  const t = gameTexts[locale];
  const [month, setMonth] = useState(now.slice(0, 7));
  const first = `${month}-01`;
  const blanks = (new Date(`${first}T12:00:00Z`).getUTCDay() + 6) % 7;
  const days: DayKey[] = [];
  for (let d = first; d.startsWith(month); d = shiftDay(d, 1)) days.push(d);
  const format = (date: DayKey, options: Intl.DateTimeFormatOptions) =>
    formatDay(date, locale, options);
  const turn = (by: number) => setMonth(shiftDay(by < 0 ? first : days.at(-1)!, by).slice(0, 7));
  const arrow = cn(
    'flex size-11 cursor-pointer items-center justify-center disabled:cursor-default disabled:opacity-35',
    focus,
  );
  return (
    <section className={panelClass}>
      <h2 className={cn(titleClass, 'text-xl')}>{t.calendar}</h2>
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label={t.month.back}
          disabled={month <= FIRST_DAY.slice(0, 7)}
          onClick={() => turn(-1)}
          className={arrow}
        >
          <ChevronLeft size={24} strokeWidth={3} aria-hidden />
        </button>
        <p aria-live="polite" className="text-lg font-bold">
          {format(first, { month: 'long', year: 'numeric' })}
        </p>
        <button
          type="button"
          aria-label={t.month.next}
          disabled={month >= now.slice(0, 7)}
          onClick={() => turn(1)}
          className={arrow}
        >
          <ChevronRight size={24} strokeWidth={3} aria-hidden />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} aria-hidden className="pb-1 text-center text-base text-(--px-on-wood-soft)">
            {format(`2026-06-0${i + 1}`, { weekday: 'short' }).slice(0, 2)}
          </span>
        ))}
        {days.map((date, i) => {
          const later = date > now;
          const count = Object.values(solvedKinds(progress, date)).filter(Boolean).length;
          return (
            <button
              key={date}
              type="button"
              disabled={later}
              aria-pressed={date === day}
              aria-label={`${dateText(date, locale)}, ${later ? t.dayLater : t.dayDone(count)}`}
              onClick={() => onPick(date)}
              style={i === 0 ? { gridColumnStart: blanks + 1 } : undefined}
              className={cn(
                'flex h-12 flex-col items-center justify-center gap-1 text-lg leading-none font-bold',
                focus,
                later ? 'text-[#b39a80]' : 'cursor-pointer bg-(--px-wood-dark) text-(--px-on-wood)',
                date === day && 'bg-(--px-parchment) text-(--px-ink)',
              )}
            >
              {i + 1}
              <span aria-hidden className="flex h-1.5 gap-0.5">
                {Array.from({ length: count }, (_, k) => (
                  <span
                    key={k}
                    className={cn('size-1.5', date === day ? 'bg-(--px-leaf)' : 'bg-(--px-honey)')}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
