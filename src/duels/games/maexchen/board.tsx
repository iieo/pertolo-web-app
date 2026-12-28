'use client';

import { useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { SeatMark } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { useGridNav } from '../../kit/use-grid-nav';
import { otherSeat, SEATS } from '../../types';
import styles from './board.module.css';
import {
  chances,
  FIRST_DOUBLE,
  MAX_RANK,
  type MaxMove,
  type MaxView,
  RANKS,
  rankOf,
} from './engine';
import { boardTexts } from './i18n';
import { Scene, SCENE_HEIGHT, SCENE_WIDTH } from './scene';

const COLS = 7;

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  mode,
  onMove,
}: BoardProps<MaxView, MaxMove>) {
  const t = boardTexts[locale];
  const [choice, setChoice] = useState<{ roll: number; rank: number } | null>(null);
  const { cellProps } = useGridNav(3, COLS);

  const { phase, claim, reveal } = view;
  const announcing = phase === 'announce' && isActive;
  const answering = phase === 'answer' && isActive && claim !== null;
  const own = view.dice ? rankOf(view.dice) : null;
  // The honest announcement is chosen already, if it is possible.
  const honest = own !== null && own > (claim ?? -1) ? own : null;
  const picked = !announcing ? null : choice?.roll === view.rolls ? choice.rank : honest;

  // Until the next announcement the waiting person still sees how the last round ended.
  const showReveal = reveal !== null && !announcing && phase !== 'answer';
  const shownClaim = showReveal ? reveal.claim : claim;

  const claimBy = showReveal
    ? reveal.roller
    : phase === 'answer'
      ? otherSeat(view.turn)
      : otherSeat(announcing ? seat : view.turn);

  const move = (next: MaxMove) => {
    playSound(next.type === 'announce' ? 'place' : next.type === 'doubt' ? 'flip' : 'roll');
    onMove(next);
  };

  let hint = '';
  if (announcing && own !== null) {
    hint = claim === null ? t.announceAny(RANKS[own]!) : t.announceOver(RANKS[own]!, RANKS[claim]!);
  } else if (answering) {
    hint = [
      claim === MAX_RANK ? t.chanceMax : t.chance(RANKS[claim]!, chances(claim)),
      ...(view.before !== null ? [t.before(RANKS[view.before]!)] : []),
    ].join(' ');
  } else if (phase === 'roll' && isActive) hint = t.start;

  const sceneLabel = [
    ...SEATS.map((s) => t.lives(names[s], view.lives[s])),
    showReveal && reveal.dice
      ? t.under(RANKS[rankOf(reveal.dice)]!)
      : own !== null
        ? t.under(RANKS[own]!)
        : t.cupClosed,
  ].join('. ');

  const cell = (rank: number) => {
    const name = RANKS[rank]!;
    const tooLow = !showReveal && claim !== null && (announcing ? rank <= claim : rank < claim);
    const isClaim = rank === shownClaim;
    const isOwn = rank === own;
    const open = announcing && rank > (claim ?? -1);
    return (
      <button
        key={rank}
        type="button"
        {...cellProps(Math.floor(rank / COLS), rank % COLS)}
        aria-label={[
          name,
          ...(rank === MAX_RANK ? [t.max] : rank >= FIRST_DOUBLE ? [t.double] : []),
          ...(isOwn ? [t.yours] : []),
          ...(isClaim ? [t.last] : tooLow ? [t.tooLow] : []),
        ].join(', ')}
        aria-pressed={rank === picked}
        aria-disabled={!open}
        onClick={() => {
          if (!open) return;
          playSound('flip');
          setChoice({ roll: view.rolls, rank });
        }}
        className={cn(
          styles.cell,
          rank >= FIRST_DOUBLE && styles.double,
          rank === MAX_RANK && styles.max,
          tooLow && styles.low,
          isOwn && styles.own,
          rank === picked && styles.picked,
          'touch-manipulation focus-visible:z-10 focus-visible:outline-4 focus-visible:outline-white',
        )}
      >
        {name}
        {isClaim && (
          <span className={styles.mark}>
            <SeatMark seat={claimBy} size={12} fill="#221A2C" />
          </span>
        )}
      </button>
    );
  };

  return (
    <BoardLayout
      className="duel-wide:gap-6"
      controls={
        phase !== 'over' && (
          <div className="flex w-full max-w-lg flex-col gap-2 px-1.5 pb-1 duel-wide:w-76 lg:duel-wide:w-md">
            <p className="flex min-h-10 items-center justify-center text-center text-base leading-tight font-medium text-balance">
              {hint}
            </p>
            <div role="group" aria-label={t.order} className={styles.grid}>
              {RANKS.map((_, rank) => cell(rank))}
            </div>
            <p aria-hidden className="pt-1 text-center text-sm leading-tight">
              {t.order}, 21 = {t.max}
            </p>
            <div className="flex min-h-12 gap-2">
              {phase === 'roll' && (isActive || mode === 'online') && (
                <ActionButton
                  className="flex-1"
                  disabled={!isActive}
                  onClick={() => move({ type: 'roll' })}
                >
                  {t.roll}
                </ActionButton>
              )}
              {announcing && (
                <ActionButton
                  className="flex-1"
                  disabled={picked === null}
                  onClick={() => picked !== null && move({ type: 'announce', rank: picked })}
                >
                  {picked === null
                    ? t.pick
                    : picked > (own ?? 0)
                      ? t.lie(RANKS[picked]!)
                      : t.honest(RANKS[picked]!)}
                </ActionButton>
              )}
              {answering && (
                <>
                  <ActionButton
                    className="flex-auto px-2"
                    onClick={() => move({ type: 'believe' })}
                  >
                    {claim === MAX_RANK ? t.believeMax : t.believe}
                  </ActionButton>
                  <ActionButton
                    variant="plain"
                    className="flex-auto px-2"
                    onClick={() => move({ type: 'doubt' })}
                  >
                    {claim === MAX_RANK ? t.doubtMax : t.doubt}
                  </ActionButton>
                </>
              )}
            </div>
          </div>
        )
      }
    >
      <BoardFrame ratio={SCENE_WIDTH / SCENE_HEIGHT} maxWidth={720}>
        <div role="img" aria-label={sceneLabel} className="absolute inset-0">
          <Scene
            lives={view.lives}
            startLives={view.startLives}
            dice={showReveal ? reveal.dice : view.dice}
            claim={shownClaim === null ? null : RANKS[shownClaim]!}
            claimBy={claimBy}
            mode={showReveal ? 'open' : phase === 'announce' ? 'peek' : 'closed'}
            rolls={view.rolls}
          />
        </div>
      </BoardFrame>
    </BoardLayout>
  );
}
