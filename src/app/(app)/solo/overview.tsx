'use client';

import Link from 'next/link';

import { LanguageChoice } from '@/duels/kit/choice';
import { panelClass, titleClass, titleOnNightClass } from '@/duels/kit/look';
import { BackTo, NightPage } from '@/duels/kit/night-page';
import { cn } from '@/lib/utils';
import { SOLOS } from '@/solo/catalog';
import { KIT_TEXTS } from '@/solo/kit/i18n';
import { SoloPicture } from '@/solo/kit/picture';
import { setLocale, useLocale } from '@/solo/kit/settings';

const READY = SOLOS.filter((solo) => solo.ready);

export function Overview() {
  const locale = useLocale();
  const t = KIT_TEXTS[locale];
  return (
    <NightPage locale={locale} className="pb-[calc(env(safe-area-inset-bottom)+2rem)]">
      <div className="mx-auto w-full max-w-5xl">
        <BackTo href="/">{t.allGames}</BackTo>
        <main>
          <header className="mt-2 mb-6 px-1">
            <h1
              className={cn(
                titleOnNightClass,
                'text-4xl leading-none text-balance sm:text-5xl lg:text-6xl',
              )}
            >
              {t.overviewTitle}
            </h1>
            <p className="mt-2 text-lg leading-snug lg:text-xl">{t.overviewText}</p>
          </header>
          <ul className="grid gap-3 md:grid-cols-2">
            {READY.map((solo) => (
              <li key={solo.slug}>
                <Link
                  href={`/solo/${solo.slug}`}
                  prefetch={false}
                  className={cn(
                    panelClass,
                    'flex h-full items-center gap-4 hover:[--face:#5d4034] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-(--px-moon) active:translate-y-0.5',
                  )}
                >
                  <SoloPicture slug={solo.slug} scale={3} />
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(titleClass, 'block text-2xl leading-tight wrap-break-word')}
                    >
                      {solo.title[locale]}
                    </span>
                    <span className="mt-1 block text-lg leading-tight">
                      {solo.description[locale]}
                    </span>
                    <span className="mt-1 block text-base leading-tight font-bold text-(--px-honey)">
                      {t.minutes(solo.minutes)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className={cn(panelClass, 'mt-6 py-2 md:max-w-md')}>
            <LanguageChoice label={t.language} value={locale} onChange={setLocale} />
          </div>
        </main>
      </div>
    </NightPage>
  );
}
