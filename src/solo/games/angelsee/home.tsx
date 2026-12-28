'use client';

import { panelClass, titleClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

import type { HomeProps } from '../../kit/define';
import { FISH_IDS, LETTERS, trophySize } from './data';
import { gameTexts } from './i18n';
import { FishPicture, GearIcon } from './icons';
import type { Progress, Run } from './save';
import { HandChoice } from './sheets';

export default function Home({ locale, progress, setProgress }: HomeProps<Progress, Run>) {
  const t = gameTexts[locale];
  const best = Math.max(0, ...Object.values(progress.caught).map((c) => c?.best ?? 0));
  const facts = [
    [t.statKinds, t.bookCount(progress.known.length, FISH_IDS.length)],
    [
      t.trophies,
      String(
        progress.known.filter((id) => (progress.caught[id]?.best ?? 0) >= trophySize(id)).length,
      ),
    ],
    [t.statBiggest, t.cm(best)],
    [t.statLetters, t.bookCount(progress.done.length, LETTERS.length)],
  ] as const;
  return (
    <>
      <section aria-labelledby="lake-book" className={cn(panelClass, 'flex flex-col gap-2')}>
        <h2 id="lake-book" className={cn(titleClass, 'text-xl leading-tight')}>
          {t.book}
        </h2>
        {progress.known.length === 0 ? (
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
      </section>
      <div className={panelClass}>
        <HandChoice
          dark
          t={t}
          hand={progress.hand}
          onChange={(hand) => setProgress((old) => ({ ...old, hand }))}
        />
      </div>
    </>
  );
}

export function Illustration() {
  return (
    <span aria-hidden className="flex flex-col items-center gap-1">
      <GearIcon gear="float" scale={3} />
      <FishPicture id="perch" scale={2} />
    </span>
  );
}
