'use client';

import { useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardLayout } from '../../kit/board-frame';
import { sheetClass } from '../../kit/look';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import type { Locale } from '../../types';
import { CardArt, Stats } from './art';
import type { CardId } from './cards';
import { COLORS } from './colors';
import { PICKS } from './engine';
import { boardTexts, CARD_TEXTS } from './i18n';

/** Six times one of three cards. */
export function Draft({
  offer,
  picks,
  disabled,
  locale,
  onPick,
}: {
  offer: readonly CardId[] | null;
  picks: readonly CardId[];
  disabled: boolean;
  locale: Locale;
  onPick: (card: CardId) => void;
}) {
  const t = boardTexts[locale];
  const names = CARD_TEXTS[locale];
  const [marked, setMarked] = useState<CardId | null>(null);
  const chosen = marked !== null && offer?.includes(marked) ? marked : null;

  return (
    <BoardLayout
      controls={
        <div className="mx-auto flex w-full max-w-lg flex-col gap-2 duel-wide:w-52 lg:duel-wide:w-72">
          <div>
            <p className="mb-1 text-center text-sm leading-tight font-medium">{t.yourDeck}</p>
            <ul className="grid grid-cols-6 gap-1 duel-wide:grid-cols-3">
              {Array.from({ length: PICKS }, (_, i) => {
                const card = picks[i];
                return (
                  <li
                    key={i}
                    className="mx-auto flex aspect-square w-full max-w-14 items-center justify-center border-2 border-[#221a2c]"
                    style={{ backgroundColor: card ? undefined : COLORS.seaDark }}
                  >
                    {card ? (
                      <>
                        <CardArt card={card} back className="size-full" />
                        <span className="sr-only">{names[card].name}</span>
                      </>
                    ) : (
                      <span className="sr-only">{t.emptyPick}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          {offer && !disabled && (
            <ActionButton
              disabled={chosen === null}
              onClick={() => {
                if (chosen === null) return;
                playSound('place');
                setMarked(null);
                onPick(chosen);
              }}
            >
              {chosen ? t.take(names[chosen].name) : t.pickFirst}
            </ActionButton>
          )}
        </div>
      }
    >
      {offer ? (
        <div className="mx-auto flex h-full w-full max-w-2xl flex-col justify-center gap-2 lg:gap-4">
          <p className="text-center text-base leading-tight font-bold">
            {t.choose(picks.length + 1, PICKS)}
          </p>
          <div className="flex flex-col gap-2 lg:gap-4">
            {offer.map((card) => (
              <button
                key={card}
                type="button"
                aria-pressed={chosen === card}
                disabled={disabled}
                onClick={() => setMarked(card)}
                className={cn(
                  sheetClass,
                  'flex w-full touch-manipulation items-center gap-2.5 p-1.5 text-left focus-visible:z-10 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-white lg:gap-4 lg:p-3',
                  chosen === card && 'z-10 outline-4 outline-[#efb850]',
                )}
              >
                <CardArt
                  card={card}
                  back
                  className="size-[clamp(5rem,13dvh,8rem)] shrink-0 border-4 border-[#221a2c]"
                />
                <span className="flex min-w-0 flex-1 flex-col gap-1 pr-1">
                  <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <span className="text-lg leading-none font-bold lg:text-2xl">
                      {names[card].name}
                    </span>
                    <Stats card={card} locale={locale} />
                  </span>
                  <span className="text-base leading-tight lg:text-xl">{names[card].text}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="m-auto flex flex-col gap-2 text-center">
          <p className="text-2xl font-bold">{t.draftDone}</p>
          <p className="text-lg">{t.draftWait}</p>
        </div>
      )}
    </BoardLayout>
  );
}
