'use client';

import { panelClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

import { currentStreak, formatDay, shiftDay, weekdayOf } from '../../kit/daily';
import type { HomeProps } from '../../kit/define';
import { EntryButton } from '../../kit/entry';
import { KIT_TEXTS } from '../../kit/i18n';
import { LevelGroup, Stars } from '../../kit/level-select';
import { freshSeed } from '../../kit/random';
import type { DayKey } from '../../types';
import { gameTexts } from './i18n';
import {
  dailyRun,
  endlessRun,
  openStory,
  type Progress,
  type Run,
  shiftRun,
  storyRun,
} from './save';
import { STORY } from './story';

export default function Home({
  locale,
  progress,
  best,
  today,
  saved,
  open,
}: HomeProps<Progress, Run>) {
  const t = gameTexts[locale];
  if (!today) return <div className={cn(panelClass, 'h-96')} />;
  const weekday = (day: DayKey, style: 'long' | 'short') =>
    formatDay(day, locale, { weekday: style });
  const monday = shiftDay(today, 1 - weekdayOf(today));
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(monday, i));
  const streak = currentStreak(progress.streak, today);
  const done = progress.days[today];
  const story = openStory(progress);
  const solved = (saved(endlessRun(0)) ?? progress.shift)?.solved;
  const record = best.main;

  return (
    <>
      <section className={cn(panelClass, 'flex flex-col gap-3')}>
        <EntryButton
          title={t.today}
          text={done ? t.todayDone : t.todayText(weekday(today, 'long'))}
          aside={done ? <Stars count={done} locale={locale} /> : null}
          onClick={done ? undefined : () => open(dailyRun(today))}
        />
        {streak > 0 && <p className="text-base">{KIT_TEXTS[locale].streak(streak)}</p>}
        <EntryButton
          title={t.endless}
          text={
            solved !== undefined
              ? t.endlessOn(solved)
              : record
                ? t.endlessBest(record)
                : t.endlessText
          }
          onClick={() => open(shiftRun(progress, freshSeed()))}
        />
      </section>
      <LevelGroup
        title={t.story}
        text={t.storyText}
        locale={locale}
        levels={STORY.map((_, i) => ({
          id: String(i),
          label: String(i + 1),
          state: progress.story[i] ? 'solved' : i === story ? 'open' : 'locked',
          stars: progress.story[i] ?? 0,
          current: i === story,
        }))}
        onSelect={(id) => open(storyRun(Number(id)))}
      />
      <LevelGroup
        title={t.week}
        text={t.weekText}
        locale={locale}
        open={false}
        levels={week.map((day) => ({
          id: day,
          label: weekday(day, 'short').slice(0, 2),
          state: progress.days[day] ? 'solved' : day > today ? 'locked' : 'open',
          stars: progress.days[day] ?? 0,
          current: day === today,
        }))}
        onSelect={(day) => open(dailyRun(day))}
      />
    </>
  );
}
