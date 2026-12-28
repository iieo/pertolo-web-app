'use client';

import { panelClass, titleClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

import { currentStreak, formatDay } from '../../kit/daily';
import type { HomeProps } from '../../kit/define';
import type { DayKey } from '../../types';
import { EntryButton } from '../../kit/entry';
import { KIT_TEXTS } from '../../kit/i18n';
import { freshSeed } from '../../kit/random';
import { ANIMAL_ART, coral, frame, paintBoat, paintDiver, paintTreasure } from './art';
import { FINDS, HORNS } from './data';
import { gameTexts } from './i18n';
import { Picture } from './icons';
import { dailyRun, dayRule, newRun, noLevels, type Progress, type Run } from './save';

export default function Home({
  locale,
  progress,
  run,
  today,
  saved,
  open,
}: HomeProps<Progress, Run>) {
  const t = gameTexts[locale];
  // The big button goes on with the dive of the day then, so the own sea needs its own way in.
  const away = run !== null && run.day !== null && today !== null;
  const ownSea = (day: DayKey, seed = 0) => newRun({ progress, seed, today: day });
  const daily = today !== null && progress.daily?.day === today ? progress.daily : null;
  const streak = today === null ? 0 : currentStreak(progress.streak, today);
  const facts = [
    [t.coinWord, progress.coins.toLocaleString(locale === 'de' ? 'de-DE' : 'en-GB')],
    [t.statDives, String(progress.dives)],
    [t.statDeep, t.metres(progress.deepest)],
    [t.statBook, t.bookCount(progress.known.length, FINDS.length)],
    [t.hornWord, t.bookCount(progress.horns.length, HORNS)],
  ] as const;
  return (
    <>
      <section aria-labelledby="sea-log" className={cn(panelClass, 'flex flex-col gap-2')}>
        <h2 id="sea-log" className={cn(titleClass, 'text-xl leading-tight')}>
          {t.yours}
        </h2>
        {progress.dives === 0 && progress.known.length === 0 ? (
          <p className="text-base">{t.notYet}</p>
        ) : (
          <dl className="grid gap-1 text-lg">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4">
                <dt>{label}</dt>
                <dd className="font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {away && (
          <EntryButton
            title={t.ownSea}
            text={saved(ownSea(today))?.dive ? t.resume : t.toBoat}
            icon={<Picture scale={1} paint={paintBoat} />}
            onClick={() => open(ownSea(today, freshSeed()))}
          />
        )}
      </section>
      <section aria-labelledby="sea-daily" className={cn(panelClass, 'flex flex-col gap-2')}>
        <h2 id="sea-daily" className={cn(titleClass, 'text-xl leading-tight')}>
          {t.dailyTitle}
        </h2>
        {progress.rung ? (
          <>
            <p className="text-base leading-snug text-(--px-on-wood-soft)">{t.dailyText}</p>
            <EntryButton
              title={today ? formatDay(today, locale, { weekday: 'long' }) : t.dailyGo}
              text={
                today === null
                  ? ''
                  : saved(dailyRun(today))
                    ? t.resume
                    : daily
                      ? t.dailyBest(t.coins(daily.best))
                      : t.dayRules[dayRule(today)]
              }
              icon={<Picture scale={2} paint={() => paintTreasure('compass')} />}
              onClick={today ? () => open(dailyRun(today)) : undefined}
            />
            {streak > 0 && (
              <p className="text-base font-bold">{KIT_TEXTS[locale].streak(streak)}</p>
            )}
          </>
        ) : (
          <p className="text-base leading-snug">{t.dailyLocked}</p>
        )}
      </section>
    </>
  );
}

export function Illustration() {
  return (
    <span className="flex flex-col items-center gap-1">
      <Picture scale={2} paint={() => frame(ANIMAL_ART.jelly.paint(), 18)} />
      <Picture
        scale={3}
        paint={() => frame(paintDiver({ ...noLevels(), lamp: 1, suit: 2, fins: 1 }), 24)}
      />
      <span className="flex items-end gap-1">
        <Picture scale={2} paint={() => coral(3, 0)} />
        <Picture scale={2} paint={() => paintTreasure('gold')} />
      </span>
    </span>
  );
}
