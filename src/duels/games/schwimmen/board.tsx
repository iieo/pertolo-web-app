'use client';

import { useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardLayout } from '../../kit/board-frame';
import { PlayingCard } from '../../kit/cards';
import type { Card } from '../../kit/deck';
import type { BoardProps } from '../../kit/define';
import { playSound } from '../../kit/sound';
import { NextButton } from '../../kit/next-button';
import { ActionButton } from '../../kit/ui';
import { otherSeat, type Locale, type Seat } from '../../types';
import styles from './board.module.css';
import { COLORS } from './colors';
import { handValue, type SwimMove, type SwimView } from './engine';
import { boardTexts, countText, eventText, pointsText } from './i18n';
import { Lives, TableTop } from './table';

const WIDTH = 'clamp(3rem, calc(20dvh - 4.5rem), 7rem)';
/** The result takes some room, so the cards step back a little. */
const WIDTH_OVER = 'clamp(3rem, calc(20dvh - 5.25rem), 7rem)';

function Cards({
  cards,
  label,
  locale,
  width = WIDTH,
  picked = null,
  fresh = [],
  onPick,
}: {
  cards: readonly Card[];
  label: string;
  locale: Locale;
  width?: string;
  picked?: Card | null;
  fresh?: readonly Card[];
  onPick?: (card: Card) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex justify-center gap-3 duel-wide:gap-2 lg:duel-wide:gap-3"
    >
      {cards.map((card) => (
        <span key={card} className={cn('block', fresh.includes(card) && styles.land)}>
          <PlayingCard
            card={card}
            width={width}
            locale={locale}
            selected={picked === card}
            onClick={onPick && (() => onPick(card))}
          />
        </span>
      ))}
    </div>
  );
}

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  onMove,
}: BoardProps<SwimView, SwimMove>) {
  const t = boardTexts[locale];
  const other = otherSeat(seat);
  const [picked, setPicked] = useState<{ hand: Card | null; middle: Card | null }>({
    hand: null,
    middle: null,
  });
  const canAct = isActive && view.phase === 'play';
  const hand = canAct && picked.hand && view.hand.includes(picked.hand) ? picked.hand : null;
  const middle =
    canAct && picked.middle && view.middle.includes(picked.middle) ? picked.middle : null;

  const send = (move: SwimMove) => {
    playSound(move.type === 'knock' ? 'hit' : 'flip');
    setPicked({ hand: null, middle: null });
    onMove(move);
  };

  const width = view.phase === 'over' ? WIDTH_OVER : WIDTH;
  const own = handValue(view.hand);
  const text = (value: number) => pointsText(value, locale);
  const after =
    hand && middle
      ? handValue(view.hand.map((card) => (card === hand ? middle : card))).value
      : null;
  const last = view.log[view.log.length - 1];
  const fresh =
    last?.type === 'swap'
      ? [last.gave]
      : last?.type === 'swapAll' || (last?.type === 'pass' && last.renewed)
        ? view.middle
        : [];
  const theirs = view.log.find((event) => event.seat === other);

  let hint = t.hint;
  if (after !== null) hint = t.hintAfter(text(after));
  else if (hand && !middle) hint = t.hintMiddle;
  else if (middle && !hand) hint = t.hintHand;
  else if (view.knocked === other) hint = t.lastTurn;
  else if (view.passes === 1 && !hand) hint = t.renewHint;

  return (
    <BoardLayout
      controls={
        <div
          className={cn(
            'mx-auto flex w-full max-w-lg flex-col gap-2',
            view.phase === 'over' ? 'duel-wide:w-48 lg:duel-wide:w-80' : 'duel-wide:w-80',
          )}
        >
          <div className={canAct ? 'pt-3' : undefined}>
            <Cards
              width={width}
              cards={view.hand}
              label={t.hand}
              locale={locale}
              picked={hand}
              onPick={
                canAct
                  ? (card) =>
                      setPicked((old) => ({ ...old, hand: old.hand === card ? null : card }))
                  : undefined
              }
            />
          </div>
          <p className="text-center text-base leading-tight">
            <strong className="text-lg font-bold">
              {view.phase === 'play' ? t.hand : names[seat]}: {t.points(text(own.value))}
            </strong>{' '}
            <span className="whitespace-nowrap">({countText(own, locale)})</span>
          </p>
          {canAct && (
            <>
              <p className="text-center text-sm leading-tight font-medium text-balance">{hint}</p>
              <div className="grid grid-cols-2 gap-2">
                <ActionButton
                  className="px-2"
                  disabled={after === null}
                  onClick={() => hand && middle && send({ type: 'swap', hand, middle })}
                >
                  {after === null ? t.swap : t.swapPreview(text(after))}
                </ActionButton>
                <ActionButton
                  variant="plain"
                  className="px-2"
                  aria-label={t.swapAllLabel(text(handValue(view.middle).value))}
                  onClick={() => send({ type: 'swapAll' })}
                >
                  {t.swapAll(text(handValue(view.middle).value))}
                </ActionButton>
                <ActionButton
                  variant="plain"
                  className="px-2"
                  onClick={() => send({ type: 'pass' })}
                >
                  {t.pass}
                </ActionButton>
                {view.knocked === null && (
                  <ActionButton
                    variant="plain"
                    className="px-2"
                    onClick={() => send({ type: 'knock' })}
                  >
                    {t.knock}
                  </ActionButton>
                )}
              </div>
            </>
          )}
          {view.phase === 'roundOver' && isActive && (
            <NextButton onClick={() => onMove({ type: 'next' })}>{t.next}</NextButton>
          )}
        </div>
      }
    >
      <div className="relative mx-auto flex h-full w-full max-w-3xl flex-col items-center justify-between gap-1 p-[1.125rem] text-white">
        <TableTop />
        <div className="relative flex w-full flex-col items-center gap-1">
          <div className="flex max-w-full items-center justify-center gap-3">
            <PersonRow view={view} seat={other} name={names[other]} locale={locale} />
            {!view.otherHand && (
              <div aria-hidden className="flex gap-1 duel-wide:hidden lg:duel-wide:flex">
                {[0, 1, 2].map((i) => (
                  <PlayingCard
                    key={i}
                    card={null}
                    width="1.4rem"
                    backColor={COLORS.back}
                    locale={locale}
                  />
                ))}
              </div>
            )}
          </div>
          {view.otherHand && (
            <>
              <Cards
                width={width}
                cards={view.otherHand}
                label={t.handOf(names[other])}
                locale={locale}
              />
              {view.phase === 'roundOver' && (
                <p className="text-base leading-tight font-semibold">
                  {t.points(text(handValue(view.otherHand).value))}
                </p>
              )}
            </>
          )}
        </div>
        {view.phase === 'play' && (
          <div className="relative flex flex-col items-center gap-1">
            <Cards
              cards={view.middle}
              label={t.middle}
              locale={locale}
              picked={middle}
              fresh={fresh}
              onPick={
                canAct
                  ? (card) =>
                      setPicked((old) => ({ ...old, middle: old.middle === card ? null : card }))
                  : undefined
              }
            />
            {theirs && view.turn === seat && (
              <p className="pt-1 text-center text-sm leading-tight font-medium text-balance">
                {eventText(theirs, names[other], locale)}
              </p>
            )}
          </div>
        )}
        {view.phase !== 'over' && (
          <div className="relative max-w-full">
            <PersonRow view={view} seat={seat} name={names[seat]} locale={locale} />
          </div>
        )}
      </div>
    </BoardLayout>
  );
}

function PersonRow({
  view,
  seat,
  name,
  locale,
}: {
  view: SwimView;
  seat: Seat;
  name: string;
  locale: Locale;
}) {
  const t = boardTexts[locale];
  const left = view.lives[seat];
  const out = view.phase === 'over' && view.end?.loser === seat;
  const label = out ? t.out : left === 0 ? t.swimming : t.lives(left);
  return (
    <p className="flex max-w-full items-center gap-2 text-base leading-tight font-semibold">
      <span className="min-w-0 truncate">{name}</span>
      <Lives left={left} start={view.startLives} label={label} />
      {left === 0 && <span aria-hidden>{label}</span>}
    </p>
  );
}

export function Illustration() {
  return (
    <div aria-hidden className="relative flex flex-col items-center gap-2 px-4 py-6 text-white">
      <TableTop />
      <div className="relative flex w-full justify-center gap-1">
        {(['hearts-K', 'hearts-A', 'spades-8'] as const).map((card) => (
          <span key={card} className="block w-[30%]">
            <PlayingCard card={card} width="100%" locale="de" />
          </span>
        ))}
      </div>
      <p className="relative text-sm font-bold whitespace-nowrap">10 + 11 = 21</p>
    </div>
  );
}
