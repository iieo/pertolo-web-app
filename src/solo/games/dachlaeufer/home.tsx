'use client';

import { useEffect, useRef, useState } from 'react';

import { drawPixels } from '@/components/pixel/PixelBackdrop';
import type { Pixels } from '@/components/pixel/art/pixels';
import { panelClass, titleClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import { currentStreak } from '../../kit/daily';
import type { HomeProps } from '../../kit/define';
import { KIT_TEXTS } from '../../kit/i18n';
import { freshSeed } from '../../kit/random';
import { playSound } from '../../kit/settings';
import { paintCat, paintLantern, paintRunner } from './art';
import { DISTRICTS } from './engine';
import { gameTexts } from './i18n';
import { missionAt, PER_RANK, rankOf } from './missions';
import { CATS } from './pieces';
import {
  DAILY_BONUS,
  dailyRun,
  learn,
  newRun,
  outfitState,
  type Progress,
  type Run,
  wear,
} from './save';
import { OUTFITS, SKILLS } from './wardrobe';

const softClass = 'text-base leading-snug text-(--px-on-wood-soft)';

function Picture({ paint, scale = 2 }: { paint: () => Pixels; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(paint);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const picture = latest.current();
    drawPixels(canvas, picture);
    canvas.style.width = `${picture.w * scale}px`;
    canvas.style.height = `${picture.h * scale}px`;
  }, [scale]);
  return <canvas ref={ref} aria-hidden className="block shrink-0 [image-rendering:pixelated]" />;
}

function Folder({
  title,
  side,
  open,
  children,
}: {
  title: string;
  side?: string;
  open?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={open} className={cn(panelClass, 'group')}>
      <summary className="-m-2 flex min-h-11 cursor-pointer list-none items-center gap-3 p-2 focus-visible:outline-3 focus-visible:outline-(--px-moon) [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden
          className="size-3 shrink-0 -rotate-45 border-r-[3px] border-b-[3px] border-(--px-honey) group-open:rotate-45"
        />
        <span className={cn(titleClass, 'min-w-0 flex-1 text-xl leading-tight')}>{title}</span>
        {side && <span className="shrink-0 text-base font-bold">{side}</span>}
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

export default function Home({
  locale,
  progress,
  setProgress,
  today,
  saved,
  open,
  startNew,
}: HomeProps<Progress, Run>) {
  const t = gameTexts[locale];
  const kit = KIT_TEXTS[locale];
  const daily = today !== null && progress.daily?.day === today ? progress.daily : null;
  const streak = today === null ? 0 : currentStreak(progress.streak, today);
  const rank = rankOf(progress.done);
  /** The skill just learned: its button is gone, so the keyboard goes on at the word in its place. */
  const [bought, setBought] = useState<string | null>(null);
  const learned = useRef<HTMLParagraphElement>(null);
  useEffect(() => learned.current?.focus({ preventScroll: true }), [bought]);
  const continues = today !== null && saved(dailyRun(today)) !== null;

  return (
    <>
      <section aria-labelledby="roof-daily" className={cn(panelClass, 'flex flex-col gap-2')}>
        <h2 id="roof-daily" className={cn(titleClass, 'text-xl leading-tight')}>
          {t.dailyTitle}
        </h2>
        <p className={softClass}>{t.dailyText}</p>
        <p className="text-base font-bold">
          {daily ? t.dailyBest(daily.best) : t.dailyFirst(DAILY_BONUS)}
          {streak > 0 && <span className="block">{kit.streak(streak)}</span>}
        </p>
        <ActionButton
          variant="plain"
          disabled={today === null}
          onClick={() => today && open(dailyRun(today))}
        >
          {continues ? t.running : t.dailyGo}
        </ActionButton>
      </section>

      <section aria-labelledby="roof-tasks" className={cn(panelClass, 'flex flex-col gap-3')}>
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="roof-tasks" className={cn(titleClass, 'text-xl leading-tight')}>
            {t.missionsTitle}
          </h2>
          <p className="text-base font-bold">{t.rank(rank)}</p>
        </div>
        <ul className="flex flex-col gap-3">
          {progress.missions.map((active) => {
            const mission = missionAt(active.n);
            return (
              <li key={active.n} className="text-base leading-snug">
                <span className="font-bold">{t.mission(mission, t.districts)}</span>
                <span className="flex justify-between gap-3 text-(--px-on-wood-soft)">
                  <span>{mission.span === 'total' && t.progress(active.value, mission.goal)}</span>
                  <span>{t.pays(mission.pay)}</span>
                </span>
                {mission.span === 'total' && (
                  <span aria-hidden className="mt-1 block h-2 bg-(--px-wood-dark)">
                    <span
                      className="block h-full bg-(--px-honey)"
                      style={{ width: `${(active.value / mission.goal) * 100}%` }}
                    />
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <p className={softClass}>{t.rankText(PER_RANK - (progress.done % PER_RANK))}</p>
      </section>

      <Folder title={t.skillsTitle} side={t.lanterns(progress.lanterns)} open>
        <ul className="flex flex-col gap-3">
          {SKILLS.map(({ id, price }) => {
            const own = progress.skills.includes(id);
            const missing = price - progress.lanterns;
            const { name, text } = t.skills[id];
            return (
              <li key={id} className="flex items-center justify-between gap-3">
                <div className="min-w-0 text-base leading-snug">
                  <h3 className="font-bold">{name}</h3>
                  <p className="text-(--px-on-wood-soft)">{text}</p>
                </div>
                {own ? (
                  <p
                    ref={id === bought ? learned : undefined}
                    tabIndex={id === bought ? -1 : undefined}
                    className="shrink-0 text-base font-bold text-(--px-honey) focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--px-moon)"
                  >
                    {t.learned}
                  </p>
                ) : missing > 0 ? (
                  <p className="w-32 shrink-0 text-right text-base">{t.missing(missing)}</p>
                ) : (
                  <ActionButton
                    aria-label={`${name}: ${t.buy(price)}`}
                    className="w-32 shrink-0 px-2 text-base"
                    onClick={() => {
                      playSound('good');
                      setProgress((old) => learn(old, id));
                      setBought(id);
                    }}
                  >
                    {t.buy(price)}
                  </ActionButton>
                )}
              </li>
            );
          })}
        </ul>
      </Folder>

      <Folder title={t.clothesTitle} side={`${progress.outfits.length}/${OUTFITS.length}`}>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {OUTFITS.map((outfit) => {
            const state = outfitState(progress, outfit.id);
            const worn = progress.outfit === outfit.id;
            const note = worn
              ? t.wearing
              : state === 'owned'
                ? t.wear
                : state === 'free'
                  ? t.take
                  : outfit.price !== undefined
                    ? state === 'price'
                      ? t.buy(outfit.price)
                      : t.missing(outfit.price - progress.lanterns)
                    : outfit.rank !== undefined
                      ? t.needsRank(outfit.rank)
                      : t.needsCats(outfit.cats ?? 0);
            return (
              <li key={outfit.id}>
                <button
                  type="button"
                  aria-pressed={worn}
                  disabled={state === 'locked'}
                  onClick={() => {
                    if (worn) return;
                    playSound(state === 'owned' ? 'flip' : 'good');
                    setProgress((old) => wear(old, outfit.id));
                  }}
                  className={cn(
                    'flex h-full w-full flex-col items-center gap-1 px-1 pt-2 pb-2 text-center text-base leading-tight focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--px-moon)',
                    state === 'locked'
                      ? 'cursor-not-allowed bg-(--px-wood-dark)/60 text-(--px-on-wood-soft)'
                      : 'cursor-pointer bg-(--px-wood-dark) active:translate-y-0.5',
                    worn && 'ring-3 ring-(--px-honey)',
                  )}
                >
                  <Picture paint={() => paintRunner(outfit, 'run', 1)} />
                  <span className="font-bold">{t.outfits[outfit.id]}</span>
                  <span>{note}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Folder>

      <Folder title={t.catsTitle} side={`${progress.cats.length}/${CATS}`}>
        <p className={cn(softClass, 'mb-3')}>{t.catsText}</p>
        <ul className="grid grid-cols-3 gap-2">
          {Array.from({ length: CATS }, (_, cat) => {
            const known = progress.cats.includes(cat);
            return (
              <li
                key={cat}
                className="flex flex-col items-center gap-1 bg-(--px-wood-dark) p-2 text-center text-base leading-tight"
              >
                <Picture key={String(known)} paint={() => paintCat(cat, known)} />
                {known ? (
                  t.catNames[cat]
                ) : (
                  <>
                    <span aria-hidden>?</span>
                    <span className="sr-only">{t.unknownCat}</span>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </Folder>

      {progress.place > 0 && (
        <Folder title={t.startTitle}>
          <p className={cn(softClass, 'mb-3')}>{t.startText}</p>
          <div className="flex flex-col gap-2">
            {t.districts.slice(0, DISTRICTS).map((name, i) => {
              if (i > progress.place)
                return (
                  <p
                    key={name}
                    className="flex min-h-12 items-center justify-between gap-3 bg-(--px-ink)/40 px-3 text-base"
                  >
                    <span className="font-bold">{name}</span>
                    <span className="text-right">{t.locked}</span>
                  </p>
                );
              return (
                <ActionButton
                  key={name}
                  variant="plain"
                  aria-label={t.startAt(name)}
                  className="justify-start"
                  onClick={() =>
                    startNew({
                      ...newRun({ progress, seed: freshSeed(), today: today ?? '2026-01-01' }),
                      from: i,
                    })
                  }
                >
                  {name}
                </ActionButton>
              );
            })}
          </div>
        </Folder>
      )}
    </>
  );
}

export function Illustration() {
  return (
    <span className="flex items-end">
      <Picture paint={() => paintRunner(OUTFITS[0]!, 'jump')} scale={3} />
      <Picture paint={() => paintLantern(0)} />
    </span>
  );
}
