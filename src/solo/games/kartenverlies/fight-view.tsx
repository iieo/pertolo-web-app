'use client';

import { type RefObject, useEffect, useRef, useState } from 'react';

import { CircleHelp } from 'lucide-react';

import { panelClass, sheetClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import { playSound } from '../../kit/settings';
import type { Locale } from '../../types';
import { FLOATS, foeSize } from './art/foes';
import { foeDef, type FoeEffect } from './data/foes';
import { STATUSES } from './data/types';
import {
  canPlay,
  costOf,
  type Fight,
  type Foe,
  foeHit,
  forecast,
  isBright,
  isDark,
  LATE,
  movesOf,
  needsTarget,
  preview,
  type Unit,
  unrestLimit,
} from './fight';
import { gameTexts } from './i18n';
import type { Sheet } from './sheets';
import { cardText, nameOf, plainText, planText } from './text';
import { Bar, CardFacts, CardTile, focusRing, Icon } from './ui';
import { FLOOR, HERO_X, HOVER, slotWidth, slotX, texel } from './view';
import { WORDS } from './words';

/** A card waits for a target, everybody is possible. */
export const ALL = -1;

export interface Fx {
  id: number;
  foes: Record<number, { life: number; guard: number }>;
  life: number;
  guard: number;
}

/** Signs above an enemy: what it plans, with the numbers that will really arrive. */
export function planSigns(fight: Fight, foe: Foe): { icon: string; text: string }[] {
  return movesOf(foe).map((e: FoeEffect) => {
    switch (e.k) {
      case 'hit': {
        const times = e.times ?? 1;
        let n = foeHit(fight, foe, e.n);
        if ((foe.st.dazzle ?? 0) >= times) n = Math.floor(n / 2);
        if ((fight.me.st.veil ?? 0) >= times) n = Math.floor(n / 2);
        return { icon: 'hit', text: times > 1 ? `${times}\u00d7${n}` : String(n) };
      }
      case 'guard':
        return { icon: 'guard', text: String(e.n) };
      case 'give':
        return { icon: e.to === 'me' ? 'curse' : 'help', text: '' };
      case 'light':
        return { icon: e.n > 0 ? 'light' : 'dim', text: String(e.n).replace('-', '\u2212') };
      case 'devour':
        return { icon: 'dim', text: '' };
      case 'add':
        return { icon: 'add', text: String(e.n) };
      case 'summon':
        return { icon: 'summon', text: '' };
      case 'heal':
        return { icon: 'heal', text: '' };
      case 'wait':
        return { icon: 'wait', text: '' };
    }
  });
}

const plateClass = 'bg-[#1a1328]/85 text-white';

function Signs({ unit, max = 4 }: { unit: Unit; max?: number }) {
  const on = STATUSES.filter((s) => unit.st[s]);
  return (
    <span className="flex flex-wrap justify-center gap-x-1.5">
      {on.slice(0, max).map((s) => (
        <span key={s} className="flex items-center text-base leading-5 font-bold">
          <Icon name={s} scale={0.8} />
          {unit.st[s]}
        </span>
      ))}
      {on.length > max && <span className="text-base leading-5 font-bold">+{on.length - max}</span>}
    </span>
  );
}
const signLabel = (unit: Unit, locale: Locale) =>
  [
    unit.guard ? `${WORDS.guard.name[locale]} ${unit.guard}` : '',
    ...STATUSES.filter((s) => unit.st[s]).map((s) => `${WORDS[s].name[locale]} ${unit.st[s]}`),
  ].filter(Boolean);

const Floater = ({ fx, life, guard }: { fx: Fx; life: number; guard: number }) =>
  (life !== 0 || guard > 0) && (
    <span
      key={fx.id}
      aria-hidden="true"
      className="pointer-events-none absolute -top-1 left-1/2 z-20 -translate-x-1/2 text-3xl font-bold whitespace-nowrap text-white [text-shadow:0_0_4px_#000,2px_2px_0_#7a1026,-2px_0_0_#7a1026] motion-safe:animate-[duel-rise_260ms_ease-out]"
    >
      {life > 0 ? `\u2212${life}` : life < 0 ? `+${-life}` : <Icon name="guard" scale={1.4} />}
    </span>
  );

/** One line of the lesson or a hint, together with the cards it is about. */
export interface Coach {
  text: string;
  cards?: readonly string[];
  end?: boolean;
  foe?: boolean;
}

export function FightView({
  fight,
  locale,
  busy,
  acting,
  fx,
  coach,
  sceneRef,
  size,
  onPlay,
  onEnd,
  onSheet,
  onTarget,
  onSkip,
  asleep,
}: {
  fight: Fight;
  locale: Locale;
  /** The enemies act, nothing can be played. */
  busy: boolean;
  acting: number | null;
  fx: Fx | null;
  coach: Coach | null;
  sceneRef: RefObject<HTMLDivElement | null>;
  size: { width: number; height: number };
  onPlay: (card: number, target: number | null) => void;
  onEnd: () => void;
  onSheet: (sheet: Sheet) => void;
  onTarget: (key: number | null) => void;
  onSkip: () => void;
  asleep: boolean;
}) {
  const t = gameTexts[locale];
  const [chosen, setChosen] = useState<number | null>(null);
  const [aimed, setAimed] = useState<number | null>(null);
  const [sure, setSure] = useState(false);
  const calmFrom = useRef(0);
  const hand = useRef<HTMLDivElement>(null);

  const ready = !busy && !fight.over;
  const sel = ready && chosen !== null && fight.hand.includes(chosen) ? chosen : null;
  const card = sel === null ? null : fight.cards[sel]!;
  const aims = card !== null && needsTarget(card);
  const only = fight.foes.length === 1 ? fight.foes[0]!.key : null;
  const target = aims ? (fight.foes.find((f) => f.key === aimed)?.key ?? only) : null;
  const playable = sel !== null && canPlay(fight, sel);
  const canStill = ready && fight.hand.some((i) => canPlay(fight, i));

  // The button ends a turn only after a moment, so a tap meant for a card never does.
  useEffect(() => {
    calmFrom.current = performance.now() + 450;
  }, [fight.turn, fight.hand.length, busy]);
  useEffect(() => {
    if (!sure) return;
    const timer = setTimeout(() => setSure(false), 3000);
    return () => clearTimeout(timer);
  }, [sure]);
  useEffect(
    () => onTarget(aims && playable ? (target ?? ALL) : null),
    [aims, playable, target, onTarget],
  );

  const play = (key: number | null) => {
    if (sel === null || !playable) return;
    if (aims && key === null) return;
    setChosen(null);
    setSure(false);
    onPlay(sel, aims ? key : null);
  };
  const choose = (index: number) => {
    if (!ready) return;
    setSure(false);
    if (sel === index && (!aims || only !== null)) return play(only);
    playSound('flip');
    setChosen(sel === index ? null : index);
  };
  const end = () => {
    const now = performance.now();
    if (!ready || now < calmFrom.current) return;
    if (canStill && !sure) {
      setSure(true);
      calmFrom.current = now + 350;
      return;
    }
    setSure(false);
    setChosen(null);
    onEnd();
  };

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      if (asleep || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (document.querySelector('dialog[open]')) return;
      const onButton = (e.target as HTMLElement).closest?.('button, a, input');
      if (/^\d$/.test(e.key)) {
        const index = fight.hand[(Number(e.key) + 9) % 10];
        if (index !== undefined) choose(index);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        if (!aims) return;
        const at = fight.foes.findIndex((f) => f.key === target);
        const step = e.key === 'ArrowRight' ? 1 : -1;
        const next = at < 0 ? 0 : (at + step + fight.foes.length) % fight.foes.length;
        setAimed(fight.foes[next]!.key);
        e.preventDefault();
      } else if (e.key === 'Enter' && !onButton) play(target ?? fight.foes[0]?.key ?? null);
      else if (e.key === 'Escape') setChosen(null);
      else if (e.key.toLowerCase() === 'e') end();
    };
  });
  useEffect(() => {
    const listen = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener('keydown', listen);
    return () => window.removeEventListener('keydown', listen);
  }, []);

  const px = texel(
    size.width,
    size.height,
    fight.foes.map((f) => f.id),
  );
  const all = sel !== null && !aims ? preview(fight, sel, null) : null;
  const { life: loss, saved } = ready ? forecast(fight) : { life: 0, saved: false };
  const count = fight.foes.length;
  const tall = fight.hand.length <= 5;
  const bright = isBright(fight);
  const dark = isDark(fight);
  const actor = fight.foes.find((f) => f.key === acting);
  const danger = loss >= fight.me.hp;
  const shown = fight.foes.find((f) => f.key === target);

  return (
    <div className="absolute inset-0 grid grid-cols-1 grid-rows-[minmax(0,1fr)_auto_auto] gap-2 duel-wide:max-lg:grid-cols-[minmax(0,1fr)_minmax(0,21.5rem)] duel-wide:max-lg:grid-rows-[minmax(0,1fr)_auto] duel-wide:max-lg:gap-x-3">
      <div
        ref={sceneRef}
        className="relative min-h-0 duel-wide:max-lg:pt-0"
        onClick={busy ? onSkip : undefined}
      >
        {size.width > 0 &&
          fight.foes.map((foe, i) => {
            const def = foeDef(foe.id);
            const own = aims && playable ? preview(fight, sel!, foe.key) : all;
            const hit = own?.foes[foe.key];
            const signs = planSigns(fight, foe);
            const top = (foeSize(foe.id).h + (FLOATS.has(foe.id) ? HOVER : 0)) * px;
            const plan = plainText(planText(movesOf(foe), locale, fight, foe), locale);
            const mine = fx?.foes[foe.key];
            const label = [
              def.name[locale],
              `${t.life} ${foe.hp} / ${foe.max}`,
              ...signLabel(foe, locale),
              `${t.next}: ${plan}`,
              hit?.dead ? t.previewDead : hit?.life ? `\u2212${hit.life}` : '',
            ]
              .filter(Boolean)
              .join(', ');
            return (
              <button
                key={foe.key}
                type="button"
                aria-label={label}
                disabled={busy}
                onClick={(e) => {
                  e.stopPropagation();
                  if (playable && (aims || hit)) play(foe.key);
                  else onSheet({ k: 'foe', key: foe.key });
                }}
                className={cn(
                  'absolute inset-y-0 flex -translate-x-1/2 cursor-pointer flex-col items-center justify-end text-white outline-white',
                  focusRing,
                  coach?.foe && 'animate-pulse motion-reduce:animate-none',
                )}
                style={{ left: `${slotX(count, i) * 100}%`, width: `${slotWidth(count) * 100}%` }}
              >
                <span
                  className="absolute inset-x-0 flex flex-col items-center gap-1"
                  style={{ bottom: `calc(${(1 - FLOOR) * 100}% + ${Math.round(top) + 4}px)` }}
                >
                  {mine && fx && <Floater fx={fx} {...mine} />}
                  {hit && (hit.life > 0 || hit.guard > 0) && (
                    <span className="bg-[#a01c38] px-1.5 text-lg leading-6 font-bold whitespace-nowrap text-white ring-2 ring-white">
                      {hit.dead ? (
                        t.previewDead
                      ) : hit.life > 0 ? (
                        `\u2212${hit.life}`
                      ) : (
                        <Icon name="guard" />
                      )}
                    </span>
                  )}
                  <span
                    className={cn(
                      'flex flex-wrap items-center justify-center gap-x-1.5 bg-[#f3e3c0] px-1.5 text-lg leading-7 font-bold text-[#241a30] ring-2 ring-[#241a30]',
                    )}
                  >
                    {signs.map((s, j) => (
                      <span key={j} className="flex items-center gap-0.5">
                        <Icon name={s.icon} scale={1.15} />
                        {s.text}
                      </span>
                    ))}
                  </span>
                </span>
                <span
                  className="absolute inset-x-0.5 flex flex-col items-center gap-0.5"
                  style={{ top: `calc(${FLOOR * 100}% + 3px)` }}
                >
                  <span className="flex w-full max-w-40 items-center gap-1">
                    {foe.guard > 0 && (
                      <span
                        className={cn(
                          plateClass,
                          'flex items-center text-base leading-5 font-bold',
                        )}
                      >
                        <Icon name="guard" scale={0.8} />
                        {foe.guard}
                      </span>
                    )}
                    <Bar value={foe.hp} max={foe.max} loss={hit?.life} />
                  </span>
                  <span className={plateClass}>
                    <Signs unit={foe} max={count === 1 ? 7 : 3} />
                  </span>
                </span>
              </button>
            );
          })}
        <div className="absolute text-white" style={{ left: `${HERO_X * 100}%`, bottom: '45%' }}>
          {fx && <Floater fx={fx} life={fx.life} guard={0} />}
        </div>
        <span className={cn(plateClass, 'absolute top-0 left-0 px-1.5 text-base leading-6')}>
          {t.turn(fight.turn)}
        </span>
      </div>

      <button
        type="button"
        onClick={() => onSheet({ k: 'me' })}
        aria-label={[
          t.yourself,
          `${t.life} ${fight.me.hp} / ${fight.me.max}`,
          `${WORDS.light.name[locale]} ${fight.light}${bright ? `, ${WORDS.bright.name[locale]}` : dark ? `, ${WORDS.dark.name[locale]}` : ''}`,
          `${WORDS.unrest.name[locale]} ${t.bookCount(fight.unrest, unrestLimit(fight))}`,
          ...signLabel(fight.me, locale),
        ].join(', ')}
        className={cn(
          panelClass,
          focusRing,
          'mx-auto flex min-h-12 w-full max-w-2xl cursor-pointer flex-col justify-center gap-0.5 px-2 py-1',
        )}
      >
        <span className="flex w-full items-center gap-2">
          <Icon name="life" />
          <Bar
            value={fight.me.hp}
            max={fight.me.max}
            withMax
            loss={Math.min(loss, fight.me.hp)}
            className="min-w-14 flex-1"
          />
          {fight.me.guard > 0 && (
            <span className="flex items-center text-lg leading-6 font-bold">
              <Icon name="guard" />
              {fight.me.guard}
            </span>
          )}
          <span className="flex items-center text-lg leading-6 font-bold">
            <Icon name="light" />
            {fight.light}
            {(bright || dark) && (
              <span
                className={cn(
                  'ml-1 px-1 text-base',
                  bright ? 'bg-[#fff0b0] text-[#241a30]' : 'bg-[#1d2846] text-white',
                )}
              >
                {WORDS[bright ? 'bright' : 'dark'].name[locale]}
              </span>
            )}
          </span>
          <span className="flex items-center text-lg leading-6 font-bold">
            <Icon name="unrest" />
            {fight.unrest}/{unrestLimit(fight)}
          </span>
        </span>
        {STATUSES.some((s) => fight.me.st[s]) && <Signs unit={fight.me} max={7} />}
      </button>
      <div className="mx-auto flex w-full max-w-2xl min-w-0 flex-col justify-end gap-2 duel-wide:max-lg:col-start-2 duel-wide:max-lg:row-span-2 duel-wide:max-lg:row-start-1 duel-wide:max-lg:pt-10">
        <div className={cn(sheetClass, 'flex min-h-28 items-center gap-2 p-2.5')} data-detail>
          {card && sel !== null ? (
            <>
              <div className="min-w-0 flex-1 self-start">
                <CardFacts
                  card={card}
                  locale={locale}
                  text={cardText(card, locale, { fight, target: shown })}
                  extra={
                    <span className="flex">
                      <button
                        type="button"
                        aria-label={`${nameOf(card, locale)}: ${t.next}`}
                        className={cn(
                          '-my-3 flex size-11 cursor-pointer items-center justify-center',
                          focusRing,
                        )}
                        onClick={() => onSheet({ k: 'card', card })}
                      >
                        <CircleHelp size={22} aria-hidden />
                      </button>
                    </span>
                  }
                />
              </div>
              {playable && (!aims || target !== null) ? (
                <ActionButton className="shrink-0 px-3" onClick={() => play(target)}>
                  {t.play}
                </ActionButton>
              ) : (
                <p
                  className={cn(
                    'w-20 shrink-0 text-center leading-tight font-bold',
                    !playable && 'text-[#8d1a2f]',
                  )}
                >
                  {playable ? t.chooseTarget : costOf(card) === null ? t.notPlayable : t.noBreath}
                </p>
              )}
            </>
          ) : (
            <p className="w-full leading-snug">
              {busy ? (
                actor ? (
                  <>
                    <b className="block">{foeDef(actor.id).name[locale]}</b>
                    {plainText(planText(movesOf(actor), locale, fight, actor), locale)}
                  </>
                ) : (
                  <b>{t.enemyTurn}</b>
                )
              ) : fight.over === 'won' ? (
                <b className="block text-center text-xl">{t.won}</b>
              ) : (
                <>
                  <span>{coach ? coach.text : fight.turn >= LATE ? t.lateTurn : t.choose}</span>
                  <b className={cn('block', loss > 0 && 'text-[#8d1a2f]')}>
                    {saved
                      ? t.comingSaved
                      : danger
                        ? t.comingDead
                        : loss > 0
                          ? t.coming(loss)
                          : t.comingNone}
                  </b>
                </>
              )}
            </p>
          )}
        </div>

        <div
          ref={hand}
          role="group"
          aria-label={t.bookTabs.cards}
          data-game-focus
          tabIndex={-1}
          className={cn(
            'grid h-34 outline-none grid-cols-5 gap-x-1.5 gap-y-2 pt-1',
            tall ? 'grid-rows-1' : 'grid-rows-2',
          )}
        >
          {fight.hand.map((index) => {
            const c = fight.cards[index]!;
            const can = ready && canPlay(fight, index);
            const cost = costOf(c);
            return (
              <CardTile
                key={index}
                card={c}
                locale={locale}
                fight={fight}
                target={index === sel ? shown : undefined}
                tall={tall}
                dim={!can}
                short={cost !== null && cost > fight.breath}
                selected={sel === index}
                glows={ready && sel === null && !!coach?.cards?.includes(c.c) && can}
                aria-pressed={sel === index}
                label={`${nameOf(c, locale)}, ${cost === null ? '' : `${t.cost} ${cost}, ${!can && ready && cost !== null ? `. ${t.noBreath}` : ''}`}${plainText(cardText(c, locale, { fight }), locale)}`}
                onClick={() => choose(index)}
              />
            );
          })}
        </div>

        <div className="flex items-stretch gap-2">
          <PileButton
            name={t.drawPile}
            icon="cards"
            n={fight.draw.length}
            onClick={() =>
              onSheet({
                k: 'cards',
                title: t.drawPile,
                cards: sorted(fight, fight.draw, locale),
                info: t.pileInfo,
              })
            }
          />
          <PileButton
            name={t.discardPile}
            icon="add"
            n={fight.discard.length}
            onClick={() =>
              onSheet({
                k: 'cards',
                title: t.discardPile,
                cards: sorted(fight, fight.discard, locale),
              })
            }
          />
          {fight.gone.length > 0 && (
            <PileButton
              name={t.gonePile}
              icon="burnOut"
              n={fight.gone.length}
              onClick={() =>
                onSheet({ k: 'cards', title: t.gonePile, cards: sorted(fight, fight.gone, locale) })
              }
            />
          )}
          <span
            className="flex min-w-13 items-center justify-center gap-0.5 bg-[#1d4a63] px-1 text-xl font-bold text-white ring-2 ring-[#0d2734]"
            aria-label={`${t.cost} ${fight.breath}`}
            role="img"
          >
            <Icon name="breath" />
            {fight.breath}
          </span>
          <ActionButton
            variant={canStill && !sure ? 'plain' : 'primary'}
            className={cn(
              'min-w-0 flex-1 px-1 leading-tight',
              coach?.end && 'animate-pulse motion-reduce:animate-none',
            )}
            aria-label={sure ? t.endSure : t.end}
            disabled={!ready}
            onClick={end}
          >
            {sure ? t.endSureShort : fight.gone.length > 0 ? t.endShort : t.end}
          </ActionButton>
        </div>
      </div>
    </div>
  );
}

const sorted = (f: Fight, pile: readonly number[], locale: Locale) =>
  pile
    .map((i) => f.cards[i]!)
    .sort((a, b) => nameOf(a, locale).localeCompare(nameOf(b, locale), locale));

const PileButton = ({
  name,
  icon,
  n,
  onClick,
}: {
  name: string;
  icon: string;
  n: number;
  onClick: () => void;
}) => (
  <button
    type="button"
    aria-label={`${name}: ${n}`}
    onClick={onClick}
    className={cn(
      panelClass,
      focusRing,
      'flex min-h-11 min-w-13 cursor-pointer items-center justify-center gap-0.5 px-1 py-0 text-lg font-bold [--step:2px]',
    )}
  >
    <Icon name={icon} />
    {n}
  </button>
);
