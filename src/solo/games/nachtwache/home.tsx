'use client';

import { Choice } from '@/duels/kit/choice';
import { panelClass, titleClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

import type { HomeProps } from '../../kit/define';
import { type ExtraKind, type HelperId, openedBy, UNLOCKS } from './data';
import { gameTexts } from './i18n';
import { buildingSprite, HelperPicture, Sprite } from './picture';
import { extrasOf, type Progress, type Run } from './save';

/** What the next game starts with. Everything here can be changed again at any time. */
export default function Home({ locale, progress, setProgress, best }: HomeProps<Progress, Run>) {
  const t = gameTexts[locale];
  if (!progress.taught) return null;
  const open = openedBy(progress.nights);
  const change = (part: Partial<Progress>) => setProgress((old) => ({ ...old, ...part }));
  const extras = extrasOf(progress);
  const next = UNLOCKS.find((u) => u.nights > progress.nights);
  const step = Math.min(progress.step, progress.won + 1);
  const cardClass = (on: boolean) =>
    cn(
      'flex min-h-14 w-full cursor-pointer items-center gap-3 border-[3px] bg-(--px-wood-dark) px-3 py-2 text-left focus-visible:outline-3 focus-visible:outline-(--px-moon)',
      on ? 'border-(--px-honey)' : 'border-(--px-wood-light)',
    );
  const toggle = (id: ExtraKind) => {
    const rest = extras.filter((x) => x !== id);
    // One always stays, because nothing chosen means the first two.
    if (rest.length > 0) change({ extras: extras.includes(id) ? rest : [...rest.slice(-1), id] });
  };

  return (
    <section className={cn(panelClass, 'flex flex-col gap-4 p-4')}>
      <h2 className={cn(titleClass, 'text-2xl')}>{t.setup}</h2>
      {progress.won > 0 ? (
        <div>
          <Choice
            label={t.mode}
            value={progress.endless ? 'endless' : 'story'}
            options={[
              { value: 'story', label: t.story },
              { value: 'endless', label: t.endless },
            ]}
            description={
              best.endless !== undefined ? `${t.endless}: ${t.points(best.endless)}` : undefined
            }
            onChange={(value) => change({ endless: value === 'endless' })}
          />
          <Choice
            label={t.difficulty}
            description={t.steps[step - 1]}
            value={String(step)}
            options={Array.from({ length: Math.min(t.steps.length, progress.won + 1) }, (_, i) => ({
              value: String(i + 1),
              label: String(i + 1),
            }))}
            onChange={(value) => change({ step: Number(value) })}
          />
        </div>
      ) : (
        <p className="text-base leading-snug">{t.endlessLocked}</p>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-lg font-bold">{t.startHelper}</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {open.helpers.map((who: HelperId) => (
            <button
              key={who}
              type="button"
              aria-pressed={progress.helper === who}
              onClick={() => change({ helper: who })}
              className={cardClass(progress.helper === who)}
            >
              <span className="shrink-0">
                <HelperPicture who={who} />
              </span>
              <span className="min-w-0">
                <strong className="block text-lg leading-tight">{t.helpers[who].name}</strong>
                <span className="block text-base leading-snug">{t.helpers[who].text}</span>
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      {open.extras.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-lg font-bold">
            {t.extraBuildings}
            {open.extras.length > 2 && (
              <span className="block text-base font-normal">{t.extraText}</span>
            )}
          </legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {open.extras.map((id) => {
              const on = extras.includes(id);
              const inner = (
                <>
                  <span className="flex w-12 shrink-0 justify-center">
                    <Sprite name={buildingSprite(id)} />
                  </span>
                  <span className="min-w-0">
                    <strong className="block text-lg leading-tight">{t.buildings[id].name}</strong>
                    <span className="block text-base leading-snug">{t.buildings[id].text}</span>
                  </span>
                </>
              );
              return open.extras.length <= 2 ? (
                <div key={id} className="flex items-center gap-3 px-3 py-2">
                  {inner}
                </div>
              ) : (
                <button
                  key={id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(id)}
                  className={cardClass(on)}
                >
                  {inner}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      <p className="border-t-2 border-(--px-wood-light) pt-3 text-base leading-snug">
        {next ? (
          <>
            {t.nextUnlock(next.nights - progress.nights)}{' '}
            <strong>
              {next.gives.kind === 'building'
                ? t.unlockBuilding(t.buildings[next.gives.id].name)
                : next.gives.kind === 'helper'
                  ? t.unlockHelper(t.helpers[next.gives.id].name)
                  : t.unlockFinds(next.gives.ids.map((id) => t.finds[id].name).join(', '))}
            </strong>
          </>
        ) : (
          t.allOpen
        )}
      </p>
    </section>
  );
}
