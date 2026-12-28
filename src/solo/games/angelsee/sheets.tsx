'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { PixelPerson } from '@/components/pixel/PixelPerson';
import type { Look } from '@/components/pixel/art/people';
import { SheetDialog } from '@/duels/kit/dialog';
import { buttonClass, titleClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import { playSound } from '../../kit/settings';
import type { DayKey, Locale } from '../../types';
import {
  BAIT_PRICE,
  type BaitId,
  BAITS,
  ELDER,
  type Fish,
  FISH,
  FISH_IDS,
  fishOf,
  type FishId,
  GEAR,
  type GearId,
  LETTERS,
  OPENS,
  type PersonId,
  PLACES,
  type PlaceId,
  PRICE,
  type Season,
  trophySize,
} from './data';
import { isAround, isOpen } from './engine';
import { type Texts } from './i18n';
import { BaitIcon, FishIcon, FishPicture, GearIcon } from './icons';
import {
  BOARD_PAY,
  boardWish,
  buyBait,
  buyGear,
  type Hand,
  HANDS,
  letterState,
  momentOf,
  openLetters,
  priceOf,
  type Progress,
  tooBig,
} from './save';

export type Tab = 'places' | 'book' | 'letters' | 'shop' | 'bait';
type Change = (change: (old: Progress) => Progress) => void;

interface SheetProps {
  t: Texts;
  progress: Progress;
  seed: number;
  today: DayKey | null;
  change: Change;
  onPlace: (place: PlaceId) => void;
  onSeason: () => void;
  onBait: (bait: BaitId) => void;
}

const softClass = 'text-base leading-snug text-(--px-ink-soft)';
const rowClass =
  'flex min-h-14 w-full items-center gap-3 border-3 px-3 py-2 text-left focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-(--px-ink)';
const pickClass = cn(rowClass, 'cursor-pointer bg-(--px-parchment-light)');

export function GameSheet({
  tab,
  locale,
  onClose,
  ...props
}: SheetProps & { tab: Tab | null; locale: Locale; onClose: () => void }) {
  const { t } = props;
  return (
    <SheetDialog
      open={tab !== null}
      onOpenChange={(open) => !open && onClose()}
      title={
        tab === null ? '' : tab === 'bait' ? t.baitLabel : tab === 'book' ? t.book : t.tabs[tab]
      }
      locale={locale}
      className="max-w-2xl"
      footer={
        <ActionButton data-autofocus onClick={onClose}>
          {t.back}
        </ActionButton>
      }
    >
      {tab === 'places' && <Places {...props} />}
      {tab === 'book' && <Book {...props} />}
      {tab === 'letters' && <Letters {...props} />}
      {tab === 'shop' && <Shop {...props} />}
      {tab === 'bait' && <Bait {...props} />}
    </SheetDialog>
  );
}

const real = FISH as readonly Fish[];
const kindsAt = (place: PlaceId) => real.filter((f) => f.places.includes(place));

function Places({ t, progress, seed, onPlace, onSeason }: SheetProps) {
  const { season } = momentOf(progress, seed);
  const next = ((season + 1) % 4) as Season;
  return (
    <div className="flex flex-col gap-2">
      {PLACES.map((place) => {
        const all = kindsAt(place);
        const now = all.filter((f) => progress.known.includes(f.id as FishId)).length;
        const here = progress.place === place;
        if (!isOpen(place, progress.known.length))
          return (
            <div key={place} className={cn(rowClass, 'border-dashed border-(--px-ink-soft)')}>
              <span className="min-w-0 flex-1">
                <span className={cn(titleClass, 'block text-xl leading-tight')}>
                  {t.places[place]}
                </span>
                <span className="block text-base leading-snug">{t.locked(OPENS[place])}</span>
              </span>
            </div>
          );
        return (
          <button
            key={place}
            type="button"
            aria-current={here ? 'location' : undefined}
            onClick={() => onPlace(place)}
            className={cn(pickClass, here ? 'border-(--px-ink)' : 'border-(--px-parchment-dark)')}
          >
            <span className="min-w-0 flex-1">
              <span className={cn(titleClass, 'block text-xl leading-tight')}>
                {t.places[place]}
              </span>
              <span className="block text-base leading-snug">{t.placeText[place]}</span>
              <span className="block text-base leading-snug font-bold">
                {t.kindsHere(now, all.length)}
                {here && `. ${t.youAreHere}`}
              </span>
            </span>
          </button>
        );
      })}
      <h2 className={cn(titleClass, 'mt-2 text-xl leading-tight')}>
        {t.season}: {t.seasons[season]}
      </h2>
      <ActionButton variant="plain" onClick={onSeason}>
        {t.skipSeason(next)}
      </ActionButton>
    </div>
  );
}

function Book(props: SheetProps) {
  const { t, progress } = props;
  const [chosen, setChosen] = useState<FishId | null>(null);
  const grid = useRef<HTMLUListElement>(null);
  const last = useRef<FishId | null>(null);
  // Back in the overview the finger finds the fish it came from.
  useEffect(() => {
    if (chosen === null && last.current !== null)
      grid.current?.querySelector<HTMLElement>(`[data-fish="${last.current}"]`)?.focus();
    last.current = chosen;
  }, [chosen]);
  if (chosen !== null) return <Page {...props} id={chosen} onPick={setChosen} />;
  const trophies = progress.known.filter(
    (id) => (progress.caught[id]?.best ?? 0) >= trophySize(id),
  ).length;
  return (
    <div className="flex flex-col gap-3">
      <p className="flex flex-wrap justify-between gap-x-4 text-base font-bold">
        <span>
          {t.statKinds}: {t.bookCount(progress.known.length, FISH_IDS.length)}
        </span>
        <span>
          {t.trophies}: {trophies}
        </span>
      </p>
      <p className="text-base leading-snug">{t.pickOne}</p>
      <ul ref={grid} className="grid grid-cols-[repeat(auto-fill,minmax(4.6rem,1fr))] gap-1.5">
        {FISH_IDS.map((id, i) => {
          const has = progress.known.includes(id);
          return (
            <li key={id}>
              <button
                type="button"
                data-fish={id}
                aria-label={`${i + 1}, ${has ? t.fish[id].name : t.unknown}`}
                onClick={() => setChosen(id)}
                className="flex h-13 w-full cursor-pointer items-center justify-center border-3 border-(--px-parchment-dark) bg-(--px-parchment-light) focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-(--px-ink)"
              >
                <FishIcon id={id} known={has} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Page({
  t,
  progress,
  seed,
  id,
  onPick,
}: SheetProps & { id: FishId; onPick: (id: FishId | null) => void }) {
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => back.current?.focus(), []);
  const fish = fishOf(id);
  const caught = progress.caught[id];
  const around = isAround(fish, progress.place, momentOf(progress, seed));
  const at = FISH_IDS.indexOf(id);
  const step = (by: number) => onPick(FISH_IDS[(at + by + FISH_IDS.length) % FISH_IDS.length]!);
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-[3rem_minmax(0,1fr)_3rem] gap-2">
        <button type="button" aria-label={t.before} onClick={() => step(-1)} className={smallClass}>
          <ChevronLeft size={24} strokeWidth={3} aria-hidden />
        </button>
        <button ref={back} type="button" onClick={() => onPick(null)} className={smallClass}>
          {t.overview}
        </button>
        <button type="button" aria-label={t.after} onClick={() => step(1)} className={smallClass}>
          <ChevronRight size={24} strokeWidth={3} aria-hidden />
        </button>
      </div>
      <section
        aria-live="polite"
        className="flex flex-col gap-1 duel-wide:grid duel-wide:grid-cols-2 duel-wide:gap-x-4"
      >
        <div className="flex items-center justify-center self-start bg-(--px-parchment-dark) py-1">
          <FishPicture id={id} known={Boolean(caught)} scale={3} />
        </div>
        <div className="min-w-0 text-base leading-snug">
          <h2 className={cn(titleClass, 'text-2xl leading-tight')}>
            {caught ? t.fish[id].name : t.unknown}
          </h2>
          {caught ? (
            <>
              <p className="text-lg leading-snug">
                <span className="font-bold">{fish.legend ? t.legend : t.real}: </span>
                {t.fish[id].text}
              </p>
              <p className="mt-1 font-bold">{t.best(caught.best, caught.n)}</p>
              <p>{caught.best >= trophySize(id) ? t.trophy : t.trophyAt(trophySize(id))}</p>
            </>
          ) : (
            fish.legend && <p className="font-bold">{t.legend}</p>
          )}
          <ul className="mt-1">
            {t.hint(id).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {!caught && id === ELDER && <p className="font-bold">{t.elderHint}</p>}
          {tooBig(progress, id) ? (
            <p className="font-bold">{t.needRod}</p>
          ) : (
            around && !caught && id !== ELDER && <p className="font-bold">{t.bitesNow}</p>
          )}
        </div>
      </section>
    </div>
  );
}
const smallClass =
  'flex min-h-12 cursor-pointer items-center justify-center border-3 border-(--px-parchment-dark) bg-(--px-parchment-light) text-lg font-bold focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-(--px-ink)';

const person = (look: Partial<Look>): Look =>
  ({
    skin: 0,
    hair: 0,
    style: 'short',
    hat: 'none',
    outfit: 'tunic',
    main: 'tileMoss',
    second: 'cream',
    beard: false,
    glasses: false,
    ...look,
  }) as Look;
const LOOKS: Record<PersonId, Look> = {
  hedda: person({ hair: 5, style: 'bun', outfit: 'apron', main: 'tileRed' }),
  pelle: person({ hair: 2, style: 'spiky', outfit: 'stripes', main: 'sky' }),
  imke: person({ skin: 2, hair: 1, style: 'bob', outfit: 'coat', main: 'plum', glasses: true }),
  joos: person({ hair: 4, style: 'bald', outfit: 'coat', main: 'tileBlue', beard: true }),
  suna: person({ skin: 3, hair: 1, style: 'curly', outfit: 'apron', main: 'honey' }),
  till: person({ skin: 1, hair: 3, hat: 'straw', outfit: 'overalls', main: 'grass' }),
  gerde: person({ hair: 4, style: 'bun', outfit: 'dress', main: 'plum', glasses: true }),
  ansgar: person({ skin: 1, hair: 0, outfit: 'vest', main: 'timber', beard: true }),
};
export const Villager = ({ who, scale = 1.5 }: { who: PersonId; scale?: number }) => (
  <span aria-hidden className="shrink-0">
    <PixelPerson seed={who} look={LOOKS[who]} scale={scale} />
  </span>
);

function Letters({ t, progress, today }: SheetProps) {
  const open = openLetters(progress);
  const wanted = today === null ? null : boardWish(progress, today);
  return (
    <div className="flex flex-col gap-4">
      {open.length === 0 && <p className="text-lg leading-snug">{t.noLetters}</p>}
      {open.map((i) => {
        const letter = LETTERS[i]!;
        const { now, goal } = letterState(progress, i);
        return (
          <article key={i} className="flex gap-3">
            <Villager who={letter.from} />
            <div className="min-w-0 flex-1">
              <h2 className={cn(titleClass, 'text-xl leading-tight')}>
                {t.letterFrom(t.people[letter.from])}
              </h2>
              <p className="text-lg leading-snug">{t.letters[i]![0]}</p>
              <p className="mt-1 text-base leading-snug font-bold">{t.wish(letter.wish)}</p>
              <p className="flex justify-between gap-3 text-base leading-snug">
                <span className="min-w-0">
                  {now >= goal ? t.letterReady : t.letterState(now, goal)}
                </span>
                <span className="shrink-0 font-bold">{t.coins(letter.pay)}</span>
              </p>
              <span aria-hidden className="block h-2 bg-(--px-parchment-dark)">
                <span
                  className="block h-full bg-(--px-leaf)"
                  style={{ width: `${(now / goal) * 100}%` }}
                />
              </span>
            </div>
          </article>
        );
      })}
      {today !== null && (
        <section className="border-t-3 border-(--px-parchment-dark) pt-3">
          <h2 className={cn(titleClass, 'text-xl leading-tight')}>{t.board}</h2>
          {wanted ? (
            <p className="flex justify-between gap-3 text-lg leading-snug">
              <span>{t.boardText(wanted)}</span>
              <span className="shrink-0 font-bold">{t.coins(BOARD_PAY)}</span>
            </p>
          ) : (
            <p className="text-base">{t.boardOver}</p>
          )}
        </section>
      )}
      <p className={softClass}>{t.lettersDone(progress.done.length, LETTERS.length)}</p>
    </div>
  );
}

export function HandChoice({
  t,
  hand,
  onChange,
  dark = false,
}: {
  t: Texts;
  hand: Hand;
  onChange: (hand: Hand) => void;
  dark?: boolean;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className={cn(titleClass, 'mb-1.5 text-xl leading-tight')}>{t.handLabel}</legend>
      <div className="grid grid-cols-3 gap-1.5">
        {HANDS.map((one) => (
          <button
            key={one}
            type="button"
            aria-pressed={hand === one}
            onClick={() => onChange(one)}
            className={cn(
              'min-h-12 cursor-pointer border-3 px-1 text-base leading-tight font-bold focus-visible:outline-3 focus-visible:outline-offset-1',
              dark
                ? 'bg-(--px-wood-dark) text-(--px-on-wood) focus-visible:outline-(--px-moon)'
                : 'bg-(--px-parchment-light) focus-visible:outline-(--px-ink)',
              hand === one
                ? cn(
                    'underline underline-offset-4',
                    dark ? 'border-(--px-honey)' : 'border-(--px-ink)',
                  )
                : dark
                  ? 'border-(--px-ink)'
                  : 'border-(--px-parchment-dark)',
            )}
          >
            {t.hands[one]}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-base leading-snug">{t.handWhat[hand]}</p>
    </fieldset>
  );
}

function Price({
  t,
  name,
  price,
  coins,
  onBuy,
}: {
  t: Texts;
  name: string;
  price: number;
  coins: number;
  onBuy: () => void;
}) {
  const short = price > coins;
  // Always the same button, so the focus stays after a purchase.
  return (
    <button
      type="button"
      aria-disabled={short}
      className={cn(
        'w-28 shrink-0',
        short
          ? 'min-h-12 cursor-default text-right text-base leading-tight focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-(--px-ink)'
          : [buttonClass.plain, 'px-1 text-base'],
      )}
      aria-label={
        short ? `${name}. ${t.missing(t.coins(price - coins))}` : t.buyLabel(name, t.coins(price))
      }
      onClick={(e) => {
        if (short) return;
        const button = e.currentTarget;
        const row = button.closest('li');
        flushSync(onBuy);
        if (!button.isConnected) row?.focus();
      }}
    >
      {short ? t.missing(t.coins(price - coins)) : t.buy(t.coins(price))}
    </button>
  );
}

function Shop({ t, progress, change }: SheetProps) {
  const [note, setNote] = useState('');
  const { coins, levels } = progress;
  const bought = (name: string) => {
    playSound('good');
    setNote(t.bought(name));
  };
  return (
    <div className="flex flex-col gap-3">
      <p className={cn(titleClass, 'text-xl')}>{t.coins(coins)}</p>
      <p role="status" className={note ? 'text-lg font-bold' : 'sr-only'}>
        {note}
      </p>
      <ul className="flex flex-col gap-2.5">
        {GEAR.map((gear: GearId) => {
          const price = priceOf(progress, gear);
          const { name, what } = t.gear[gear];
          return (
            <li key={gear} tabIndex={-1} className="flex items-center gap-3">
              <GearIcon gear={gear} />
              <div className="min-w-0 flex-1 text-base leading-snug">
                <p>
                  <span className="text-lg font-bold">{name}</span>{' '}
                  {t.level(levels[gear], PRICE[gear].length)}
                </p>
                <p>{what(levels[gear])}</p>
                <p className="font-bold">
                  {price === null ? t.max : t.then(what(levels[gear] + 1))}
                </p>
              </div>
              {price !== null && (
                <Price
                  t={t}
                  name={name}
                  price={price}
                  coins={coins}
                  onBuy={() => {
                    change((old) => buyGear(old, gear));
                    bought(name);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
      <h2 className={cn(titleClass, 'mt-1 text-xl leading-tight')}>{t.baitLabel}</h2>
      <ul className="flex flex-col gap-2.5">
        {BAITS.map((bait) => {
          const owned = progress.baits.includes(bait);
          return (
            <li key={bait} tabIndex={-1} className="flex items-center gap-3">
              <BaitIcon bait={bait} />
              <div className="min-w-0 flex-1 text-base leading-snug">
                <p className="text-lg font-bold">{t.baits[bait]}</p>
                <p>{t.baitWhat[bait]}</p>
                {owned && <p className="font-bold">{t.yours}</p>}
              </div>
              {!owned && (
                <Price
                  t={t}
                  name={t.baits[bait]}
                  price={BAIT_PRICE[bait]}
                  coins={coins}
                  onBuy={() => {
                    change((old) => buyBait(old, bait));
                    bought(t.baits[bait]);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-1 border-t-3 border-(--px-parchment-dark) pt-3">
        <HandChoice
          t={t}
          hand={progress.hand}
          onChange={(hand) => change((old) => ({ ...old, hand }))}
        />
      </div>
    </div>
  );
}

function Bait({ t, progress, onBait }: SheetProps) {
  return (
    <div className="flex flex-col gap-2">
      {BAITS.filter((b) => progress.baits.includes(b)).map((bait) => (
        <button
          key={bait}
          type="button"
          aria-pressed={progress.bait === bait}
          onClick={() => onBait(bait)}
          className={cn(
            pickClass,
            progress.bait === bait ? 'border-(--px-ink)' : 'border-(--px-parchment-dark)',
          )}
        >
          <BaitIcon bait={bait} />
          <span className="min-w-0 flex-1 text-base leading-snug">
            <span className="block text-lg font-bold">
              {t.baits[bait]}
              {progress.bait === bait && `. ${t.chosen}`}
            </span>
            {t.baitWhat[bait]}
          </span>
        </button>
      ))}
      {progress.baits.length < BAITS.length && <p className="text-base">{t.baitMore}</p>}
    </div>
  );
}
