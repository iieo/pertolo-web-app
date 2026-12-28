'use client';

import { useRef } from 'react';

import { cn } from '@/lib/utils';

import { BoardLayout, useSize } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { playSound } from '../../kit/sound';
import { useGridNav } from '../../kit/use-grid-nav';
import styles from './board.module.css';
import { CardBack, CardFace } from './card';
import type { MemoryMove, MemoryView } from './engine';
import { boardTexts } from './i18n';

const GAP = 4;

/** Cards along the shorter side of the screen. */
const SHORT: Record<number, number> = { 16: 4, 24: 4, 36: 6, 48: 6 };

/**
 * The card at every place, row by row. In landscape the cards are turned like the phone, so each one
 * stays at the same spot of the glass and nobody has to learn the table again.
 */
function cardsInOrder(count: number, wide: boolean): number[] {
  const short = SHORT[count]!;
  return Array.from({ length: count }, (_, place) => {
    if (!wide) return place;
    const long = count / short;
    return (place % long) * short + (short - 1 - Math.floor(place / long));
  });
}

export default function Board({
  view,
  isActive,
  names,
  locale,
  onMove,
}: BoardProps<MemoryView, MemoryMove>) {
  const t = boardTexts[locale];
  const box = useRef<HTMLDivElement>(null);
  const { width, height } = useSize(box);
  const count = view.cards.length;
  const wide = width > height;
  const cols = wide ? count / SHORT[count]! : SHORT[count]!;
  const rows = count / cols;
  const size = Math.min(
    132,
    Math.floor(Math.min((width - (cols - 1) * GAP) / cols, (height - (rows - 1) * GAP) / rows)),
  );
  const { cellProps } = useGridNav(rows, cols);
  const wrong = view.open.length === 2;

  const tap = (card: number) => {
    if (!isActive || view.owner[card] !== null) return;
    if (view.open.includes(card)) {
      if (!wrong) return;
      playSound('flip');
      return onMove({ type: 'close' });
    }
    playSound('flip');
    onMove({ type: 'flip', card });
  };

  return (
    <BoardLayout>
      <div ref={box} className="flex min-h-0 min-w-0 flex-1 items-center justify-center">
        {width > 0 && (
          <div
            role="group"
            aria-label={t.board}
            className="grid"
            style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)`, gap: GAP }}
          >
            {cardsInOrder(count, wide).map((card, place) => {
              const animal = view.cards[card] ?? null;
              const row = Math.floor(place / cols);
              const col = place % cols;
              const owner = view.owner[card] ?? null;
              const open = view.open.includes(card);
              const label = [
                t.card(row + 1, col + 1),
                animal === null ? t.hidden : t.animals[animal]!,
                ...(owner === null ? [] : [t.foundBy(names[owner])]),
              ].join(', ');
              return (
                <button
                  key={card}
                  type="button"
                  {...cellProps(row, col)}
                  aria-label={label}
                  aria-disabled={!isActive || owner !== null || (open && !wrong)}
                  onClick={() => tap(card)}
                  className="touch-manipulation focus-visible:z-10 focus-visible:outline-4 focus-visible:outline-white"
                  style={{ width: size, height: size }}
                >
                  <span
                    key={owner !== null ? 'found' : animal === null ? 'back' : 'face'}
                    className={cn(
                      'block h-full w-full',
                      owner !== null ? styles.found : styles.turn,
                    )}
                  >
                    {animal === null ? (
                      <CardBack />
                    ) : (
                      <CardFace animal={animal} owner={owner} mark={open} />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </BoardLayout>
  );
}
