'use client';

import { cn } from '@/lib/utils';

import { cardName, PlayingCard } from '../../kit/cards';
import type { Card } from '../../kit/deck';
import type { Locale } from '../../types';
import { boardTexts } from './i18n';

const PER_ROW = 7;
const MAX_ROWS = 3;

/** Splits the hand into at most three rows, the top rows are full. */
function rowsOf(cards: readonly Card[]) {
  const perRow = Math.max(PER_ROW, Math.ceil(cards.length / MAX_ROWS));
  const rows: Card[][] = [];
  for (let i = 0; i < cards.length; i += perRow) rows.push(cards.slice(i, i + perRow));
  return { rows, perRow: Math.min(perRow, cards.length) };
}

/**
 * Overlapping cards in rows. The corner with suit and rank always stays visible and is the part
 * that can be tapped, at least 44 px wide up to 21 cards on the smallest phone.
 */
export function Hand({
  cards,
  playable,
  selected = null,
  fresh = [],
  locale,
  label,
  onPick,
}: {
  cards: readonly Card[];
  /** null: nothing can be chosen now, so nothing is dimmed either. */
  playable: readonly Card[] | null;
  selected?: Card | null;
  fresh?: readonly Card[];
  locale: Locale;
  label: string;
  onPick?: (card: Card) => void;
}) {
  const { rows, perRow } = rowsOf(cards);
  const step =
    perRow > 1
      ? `min(calc(var(--card) + 6px), calc((100cqw - var(--card)) / ${perRow - 1}))`
      : '0px';
  return (
    <div className="w-full [container-type:inline-size]">
      <div
        role="group"
        aria-label={label}
        className="flex w-full flex-col pt-3"
        style={{ '--card': 'clamp(54px, 17cqw, 84px)', '--step': step } as React.CSSProperties}
      >
        {rows.map((row, rowIndex) => (
          <div
            key={rowIndex}
            className="flex justify-center"
            style={rowIndex > 0 ? { marginTop: 'calc(var(--card) * -0.55)' } : undefined}
          >
            {row.map((card, index) => {
              const isFresh = fresh.includes(card);
              const isSelected = card === selected;
              return (
                <div
                  key={card}
                  className="relative shrink-0"
                  style={{ width: index === row.length - 1 ? 'var(--card)' : 'var(--step)' }}
                >
                  <PlayingCard
                    card={card}
                    width="var(--card)"
                    locale={locale}
                    label={
                      isFresh ? `${cardName(card, locale)}, ${boardTexts[locale].fresh}` : undefined
                    }
                    selected={isSelected}
                    playable={playable === null || playable.includes(card)}
                    onClick={onPick && (() => onPick(card))}
                    className={cn('relative', isSelected ? 'z-10' : isFresh && '-translate-y-2')}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
