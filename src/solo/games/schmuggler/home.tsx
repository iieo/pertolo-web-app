'use client';

import { panelClass, titleClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import { currentStreak } from '../../kit/daily';
import type { HomeProps } from '../../kit/define';
import { KIT_TEXTS } from '../../kit/i18n';
import { LevelGroup } from '../../kit/level-select';
import { gameTexts } from './i18n';
import { CHAPTER_SIZE, chapterOf } from './levels';
import {
  isDone,
  isOpen,
  nextLevel,
  type Progress,
  type Run,
  starCount,
  startLevel,
  startTrip,
} from './save';

export default function Home({
  locale,
  progress,
  run,
  today,
  saved,
  open,
}: HomeProps<Progress, Run>) {
  const t = gameTexts[locale];
  const current = run && !run.trip ? run.level : nextLevel(progress);
  const best = today !== null && progress.trip?.day === today ? progress.trip.best : null;
  const streak = today === null ? 0 : currentStreak(progress.streak, today);
  const onTrip = today !== null && saved(startTrip(today)) !== null;
  return (
    <>
      {t.chapters.map((chapter, i) => (
        <LevelGroup
          key={chapter.title}
          group="chapters"
          title={chapter.title}
          text={chapter.text}
          locale={locale}
          open={chapterOf(current) === i}
          levels={Array.from({ length: CHAPTER_SIZE }, (_, k) => {
            const n = i * CHAPTER_SIZE + k + 1;
            return {
              id: String(n),
              label: String(n),
              state: isDone(progress, n) ? 'solved' : isOpen(progress, n) ? 'open' : 'locked',
              stars: starCount(progress.stars[n] ?? 0),
              current: n === current,
            };
          })}
          onSelect={(id) => open(startLevel(Number(id)))}
        />
      ))}
      <section aria-labelledby="smuggler-trip" className={cn(panelClass, 'flex flex-col gap-2')}>
        <h2 id="smuggler-trip" className={cn(titleClass, 'text-xl leading-tight')}>
          {t.tripName}
        </h2>
        <p className="text-base leading-snug text-(--px-on-wood-soft)">{t.tripText}</p>
        {(best !== null || streak > 0) && (
          <p className="text-base font-bold">
            {best !== null && t.tripBest(t.time(best))}
            {streak > 0 && <span className="block">{KIT_TEXTS[locale].streak(streak)}</span>}
          </p>
        )}
        <ActionButton
          variant="plain"
          disabled={today === null}
          onClick={() => today && open(startTrip(today))}
        >
          {onTrip ? t.resumeTrip : t.tripGo}
        </ActionButton>
      </section>
    </>
  );
}
