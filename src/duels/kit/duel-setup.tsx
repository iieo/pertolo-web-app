'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import { createRoom } from '@/app/(app)/duels/room/actions';
import { cn } from '@/lib/utils';

import { duelInfo } from '../catalog';
import { defaultOptions, distinctName, MAX_NAME_LENGTH, normalizeName } from '../core';
import { ONLINE_ENABLED } from '../online';
import { SEATS, type DuelOptions, type Locale } from '../types';
import { Choice, LanguageChoice } from './choice';
import type { DuelClient } from './define';
import { KIT_TEXTS } from './i18n';
import { setLocale } from './locale';
import {
  bigButtonClass,
  panelClass,
  sheetClass,
  surfaceOf,
  textButtonClass,
  titleClass,
  titleOnNightClass,
} from './look';
import { jumpTo } from './jump';
import { storeNames, useStoredNames } from './names';
import { BackTo, NightPage } from './night-page';
import { errorKeyOrNetwork } from './online-errors';
import { DuelPicture } from './picture';
import { RulesText } from './rules';
import { SeatMark } from './seats';
import { readSeen } from './seen';
import { setSound, useSound } from './sound';
import { ActionButton, textFieldClass } from './ui';

const startClass = cn(bigButtonClass, 'min-w-0 flex-1 px-2 text-lg leading-tight');

export function DuelSetup({
  game,
  locale,
  focusFirst,
  onStart,
}: {
  game: DuelClient;
  locale: Locale;
  /** A game was just left, so the focus needs a new place. */
  focusFirst: boolean;
  onStart: (names: readonly [string, string], options: DuelOptions) => void;
}) {
  const t = KIT_TEXTS[locale];
  const info = duelInfo(game.slug);
  const texts = game.texts[locale];
  const { engine, Illustration } = game;
  const router = useRouter();
  const names = useStoredNames();
  const sound = useSound();
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusFirst) heading.current?.focus({ preventScroll: true });
  }, [focusFirst]);
  const [chosen, setChosen] = useState<DuelOptions>({});
  const options = { ...defaultOptions(engine, locale), ...chosen };
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canGoOnline = ONLINE_ENABLED && info.online;
  const nameOf = (seat: 0 | 1) => normalizeName(names[seat]) ?? t.defaultName(seat + 1);

  const startLocal = () => {
    const first = nameOf(0);
    onStart([first, distinctName(nameOf(1), first)], options);
  };

  const startOnline = async () => {
    if (opening) return;
    setOpening(true);
    setError(null);
    try {
      const created = await createRoom(game.slug, nameOf(0), options, readSeen(game.slug));
      if (created.success) {
        router.push(`/duels/room/${created.data.code}`);
        return;
      }
      setError(t.errors[created.error] ?? t.errors.SERVER_ERROR!);
    } catch (thrown) {
      setError(t.errors[errorKeyOrNetwork(thrown)]!);
    }
    setOpening(false);
  };

  return (
    <NightPage locale={locale}>
      <div className="mx-auto w-full max-w-6xl">
        <BackTo href="/duels">{t.back}</BackTo>
        <header className="mt-2 mb-7 px-1 duel-wide:mt-0">
          <h1
            ref={heading}
            tabIndex={-1}
            className={cn(
              titleOnNightClass,
              'text-4xl outline-none leading-none text-balance wrap-break-word sm:text-5xl lg:text-6xl',
            )}
          >
            {info.shyTitle?.[locale] ?? info.title[locale]}
          </h1>
          <p className="mt-2 text-lg leading-snug text-(--px-moon) lg:text-xl">
            {info.description[locale]} {t.minutes(info.minutes)}.
          </p>
          <a
            href={`#${id}-names`}
            onClick={(e) => jumpTo(e, `${id}-names`)}
            className={cn(textButtonClass, '-ml-3 flex w-fit md:hidden')}
          >
            {t.skipRules}
          </a>
        </header>

        <main className="grid items-start gap-6 md:grid-cols-[minmax(0,1.35fr)_minmax(18rem,1fr)]">
          <section
            aria-labelledby={`${id}-rules`}
            className={cn(sheetClass, 'pt-9 md:p-8 md:pt-11')}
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
                  className="flex w-28 shrink-0 items-center justify-center border-[3px] border-(--px-wood-dark) p-1 sm:w-40 lg:w-48"
                  style={{ backgroundColor: game.surface ?? surfaceOf(game.slug) }}
                >
                  {Illustration ? <Illustration /> : <DuelPicture slug={game.slug} scale={3} />}
                </div>
              }
            />
          </section>

          <div className="flex flex-col gap-4">
            <section aria-labelledby={`${id}-names`} className={panelClass}>
              <h2
                id={`${id}-names`}
                tabIndex={-1}
                className={cn(
                  titleClass,
                  'mb-3 scroll-mt-6 text-xl leading-none focus:outline-none',
                )}
              >
                {t.names}
              </h2>
              <div className="flex flex-col gap-3">
                {SEATS.map((seat) => (
                  <label key={seat} className="flex flex-col gap-1.5">
                    <span className="flex items-center gap-2 text-base leading-tight font-bold">
                      <SeatMark seat={seat} size={20} />
                      {t.name(seat + 1)}
                    </span>
                    <input
                      value={names[seat]}
                      onChange={(e) =>
                        storeNames(
                          seat === 0 ? [e.target.value, names[1]] : [names[0], e.target.value],
                        )
                      }
                      maxLength={MAX_NAME_LENGTH}
                      autoComplete="off"
                      autoCapitalize="words"
                      enterKeyHint="done"
                      placeholder={t.defaultName(seat + 1)}
                      className={cn(textFieldClass, 'scroll-mb-28')}
                    />
                  </label>
                ))}
              </div>
              {canGoOnline && (
                <p className="mt-3 text-base leading-snug text-(--px-on-wood-soft)">
                  {t.namesOnline}
                </p>
              )}
            </section>

            <section aria-label={t.settings} className={cn(panelClass, 'py-2')}>
              {(engine.options ?? []).map((option) => {
                const label = texts.options?.[option.key];
                return (
                  <Choice
                    key={option.key}
                    label={label?.label ?? option.key}
                    description={label?.description}
                    value={options[option.key] ?? option.default}
                    options={option.values.map((value) => ({
                      value,
                      label: label?.values[value] ?? value,
                    }))}
                    onChange={(value) => setChosen((old) => ({ ...old, [option.key]: value }))}
                  />
                );
              })}
              <Choice
                label={t.sound}
                value={sound ? 'on' : 'off'}
                options={[
                  { value: 'off', label: t.off },
                  { value: 'on', label: t.on },
                ]}
                onChange={(value) => setSound(value === 'on')}
              />
              <LanguageChoice label={t.language} value={locale} onChange={setLocale} />
            </section>

            {/* Sticks only inside its own column on wide screens, so it never lies on the rules there. */}
            <div className="sticky bottom-0 z-10 -mx-3 border-t-[3px] border-(--px-wood-light) bg-(--px-wood-dark) px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:mx-0 md:mb-4 md:border-t-0 md:bg-(--px-night) md:px-0">
              {error && (
                <p role="alert" className="mb-2 text-base leading-snug font-bold">
                  {error}
                </p>
              )}
              <div className="flex gap-2">
                <ActionButton onClick={startLocal} className={startClass}>
                  {t.startLocal}
                </ActionButton>
                {canGoOnline && (
                  <ActionButton
                    variant="plain"
                    onClick={startOnline}
                    disabled={opening}
                    className={startClass}
                  >
                    {opening ? t.starting : t.startOnline}
                  </ActionButton>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </NightPage>
  );
}
