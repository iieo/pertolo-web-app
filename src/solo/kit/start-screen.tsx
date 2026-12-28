'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { useThemeColor } from '@/components/game/hooks';
import { SheetDialog } from '@/duels/kit/dialog';
import { bigButtonClass, NIGHT, sheetClass, titleClass, titleOnNightClass } from '@/duels/kit/look';
import { BackTo, NightPage } from '@/duels/kit/night-page';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import { soloInfo } from '../catalog';
import type { Locale } from '../types';
import { useToday } from './daily';
import type { SoloGame } from './define';
import { Notice } from './guard';
import { KIT_TEXTS } from './i18n';
import { SoloPicture } from './picture';
import { RulesText } from './rules';
import { replacesRun, type SaveData, savedRun } from './save';
import { SettingsPanel } from './settings-panel';

/** Explanation, the game's own part (levels, shop), settings, and one clear button to play. */
export function StartScreen({
  game,
  locale,
  data,
  saved,
  returned,
  onProgress,
  makeRun,
  onOpen,
  onStart,
}: {
  game: SoloGame;
  locale: Locale;
  data: SaveData<unknown, unknown>;
  /** False while the phone does not keep the data. */
  saved: boolean;
  /** Back from the game: the button that had the focus is gone. */
  returned: boolean;
  onProgress: (change: (old: unknown) => unknown) => void;
  makeRun: () => unknown;
  /** Goes on with the unfinished run in the same place, otherwise starts this one. */
  onOpen: (run: unknown) => void;
  /** Starts this run in any case. */
  onStart: (run: unknown) => void;
}) {
  const t = KIT_TEXTS[locale];
  const info = soloInfo(game.slug);
  const id = useId();
  const today = useToday();
  /** The new run that waits for a yes. */
  const [waiting, setWaiting] = useState<{ run: unknown } | null>(null);
  useThemeColor(NIGHT);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (returned) heading.current?.focus({ preventScroll: true });
  }, [returned]);
  const { Home, Illustration, StartChoice } = game;
  const { run, progress } = data;
  const startNew = (next: unknown) =>
    replacesRun(game.save, data, next) ? setWaiting({ run: next }) : onStart(next);

  // Whoever has played before looks for the levels, not for the explanation.
  const homeFirst = Home !== undefined && data.plays > 0;

  const rules = (
    <section
      key="rules"
      aria-labelledby={`${id}-rules`}
      className={cn(sheetClass, 'min-w-0 pt-9', homeFirst ? 'md:mt-4' : 'md:p-8 md:pt-11')}
    >
      <h2
        id={`${id}-rules`}
        className={cn(
          titleClass,
          'absolute -top-4 left-4 border-[3px] border-(--px-wood-dark) bg-(--px-wood) px-4 py-1.5 text-2xl leading-none text-(--px-on-wood) md:left-7',
        )}
      >
        {t.howTo}
      </h2>
      <RulesText
        game={game}
        locale={locale}
        picture={
          <div
            className={cn(
              'flex w-28 shrink-0 items-center justify-center border-[3px] border-(--px-wood-dark) p-1',
              !homeFirst && 'sm:w-40 lg:w-48',
            )}
            style={{ backgroundColor: info.surface }}
          >
            {Illustration ? <Illustration /> : <SoloPicture slug={game.slug} scale={3} />}
          </div>
        }
      />
    </section>
  );
  const own = Home && (
    <div key="home" className="flex min-w-0 flex-col gap-4">
      <Home
        locale={locale}
        progress={progress}
        setProgress={onProgress}
        run={run}
        best={data.best}
        today={today}
        saved={(like) => savedRun(game.save, data, like)}
        open={onOpen}
        startNew={startNew}
      />
    </div>
  );
  const best = data.best.main;
  const label =
    game.startLabel?.({ progress, run, locale, today }) ?? (run === null ? t.start : t.resume);

  const play = (
    // The bar sticks to the lower edge on phones, so it has to be the last one there.
    <div
      key="play"
      className="sticky bottom-0 z-10 order-last -mx-3 border-t-[3px] border-(--px-wood-light) bg-(--px-wood-dark) px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:static md:order-none md:mx-0 md:border-t-0 md:bg-transparent md:p-0"
    >
      {StartChoice && run === null && (
        <div className="mb-2">
          <StartChoice locale={locale} progress={progress} setProgress={onProgress} />
        </div>
      )}
      <div className="flex gap-2">
        <ActionButton
          className={cn(bigButtonClass, 'flex-1')}
          onClick={() => onOpen(run ?? makeRun())}
        >
          {label}
        </ActionButton>
        {run !== null && !game.homeStarts && (
          <ActionButton
            variant="plain"
            className={cn(bigButtonClass, 'flex-1')}
            onClick={() => startNew(makeRun())}
          >
            {t.newGame}
          </ActionButton>
        )}
      </div>
    </div>
  );

  return (
    <NightPage locale={locale}>
      <div className="mx-auto w-full max-w-5xl">
        <BackTo href="/solo">{t.back}</BackTo>
        <header className="mt-2 mb-7 px-1 duel-wide:mt-0">
          <h1
            ref={heading}
            tabIndex={-1}
            className={cn(
              titleOnNightClass,
              'outline-none text-4xl leading-none text-balance wrap-break-word sm:text-5xl lg:text-6xl',
            )}
          >
            {info.title[locale]}
          </h1>
          <p className="mt-2 text-lg leading-snug text-(--px-moon) lg:text-xl">
            {info.description[locale]} {t.minutes(info.minutes)}.
          </p>
          {game.score && best !== undefined && (
            <p className="mt-1 text-lg leading-snug font-bold text-(--px-honey)">
              {t.best(game.score.format(best, locale))}
            </p>
          )}
          <p role="status" className="text-lg leading-snug font-bold">
            {!saved && <span className="mt-2 block">{t.notSaved}</span>}
          </p>
        </header>

        {/* Two columns on big screens: the first part on the left, the others below each other. */}
        <main className="grid items-start gap-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:grid-rows-[auto_auto_1fr] md:gap-x-6 md:gap-y-4 md:*:first:row-span-3">
          {homeFirst ? [own, play, rules] : [rules, play, own]}
          <SettingsPanel locale={locale} />
        </main>
      </div>
      <SheetDialog
        open={waiting !== null}
        onOpenChange={(open) => !open && setWaiting(null)}
        title={t.newGameTitle}
        locale={locale}
        className="max-w-sm"
        footer={
          <>
            <ActionButton data-autofocus variant="plain" onClick={() => setWaiting(null)}>
              {t.cancel}
            </ActionButton>
            <ActionButton onClick={() => waiting && onStart(waiting.run)}>
              {t.newGameYes}
            </ActionButton>
          </>
        }
      >
        <p className="text-lg leading-snug">{t.newGameText}</p>
      </SheetDialog>
    </NightPage>
  );
}

/** Instead of the start screen when it cannot show the save. Nothing is deleted without a yes. */
export function BrokenStart({
  locale,
  onRetry,
  onReset,
}: {
  locale: Locale;
  onRetry: () => void;
  onReset: () => void;
}) {
  const t = KIT_TEXTS[locale];
  const [asking, setAsking] = useState(false);
  return (
    <NightPage locale={locale}>
      <BackTo href="/solo">{t.back}</BackTo>
      <main className="mx-auto w-full max-w-md py-10">
        <Notice as="h1" title={t.crashedTitle} text={t.homeCrashedText}>
          <ActionButton onClick={onRetry}>{t.retry}</ActionButton>
          <ActionButton variant="plain" onClick={() => setAsking(true)}>
            {t.reset}
          </ActionButton>
        </Notice>
      </main>
      <SheetDialog
        open={asking}
        onOpenChange={setAsking}
        title={t.resetTitle}
        locale={locale}
        className="max-w-sm"
        footer={
          <>
            <ActionButton data-autofocus onClick={() => setAsking(false)}>
              {t.cancel}
            </ActionButton>
            <ActionButton variant="plain" onClick={onReset}>
              {t.resetYes}
            </ActionButton>
          </>
        }
      >
        <p className="text-lg leading-snug">{t.resetText}</p>
      </SheetDialog>
    </NightPage>
  );
}
