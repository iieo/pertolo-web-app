'use client';

import { useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { sheetClass } from '../../kit/look';
import { SeatMark } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { otherSeat, type Locale, type Seat } from '../../types';
import { CardArt, Icon, Stats } from './art';
import styles from './board.module.css';
import { cardDef, type CardId } from './cards';
import { COLORS } from './colors';
import { Draft } from './draft';
import {
  type ClashEvent,
  type ClashMove,
  type ClashView,
  energyOf,
  LANES,
  type SideView,
  targetsOf,
  type Unit,
} from './engine';
import { currentEvents, eventLines } from './events';
import { boardTexts, CARD_TEXTS } from './i18n';

type Props = BoardProps<ClashView, ClashMove>;

export default function Board(props: Props) {
  const { view, isActive, locale, onMove } = props;
  if (view.phase === 'draft') {
    return (
      <Draft
        offer={view.offer}
        picks={view.picks}
        disabled={!isActive}
        locale={locale}
        onPick={(card) => onMove({ type: 'pick', card })}
      />
    );
  }
  return <Battle {...props} />;
}

/** `hand`: a card of the own hand, `unit`: an animal on the board that people read about. */
type Selection = { type: 'hand'; index: number } | { type: 'unit'; seat: Seat; lane: number };

function Battle({ view, seat, isActive, names, locale, onMove }: Props) {
  const t = boardTexts[locale];
  const other = otherSeat(seat);
  const own = view.sides[seat];
  const enemy = view.sides[other];
  const [selection, setSelection] = useState<Selection | null>(null);
  const canAct = isActive && view.phase === 'battle';

  const handIndex = selection?.type === 'hand' ? selection.index : null;
  const handCard = handIndex === null ? null : (view.hand[handIndex] ?? null);
  const readUnit =
    selection?.type === 'unit' ? view.sides[selection.seat].lanes[selection.lane] : null;
  const affordable = handCard !== null && cardDef(handCard).cost <= own.energy;
  const targets = handCard ? targetsOf(handCard, own.lanes, enemy.lanes) : [];
  const def = handCard ? cardDef(handCard) : null;
  const targetSeat = def?.kind === 'trick' && def.target === 'enemy' ? other : seat;
  const isTarget = (side: Seat, lane: number) =>
    canAct && affordable && targetSeat === side && (targets?.includes(lane) ?? false);

  const play = (lane?: number) => {
    if (handIndex === null) return;
    playSound(def?.kind === 'trick' ? 'good' : 'place');
    setSelection(null);
    onMove(
      lane === undefined
        ? { type: 'play', index: handIndex }
        : { type: 'play', index: handIndex, lane },
    );
  };
  const tapLane = (side: Seat, lane: number) => {
    if (isTarget(side, lane)) play(lane);
    else if (view.sides[side].lanes[lane]) setSelection({ type: 'unit', seat: side, lane });
    else setSelection(null);
  };

  const { events } = currentEvents(view);
  const attacks = own.lanes.some(
    (unit) => unit && !unit.resting && !unit.stunned && unit.attack > 0,
  );

  let hint: string | null = null;
  if (def && canAct) {
    if (!affordable) hint = t.tooExpensive(def.cost, own.energy);
    else if (targets?.length === 0) hint = def.kind === 'animal' ? t.full : t.noTarget;
    else if (targets !== null) {
      hint = def.kind === 'animal' ? t.toLane : targetSeat === seat ? t.toOwn : t.toEnemy;
    }
  }

  const lanes = (side: Seat) => (
    <div
      role="group"
      aria-label={names[side]}
      className="grid max-h-[34cqw] min-h-0 flex-1 grid-cols-4 gap-1.5"
    >
      {Array.from({ length: LANES }, (_, lane) => (
        <Slot
          key={lane}
          unit={view.sides[side].lanes[lane] ?? null}
          lane={lane}
          name={names[side]}
          target={isTarget(side, lane)}
          marked={selection?.type === 'unit' && selection.seat === side && selection.lane === lane}
          events={events.filter((event) => event.seat === side)}
          eventKey={`${view.round}-${view.turn}-${view.log.length}`}
          locale={locale}
          onClick={() => tapLane(side, lane)}
        />
      ))}
    </div>
  );

  return (
    <BoardLayout
      controls={
        <div
          className={cn(
            'mx-auto flex w-full max-w-lg flex-col gap-2 duel-wide:w-68 lg:duel-wide:w-96',
            view.phase === 'over' && 'duel-wide:hidden lg:duel-wide:flex',
          )}
        >
          {view.phase === 'battle' && (
            <div
              className={cn(
                sheetClass,
                'flex h-[5.5rem] items-center gap-2 overflow-hidden px-3 py-1.5 duel-wide:h-28',
              )}
            >
              <Info
                view={view}
                names={names}
                locale={locale}
                card={handCard ?? readUnit?.card ?? null}
                hint={hint}
              />
              {canAct && handCard && affordable && targets === null && (
                <ActionButton className="shrink-0 px-3" onClick={() => play()}>
                  {t.play}
                </ActionButton>
              )}
            </div>
          )}
          <div
            role="group"
            aria-label={t.hand}
            className="flex min-h-[4.75rem] justify-center gap-[3px]"
          >
            {view.hand.map((card, index) => (
              <HandCard
                key={`${index}-${card}`}
                card={card}
                locale={locale}
                selected={handIndex === index}
                dim={canAct && cardDef(card).cost > own.energy}
                onClick={() => setSelection(handIndex === index ? null : { type: 'hand', index })}
              />
            ))}
          </div>
          {canAct && (
            <ActionButton
              variant={handCard && affordable ? 'plain' : 'primary'}
              onClick={() => {
                playSound(attacks ? 'hit' : 'flip');
                setSelection(null);
                onMove({ type: 'end' });
              }}
            >
              {attacks ? t.attackEnd : t.end}
            </ActionButton>
          )}
        </div>
      }
    >
      <div className="@container mx-auto flex h-full w-full max-w-3xl flex-col justify-center gap-1.5">
        <SideBar side={enemy} seat={other} name={names[other]} view={view} locale={locale}>
          <span className="text-sm">{t.handCount(enemy.handCount)}</span>
        </SideBar>
        {lanes(other)}
        {lanes(seat)}
        <SideBar side={own} seat={seat} name={names[seat]} view={view} locale={locale}>
          {view.phase === 'battle' && (
            <Pearls
              left={own.energy}
              max={energyOf(view.round)}
              label={t.pearls(own.energy, energyOf(view.round))}
            />
          )}
        </SideBar>
      </div>
    </BoardLayout>
  );
}

/** Reef on the left, pearls or hand size on the right. */
function SideBar({
  side,
  seat,
  name,
  view,
  locale,
  children,
}: {
  side: SideView;
  seat: Seat;
  name: string;
  view: ClashView;
  locale: Locale;
  children: React.ReactNode;
}) {
  const t = boardTexts[locale];
  const change = currentEvents(view).events.reduce((sum, event) => {
    if (event.seat !== seat) return sum;
    if (event.type === 'reef') return sum - event.damage;
    return event.type === 'heal' ? sum + event.amount : sum;
  }, 0);
  return (
    <div className="flex min-h-7 shrink-0 items-center justify-between gap-2 px-1 leading-none font-bold">
      <span className="flex min-w-0 items-center gap-1.5">
        <SeatMark seat={seat} size={16} />
        <Icon name="reef" size={22} />
        <span className="text-xl tabular-nums" role="img" aria-label={t.reefLabel(name, side.reef)}>
          {side.reef}
        </span>
        {change !== 0 && (
          <span
            key={`${view.round}-${view.turn}-${change}`}
            className={cn('text-lg tabular-nums', styles.damage)}
            style={{ color: change < 0 ? COLORS.damage : '#9ce08f' }}
          >
            {change > 0 ? `+${change}` : `−${-change}`}
          </span>
        )}
      </span>
      {children}
    </div>
  );
}

function Pearls({ left, max, label }: { left: number; max: number; label: string }) {
  return (
    <span role="img" aria-label={label} className="flex items-center gap-0.5">
      {Array.from({ length: max }, (_, i) => (
        <Icon key={i} name={i < left ? 'pearl' : 'spent'} size={18} />
      ))}
    </span>
  );
}

const WATER = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" shape-rendering="crispEdges"><path fill="${COLORS.sea}" d="M0 0h48v48H0z"/><path fill="${COLORS.seaLight}" d="M6 9h9v3H6zM15 12h6v3h-6zM27 33h9v3h-9zM36 36h6v3h-6z"/><path fill="${COLORS.seaDark}" d="M30 12h9v3h-9zM9 36h9v3H9z"/></svg>`,
)}")`;

function Slot({
  unit,
  lane,
  name,
  target,
  marked,
  events,
  eventKey,
  locale,
  onClick,
}: {
  unit: Unit | null;
  lane: number;
  name: string;
  target: boolean;
  marked: boolean;
  events: readonly ClashEvent[];
  eventKey: string;
  locale: Locale;
  onClick: () => void;
}) {
  const t = boardTexts[locale];
  const names = CARD_TEXTS[locale];
  const hits = events.flatMap((event) =>
    event.type === 'hit' && event.lane === lane ? [event] : [],
  );
  const damage = hits.reduce((sum, hit) => sum + hit.damage, 0);
  const gone = unit ? null : (hits.findLast((hit) => hit.defeated)?.card ?? null);
  const arrived = events.some(
    (event) =>
      event.type === 'play' && event.lane === lane && cardDef(event.card).kind === 'animal',
  );
  const state = unit?.stunned ? t.stunned : unit?.resting ? t.resting : null;
  const label = [
    `${t.lane(lane + 1)} ${t.of(name)}`,
    ...(unit
      ? [
          names[unit.card].name,
          t.attack(unit.attack),
          t.health(unit.health, unit.maxHealth),
          ...(state ? [state] : []),
        ]
      : [gone ? t.defeated(names[gone].name) : t.empty]),
    ...(damage > 0 ? [`−${damage}`] : []),
  ].join(', ');

  return (
    <button
      type="button"
      aria-label={label}
      aria-disabled={!unit && !target}
      onClick={onClick}
      style={{ '--lane': WATER } as React.CSSProperties}
      className={cn(
        styles.lane,
        '@container relative min-h-0 min-w-0 touch-manipulation overflow-hidden border-4 border-[#221a2c] focus-visible:z-10 focus-visible:outline-4 focus-visible:outline-white',
        target && 'border-dashed border-[#efb850]',
        marked && 'border-[#efb850]',
      )}
    >
      {unit && (
        <span
          key={`${unit.card}-${hits.length > 0 ? eventKey : ''}`}
          className={cn(
            'absolute inset-0 flex flex-col items-center',
            hits.length > 0 ? styles.hurt : arrived && styles.arrive,
          )}
        >
          <CardArt
            card={unit.card}
            className={cn('min-h-0 w-full flex-1 p-0.5', unit.resting && 'opacity-75')}
          />
          <span
            className="flex w-full items-center justify-between px-1 py-0.5 text-lg leading-none font-bold tabular-nums"
            style={{ backgroundColor: COLORS.parchment, color: COLORS.ink }}
          >
            <span className="flex items-center gap-0.5">
              <span className="hidden @min-[4rem]:block">
                <Icon name="attack" size={14} />
              </span>
              {unit.attack}
            </span>
            <span
              className="flex items-center gap-0.5"
              style={{ color: unit.health < unit.maxHealth ? COLORS.attack : COLORS.health }}
            >
              <span className="hidden @min-[4rem]:block">
                <Icon name="health" size={14} />
              </span>
              {unit.health}
            </span>
          </span>
          {state && (
            <span className="absolute inset-x-0 top-0 bg-[#221a2c]/85 text-center text-xs leading-[1.35] font-semibold text-white">
              {state}
            </span>
          )}
        </span>
      )}
      {gone && (
        <CardArt
          key={eventKey}
          card={gone}
          className={cn('absolute inset-0 size-full p-1 grayscale', styles.gone)}
        />
      )}
      {hits.length > 0 && (
        <span
          key={`${eventKey}-damage`}
          className={cn(
            'absolute right-0 bottom-6 flex h-7 min-w-9 items-center justify-center border-2 border-[#221a2c] bg-[#a8322c] px-1 text-lg leading-none font-bold text-white tabular-nums',
            styles.damage,
          )}
        >
          −{damage}
        </span>
      )}
    </button>
  );
}

function HandCard({
  card,
  selected,
  dim,
  locale,
  onClick,
}: {
  card: CardId;
  selected: boolean;
  dim: boolean;
  locale: Locale;
  onClick: () => void;
}) {
  const t = boardTexts[locale];
  const def = cardDef(card);
  const label = [
    CARD_TEXTS[locale][card].name,
    t.cost(def.cost),
    ...(def.kind === 'animal' ? [t.attack(def.attack), t.health(def.health)] : [t.trick]),
  ].join(', ');
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'relative flex h-[4.75rem] w-14 lg:h-26 min-w-0 shrink touch-manipulation flex-col border-2 border-[#221a2c] transition-transform duration-150 focus-visible:outline-4 focus-visible:outline-white motion-reduce:transition-none lg:w-20',
        selected && '-translate-y-1.5 border-[#efb850] outline-2 outline-[#efb850]',
        dim && 'brightness-60',
      )}
      style={{ backgroundColor: COLORS.parchment, color: COLORS.ink }}
    >
      <CardArt card={card} back className="min-h-0 w-full flex-1" />
      <span
        className="absolute top-0 left-0 flex size-5 items-center justify-center border-r-2 border-b-2 border-[#221a2c] text-sm leading-none font-bold"
        style={{ backgroundColor: COLORS.pearl }}
      >
        {def.cost}
      </span>
      <span className="flex h-[1.1rem] w-full items-center justify-around text-sm leading-none font-bold tabular-nums">
        {def.kind === 'animal' ? (
          <>
            <span style={{ color: COLORS.attack }}>{def.attack}</span>
            <span style={{ color: COLORS.health }}>{def.health}</span>
          </>
        ) : (
          <span
            aria-hidden
            className="size-2 rotate-45"
            style={{ backgroundColor: COLORS.trickArt }}
          />
        )}
      </span>
    </button>
  );
}

/** Text of the chosen card, otherwise what happened last. */
function Info({
  view,
  names,
  locale,
  card,
  hint,
}: {
  view: ClashView;
  names: readonly [string, string];
  locale: Locale;
  card: CardId | null;
  hint: string | null;
}) {
  if (card) {
    const text = CARD_TEXTS[locale][card];
    return (
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3">
          <span className="text-base leading-tight font-bold">{text.name}</span>
          <Stats card={card} locale={locale} />
        </div>
        <p className="text-sm leading-tight lg:text-base">{text.text}</p>
        {hint && <p className="text-sm leading-tight font-bold lg:text-base">{hint}</p>}
      </div>
    );
  }
  const lines = eventLines(view, names, locale);
  return (
    <p className="min-w-0 flex-1 text-sm leading-snug lg:text-base">
      {lines.length > 0 ? lines.join(' ') : boardTexts[locale].hint}
    </p>
  );
}

/** The shark finds an empty lane and hits the reef, the swordfish hits the turtle. */
export function Illustration() {
  const card = (id: CardId, x: number, y: number, attack: number, health: number) => (
    <g>
      <path d={`M${x} ${y}h22v28h-22z`} fill={COLORS.outline} />
      <path d={`M${x + 1} ${y + 1}h20v26h-20z`} fill={COLORS.parchment} />
      <svg x={x + 1} y={y + 1} width={20} height={18}>
        <CardArt card={id} />
      </svg>
      <text x={x + 3} y={y + 26} fontSize={7} fontWeight={700} fill={COLORS.attack}>
        {attack}
      </text>
      <text
        x={x + 19}
        y={y + 26}
        fontSize={7}
        fontWeight={700}
        textAnchor="end"
        fill={COLORS.health}
      >
        {health}
      </text>
    </g>
  );
  return (
    <svg aria-hidden viewBox="0 0 64 80" shapeRendering="crispEdges" className="w-full">
      <path d="M0 0h64v80H0z" fill={COLORS.outline} />
      <path d="M2 2h60v76H2z" fill={COLORS.sea} />
      <path d="M12 12h8v2h-8zM16 18h8v2h-8zM8 24h6v2H8z" fill={COLORS.seaLight} />
      {card('turtle', 36, 6, 3, 6)}
      {card('shark', 6, 47, 4, 3)}
      {card('swordfish', 36, 47, 4, 4)}
      <path
        d="M16 32h2v12h-2zM14 34h6v2h-6zM12 36h10v2H12zM46 36h2v8h-2zM44 38h6v2h-6z"
        fill={COLORS.brass}
      />
    </svg>
  );
}
