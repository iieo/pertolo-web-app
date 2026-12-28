'use client';

import { useEffect, useRef, useState } from 'react';

import { PixelPerson } from '@/components/pixel/PixelPerson';
import {
  buttonClass,
  panelClass,
  sheetClass,
  titleClass,
  titleOnNightClass,
} from '@/duels/kit/look';
import { SheetDialog } from '@/duels/kit/dialog';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import { playAreaClass } from '../../kit/layout';
import { playSound } from '../../kit/settings';
import type { Locale } from '../../types';
import { paintBoat } from './art';
import { isSeen, readChart } from './chart';
import {
  ANIMALS,
  BOAT_X,
  type FindId,
  GEAR,
  type GearId,
  HORN_PAY,
  openWishes,
  PRICE,
  RELICS,
  TREASURES,
  WIDTH,
  WISHES,
  ZONE_TOP,
  zoneAt,
} from './data';
import { type GameTexts, gameTexts } from './i18n';
import { FindIcon, GearIcon } from './icons';
import { paintSky, SKY_H, waterAt } from './ground';
import { toCanvas } from './painter';
import {
  buy,
  priceOf,
  type Progress,
  type Report,
  type Run,
  seaOf,
  storyPart,
  wishState,
} from './save';
import { T } from './world';

const TABS = ['gear', 'wishes', 'book', 'chart'] as const;
type Tab = (typeof TABS)[number];

const tileClass =
  'relative flex cursor-pointer flex-col items-center justify-center focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-(--px-moon)';

const numbers = { de: 'de-DE', en: 'en-GB' } as const;

export default function Boat({
  locale,
  progress,
  run,
  change,
  onDive,
}: {
  locale: Locale;
  progress: Progress;
  run: Run;
  change: (change: (old: Progress) => Progress) => void;
  onDive: () => void;
}) {
  const t = gameTexts[locale];
  const [view, setView] = useState<Tab | 'report'>(run.report ? 'report' : 'gear');
  const [note, setNote] = useState('');
  const part = storyPart(progress);
  const [story, setStory] = useState(progress.told <= part);
  const holder = useRef<HTMLDivElement>(null);
  useEffect(() => holder.current?.focus({ preventScroll: true }), []);

  return (
    <div
      ref={holder}
      tabIndex={-1}
      data-game-focus
      role="group"
      aria-label={t.boatTitle}
      className="absolute inset-0 overflow-hidden outline-none"
    >
      <Evening />
      <div
        className={cn(
          playAreaClass,
          'absolute inset-0 mx-auto grid w-full max-w-5xl grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-2 duel-wide:grid-cols-[13rem_minmax(0,1fr)] duel-wide:grid-rows-[auto_minmax(0,1fr)_auto] duel-wide:gap-x-4 duel-wide:pt-[max(0.75rem,env(safe-area-inset-top))]',
        )}
      >
        <div
          className={cn(
            titleOnNightClass,
            'flex items-baseline justify-between gap-3 text-2xl leading-none duel-wide:flex-col duel-wide:gap-2 duel-wide:pt-12',
          )}
        >
          <h2>{t.boatTitle}</h2>
          <p className="text-(--px-honey)">{t.coins(progress.coins)}</p>
        </div>
        <div className="grid grid-cols-[1.55fr_1fr_1fr_1fr] gap-1.5 duel-wide:grid-cols-1 duel-wide:content-start">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={view === tab}
              onClick={() => {
                playSound('flip');
                setView(tab);
              }}
              className={cn(
                'min-h-11 cursor-pointer border-3 px-1 text-base leading-tight font-bold focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-(--px-moon) sm:text-lg',
                view === tab
                  ? 'border-(--px-honey) bg-(--px-wood) text-(--px-on-wood) underline underline-offset-4'
                  : 'border-(--px-ink) bg-(--px-wood-dark) text-(--px-on-wood)',
              )}
            >
              {t.tabs[tab]}
            </button>
          ))}
        </div>
        <div className="min-h-0 duel-wide:col-start-2 duel-wide:row-span-3 duel-wide:row-start-1">
          {view === 'report' && run.report && <ReportView t={t} report={run.report} />}
          {view === 'gear' && (
            <GearView
              t={t}
              locale={locale}
              progress={progress}
              onBuy={(gear) => {
                playSound('good');
                const level = progress.levels[gear] + 1;
                change((old) => buy(old, gear));
                setNote(t.bought(t.gear[gear].name, t.gear[gear].what(level)));
              }}
            />
          )}
          {view === 'wishes' && (
            <WishView t={t} progress={progress} onStory={() => setStory(true)} />
          )}
          {view === 'book' && <BookView t={t} progress={progress} />}
          {view === 'chart' && <ChartView t={t} progress={progress} sea={run.sea} />}
        </div>
        <ActionButton data-autofocus className="min-h-14 w-full text-2xl" onClick={onDive}>
          {t.dive}
        </ActionButton>
        <p role="status" className="sr-only">
          {note}
        </p>
      </div>
      <SheetDialog
        open={story}
        onOpenChange={(open) => {
          setStory(open);
          if (!open) change((old) => ({ ...old, told: Math.max(old.told, storyPart(old) + 1) }));
        }}
        title={t.storyTitle}
        locale={locale}
        footer={
          <ActionButton
            data-autofocus
            onClick={() => {
              setStory(false);
              change((old) => ({ ...old, told: Math.max(old.told, storyPart(old) + 1) }));
            }}
          >
            {t.storyGo}
          </ActionButton>
        }
      >
        <div className="flex items-start gap-4">
          <PixelPerson seed="runa" look={RUNA} scale={3} />
          <div className="min-w-0 text-lg leading-snug">
            <p>{t.story[part]}</p>
            <p className="mt-3 font-bold">{nextHint(t, progress, run.sea)}</p>
          </div>
        </div>
      </SheetDialog>
    </div>
  );
}

const RUNA = {
  skin: 1,
  hair: 5,
  style: 'bun',
  hat: 'none',
  outfit: 'apron',
  main: 'tileBlue',
  second: 'cream',
  beard: false,
  glasses: false,
} as const;

/** Where the next part of the story lies. */
function nextHint(t: GameTexts, progress: Progress, seed: number): string {
  const sea = seaOf(seed);
  if (progress.rung) return '';
  const next = sea.horns.findIndex((_, i) => !progress.horns.includes(i));
  const about = (row: number) => t.metres(Math.round(row / 5) * 5);
  if (next < 0) return t.bellHint(about(sea.bell.y));
  const horn = sea.horns[next]!;
  return t.hornHints[next]!(horn.x < BOAT_X ? t.left : t.right, about(horn.y));
}

function ReportView({ t, report }: { t: GameTexts; report: Report }) {
  const counts = new Map<FindId, number>();
  for (const item of report.cargo) counts.set(item, (counts.get(item) ?? 0) + 1);
  const items = [...counts].sort(
    (a, b) =>
      (TREASURES.find((x) => x.id === b[0])?.value ?? 0) -
      (TREASURES.find((x) => x.id === a[0])?.value ?? 0),
  );
  const total = report.value + report.extra;
  const horns = report.horns.reduce((sum, i) => sum + HORN_PAY[i as 0], 0);
  const wishes = report.wishes.reduce((sum, i) => sum + WISHES[i]!.pay, 0);
  const pages = report.extra - horns - wishes;
  return (
    <section
      className={cn(
        sheetClass,
        'mx-auto flex max-h-full max-w-xl flex-col gap-2.5 duel-wide:mt-11 lg:duel-wide:mt-0',
      )}
    >
      <h3 className={cn(titleClass, 'text-2xl leading-tight')}>
        {report.safe ? (report.cargo.length > 0 ? t.reportSafe : t.reportEmpty) : t.reportLost}
      </h3>
      {!report.safe && (
        <p className="text-base leading-snug">
          {t.lostText(report.cargo.length)} <span className="font-bold">{t.lostTip}</span>
        </p>
      )}
      {items.length > 0 && (
        <ul className="flex flex-wrap gap-x-3 gap-y-1">
          {items.map(([id, n]) => (
            <li key={id} className="flex items-center gap-1 text-lg font-bold">
              <FindIcon id={id} known scale={1.5} />
              <span className="sr-only">{t.names[id].name}</span>
              {n}
            </li>
          ))}
        </ul>
      )}
      <dl className="flex flex-col gap-1 text-base leading-snug">
        {report.value > 0 && <Row label={t.sold} value={t.coins(report.value)} />}
        {report.horns.length > 0 && <Row label={t.hornUp} value={`+${t.coins(horns)}`} />}
        {report.finds.length > 0 && (
          <Row
            label={t.newBook}
            value={[
              report.finds.length > 4
                ? t.pages(report.finds.length)
                : report.finds.map((id) => t.names[id].name).join(', '),
              pages > 0 && `+${t.coins(pages)}`,
            ]
              .filter(Boolean)
              .join(', ')}
          />
        )}
        {report.wishes.map((i) => (
          <Row key={i} label={t.wishDone} value={`+${t.coins(WISHES[i]!.pay)}`} />
        ))}
        {total > 0 && (
          <div className="mt-1 border-t-3 border-(--px-parchment-dark) pt-2 text-xl font-bold">
            <Row label={t.sum} value={t.coins(total)} />
          </div>
        )}
      </dl>
    </section>
  );
}

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-baseline justify-between gap-4">
    <dt>{label}</dt>
    <dd className="text-right font-bold">{value}</dd>
  </div>
);

function GearView({
  t,
  locale,
  progress,
  onBuy,
}: {
  t: GameTexts;
  locale: Locale;
  progress: Progress;
  onBuy: (gear: GearId) => void;
}) {
  const [chosen, setChosen] = useState<GearId>(() => {
    const open = GEAR.filter((g) => priceOf(progress.levels, g) !== null);
    return (
      open.find((g) => priceOf(progress.levels, g)! <= progress.coins) ??
      open.sort((a, b) => priceOf(progress.levels, a)! - priceOf(progress.levels, b)!)[0] ??
      'tank'
    );
  });
  const level = progress.levels[chosen];
  const price = priceOf(progress.levels, chosen);
  const { name, what } = t.gear[chosen];
  const missing = price === null ? 0 : price - progress.coins;
  const tiles = useRef<HTMLUListElement>(null);
  return (
    <div className="flex h-full flex-col gap-2 duel-wide:grid duel-wide:grid-cols-2 duel-wide:gap-3">
      <ul ref={tiles} className="grid grid-cols-3 gap-1.5 duel-wide:content-start">
        {GEAR.map((gear) => {
          const cost = priceOf(progress.levels, gear);
          const enough = cost !== null && cost <= progress.coins;
          return (
            <li key={gear}>
              <button
                type="button"
                aria-pressed={gear === chosen}
                aria-label={`${t.gear[gear].name}, ${t.level(progress.levels[gear], PRICE[gear].length)}${cost === null ? '' : `, ${t.coins(cost)}`}${enough ? `, ${t.enough}` : ''}`}
                onClick={() => setChosen(gear)}
                className={cn(
                  tileClass,
                  'h-[clamp(4rem,11dvh,6.5rem)] w-full gap-0.5 border-3 bg-(--px-wood-dark) duel-wide:h-[clamp(4.5rem,26dvh,8rem)]',
                  gear === chosen ? 'border-(--px-honey)' : 'border-(--px-ink)',
                )}
              >
                <span className="flex items-center gap-1.5 text-base leading-none font-bold text-(--px-honey)">
                  <GearIcon gear={gear} />
                  {cost === null ? 'max' : cost.toLocaleString(numbers[locale])}
                </span>
                <span className="text-base leading-tight text-(--px-on-wood)">
                  {t.gear[gear].name}
                </span>
                {enough && (
                  <span
                    aria-hidden
                    className="absolute top-1.5 right-1.5 size-0 border-x-[7px] border-b-[9px] border-x-transparent border-b-(--px-honey)"
                  />
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <section
        aria-live="polite"
        className={cn(
          sheetClass,
          'flex flex-col gap-1.5 duel-wide:mt-11 duel-wide:self-start lg:duel-wide:mt-0',
        )}
      >
        <div className="flex items-baseline justify-between gap-3">
          <h3 className={cn(titleClass, 'text-2xl leading-tight')}>{name}</h3>
          <p className="shrink-0 text-base">{t.level(level, PRICE[chosen].length)}</p>
        </div>
        <p className="text-lg leading-snug">{what(level)}</p>
        {price === null ? (
          <p className="text-lg font-bold">{t.best}</p>
        ) : (
          <>
            <p className="text-lg leading-snug font-bold">{t.nextLevel(what(level + 1))}</p>
            {/* Always the same button, so the focus stays after a purchase. */}
            <button
              type="button"
              aria-disabled={missing > 0}
              aria-label={
                missing > 0 ? undefined : t.buyLabel(name, what(level + 1), t.coins(price))
              }
              className={
                missing > 0
                  ? 'min-h-12 cursor-default text-left text-lg focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-(--px-ink)'
                  : buttonClass.plain
              }
              onClick={() => {
                if (missing > 0) return;
                onBuy(chosen);
                if (level + 1 === PRICE[chosen].length)
                  tiles.current?.querySelector<HTMLElement>('[aria-pressed=true]')?.focus();
              }}
            >
              {missing > 0 ? t.missing(t.coins(missing)) : t.buy(t.coins(price))}
            </button>
          </>
        )}
      </section>
    </div>
  );
}

function WishView({
  t,
  progress,
  onStory,
}: {
  t: GameTexts;
  progress: Progress;
  onStory: () => void;
}) {
  const open = openWishes(progress.wishes);
  return (
    <section
      className={cn(
        panelClass,
        'mx-auto flex max-w-xl flex-col gap-3 duel-wide:mr-34 duel-wide:gap-2 lg:duel-wide:mr-auto lg:duel-wide:gap-3',
      )}
    >
      <p className="text-base leading-snug text-(--px-on-wood-soft)">
        {open.length === 0 ? t.noWishes : t.wishesText}
      </p>
      <ul className="flex flex-col gap-3">
        {open.map((i) => {
          const wish = WISHES[i]!;
          const { now, goal } = wishState(progress, i);
          const depth = wish.what === 'depth';
          return (
            <li key={i} className="text-lg leading-snug">
              <span className="font-bold">{t.wish(wish)}</span>
              <span className="flex justify-between gap-3 text-base text-(--px-on-wood-soft)">
                <span>
                  {depth
                    ? t.wishState(t.metres(now), t.metres(goal))
                    : t.wishState(String(now), String(goal))}
                </span>
                <span className="font-bold text-(--px-honey)">{t.coins(wish.pay)}</span>
              </span>
              <span aria-hidden className="mt-1 block h-2 bg-(--px-wood-dark)">
                <span
                  className="block h-full bg-(--px-honey)"
                  style={{ width: `${(now / goal) * 100}%` }}
                />
              </span>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center justify-between gap-3">
        <p className="text-base">{t.wishCount(progress.wishes.length, WISHES.length)}</p>
        <ActionButton variant="plain" className="text-base" onClick={onStory}>
          {t.storyTitle}
        </ActionButton>
      </div>
    </section>
  );
}

const PARTS = {
  animals: ANIMALS.map((a) => a.id) as FindId[],
  treasure: TREASURES.map((x) => x.id) as FindId[],
  relics: RELICS.map((r) => r.id) as FindId[],
};
type Part = keyof typeof PARTS;
const zoneOf = (id: FindId) =>
  [...ANIMALS, ...TREASURES, ...RELICS].find((one) => one.id === id)!.zone;

function BookView({ t, progress }: { t: GameTexts; progress: Progress }) {
  const [part, setPart] = useState<Part>(() => {
    const last = progress.known.at(-1);
    return (
      (Object.keys(PARTS) as Part[]).find((one) => last && PARTS[one].includes(last)) ?? 'animals'
    );
  });
  const [chosen, setChosen] = useState<FindId | null>(progress.known.at(-1) ?? null);
  const ids = PARTS[part];
  const shown = chosen && ids.includes(chosen) ? chosen : null;
  const known = shown !== null && progress.known.includes(shown);
  return (
    <div className="flex h-full flex-col gap-2 duel-wide:grid duel-wide:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] duel-wide:gap-3">
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-3 gap-1.5">
          {(Object.keys(PARTS) as Part[]).map((one) => {
            const have = PARTS[one].filter((id) => progress.known.includes(id)).length;
            return (
              <button
                key={one}
                type="button"
                aria-pressed={one === part}
                onClick={() => setPart(one)}
                className={cn(
                  tileClass,
                  'min-h-12 border-b-3 bg-(--px-night)/80 text-base leading-tight text-(--px-moon)',
                  one === part ? 'border-(--px-honey) font-bold' : 'border-transparent',
                )}
              >
                <span>{t.bookParts[one]}</span>
                <span>{t.bookCount(have, PARTS[one].length)}</span>
              </button>
            );
          })}
        </div>
        <ul className="grid grid-cols-7 gap-1">
          {ids.map((id) => {
            const have = progress.known.includes(id);
            return (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={id === shown}
                  aria-label={have ? t.names[id].name : `${t.unknown}, ${t.zones[zoneOf(id)]}`}
                  onClick={() => setChosen(id)}
                  className={cn(
                    tileClass,
                    'h-[clamp(2.75rem,7dvh,4rem)] w-full border-2 duel-wide:h-[clamp(2.75rem,9dvh,4.5rem)]',
                    have ? 'bg-[#2b5f80]' : 'bg-(--px-night)/80',
                    id === shown ? 'border-(--px-honey)' : 'border-(--px-ink)',
                  )}
                >
                  <FindIcon id={id} known={have} scale={1.5} />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <section
        aria-live="polite"
        className={cn(
          sheetClass,
          'min-h-28 duel-wide:mt-11 duel-wide:self-start lg:duel-wide:mt-0',
        )}
      >
        {shown === null ? (
          <p className="text-lg leading-snug">{t.pickOne}</p>
        ) : (
          <>
            <h3 className={cn(titleClass, 'text-xl leading-tight')}>
              {known ? t.names[shown].name : t.unknown}
            </h3>
            {known && <p className="mt-1 text-base leading-snug">{t.names[shown].text}</p>}
            <p className="mt-1 text-base">{t.lives(t.zones[zoneOf(shown)]!)}</p>
          </>
        )}
      </section>
    </div>
  );
}

const ICON = 5;

function ChartView({ t, progress, sea: seed }: { t: GameTexts; progress: Progress; sea: number }) {
  const [zone, setZone] = useState<number>(zoneAt(progress.deepest));
  const canvas = useRef<HTMLCanvasElement>(null);
  const top = ZONE_TOP[zone as 0]!;
  const rows = ZONE_TOP[(zone + 1) as 1]! - top;
  const seen = readChart(progress.chart);
  const share = Math.round((seen.reduce((sum, v) => sum + v, 0) / seen.length) * 100);
  const reach = zoneAt(progress.deepest);

  useEffect(() => {
    const target = canvas.current;
    const c = target?.getContext('2d');
    if (!target || !c) return;
    const sea = seaOf(seed);
    const map = readChart(progress.chart);
    const k = 4;
    target.width = WIDTH * k;
    target.height = rows * k;
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < WIDTH; x++) {
        const row = y + top;
        const tile = sea.tiles[row * WIDTH + x]!;
        const water = waterAt(row).map((v) => Math.round(v * 0.75 + 60));
        c.fillStyle = !isSeen(map, x, row)
          ? (x + y) % 6 < 3
            ? '#12142b'
            : '#15182f'
          : tile === T.water || tile >= T.hatch
            ? `rgb(${water.join()})`
            : tile === T.wood
              ? '#8a5a34'
              : tile === T.brick
                ? '#a8a08c'
                : '#3a3550';
        c.fillRect(x * k, y * k, k, k);
      }
    const mark = (p: { x: number; y: number }, color: string, shape: 'dot' | 'cross' | 'up') => {
      if (p.y < top || p.y >= top + rows || !isSeen(map, p.x, p.y)) return;
      const [x, y] = [(p.x + 0.5) * k, (p.y - top + 0.5) * k];
      for (const [grow, fill] of [
        [1.5, '#1a1020'],
        [0, color],
      ] as const) {
        c.fillStyle = fill;
        const s = ICON + grow;
        if (shape === 'dot') c.fillRect(x - s, y - s, s * 2, s * 2);
        else if (shape === 'cross') {
          c.fillRect(x - s - 1, y - 2 - grow, s * 2 + 2, 4 + grow * 2);
          c.fillRect(x - 2 - grow, y - s - 1, 4 + grow * 2, s * 2 + 2);
        } else {
          c.beginPath();
          c.moveTo(x, y - s - 2);
          c.lineTo(x + s + 2, y + s);
          c.lineTo(x - s - 2, y + s);
          c.fill();
        }
      }
    };
    sea.pockets.forEach((p) => mark(p, '#d9f4ff', 'dot'));
    sea.doors.forEach((d, i) => !progress.doors.includes(i) && mark(d, '#ff9a6b', 'cross'));
    sea.horns.forEach((h, i) => !progress.horns.includes(i) && mark(h, '#ffd166', 'up'));
  }, [seed, progress.chart, progress.doors, progress.horns, rows, top]);

  const hint = nextHint(t, progress, seed);
  return (
    <div className="flex h-full min-h-0 flex-col gap-2 duel-wide:grid duel-wide:grid-cols-[minmax(0,1fr)_14rem] duel-wide:gap-3">
      <div className="flex min-h-0 items-start justify-center gap-2 duel-wide:h-full">
        <canvas
          ref={canvas}
          role="img"
          aria-label={t.chartLabel(share, t.metres(progress.deepest))}
          className="max-h-[calc(100dvh-24rem)] min-h-0 max-w-full min-w-0 border-3 duel-wide:max-h-full border-(--px-ink) object-contain [image-rendering:pixelated]"
        />
      </div>
      <div className="flex flex-col gap-2 duel-wide:mt-11 lg:duel-wide:mt-0">
        <div className={cn(panelClass, 'flex items-center gap-2 p-2')}>
          <ActionButton
            variant="plain"
            className="min-w-12 px-2 aria-disabled:opacity-50"
            aria-disabled={zone === 0}
            aria-label={t.chartUp}
            onClick={() => setZone(Math.max(0, zone - 1))}
          >
            <Hook up />
          </ActionButton>
          <p
            aria-live="polite"
            className={cn(
              titleClass,
              'flex-1 text-center text-lg leading-tight text-(--px-on-wood)',
            )}
          >
            {t.zones[zone]} <span className="block text-base">{t.metres(top)}</span>
          </p>
          <ActionButton
            variant="plain"
            className="min-w-12 px-2 aria-disabled:opacity-50"
            aria-disabled={zone >= reach}
            aria-label={t.chartDown}
            onClick={() => setZone(Math.min(reach, zone + 1))}
          >
            <Hook />
          </ActionButton>
        </div>
        <div className={cn(sheetClass, 'py-2.5 text-base leading-snug')}>
          {hint ? <p>{hint}</p> : <p>{t.chartText}</p>}
          <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5">
            <li>
              <span
                aria-hidden
                className="mr-1.5 inline-block size-2.5 border border-(--px-ink) bg-[#d9f4ff]"
              />
              {t.legend.air}
            </li>
            <li>
              <span aria-hidden className="mr-1.5 font-bold text-[#a8431c]">
                +
              </span>
              {t.legend.door}
            </li>
            <li>
              <span
                aria-hidden
                className="mr-1.5 inline-block border-x-[6px] border-b-[10px] border-x-transparent border-b-[#8a6410]"
              />
              {t.legend.horn}
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

const Hook = ({ up }: { up?: boolean }) => (
  <span
    aria-hidden
    className={cn(
      'inline-block size-3 border-r-3 border-b-3 border-current',
      up ? 'translate-y-0.5 rotate-225' : '-translate-y-0.5 rotate-45',
    )}
  />
);

/** The boat on the evening sea, behind everything. */
function Evening() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const box = canvas?.parentElement;
    const c = canvas?.getContext('2d');
    if (!canvas || !box || !c) return;
    const sky = toCanvas(paintSky());
    const boat = toCanvas(paintBoat());
    const paint = () => {
      const dpr = window.devicePixelRatio || 1;
      const dots = Math.max(1, Math.floor((Math.max(box.clientHeight, 500) * dpr) / 260));
      const w = Math.ceil((box.clientWidth * dpr) / dots);
      const h = Math.ceil((box.clientHeight * dpr) / dots);
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${(w * dots) / dpr}px`;
      canvas.style.height = `${(h * dots) / dpr}px`;
      const sea = Math.round(h * 0.7);
      c.fillStyle = '#141a3c';
      c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += sky.width) c.drawImage(sky, x, sea - SKY_H);
      for (let y = sea; y < h; y++) {
        c.fillStyle = `rgb(${waterAt((y - sea) * 0.7)
          .map((v) => Math.round(v * 0.62))
          .join()})`;
        c.fillRect(0, y, w, 1);
        if ((y - sea) % 6 === 1) {
          c.fillStyle = 'rgba(255,214,160,0.35)';
          for (let x = (y * 13) % 31; x < w; x += 31) c.fillRect(x, y, 9, 1);
        }
      }
      c.drawImage(boat, Math.round(w / 2 - 42), sea - 46);
    };
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  return (
    <canvas ref={ref} aria-hidden className="absolute top-0 left-0 [image-rendering:pixelated]" />
  );
}
