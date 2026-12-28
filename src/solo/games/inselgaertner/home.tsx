'use client';

import { panelClass, titleClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

import { currentStreak } from '../../kit/daily';
import type { HomeProps } from '../../kit/define';
import { EntryButton } from '../../kit/entry';
import { KIT_TEXTS } from '../../kit/i18n';
import { LevelGroup } from '../../kit/level-select';
import { freshSeed } from '../../kit/random';
import { gameTexts, GUESTS } from './i18n';
import { ISLANDS } from './islands';
import { Guest } from './parts';
import {
  dailyRun,
  FREE_NEEDS,
  freeRun,
  GOALS,
  isOpen,
  islandRun,
  type Progress,
  type Run,
  starSum,
} from './save';

export default function Home({ locale, progress, best, today, open }: HomeProps<Progress, Run>) {
  const t = gameTexts[locale];
  if (!today) return <div className={cn(panelClass, 'h-96')} />;
  const done = progress.days[today];
  const streak = currentStreak(progress.streak, today);
  const free = starSum(progress) >= FREE_NEEDS;
  const current = ISLANDS.findIndex((_, i) => isOpen(progress, i) && !progress.stars[i]);

  return (
    <>
      <section className={cn(panelClass, 'flex flex-col gap-3')}>
        <EntryButton
          title={t.daily}
          text={done === undefined ? t.dailyOpen : t.dailyDone(done)}
          onClick={() => open(dailyRun(today))}
        />
        {streak > 0 && <p className="text-base">{KIT_TEXTS[locale].streak(streak)}</p>}
        <EntryButton
          title={t.freeIsle}
          text={!free ? t.freeLocked(FREE_NEEDS) : best.free ? t.freeBest(best.free) : t.freeText}
          onClick={free ? () => open(freeRun(freshSeed())) : undefined}
        />
      </section>
      <LevelGroup
        title={t.islands}
        text={t.islandsText}
        locale={locale}
        levels={ISLANDS.map((_, i) => ({
          id: String(i),
          label: String(i + 1),
          state: progress.stars[i] ? 'solved' : isOpen(progress, i) ? 'open' : 'locked',
          stars: progress.stars[i] ?? 0,
          current: i === current,
        }))}
        onSelect={(id) => open(islandRun(Number(id), freshSeed()))}
      />
      <section className={panelClass}>
        <h2 className={cn(titleClass, 'text-xl')}>{t.guests}</h2>
        <p className="mt-1 text-base">{t.guestsText}</p>
        <ul className="mt-3 grid gap-2 min-[560px]:grid-cols-2">
          {GOALS.map((goal) => {
            const here = progress.goals.includes(goal);
            return (
              <li key={goal} className="flex items-center gap-3 text-base leading-snug">
                <Guest goal={goal} here={here} locale={locale} />
                <span>
                  {GUESTS[goal][locale].goal}
                  {here && (
                    <strong className="block">{`${GUESTS[goal][locale].name} ${t.guestHere}`}</strong>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
