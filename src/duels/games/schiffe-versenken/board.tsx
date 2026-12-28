'use client';

import { useState } from 'react';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { useGridNav } from '../../kit/use-grid-nav';
import { otherSeat } from '../../types';
import { type FleetMove, type FleetView, type SeaView, SIZE } from './engine';
import { boardTexts, cellName } from './i18n';
import { Placement } from './placement';
import { Sea } from './sea';

export default function Board(props: BoardProps<FleetView, FleetMove>) {
  const { view, isActive, locale, onMove } = props;
  const t = boardTexts[locale];

  if (view.phase === 'place') {
    if (!view.placed) {
      return (
        <Placement
          fleet={view.fleet}
          locale={locale}
          disabled={!isActive}
          onDone={(ships) => {
            playSound('good');
            onMove({ type: 'place', ships });
          }}
        />
      );
    }
    return (
      <BoardLayout>
        <BoardFrame>
          <div role="img" aria-label={t.placeWait} className="absolute inset-0">
            <Sea sea={view.own} />
          </div>
        </BoardFrame>
      </BoardLayout>
    );
  }
  return <Battle {...props} />;
}

function Battle({
  view,
  seat,
  isActive,
  names,
  locale,
  mode,
  onMove,
}: BoardProps<FleetView, FleetMove>) {
  const t = boardTexts[locale];
  const [picked, setPicked] = useState<number | null>(null);
  const { cellProps } = useGridNav(SIZE, SIZE, [4, 4]);
  const { own, enemy } = view;

  const isKnown = (cell: number) =>
    enemy.empty.includes(cell) || enemy.shots.some((shot) => shot.cell === cell);
  const target = isActive && picked !== null && !isKnown(picked) ? picked : null;

  const fire = (cell: number) => {
    playSound('miss');
    setPicked(null);
    onMove({ type: 'shoot', cell });
  };

  const pick = (cell: number) => {
    if (!isActive || isKnown(cell)) return;
    if (cell === target) fire(cell);
    else setPicked(cell);
  };

  return (
    <BoardLayout
      controls={
        view.phase === 'shoot' && (
          <div className="flex w-full items-end gap-3 duel-wide:w-40 duel-wide:flex-col duel-wide:items-stretch lg:duel-wide:w-64">
            <figure className="flex flex-col gap-1">
              <div className="relative size-[clamp(6.5rem,20dvh,11rem)] duel-wide:aspect-square duel-wide:size-auto duel-wide:w-full">
                <Sea sea={own} />
              </div>
              <figcaption className="text-base leading-tight font-bold">
                {t.ownSea}: {t.left(own.shipsLeft)}
              </figcaption>
            </figure>
            {(isActive || mode === 'online') && (
              <ActionButton
                className="mb-6 min-h-16 flex-1 text-xl duel-wide:mb-0 duel-wide:flex-none"
                disabled={target === null}
                onClick={() => target !== null && fire(target)}
              >
                {target === null
                  ? isActive
                    ? t.pickFirst
                    : t.fire
                  : `${t.fire}: ${cellName(target)}`}
              </ActionButton>
            )}
          </div>
        )
      }
    >
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-1">
        <p className="text-center text-base leading-tight font-bold">
          {t.enemySea(names[otherSeat(seat)])}: {t.left(enemy.shipsLeft)}
        </p>
        <BoardFrame>
          <Sea sea={enemy} target={target} />
          <EnemyCells
            enemy={enemy}
            label={t.enemySea(names[otherSeat(seat)])}
            t={t}
            blocked={!isActive}
            target={target}
            cellProps={cellProps}
            onPick={pick}
          />
        </BoardFrame>
      </div>
    </BoardLayout>
  );
}

function EnemyCells({
  enemy,
  label,
  t,
  blocked,
  target,
  cellProps,
  onPick,
}: {
  enemy: SeaView;
  label: string;
  t: (typeof boardTexts)['de'];
  blocked: boolean;
  target: number | null;
  cellProps: ReturnType<typeof useGridNav>['cellProps'];
  onPick: (cell: number) => void;
}) {
  const state = (cell: number) => {
    const shot = enemy.shots.find((s) => s.cell === cell);
    if (shot) return shot.hit ? t.hit : t.miss;
    return enemy.empty.includes(cell) ? t.empty : t.unknown;
  };
  return (
    <div role="group" aria-label={label} className="absolute inset-0 grid grid-cols-10">
      {Array.from({ length: SIZE * SIZE }, (_, cell) => {
        const text = state(cell);
        return (
          <button
            key={cell}
            type="button"
            {...cellProps(Math.floor(cell / SIZE), cell % SIZE)}
            aria-label={`${cellName(cell)}, ${text}`}
            aria-pressed={cell === target}
            aria-disabled={blocked || text !== t.unknown}
            onClick={() => onPick(cell)}
            className="touch-manipulation focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-white"
          />
        );
      })}
    </div>
  );
}
