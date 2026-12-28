'use client';

import { useEffect, useRef } from 'react';

import { sheetClass, titleClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import type { Locale } from '../../types';
import { canChoose, type DayAction } from './engine';
import type { FindId } from './data';
import type { GameTexts } from './i18n';
import { HelperPicture } from './picture';
import type { Run } from './types';

/** What kind of thing a find is, so that three of them are easy to tell apart. */
const GROUPS: readonly { color: string; ids: readonly FindId[]; de: string; en: string }[] = [
  {
    color: '#d9862c',
    de: 'Licht',
    en: 'Light',
    ids: [
      'mirrorplate',
      'moonglass',
      'moths',
      'afterglow',
      'thrift',
      'fullmoon',
      'bigfire',
      'glowworms',
      'beacon',
      'firstlight',
    ],
  },
  {
    color: '#7a5a3a',
    de: 'Vorrat',
    en: 'Supplies',
    ids: ['oilmill', 'whaleoil', 'collector', 'timber', 'saw', 'markings'],
  },
  {
    color: '#b8433a',
    de: 'Fackel',
    en: 'Torch',
    ids: ['fourth', 'throwing', 'widefire', 'sparks', 'ashes', 'longburn'],
  },
  { color: '#8a6420', de: 'Hund', en: 'Dog', ids: ['seconddog', 'bark', 'collar', 'broth'] },
  {
    color: '#8d6a00',
    de: 'Glocke',
    en: 'Bell',
    ids: ['bigbell', 'clapper', 'wakeup', 'tremor', 'relay'],
  },
  { color: '#5a6473', de: 'Falle', en: 'Trap', ids: ['spring', 'glue', 'wire', 'scrap'] },
  { color: '#3f7040', de: 'Zaun', en: 'Fence', ids: ['brambles', 'willow', 'scent'] },
  {
    color: '#3f6a86',
    de: 'Turm',
    en: 'Tower',
    ids: ['farsight', 'cateyes', 'volley', 'patience'],
  },
  { color: '#7d4a78', de: 'Leute', en: 'People', ids: ['soup', 'lullaby', 'whistle'] },
  {
    color: '#91493c',
    de: 'Haus',
    en: 'House',
    ids: ['shutters', 'carpenter', 'hearth', 'lastlight'],
  },
  { color: '#4a4766', de: 'Wölfe', en: 'Wolves', ids: ['silver', 'tracks', 'panic'] },
];

export function FindLine({ id, t, locale }: { id: FindId; t: GameTexts; locale: Locale }) {
  const group = GROUPS.find((g) => g.ids.includes(id))!;
  return (
    <span className="flex min-w-0 flex-col gap-0.5 text-left">
      <span className="flex flex-wrap items-baseline justify-between gap-x-3">
        <strong className={cn(titleClass, 'text-lg leading-tight')}>{t.finds[id].name}</strong>
        <span
          className="border-l-[6px] pl-1.5 text-base font-bold"
          style={{ borderColor: group.color }}
        >
          {group[locale]}
        </span>
      </span>
      <span className="text-base leading-snug">{t.finds[id].text}</span>
    </span>
  );
}

const cardClass =
  'flex min-h-16 w-full cursor-pointer items-center gap-3 border-[3px] border-(--px-wood) bg-(--px-parchment-light) px-3 py-2.5 text-(--px-ink) hover:border-(--px-wood-dark) hover:bg-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--px-ink) disabled:cursor-not-allowed disabled:opacity-60';

/** A new sheet starts at its top, also for screen readers. */
function Title({ children }: { children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <h2
      ref={ref}
      tabIndex={-1}
      data-game-focus
      className={cn(titleClass, 'text-2xl leading-tight outline-none')}
    >
      {children}
    </h2>
  );
}

/** Morning: a find, a new helper, an event. One parchment above the village. */
export function Morning({
  run,
  t,
  locale,
  onAct,
}: {
  run: Run;
  t: GameTexts;
  locale: Locale;
  onAct: (action: DayAction) => void;
}) {
  const { phase, event } = run;
  const title =
    phase === 'find' ? t.findTitle : phase === 'helper' ? t.helperTitle : t.events[event!.id].title;
  const text =
    phase === 'find' ? t.findText : phase === 'helper' ? t.helperText : t.events[event!.id].text;
  const better = event?.at !== undefined && run.buildings.find((b) => b.at === event.at);
  const stolen = event?.id === 'stranger' && event.chosen === 0 && !event.lucky;
  return (
    <section
      aria-label={title}
      className={cn(
        sheetClass,
        'mx-auto flex max-h-full w-full max-w-xl flex-col gap-3 overflow-y-auto overscroll-contain',
      )}
    >
      <Title key={`${phase}-${run.day}`}>{title}</Title>
      <p className="text-lg leading-snug">
        {event && phase === 'event' && event.chosen >= 0
          ? stolen
            ? t.strangerBad
            : t.events[event.id].done[event.chosen as 0 | 1]
          : text}
      </p>
      <div className="flex flex-col gap-2">
        {phase === 'find' &&
          run.offerFinds.map((id) => (
            <button
              key={id}
              type="button"
              className={cardClass}
              onClick={() => onAct({ type: 'find', id })}
            >
              <span className="min-w-0 flex-1">
                <FindLine id={id} t={t} locale={locale} />
              </span>
            </button>
          ))}
        {phase === 'helper' &&
          run.offerHelpers.map((who) => (
            <button
              key={who}
              type="button"
              className={cardClass}
              onClick={() => onAct({ type: 'helper', who })}
            >
              <span className="shrink-0">
                <HelperPicture who={who} />
              </span>
              <span className="min-w-0 text-left">
                <strong className={cn(titleClass, 'block text-lg')}>{t.helpers[who].name}</strong>
                <span className="block text-base leading-snug">{t.helpers[who].text}</span>
              </span>
            </button>
          ))}
        {phase === 'event' &&
          event &&
          (event.chosen < 0 ? (
            ([0, 1] as const).map((option) => {
              const open = canChoose(run, event.id, option);
              return (
                <button
                  key={option}
                  type="button"
                  disabled={!open}
                  className={cn(cardClass, 'text-left text-lg leading-snug font-bold')}
                  onClick={() => onAct({ type: 'choose', option })}
                >
                  {t.events[event.id].options[option]}
                </button>
              );
            })
          ) : (
            <>
              {event.id === 'well' && event.chosen === 0 && run.finds.length > 0 && (
                <FindLine id={run.finds.at(-1)!} t={t} locale={locale} />
              )}
              {better && (
                <p className="text-lg leading-snug font-bold">
                  {t.buildings[better.kind].name}, {t.level(better.level)}.{' '}
                  {t.buildings[better.kind].levels[better.level === 3 ? 1 : 0]}
                </p>
              )}
              <ActionButton autoFocus onClick={() => onAct({ type: 'go' })}>
                {t.goOn}
              </ActionButton>
            </>
          ))}
      </div>
      <p className="text-base">
        {t.woodCount(run.wood)}, {t.oilCount(Math.ceil(run.oil))}
      </p>
    </section>
  );
}
