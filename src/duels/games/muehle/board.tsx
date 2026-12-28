'use client';

import { useRef, useState } from 'react';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { playSound } from '../../kit/sound';
import { otherSeat, SEATS } from '../../types';
import {
  BOARD,
  BoardArt,
  Corners,
  EDGE,
  GAP,
  pointXY,
  Ring,
  Stone,
  Target,
  TOP,
  Tray,
} from './art';
import styles from './board.module.css';
import { WOOD } from './colors';
import {
  countOf,
  millPoints,
  type MuehleMove,
  type MuehleState,
  NEIGHBOURS,
  PLACES,
  STONES,
  takeable,
  targets,
} from './engine';
import { boardTexts, pointName } from './i18n';
import { Slide } from '../../kit/motion';

const KEYS: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

/** The next point on a line in this direction. */
function neighbourTowards(at: number, [dCol, dRow]: readonly [number, number]) {
  const [col, row] = PLACES[at]!;
  return NEIGHBOURS[at]!.find((next) => {
    const [nextCol, nextRow] = PLACES[next]!;
    return Math.sign(nextCol - col) === dCol && Math.sign(nextRow - row) === dRow;
  });
}

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  onMove,
}: BoardProps<MuehleState, MuehleMove>) {
  const t = boardTexts[locale];
  const [picked, setPicked] = useState<{ ply: number; at: number } | null>(null);
  const [focus, setFocus] = useState(1);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const { cells, last } = view;
  const placing = view.hand[view.turn] > 0;
  const selected = isActive && !view.taking && picked?.ply === view.ply ? picked.at : null;
  const takes = view.taking ? takeable(cells, otherSeat(view.turn)) : [];
  const goals = selected === null ? [] : targets(view, selected);

  const tap = (at: number) => {
    if (!isActive) return;
    if (view.taking) {
      if (takes.includes(at)) playSound('hit');
      onMove({ type: 'take', at });
    } else if (placing) {
      if (cells[at] === null) playSound(closesMill(null, at) ? 'good' : 'place');
      onMove({ type: 'place', to: at });
    } else if (cells[at] === seat) {
      setPicked(selected === at ? null : { ply: view.ply, at });
    } else if (selected !== null && cells[at] === null) {
      if (goals.includes(at)) playSound(closesMill(selected, at) ? 'good' : 'place');
      onMove({ type: 'move', from: selected, to: at });
    }
  };

  const closesMill = (from: number | null, to: number) => {
    const after = cells.map((cell, at) => (at === from ? null : at === to ? seat : cell));
    return millPoints(after, to).length > 0;
  };

  const possible = (at: number) => {
    if (!isActive) return false;
    if (view.taking) return takes.includes(at);
    if (placing) return cells[at] === null;
    return goals.includes(at) || (cells[at] === seat && targets(view, at).length > 0);
  };

  const label = (at: number) => {
    const owner = cells[at];
    return [
      pointName(at),
      owner === null || owner === undefined ? t.empty : names[owner],
      ...(selected === at ? [t.selected] : []),
      ...(takes.includes(at) ? [t.canTake] : []),
      ...(goals.includes(at) ? [t.canGo] : []),
    ].join(', ');
  };

  return (
    <BoardLayout
      aside={
        <div className="grid w-full grid-cols-2 gap-3 duel-wide:w-32 duel-wide:grid-cols-1 duel-wide:gap-6 lg:duel-wide:w-48">
          {SEATS.map((s) => {
            const onBoard = countOf(cells, s);
            const lost = STONES - view.hand[s] - onBoard;
            return (
              <div key={s}>
                <Tray seat={s} hand={view.hand[s]} lost={lost} />
                <span className="sr-only">{t.tray(names[s], view.hand[s], onBoard, lost)}</span>
              </div>
            );
          })}
        </div>
      }
    >
      <BoardFrame ratio={1}>
        <svg
          aria-hidden
          viewBox={`0 0 ${BOARD} ${BOARD}`}
          className="absolute inset-0 h-full w-full"
        >
          <BoardArt />
          <g fill={WOOD.text} fontSize="5" fontWeight="700" textAnchor="middle">
            {Array.from({ length: 7 }, (_, i) => (
              <g key={i}>
                <text x={5} y={TOP + i * GAP + 2.2}>
                  {7 - i}
                </text>
                <text x={EDGE + 0.5 + i * GAP} y={BOARD - 4}>
                  {'abcdefg'[i]}
                </text>
              </g>
            ))}
          </g>
          {last?.from != null && (
            <g transform={`translate(${pointXY(last.from).join(' ')})`} opacity="0.55">
              <Ring />
            </g>
          )}
          {cells.map((owner, at) => {
            if (owner === null) return null;
            const isLast = last?.to === at;
            const [x, y] = pointXY(at);
            const [fromX, fromY] = pointXY(isLast ? (last.from ?? at) : at);
            return (
              <g key={at} transform={`translate(${x} ${y})`}>
                <Slide
                  playKey={isLast && last.from !== null ? view.ply : null}
                  path={[[fromX - x, fromY - y]]}
                >
                  <g
                    key={isLast ? view.ply : 'still'}
                    className={isLast && last.from === null ? styles.placed : undefined}
                  >
                    <Stone seat={owner} />
                    {(isLast || view.mill.includes(at)) && <Ring />}
                    {selected === at && <Corners kind="select" />}
                    {takes.includes(at) && (
                      <g className={styles.pulse}>
                        <Corners kind="take" />
                      </g>
                    )}
                  </g>
                </Slide>
              </g>
            );
          })}
          {last?.taken != null && cells[last.taken] === null && (
            <g transform={`translate(${pointXY(last.taken).join(' ')})`}>
              <g key={view.ply} className={styles.taken}>
                <Stone seat={otherSeat(last.seat)} />
              </g>
            </g>
          )}
          {goals.map((at) => (
            <g key={at} transform={`translate(${pointXY(at).join(' ')})`}>
              <Target />
            </g>
          ))}
        </svg>
        <div role="group" aria-label={t.board}>
          {cells.map((_, at) => {
            const [x, y] = pointXY(at);
            return (
              <button
                key={at}
                ref={(element) => {
                  buttons.current[at] = element;
                }}
                type="button"
                tabIndex={focus === at ? 0 : -1}
                aria-label={label(at)}
                aria-disabled={!possible(at)}
                onClick={() => tap(at)}
                onFocus={() => setFocus(at)}
                onKeyDown={(e) => {
                  const direction = KEYS[e.key];
                  if (!direction || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
                  e.preventDefault();
                  const next = neighbourTowards(at, direction);
                  if (next !== undefined) buttons.current[next]?.focus();
                }}
                className="absolute aspect-square -translate-1/2 touch-manipulation rounded-md focus-visible:outline-3 focus-visible:outline-white"
                style={{
                  left: `${((x + 0.5) / BOARD) * 100}%`,
                  top: `${((y + 0.5) / BOARD) * 100}%`,
                  width: `${(GAP / BOARD) * 100}%`,
                }}
              />
            );
          })}
        </div>
      </BoardFrame>
    </BoardLayout>
  );
}
