'use client';

import { useRef, useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardLayout, useSize } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { Die } from '../../kit/dice';
import { playSound } from '../../kit/sound';
import { NextButton } from '../../kit/next-button';
import { ActionButton } from '../../kit/ui';
import { useGridNav } from '../../kit/use-grid-nav';
import { otherSeat, type Seat } from '../../types';
import {
  type BackgammonMove,
  type BackgammonState,
  BAR,
  countAt,
  legalSteps,
  mirrored,
  OFF,
  startPosition,
  type Target,
  targetsFrom,
} from './engine';
import { Field, placeFor } from './field';
import { boxOf, FAR_BAR, FAR_TRAY, isNear, layoutFor } from './geometry';
import { boardTexts } from './i18n';

/** Column in the keyboard grid: twelve points, the bar in the middle, the trays at the end. */
function columnOf(place: number): number {
  if (place === BAR || place === FAR_BAR) return 6;
  if (place === OFF || place === FAR_TRAY) return 13;
  const slot = place <= 12 ? 12 - place : place - 13;
  return slot >= 6 ? slot + 1 : slot;
}

const PLACES = Array.from({ length: FAR_TRAY - FAR_BAR + 1 }, (_, i) => i + FAR_BAR);

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  mode,
  onMove,
}: BoardProps<BackgammonState, BackgammonMove>) {
  const t = boardTexts[locale];
  const { phase, turn, position, dice, left, history, trail } = view;
  const near: Seat = mode === 'online' ? seat : 0;
  const box = useRef<HTMLDivElement>(null);
  const size = useSize(box);
  const layout = layoutFor(size.width, size.height);
  const scale = Math.min(size.width / layout.width, size.height / layout.height);
  const nav = useGridNav(layout.wide ? 2 : 14, layout.wide ? 14 : 2);

  const moment = `${view.game}-${turn}-${phase}-${history.length}-${left.join('')}`;
  const [choice, setChoice] = useState<{ moment: string; from: number | null } | null>(null);

  const canMove = isActive && phase === 'move';
  const legal = canMove ? legalSteps(position, turn, left) : [];
  const sources = [...new Set(legal.map(({ from }) => from))];
  // With one possible checker, for example on the bar, there is nothing to choose.
  const only = sources.length === 1 ? sources[0]! : null;
  const from = choice?.moment === moment ? choice.from : only;
  const targets = from === null ? [] : targetsFrom(position, turn, left, from);

  /** Place in the layout as counted by the person moving. */
  const ownPlace = (place: number) => {
    if (turn === near) return place;
    if (place === FAR_BAR) return BAR;
    if (place === FAR_TRAY) return OFF;
    if (place === BAR || place === OFF) return null;
    return mirrored(place);
  };

  const go = (target: Target) => {
    playSound(target.hits > 0 ? 'hit' : 'place');
    onMove({ type: 'move', from: from!, dice: target.dice });
  };

  const tap = (place: number) => {
    if (!canMove) return;
    const own = ownPlace(place);
    const target = targets.find(({ to }) => to === own);
    if (target) return go(target);
    if (own !== null && own !== from && sources.includes(own)) {
      playSound('flip');
      setChoice({ moment, from: own });
    } else setChoice({ moment, from: only });
  };

  const label = (place: number) => {
    const own = ownPlace(place);
    const far = otherSeat(near);
    const parts: string[] = [];
    if (place === OFF || place === FAR_TRAY) {
      const owner = place === OFF ? near : far;
      parts.push(t.tray(names[owner]), t.checkers(position.off[owner], names[owner]));
    } else {
      const bar = place === BAR ? near : place === FAR_BAR ? far : null;
      parts.push(bar === null ? t.point(own ?? place) : t.bar(names[bar]));
      const owner =
        bar ??
        (countAt(position, near, place) > 0
          ? near
          : countAt(position, far, mirrored(place)) > 0
            ? far
            : null);
      const count =
        owner === null
          ? 0
          : bar !== null
            ? position.bar[bar]
            : countAt(position, owner, owner === near ? place : mirrored(place));
      parts.push(owner === null || count === 0 ? t.empty : t.checkers(count, names[owner]));
    }
    if (own !== null && targets.some(({ to }) => to === own)) parts.push(t.target);
    else if (own !== null && sources.includes(own)) parts.push(t.movable);
    return parts.join(', ');
  };

  // Used dice are the ones no longer in `left`. Equal dice are used from the end.
  const open = [...left];
  const shownDice = dice.map((value) => {
    const index = open.indexOf(value);
    if (index < 0) return { value, used: true };
    open.splice(index, 1);
    return { value, used: false };
  });

  const here = (place: number) => placeFor(place, turn, near);
  const marks = trail && {
    seat: trail.seat,
    moves: trail.moves.map((move) => ({
      ...move,
      from: placeFor(move.from, trail.seat, near),
      to: placeFor(move.to, trail.seat, near),
    })),
  };

  const buttons = isActive || mode === 'local';

  return (
    <BoardLayout
      className="duel-wide:flex-col duel-wide:gap-2"
      controls={
        phase === 'over' ? null : (
          <div className="mx-auto flex min-h-14 w-full max-w-xl items-center justify-center gap-2">
            {phase === 'move' && (
              <div role="group" aria-label={t.dice} className="flex shrink-0 gap-1.5 px-1">
                {shownDice.map(({ value, used }, i) => (
                  <Die
                    key={`${view.game}-${turn}-${i}`}
                    value={value}
                    size={dice.length > 2 ? 34 : 44}
                    rollKey="roll"
                    locale={locale}
                    className={cn(used && 'opacity-35')}
                  />
                ))}
              </div>
            )}
            {phase === 'move' && buttons && (
              <>
                <ActionButton
                  variant="plain"
                  className="min-w-0 flex-1 px-2"
                  disabled={!isActive || history.length === 0}
                  onClick={() => onMove({ type: 'undo' })}
                >
                  {t.undo}
                </ActionButton>
                <ActionButton
                  className="min-w-0 flex-1 px-2"
                  disabled={!isActive || legal.length > 0}
                  onClick={() => onMove({ type: 'confirm' })}
                >
                  {history.length === 0 && legal.length === 0 && isActive ? t.skip : t.done}
                </ActionButton>
              </>
            )}
            {phase === 'roll' && buttons && (
              <ActionButton
                className="flex-1"
                disabled={!isActive}
                onClick={() => {
                  playSound('roll');
                  onMove({ type: 'roll' });
                }}
              >
                {t.roll}
              </ActionButton>
            )}
            {phase === 'gameOver' && (
              <NextButton className="flex-1" onClick={() => onMove({ type: 'next' })}>
                {t.nextGame}
              </NextButton>
            )}
          </div>
        )
      }
    >
      <div ref={box} className="relative flex min-h-0 min-w-0 flex-1 items-center justify-center">
        {size.width > 0 && (
          <div
            className="absolute"
            style={{ width: layout.width * scale, height: layout.height * scale }}
          >
            <Field
              layout={layout}
              position={position}
              near={near}
              turn={turn}
              movable={sources.map(here)}
              picked={from === null ? null : here(from)}
              targets={targets.map(({ to }) => here(to))}
              trail={marks}
              trailKey={`${view.game}-${trail?.seat}-${trail?.dice.join('')}-${trail?.moves.length}`}
            />
            <div role="group" aria-label={t.board}>
              {PLACES.map((place) => {
                const area = boxOf(layout, place, 0, layout.across / 2);
                const line = isNear(place) === layout.wide ? 1 : 0;
                const column = columnOf(place);
                const own = ownPlace(place);
                const usable =
                  own !== null && (sources.includes(own) || targets.some(({ to }) => to === own));
                return (
                  <button
                    key={place}
                    type="button"
                    {...(layout.wide ? nav.cellProps(line, column) : nav.cellProps(column, line))}
                    aria-label={label(place)}
                    aria-pressed={own !== null && own === from}
                    aria-disabled={!usable}
                    onClick={() => tap(place)}
                    className="absolute touch-manipulation focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-white"
                    style={{
                      left: `${(area.x / layout.width) * 100}%`,
                      top: `${(area.y / layout.height) * 100}%`,
                      width: `${(area.width / layout.width) * 100}%`,
                      height: `${(area.height / layout.height) * 100}%`,
                    }}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </BoardLayout>
  );
}

export function Illustration() {
  const layout = layoutFor(300, 200);
  return (
    <div className="relative w-full" style={{ aspectRatio: layout.width / layout.height }}>
      <Field
        layout={layout}
        position={startPosition()}
        near={0}
        turn={0}
        movable={[]}
        picked={13}
        targets={[10, 8]}
        trail={null}
        trailKey=""
      />
    </div>
  );
}
