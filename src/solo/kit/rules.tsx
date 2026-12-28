'use client';

import { titleClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

import type { Locale } from '../types';
import type { SoloGame } from './define';
import { KIT_TEXTS } from './i18n';

/** The explanation, made for parchment. `full` shows the special cases, otherwise they are folded. */
export function RulesText({
  game,
  locale,
  full = false,
  picture,
}: {
  game: SoloGame;
  locale: Locale;
  full?: boolean;
  picture?: React.ReactNode;
}) {
  const t = KIT_TEXTS[locale];
  const texts = game.texts[locale];
  const details = texts.details && texts.details.length > 0 && (
    <dl className="flex flex-col gap-3">
      {texts.details.map((detail) => (
        <div key={detail.title}>
          <dt className="font-bold">{detail.title}</dt>
          <dd>{detail.text}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <div className="flex flex-col gap-5 text-lg leading-snug">
      <div className="flex items-center gap-4 md:gap-6">
        <p className="min-w-0 flex-1 text-xl leading-snug font-bold text-pretty">{texts.goal}</p>
        {picture}
      </div>
      <ol className="flex flex-col gap-3.5">
        {texts.steps.map((step, index) => (
          <li key={step} className="grid grid-cols-[2rem_1fr] gap-3">
            <span
              className={cn(
                titleClass,
                'flex size-8 items-center justify-center bg-(--px-wood) text-xl leading-none text-(--px-on-wood)',
              )}
            >
              {index + 1}
            </span>
            <span className="pt-0.5 text-pretty">{step}</span>
          </li>
        ))}
      </ol>
      <p className="border-l-[6px] border-(--px-leaf) bg-[#ead3a2] px-4 py-3 text-pretty">
        <strong className={cn(titleClass, 'block text-lg')}>{t.controls}</strong>
        {texts.controls}
      </p>
      {details &&
        (full ? (
          <div className="border-t-2 border-(--px-parchment-dark) pt-4">{details}</div>
        ) : (
          <details>
            <summary className="flex min-h-11 w-fit cursor-pointer items-center font-bold underline decoration-2 underline-offset-4 focus-visible:outline-3 focus-visible:outline-current">
              {t.moreRules}
            </summary>
            <div className="pt-2">{details}</div>
          </details>
        ))}
    </div>
  );
}
