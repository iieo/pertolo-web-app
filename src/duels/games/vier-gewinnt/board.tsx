'use client';

import { useState } from 'react';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { boxPath, coinPath } from '../../kit/pixel-path';
import { useGridNav } from '../../kit/use-grid-nav';
import { SEAT_COLORS, SEAT_DARK, SeatShape } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import type { Seat } from '../../types';
import styles from './board.module.css';
import { COLS, type FourMove, type FourState, landingRow, ROWS } from './engine';
import { boardTexts } from './i18n';

const CELL = 100;
const WIDTH = COLS * CELL;
const HEIGHT = ROWS * CELL;
/** Room above the board where the next disc hovers. */
const TOP = 90;
const WOOD = '#7A5038';
const WOOD_LIGHT = '#9B6B4A';
const WOOD_DARK = '#4A2E24';
/** Behind the rack. */
const HOLLOW = '#1B1220';

const centerX = (cell: number) => (cell % COLS) * CELL + CELL / 2;
const centerY = (cell: number) => TOP + (ROWS - 1 - Math.floor(cell / COLS)) * CELL + CELL / 2;

const COIN = coinPath(43);
const RING = coinPath(44);

export function Disc({ seat, x, y, dim }: { seat: Seat; x: number; y: number; dim?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} opacity={dim ? 0.55 : 1}>
      <path d={COIN} fill={SEAT_COLORS[seat]} />
      <path d={coinPath(31)} fill="none" stroke={SEAT_DARK[seat]} strokeWidth="4" />
      <SeatShape seat={seat} r={16} fill={SEAT_DARK[seat]} />
    </g>
  );
}

/** The front of the rack with its holes. The path of a hole starts at its centre. */
const holes = (cells: number, top: number) =>
  Array.from({ length: cells }, (_, cell) => {
    const [x, y] = [centerX(cell), centerY(cell) - top];
    return coinPath(39).replace(
      /([ML]) (-?[\d.]+) (-?[\d.]+)/g,
      (_match, sign, px, py) => `${sign} ${x + Number(px)} ${y + Number(py)}`,
    );
  }).join(' ');

/** Wooden rack from `top` down to the lowest row. Coins are drawn before it and fall behind it. */
function Rack({ rows }: { rows: number }) {
  const top = TOP + (ROWS - rows) * CELL;
  const height = rows * CELL;
  return (
    <g transform={`translate(0 ${top})`}>
      <path
        fillRule="evenodd"
        fill={WOOD}
        d={`${boxPath(0, 0, WIDTH, height, 8)} ${holes(rows * COLS, top)}`}
      />
      {Array.from({ length: rows }, (_, row) => (
        <g key={row}>
          <rect
            x={row === 0 ? 16 : 0}
            y={row * CELL}
            width={row === 0 ? WIDTH - 32 : WIDTH}
            height="6"
            fill={WOOD_LIGHT}
          />
          <rect
            x={row === rows - 1 ? 16 : 0}
            y={(row + 1) * CELL - 5}
            width={row === rows - 1 ? WIDTH - 32 : WIDTH}
            height="5"
            fill={WOOD_DARK}
          />
        </g>
      ))}
    </g>
  );
}

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  mode,
  onMove,
}: BoardProps<FourState, FourMove>) {
  const t = boardTexts[locale];
  const [aimed, setAimed] = useState<number | null>(null);
  const { cellProps } = useGridNav(1, COLS, [0, 3]);
  const canDrop = isActive && view.phase === 'play';
  const landing = canDrop && aimed !== null ? landingRow(view.cells, aimed) : null;

  const drop = (col: number) => {
    if (!canDrop) return;
    if (landingRow(view.cells, col) !== null) playSound('place');
    onMove({ type: 'drop', col });
  };

  return (
    <BoardLayout
      controls={
        view.phase === 'roundOver' && (mode === 'local' || isActive) ? (
          <ActionButton className="w-full max-w-sm" onClick={() => onMove({ type: 'next' })}>
            {t.nextRound}
          </ActionButton>
        ) : null
      }
    >
      <BoardFrame ratio={WIDTH / (HEIGHT + TOP)} maxWidth={820}>
        <svg
          aria-hidden
          viewBox={`0 0 ${WIDTH} ${HEIGHT + TOP}`}
          className="absolute inset-0 h-full w-full overflow-visible"
        >
          <path d={boxPath(0, TOP, WIDTH, HEIGHT, 8)} fill={HOLLOW} />
          {canDrop && aimed !== null && landing !== null && (
            <>
              <Disc seat={seat} x={centerX(aimed)} y={44} />
              <circle
                cx={centerX(aimed)}
                cy={centerY(landing * COLS + aimed)}
                r="30"
                fill="none"
                stroke={SEAT_COLORS[seat]}
                strokeWidth="6"
                strokeDasharray="12 10"
              />
            </>
          )}
          {view.cells.map((owner, cell) =>
            owner === null ? null : (
              <g
                key={`${view.round}-${cell}`}
                className={cell === view.last ? styles.drop : undefined}
                style={{ '--from': `${-(centerY(cell) - 44)}px` } as React.CSSProperties}
              >
                <Disc
                  seat={owner}
                  x={centerX(cell)}
                  y={centerY(cell)}
                  dim={view.line.length > 0 && !view.line.includes(cell)}
                />
              </g>
            ),
          )}
          <Rack rows={ROWS} />
          {view.last !== null && view.line.length === 0 && (
            <path
              transform={`translate(${centerX(view.last)} ${centerY(view.last)})`}
              d={RING}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="6"
            />
          )}
          {view.line.map((cell) => (
            <path
              key={cell}
              transform={`translate(${centerX(cell)} ${centerY(cell)})`}
              d={RING}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="9"
              className={styles.win}
            />
          ))}
        </svg>
        <div role="group" aria-label={t.hint} className="absolute inset-0 grid grid-cols-7">
          {Array.from({ length: COLS }, (_, col) => {
            const stack = Array.from({ length: ROWS }, (_, row) => view.cells[row * COLS + col]);
            const owners = stack.filter((owner) => owner !== null && owner !== undefined);
            const label = [
              t.column(col + 1),
              t.free(ROWS - owners.length),
              ...(owners.length > 0
                ? [t.contents(owners.map((owner) => names[owner]).join(', '))]
                : []),
            ].join(', ');
            return (
              <button
                key={col}
                type="button"
                {...cellProps(0, col)}
                aria-label={label}
                aria-disabled={!canDrop || owners.length === ROWS}
                onClick={() => drop(col)}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setAimed(col)}
                onPointerLeave={() => setAimed(null)}
                onFocus={(e) => {
                  cellProps(0, col).onFocus();
                  if (e.currentTarget.matches(':focus-visible')) setAimed(col);
                }}
                onBlur={() => setAimed(null)}
                className="h-full touch-manipulation focus-visible:outline-4 focus-visible:outline-white"
              />
            );
          })}
        </div>
      </BoardFrame>
    </BoardLayout>
  );
}

export function Illustration() {
  const line = [1, 9, 17, 25];
  const pieces: [number, Seat][] = [
    ...line.map((cell): [number, Seat] => [cell, 0]),
    ...[3, 11, 5].map((cell): [number, Seat] => [cell, 0]),
    ...[0, 7, 2, 10, 4, 18, 12].map((cell): [number, Seat] => [cell, 1]),
  ];
  return (
    <svg aria-hidden viewBox={`0 ${TOP + 200} ${WIDTH} ${HEIGHT - 200}`} className="w-full">
      <path d={boxPath(0, TOP + 200, WIDTH, HEIGHT - 200, 8)} fill={HOLLOW} />
      {pieces.map(([cell, seat]) => (
        <Disc key={cell} seat={seat} x={centerX(cell)} y={centerY(cell)} />
      ))}
      <Rack rows={4} />
      {line.map((cell) => (
        <path
          key={cell}
          transform={`translate(${centerX(cell)} ${centerY(cell)})`}
          d={RING}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="9"
        />
      ))}
    </svg>
  );
}
