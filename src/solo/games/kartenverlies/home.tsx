'use client';

import { useState } from 'react';

import { SheetDialog } from '@/duels/kit/dialog';
import { choiceClass, panelClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import { formatDay, shiftDay } from '../../kit/daily';
import type { HomeProps } from '../../kit/define';
import { EntryButton } from '../../kit/entry';
import { CARDS, cardDef } from './data/cards';
import { EVENTS } from './data/events';
import { foeDef, FOES } from './data/foes';
import { RELICS } from './data/relics';
import type { CardOwner } from './data/types';
import { DEPTHS, HERO_IDS } from './engine';
import { RELAXED } from './fight';
import { gameTexts } from './i18n';
import { dailyRun, joined, newRun, type Progress, type Run, WAVES } from './save';
import { CardSheetBody, RelicList } from './sheets';
import { cardText, plainText } from './text';
import { CardTile, FoePicture, HeroPicture, Icon } from './ui';

/** Arrow keys for tabs and choices: the next one gets the focus and is chosen. */
function moveChoice(event: React.KeyboardEvent<HTMLElement>) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  if (!step) return;
  const all = [
    ...event.currentTarget.querySelectorAll<HTMLElement>('button:not([aria-disabled="true"])'),
  ];
  const next =
    all[(all.indexOf(document.activeElement as HTMLElement) + step + all.length) % all.length];
  if (!next) return;
  event.preventDefault();
  next.focus();
  next.click();
}

/** Relaxed or normal. Above the start button, or in `Home` while a run waits there. */
export function ModeChoice({
  locale,
  progress,
  setProgress,
}: Pick<HomeProps<Progress, Run>, 'locale' | 'progress' | 'setProgress'>) {
  const t = gameTexts[locale];
  const relaxed = progress.depth === RELAXED;
  return (
    <div
      role="radiogroup"
      aria-label={t.mode}
      onKeyDown={moveChoice}
      className="grid grid-cols-2 gap-2"
    >
      {[true, false].map((easy) => (
        <button
          key={String(easy)}
          type="button"
          role="radio"
          aria-checked={relaxed === easy}
          tabIndex={relaxed === easy ? 0 : -1}
          onClick={() =>
            relaxed !== easy && setProgress((old) => ({ ...old, depth: easy ? RELAXED : 0 }))
          }
          className={cn(choiceClass, 'justify-center p-2 font-bold')}
        >
          {easy ? t.relaxed : t.normal}
        </button>
      ))}
    </div>
  );
}

/** Vaults of the last days stay open until they are finished. */
const OLD_DAYS = [1, 2, 3, 4, 5, 6, 7];

export function Home({
  locale,
  progress,
  setProgress,
  run,
  best,
  today,
  saved,
  open: go,
}: HomeProps<Progress, Run>) {
  const t = gameTexts[locale];
  const [book, setBook] = useState(false);
  const { hero, open, sparks } = progress;
  const depth = Math.min(progress.depth, open[hero]);
  const nextWave = WAVES.find((n) => n > sparks);
  const lastWave = WAVES.filter((n) => n <= sparks).at(-1) ?? 0;
  const relaxed = progress.depth === RELAXED;
  const daily = today && progress.taught ? dailyRun(today) : null;
  // While the vault of the day is the current run, the own one waits here.
  const waiting = today && run?.daily ? saved(newRun({ progress, seed: 0, today })) : null;
  const older =
    daily &&
    OLD_DAYS.map((n) => saved({ ...daily, daily: shiftDay(today!, -n) })).find(
      (old) => old && old !== run,
    );
  const locked = HERO_IDS.find((id) => !joined(progress, id));
  const setDepth = (n: number) => setProgress((old) => ({ ...old, depth: n }));
  return (
    <div className="space-y-5">
      <section>
        <div
          role="radiogroup"
          aria-label={t.whoGoes}
          onKeyDown={moveChoice}
          className="grid grid-cols-3 gap-2"
        >
          {HERO_IDS.map((id) => {
            const here = joined(progress, id);
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={hero === id}
                aria-disabled={!here}
                tabIndex={hero === id ? 0 : -1}
                aria-label={`${t.heroes[id].name}, ${here ? t.heroes[id].job : t.locked}`}
                onClick={() => here && setProgress((old) => ({ ...old, hero: id }))}
                className={cn(
                  choiceClass,
                  'flex-col items-center justify-end gap-1 p-2',
                  !here && 'cursor-default',
                )}
              >
                <HeroPicture id={id} scale={1.6} className={cn(!here && 'brightness-0')} />
                <b>{t.heroes[id].name}</b>
              </button>
            );
          })}
        </div>
        <p className="mt-2 leading-snug">
          <b>{t.heroes[hero].job}.</b> {t.heroes[hero].text}
        </p>
        {best[hero] !== undefined && (
          <p className="mt-1 leading-snug font-bold text-(--px-honey)">
            {t.heroBest(t.points(String(best[hero])))}
          </p>
        )}
        {locked && locked !== 'runa' && (
          <p className="mt-1 leading-snug">
            {t.heroes[locked].name}: {t.joinAfter[locked]}
          </p>
        )}
      </section>

      <section>
        {run && <ModeChoice locale={locale} progress={progress} setProgress={setProgress} />}
        <p className="mt-2 leading-snug" aria-live="polite">
          <b>{relaxed ? t.relaxed : t.normal}.</b> {relaxed ? t.relaxedText : t.normalText}
        </p>
      </section>

      {!relaxed && open[hero] > 0 && (
        <section className="flex items-center gap-3">
          <ActionButton
            variant="plain"
            aria-label={t.depthLess}
            disabled={depth === 0}
            onClick={() => setDepth(depth - 1)}
          >
            {'\u2212'}
          </ActionButton>
          <p className="min-w-0 flex-1 text-center leading-snug" aria-live="polite">
            <b className="block">
              {t.depth} {depth}
            </b>
            {t.depths[depth]} {depth > 1 && t.depthAdds}{' '}
            {depth === open[hero] && depth < DEPTHS && t.depthLocked(depth)}
          </p>
          <ActionButton
            variant="plain"
            aria-label={t.depthMore}
            disabled={depth >= open[hero]}
            onClick={() => setDepth(depth + 1)}
          >
            +
          </ActionButton>
        </section>
      )}

      <section className="flex items-center gap-3">
        <Icon name="light" scale={1.6} />
        <div className="min-w-0 flex-1 leading-snug">
          <b>
            {t.sparks}: {sparks}
          </b>
          <div className="my-1 h-3 bg-[#241a30] p-0.5" aria-hidden="true">
            <div
              className="h-full bg-[#e5ad42]"
              style={{
                width: `${nextWave ? ((sparks - lastWave) / (nextWave - lastWave)) * 100 : 100}%`,
              }}
            />
          </div>
          {nextWave ? t.sparksNext(nextWave - sparks) : t.sparksAll}
        </div>
      </section>

      <section className={cn(panelClass, 'flex flex-col gap-3')}>
        {waiting && <EntryButton title={t.free} text={t.begun} onClick={() => go(waiting)} />}
        {daily && (
          <EntryButton
            title={t.daily}
            text={
              saved(daily)
                ? t.begun
                : progress.daily?.day === today
                  ? t.dailyBest(t.points(String(progress.daily?.score)))
                  : t.dailyText(t.heroes[daily.hero].name, daily.depth)
            }
            onClick={() => go(daily)}
          />
        )}
        {older && (
          <EntryButton
            title={t.dailyOf(formatDay(older.daily!, locale, { day: 'numeric', month: 'long' }))}
            text={t.begun}
            onClick={() => go(older)}
          />
        )}
        <EntryButton
          title={t.book}
          text={t.bookText}
          icon={<Icon name="book" />}
          onClick={() => setBook(true)}
        />
      </section>

      <Collection open={book} close={() => setBook(false)} locale={locale} progress={progress} />
    </div>
  );
}

const TABS = ['cards', 'relics', 'foes', 'events'] as const;
const OWNERS: readonly CardOwner[] = ['runa', 'odo', 'nela', 'any', 'burden'];

function Collection({
  open,
  close,
  locale,
  progress,
}: { open: boolean; close: () => void } & Pick<HomeProps<Progress, Run>, 'locale' | 'progress'>) {
  const t = gameTexts[locale];
  const [tab, setTab] = useState<(typeof TABS)[number]>('cards');
  const [chosen, setChosen] = useState<string | null>(null);
  const { seen } = progress;
  const all = { cards: CARDS, relics: RELICS, foes: FOES, events: EVENTS }[tab];
  const mine = new Set<string>(seen[tab]);
  const count = t.bookCount(mine.size, Object.keys(all).length);
  const unseen = <p>{t.bookUnseen}</p>;
  return (
    <SheetDialog
      open={open}
      onOpenChange={(o) => !o && (chosen ? setChosen(null) : close())}
      title={chosen ? cardDef(chosen).name[locale] : `${t.book}: ${t.bookTabs[tab]}`}
      locale={locale}
      footer={
        <ActionButton data-autofocus onClick={() => (chosen ? setChosen(null) : close())}>
          {t.close}
        </ActionButton>
      }
    >
      {chosen ? (
        <div className="space-y-6">
          <CardSheetBody card={{ c: chosen, u: false }} locale={locale} />
          {cardDef(chosen).type !== 'burden' && (
            <div>
              <h2 className="mb-2 text-lg font-bold">{t.improvedVersion}</h2>
              <p>{plainText(cardText({ c: chosen, u: true }, locale), locale)}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div
            role="tablist"
            onKeyDown={moveChoice}
            className="grid grid-cols-2 gap-1 sm:grid-cols-4"
          >
            {TABS.map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={tab === k}
                tabIndex={tab === k ? 0 : -1}
                data-active={tab === k}
                onClick={() => setTab(k)}
                className={cn(
                  'min-h-11 cursor-pointer border-b-4 px-1 focus-visible:outline-3',
                  tab === k ? 'border-(--px-berry) font-bold' : 'border-transparent',
                )}
              >
                {t.bookTabs[k]}
              </button>
            ))}
          </div>
          <p>{count}</p>
          {tab === 'cards' &&
            OWNERS.map((owner) => (
              <section key={owner}>
                <h2 className="mb-2 text-lg font-bold">{t.owner[owner]}</h2>
                <div className="grid grid-cols-5 gap-2">
                  {Object.entries(CARDS)
                    .filter(([, def]) => def.owner === owner)
                    .map(([id, def]) =>
                      mine.has(id) ? (
                        <CardTile
                          key={id}
                          card={{ c: id, u: false }}
                          locale={locale}
                          className="h-16"
                          label={def.name[locale]}
                          onClick={() => setChosen(id)}
                        />
                      ) : (
                        <span
                          key={id}
                          role="img"
                          aria-label={t.bookUnseen}
                          className="flex h-16 items-center justify-center bg-[#cdb28b] text-xl font-bold"
                        >
                          ?
                        </span>
                      ),
                    )}
                </div>
              </section>
            ))}
          {tab === 'relics' && (
            <>
              {mine.size === 0 && unseen}
              <RelicList ids={Object.keys(RELICS).filter((id) => mine.has(id))} locale={locale} />
            </>
          )}
          {tab === 'foes' && (
            <>
              {mine.size === 0 && unseen}
              <ul className="space-y-4">
                {Object.keys(FOES)
                  .filter((id) => mine.has(id))
                  .map((id) => (
                    <li key={id} className="flex items-center gap-3">
                      <span className="flex w-20 shrink-0 justify-center">
                        <FoePicture id={id} />
                      </span>
                      <p className="min-w-0 leading-snug">
                        <b className="block">{foeDef(id).name[locale]}</b>
                        {foeDef(id).tip[locale]}
                      </p>
                    </li>
                  ))}
              </ul>
            </>
          )}
          {tab === 'events' && (
            <>
              {mine.size === 0 && unseen}
              <ul className="space-y-3">
                {Object.entries(EVENTS)
                  .filter(([id]) => mine.has(id))
                  .map(([id, def]) => (
                    <li key={id} className="leading-snug">
                      <b className="block">{def.name[locale]}</b>
                      {def.text[locale]}
                    </li>
                  ))}
              </ul>
            </>
          )}
        </div>
      )}
    </SheetDialog>
  );
}
