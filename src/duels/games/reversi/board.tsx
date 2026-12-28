'use client';

import { useState } from 'react';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { playSound } from '../../kit/sound';
import { useGridNav } from '../../kit/use-grid-nav';
import { otherSeat } from '../../types';
import { BOARD, BoardArt, CELL, cellXY, Disc, EDGE, FlipHint, LastFrame, Target } from './art';
import styles from './board.module.css';
import { FRAME } from './colors';
import { flips, type ReversiMove, type ReversiState, SIZE } from './engine';
import { boardTexts, squareName } from './i18n';

const steps = (a: number, b: number) =>
  Math.max(
    Math.abs((a % SIZE) - (b % SIZE)),
    Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE)),
  );

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  onMove,
}: BoardProps<ReversiState, ReversiMove>) {
  const t = boardTexts[locale];
  const [aimed, setAimed] = useState<number | null>(null);
  const { cellProps } = useGridNav(SIZE, SIZE, [2, 3]);
  const { cells, last, passed } = view;
  const gains = cells.map((_, at) => (isActive ? flips(cells, seat, at) : []));
  const preview = aimed === null ? [] : (gains[aimed] ?? []);

  return (
    <BoardLayout
      controls={
        <p
          aria-hidden
          className="flex min-h-12 items-center text-center text-xl font-bold text-balance duel-wide:w-32 duel-wide:justify-center"
        >
          {passed !== null && (
            <span key={view.ply} className={styles.passed}>
              {t.passedShort(names[passed])}
            </span>
          )}
        </p>
      }
    >
      <BoardFrame ratio={1}>
        <svg
          aria-hidden
          viewBox={`0 0 ${BOARD} ${BOARD}`}
          className="absolute inset-0 h-full w-full"
        >
          <BoardArt />
          <g fill={FRAME.text} fontSize="4.6" fontWeight="700" textAnchor="middle">
            {Array.from({ length: SIZE }, (_, i) => (
              <g key={i}>
                <text x={4} y={EDGE + (i + 0.5) * CELL + 1.8}>
                  {SIZE - i}
                </text>
                <text x={EDGE + (i + 0.5) * CELL} y={BOARD - 2.4}>
                  {'abcdefgh'[i]}
                </text>
              </g>
            ))}
          </g>
          {cells.map((owner, at) => {
            const isLast = last?.at === at;
            const flipped = last?.flipped.includes(at) === true;
            return (
              <g key={at} transform={`translate(${cellXY(at).join(' ')})`}>
                {owner !== null && flipped && last && (
                  <g
                    key={view.ply}
                    style={{ '--wait': `${steps(last.at, at) * 70}ms` } as React.CSSProperties}
                  >
                    <g className={`${styles.disc} ${styles.before}`}>
                      <Disc seat={otherSeat(owner)} />
                    </g>
                    <g className={`${styles.disc} ${styles.after}`}>
                      <Disc seat={owner} />
                    </g>
                  </g>
                )}
                {owner !== null && !flipped && (
                  <g className={isLast ? `${styles.disc} ${styles.placed}` : undefined}>
                    <Disc seat={owner} />
                  </g>
                )}
                {isLast && <LastFrame />}
                {gains[at]!.length > 0 && (aimed === at ? <LastFrame /> : <Target />)}
                {preview.includes(at) && <FlipHint />}
              </g>
            );
          })}
        </svg>
        <div role="group" aria-label={t.board}>
          {cells.map((owner, at) => {
            const row = Math.floor(at / SIZE);
            const col = at % SIZE;
            const gain = gains[at]!.length;
            const nav = cellProps(row, col);
            const [x, y] = cellXY(at);
            return (
              <button
                key={at}
                type="button"
                {...nav}
                aria-label={[
                  squareName(at),
                  owner === null ? t.empty : names[owner],
                  ...(gain > 0 ? [t.canPlace(gain)] : []),
                ].join(', ')}
                aria-disabled={gain === 0}
                onClick={() => {
                  if (!isActive || owner !== null) return;
                  if (gain > 0) playSound('flip');
                  setAimed(null);
                  onMove({ type: 'place', at });
                }}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setAimed(at)}
                onPointerLeave={() => setAimed(null)}
                onFocus={(e) => {
                  nav.onFocus();
                  if (e.currentTarget.matches(':focus-visible')) setAimed(at);
                }}
                onBlur={() => setAimed(null)}
                className="absolute aspect-square touch-manipulation focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-white"
                style={{
                  left: `${(x / BOARD) * 100}%`,
                  top: `${(y / BOARD) * 100}%`,
                  width: `${(CELL / BOARD) * 100}%`,
                }}
              />
            );
          })}
        </div>
      </BoardFrame>
    </BoardLayout>
  );
}
