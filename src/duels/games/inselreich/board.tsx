'use client';

import { useState } from 'react';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { Die } from '../../kit/dice';
import { sheetClass } from '../../kit/look';
import { SEAT_COLORS } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { useGridNav } from '../../kit/use-grid-nav';
import type { Locale, Seat } from '../../types';
import { COLORS } from './colors';
import { type AttackReport, canAttack, connected, type RealmMove, type RealmView } from './engine';
import { boardTexts } from './i18n';
import { CENTRES, MAP_SIZE, NEIGHBOURS, regionAt, REGIONS } from './map';
import { conquestChance } from './odds';
import { RealmMap, type RegionMark } from './realm-map';
import { gridPlace } from './shapes';

const ALL = Array.from({ length: REGIONS }, (_, i) => i);
/** Same order as on the map, row by row. */
const READING_ORDER = ALL.toSorted((a, b) => {
  const [rowA, colA] = gridPlace(a);
  const [rowB, colB] = gridPlace(b);
  return rowA - rowB || colA - colB;
});
/** Side of a button in squares of the map. */
const HIT = 12;
const NONE: readonly number[] = ALL.map(() => 0);

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  onMove,
}: BoardProps<RealmView, RealmMove>) {
  const t = boardTexts[locale];
  const { cellProps } = useGridNav(4, 4);
  const [added, setAdded] = useState(NONE);
  const [chosen, setChosen] = useState<{ from: number; to: number | null } | null>(null);
  /** Null means all that can go. */
  const [amount, setAmount] = useState<number | null>(null);

  const { owners, troops, phase, pending } = view;
  const own = (region: number) => owners[region] === seat;
  const placing = isActive && phase === 'place';
  const acting = isActive && phase === 'act';
  const placed = added.reduce((sum, n) => sum + n, 0);
  const left = view.reserve - placed;

  // The board stays the same while the state goes on, so check that the choice still makes sense.
  const from =
    acting && chosen && own(chosen.from) && troops[chosen.from]! > 1 ? chosen.from : null;
  const attackable = from === null ? [] : NEIGHBOURS[from]!.filter((i) => !own(i));
  const reachable = from === null ? [] : connected(owners, from);
  const to =
    from !== null &&
    chosen?.to != null &&
    (attackable.includes(chosen.to) || reachable.includes(chosen.to))
      ? chosen.to
      : null;

  const marks: Partial<Record<number, RegionMark>> = {};
  if (placing && left > 0) for (const i of ALL) if (own(i)) marks[i] = 'target';
  if (pending) {
    marks[pending.from] = 'selected';
    marks[pending.to] = 'move';
  }
  if (from !== null) {
    for (const i of reachable) if (to === null || to === i) marks[i] = 'move';
    for (const i of attackable) if (to === null || to === i) marks[i] = 'attack';
    marks[from] = 'selected';
  }
  if (!isActive && phase !== 'over' && view.last) marks[view.last.to] = 'selected';

  const choose = (next: { from: number; to: number | null } | null) => {
    setChosen(next);
    setAmount(null);
  };

  const tap = (region: number) => {
    if (placing) {
      if (!own(region) || left <= 0) return;
      playSound('place');
      setAdded(added.with(region, added[region]! + 1));
      return;
    }
    if (!acting) return;
    if (from !== null && region === from) return choose(null);
    if (from !== null && (attackable.includes(region) || reachable.includes(region))) {
      // With a target chosen, another own region starts over instead of becoming the next target.
      if (own(region) && to !== null) return choose({ from: region, to: null });
      return choose({ from, to: region });
    }
    choose(own(region) && troops[region]! > 1 ? { from: region, to: null } : null);
  };

  const attack = (toEnd: boolean) => {
    if (from === null || to === null) return;
    playSound('roll');
    onMove({ type: 'attack', from, to, toEnd });
  };

  const label = (region: number) => {
    const owner = owners[region] ?? null;
    return [
      t.regions[region],
      owner === null ? t.neutral : names[owner],
      t.troops(troops[region]! + added[region]!),
      ...(marks[region] === 'attack' ? [t.target] : []),
    ].join(', ');
  };

  const canStillAttack = ALL.some((i) => NEIGHBOURS[i]!.some((n) => canAttack(view, seat, i, n)));
  const name = (region: number) => t.regions[region]!;

  const cancel = (
    <ActionButton
      variant="plain"
      aria-label={t.cancel}
      className="w-12 px-0"
      onClick={() => choose(null)}
    >
      <svg aria-hidden viewBox="0 0 8 8" width={20} shapeRendering="crispEdges" className="mx-auto">
        <path
          d="M0 0h2v1h1v1h2V1h1V0h2v2H7v1H6v2h1v1h1v2H6V7H5V6H3v1H2v1H0V6h1V5h1V3H1V2H0z"
          fill="currentColor"
        />
      </svg>
    </ActionButton>
  );

  let info: React.ReactNode;
  let actions: React.ReactNode = null;
  if (placing) {
    info = (
      <>
        <p className="font-bold">{left > 0 ? t.place(left) : t.placed}</p>
        {left > 0 && <p>{t.placeHint}</p>}
      </>
    );
    actions = (
      <>
        <ActionButton
          variant="plain"
          className="flex-1"
          disabled={placed === 0}
          onClick={() => setAdded(NONE)}
        >
          {t.reset}
        </ActionButton>
        <ActionButton
          className="flex-1"
          disabled={left > 0}
          onClick={() => {
            playSound('good');
            choose(null);
            setAdded(NONE);
            onMove({
              type: 'place',
              troops: ALL.filter((i) => added[i]! > 0).map((i) => ({
                region: i,
                count: added[i]!,
              })),
            });
          }}
        >
          {t.done}
        </ActionButton>
      </>
    );
  } else if (isActive && phase === 'occupy' && pending) {
    // One is there already, one stays at home.
    const max = troops[pending.from]!;
    const count = Math.min(amount ?? max, max);
    info = (
      <>
        {view.last && <Dice report={view.last} owners={owners} locale={locale} />}
        <p className="font-bold">{t.occupy(name(pending.to))}</p>
      </>
    );
    actions = (
      <>
        <Stepper value={count} max={max} locale={locale} onChange={setAmount} />
        <ActionButton
          className="flex-1 px-2"
          onClick={() => {
            playSound('place');
            choose(count > 1 ? { from: pending.to, to: null } : null);
            onMove({ type: 'occupy', count });
          }}
        >
          {t.moveIn}
        </ActionButton>
      </>
    );
  } else if (from !== null && to !== null && own(to)) {
    const max = troops[from]! - 1;
    const count = Math.min(amount ?? max, max);
    info = <p className="font-bold">{t.move(name(from), name(to))}</p>;
    actions = (
      <>
        {cancel}
        <Stepper value={count} max={max} locale={locale} onChange={setAmount} />
        <ActionButton
          className="flex-1 px-2"
          onClick={() => {
            playSound('place');
            choose(null);
            onMove({ type: 'move', from, to, count });
          }}
        >
          {t.moveNow}
        </ActionButton>
      </>
    );
  } else if (from !== null && to !== null) {
    const { last } = view;
    const again = last?.from === from && last.to === to;
    info = (
      <>
        {again ? <Dice report={last} owners={owners} locale={locale} /> : null}
        <p>{t.versus(name(from), troops[from]!, name(to), troops[to]!)}</p>
        <p className="font-bold">
          {t.chance(t.percent(conquestChance(troops[from]! - 1, troops[to]!)))}
        </p>
      </>
    );
    actions = (
      <>
        {cancel}
        <ActionButton variant="plain" className="flex-1 px-1" onClick={() => attack(false)}>
          {t.once}
        </ActionButton>
        <ActionButton className="flex-[1.5] px-1" onClick={() => attack(true)}>
          {t.toEnd}
        </ActionButton>
      </>
    );
  } else {
    if (from !== null) {
      info = (
        <>
          <p className="font-bold">{t.chosen(name(from), troops[from]!)}</p>
          <p>{t.chosenHint}</p>
        </>
      );
    } else if (view.last) {
      info = (
        <>
          <Dice report={view.last} owners={owners} locale={locale} />
          <p>
            {view.last.conquered ? t.conquered(name(view.last.to)) : t.held(name(view.last.to))}{' '}
            {t.losses(view.last.lost.attack, view.last.lost.defend)}
          </p>
        </>
      );
    } else if (acting) info = <p>{canStillAttack ? t.choose : t.nothing}</p>;
    else
      info = (
        <p>{phase === 'place' ? t.placing(names[view.turn]) : t.planning(names[view.turn])}</p>
      );
    if (acting) {
      actions = (
        <ActionButton
          variant={canStillAttack ? 'plain' : 'primary'}
          className="flex-1"
          onClick={() => {
            choose(null);
            onMove({ type: 'end' });
          }}
        >
          {t.end}
        </ActionButton>
      );
    }
  }

  return (
    <BoardLayout
      controls={
        phase !== 'over' && (
          <div className="mx-auto flex w-full max-w-lg flex-col gap-2 duel-wide:w-56 lg:duel-wide:w-80">
            <div
              className={`${sheetClass} flex h-20 flex-col justify-center gap-0.5 px-3 py-1 text-base leading-tight duel-wide:h-32 lg:text-lg lg:leading-snug`}
            >
              {info}
            </div>
            {actions && (
              <div className="flex gap-2 duel-wide:flex-wrap lg:duel-wide:flex-nowrap">
                {actions}
              </div>
            )}
          </div>
        )
      }
    >
      <BoardFrame ratio={1} maxWidth={860}>
        <div
          role="group"
          aria-label={t.map}
          className="absolute inset-0 touch-manipulation border-4 border-[#4a2c33] outline-4 -outline-offset-4 outline-[#221a2c]"
          onClick={(e) => {
            // The land reaches further than the buttons in the middle of each region.
            if ((e.target as Element).closest('button')) return;
            const box = e.currentTarget.getBoundingClientRect();
            const at = (value: number, size: number) => Math.floor((value / size) * MAP_SIZE);
            const region = regionAt(
              at(e.clientX - box.left, box.width),
              at(e.clientY - box.top, box.height),
            );
            if (region !== null) tap(region);
            else choose(null);
          }}
        >
          <RealmMap
            owners={owners}
            troops={troops}
            added={added}
            marks={marks}
            className="absolute inset-0 size-full"
          />
          {READING_ORDER.map((region) => {
            const [x, y] = CENTRES[region]!;
            return (
              <button
                key={region}
                type="button"
                aria-label={label(region)}
                aria-pressed={from === region}
                aria-disabled={
                  !(placing ? own(region) && left > 0 : acting && (own(region) || marks[region]))
                }
                onClick={() => tap(region)}
                className="absolute cursor-pointer focus-visible:outline-4 focus-visible:outline-white"
                style={{
                  left: `${((x + 0.5 - HIT / 2) / MAP_SIZE) * 100}%`,
                  top: `${((y + 0.5 - HIT / 2) / MAP_SIZE) * 100}%`,
                  width: `${(HIT / MAP_SIZE) * 100}%`,
                  height: `${(HIT / MAP_SIZE) * 100}%`,
                }}
                {...cellProps(...gridPlace(region))}
              />
            );
          })}
        </div>
      </BoardFrame>
    </BoardLayout>
  );
}

/** Last throw, the attack on the left. */
function Dice({
  report,
  owners,
  locale,
}: {
  report: AttackReport;
  owners: RealmView['owners'];
  locale: Locale;
}) {
  const key = JSON.stringify(report);
  const defender = report.conquered ? null : (owners[report.to] ?? null);
  const row = (values: readonly number[], fill: string) =>
    values.map((value, i) => (
      <Die key={i} value={value} size={26} fill={fill} rollKey={key} locale={locale} />
    ));
  return (
    <div className="flex items-center gap-1">
      {row(report.attack, SEAT_COLORS[report.seat])}
      <svg aria-hidden viewBox="0 0 8 8" width={16} shapeRendering="crispEdges" className="mx-1">
        <path d="M0 3h4V1h1v1h1v1h1v2H6v1H5v1H4V5H0z" fill={COLORS.ink} />
      </svg>
      {row(report.defend, defender === null ? COLORS.parchment : SEAT_COLORS[defender])}
    </div>
  );
}

function Stepper({
  value,
  max,
  locale,
  onChange,
}: {
  value: number;
  max: number;
  locale: Locale;
  onChange: (value: number) => void;
}) {
  const t = boardTexts[locale];
  return (
    <div className="flex items-center gap-1">
      <ActionButton
        variant="plain"
        aria-label={`${t.less}, ${value}`}
        className="w-11 px-0"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </ActionButton>
      <span className="w-8 text-center text-2xl font-bold tabular-nums">{value}</span>
      <ActionButton
        variant="plain"
        aria-label={`${t.more}, ${value}`}
        className="w-11 px-0"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </ActionButton>
    </div>
  );
}

const SAMPLE_OWNERS = ALL.map((i): Seat | null => (i === 0 || i === 2 ? 0 : i === 3 ? 1 : null));
const SAMPLE_TROOPS = ALL.map((i) => [6, 2, 1, 3][i] ?? 1);

/** One island: the forest in the north may attack two neighbours. */
export function Illustration() {
  return (
    <RealmMap
      owners={SAMPLE_OWNERS}
      troops={SAMPLE_TROOPS}
      marks={{ 0: 'selected', 1: 'attack', 3: 'attack' }}
      box="0 0 32 32"
      className="w-full"
    />
  );
}
