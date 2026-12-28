'use client';

import { useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardLayout } from '../../kit/board-frame';
import { cardName, PlayingCard, SuitIcon } from '../../kit/cards';
import { type Card, rankOf } from '../../kit/deck';
import type { BoardProps } from '../../kit/define';
import { playSound } from '../../kit/sound';
import { NextButton } from '../../kit/next-button';
import { ActionButton } from '../../kit/ui';
import { otherSeat } from '../../types';
import styles from './board.module.css';
import { COLORS } from './colors';
import { type MauMove, type MauView, SUITS } from './engine';
import { Hand } from './hand';
import { boardTexts, suitName, turnText } from './i18n';
import { Sign, TableTop } from './table';

type Props = BoardProps<MauView, MauMove>;

export default function Board(props: Props) {
  const { view, seat, names, locale, isActive, onMove } = props;
  const t = boardTexts[locale];
  const other = otherSeat(seat);
  const [picked, setPicked] = useState<Card | null>(null);
  const canAct = isActive && view.phase === 'play';
  const selected = canAct
    ? (view.drawn ?? (picked !== null && view.playable.includes(picked) ? picked : null))
    : null;

  const play = (card: Card) => {
    playSound('place');
    setPicked(null);
    onMove({ type: 'play', card });
  };
  const draw = () => {
    playSound('flip');
    setPicked(null);
    onMove({ type: 'draw' });
  };
  const needsWish = (card: Card) => rankOf(card) === 'J' && view.hand.length > 1;
  const pick = (card: Card) => {
    if (!canAct) return;
    // Lets the engine explain why a card does not fit.
    if (!view.playable.includes(card)) onMove({ type: 'play', card });
    else if (card === selected && !needsWish(card)) play(card);
    else setPicked(card);
  };

  // After your own move the line above the board says what you did.
  const showTheirs = view.turn === seat || view.log[view.log.length - 1]?.seat === other;
  const theirTurn = showTheirs ? view.log.filter((event) => event.seat === other) : [];

  return (
    <BoardLayout
      controls={
        (view.phase !== 'over' || view.hand.length > 0) && (
          <div
            className={cn(
              'mx-auto flex w-full max-w-lg flex-col gap-2 lg:duel-wide:w-96',
              view.phase === 'over' ? 'duel-wide:w-44' : 'duel-wide:w-80',
            )}
          >
            <Hand
              cards={view.hand}
              playable={canAct ? view.playable : null}
              selected={selected}
              fresh={view.fresh}
              locale={locale}
              label={t.hand}
              onPick={canAct ? pick : undefined}
            />
            {canAct && (
              <Actions
                {...props}
                selected={selected}
                needsWish={selected !== null && needsWish(selected)}
                onPlay={play}
                onDraw={draw}
              />
            )}
            {view.phase === 'roundOver' && isActive && (
              <NextButton onClick={() => onMove({ type: 'next' })}>{t.nextRound}</NextButton>
            )}
          </div>
        )
      }
    >
      <div className="relative mx-auto flex h-full w-full max-w-3xl flex-col items-center justify-between gap-1 p-5 text-white">
        <TableTop />
        <div className="relative flex w-full flex-col items-center gap-1">
          {view.otherHand === null ? (
            <Backs count={view.counts[other]} />
          ) : (
            view.otherHand.length > 0 && (
              <div className="w-full max-w-60">
                <Hand cards={view.otherHand} playable={null} locale={locale} label={names[other]} />
              </div>
            )
          )}
          {view.phase === 'play' && (
            <p
              className={cn(
                'text-center text-base leading-tight font-semibold',
                view.counts[other] === 1 && 'text-lg font-bold text-[#ffd479]',
              )}
            >
              {names[other]}: {t.cards(view.counts[other])}
            </p>
          )}
        </div>
        <Piles {...props} canDraw={canAct && view.drawn === null} onDraw={draw} />
        <p className="relative min-h-5 text-center text-sm leading-tight font-medium text-balance">
          {theirTurn.length > 0 && view.phase === 'play'
            ? turnText(names[other], theirTurn, locale)
            : ''}
        </p>
      </div>
    </BoardLayout>
  );
}

/** The hidden cards of the other person as a small fan. */
function Backs({ count }: { count: number }) {
  const shown = Math.min(count, 12);
  return (
    <div aria-hidden className="flex h-11 justify-center pl-4">
      {Array.from({ length: shown }, (_, i) => (
        <span key={i} className="-ml-4 block" style={{ width: '1.9rem' }}>
          <PlayingCard card={null} width="1.9rem" backColor={COLORS.back} locale="de" />
        </span>
      ))}
    </div>
  );
}

function Piles({
  view,
  locale,
  canDraw,
  onDraw,
}: Props & { canDraw: boolean; onDraw: () => void }) {
  const t = boardTexts[locale];
  const width =
    view.hand.length > 14 ? 'clamp(3.25rem, 9dvh, 7rem)' : 'clamp(3.75rem, 12dvh, 7rem)';
  return (
    <div className="relative flex w-full items-center justify-center gap-4 duel-wide:gap-2 lg:duel-wide:gap-4">
      <div className="w-12 duel-wide:hidden" />
      <div className="relative" style={{ width }}>
        {view.stock > 0 ? (
          <>
            {view.stock > 6 && (
              <span aria-hidden className="absolute top-1 left-1">
                <PlayingCard card={null} width={width} backColor={COLORS.back} locale={locale} />
              </span>
            )}
            <span className="relative block">
              <PlayingCard
                card={null}
                width={width}
                backColor={COLORS.back}
                locale={locale}
                label={t.stock(view.stock)}
                onClick={canDraw ? onDraw : undefined}
              />
            </span>
          </>
        ) : (
          <EmptySpot label={t.stock(0)} />
        )}
      </div>
      <div className="relative" style={{ width }}>
        {view.below && (
          <span aria-hidden className="absolute inset-0 -rotate-6">
            <PlayingCard card={view.below} width={width} locale={locale} />
          </span>
        )}
        <span key={view.top} className={cn('relative block', styles.land)}>
          <PlayingCard
            card={view.top}
            width={width}
            locale={locale}
            label={t.pile(cardName(view.top, locale))}
          />
        </span>
      </div>
      <div className="w-12 text-center text-sm duel-wide:not-lg:w-10 leading-tight font-semibold">
        {view.wish && (
          <div role="img" aria-label={t.wish(suitName(view.wish, locale))}>
            <Sign suit={view.wish} />
            {suitName(view.wish, locale)}
          </div>
        )}
        {view.penalty > 0 && view.phase === 'play' && (
          <div role="img" aria-label={t.drawMany(view.penalty)}>
            <Sign text={`+${view.penalty}`} />
          </div>
        )}
      </div>
    </div>
  );
}

function EmptySpot({ label }: { label: string }) {
  return (
    <svg role="img" aria-label={label} viewBox="0 0 20 28" shapeRendering="crispEdges">
      <path
        d="M1 1h18v26H1zM2 2v24h16V2z"
        fillRule="evenodd"
        fill={COLORS.brassDark}
        opacity="0.8"
      />
    </svg>
  );
}

function Actions({
  view,
  locale,
  selected,
  needsWish,
  onPlay,
  onDraw,
  onMove,
}: Props & {
  selected: Card | null;
  needsWish: boolean;
  onPlay: (card: Card) => void;
  onDraw: () => void;
}) {
  const t = boardTexts[locale];
  const stuck = view.playable.length === 0;

  let hint = t.chooseHint;
  if (view.drawn) hint = t.drawnHint(cardName(view.drawn, locale));
  else if (view.penalty > 0) {
    hint = stuck ? t.sevenOnlyDraw(view.penalty) : t.sevenHint(view.penalty);
  } else if (stuck) hint = view.canDraw ? t.noneHint : t.stuckHint;
  if (needsWish) hint = view.drawn ? `${hint} ${t.wishHint}` : t.wishHint;

  const second = view.drawn ? (
    <ActionButton variant="plain" onClick={() => onMove({ type: 'keep' })}>
      {t.keep}
    </ActionButton>
  ) : (
    <ActionButton
      variant={stuck ? 'primary' : 'plain'}
      disabled={!view.canDraw && !stuck}
      onClick={onDraw}
    >
      {view.penalty > 0 ? t.drawMany(view.penalty) : view.canDraw ? t.draw : t.pass}
    </ActionButton>
  );

  return (
    <div className="flex flex-col gap-1">
      <p className="text-center text-sm leading-tight font-medium text-balance">{hint}</p>
      {needsWish && selected ? (
        <div
          className={cn(
            'grid gap-2',
            view.drawn ? 'grid-cols-[repeat(4,1fr)_auto]' : 'grid-cols-4',
          )}
        >
          {SUITS.map((suit) => (
            <ActionButton
              key={suit}
              aria-label={t.wishFor(suitName(suit, locale))}
              variant="plain"
              className="px-0"
              onClick={() => {
                playSound('place');
                onMove({ type: 'play', card: selected, wish: suit });
              }}
            >
              <SuitIcon suit={suit} size={26} />
            </ActionButton>
          ))}
          {view.drawn && second}
        </div>
      ) : (
        <div className={cn('grid gap-2', stuck ? 'grid-cols-1' : 'grid-cols-2')}>
          {!stuck && (
            <ActionButton
              className="px-2"
              disabled={selected === null}
              onClick={() => selected && onPlay(selected)}
            >
              {selected ? t.play(cardName(selected, locale)) : t.choose}
            </ActionButton>
          )}
          {second}
        </div>
      )}
    </div>
  );
}

export function Illustration() {
  return (
    <div aria-hidden className="relative flex items-center justify-center gap-2 px-4 py-6">
      <TableTop />
      <div className="relative flex w-5/12">
        <span className="block w-full -rotate-6">
          <PlayingCard card="hearts-9" width="100%" locale="de" />
        </span>
      </div>
      <div className="relative w-5/12 rotate-6">
        <PlayingCard card="hearts-K" width="100%" locale="de" />
      </div>
    </div>
  );
}
