'use client';

import { useMemo, useRef } from 'react';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { useGridNav } from '../../kit/use-grid-nav';
import type { Seat } from '../../types';
import styles from './board.module.css';
import { WOOD } from './colors';
import type { GomokuMove, GomokuState } from './engine';
import { boardTexts } from './i18n';
import { Corners, grainPath, Piece } from '../../kit/piece';
import { useCellSize, usePress } from '../../kit/use-press';

const CELL = 16;
const FRAME = 4;
/** Below this many px per crossing a stone has to be confirmed. */
const PRECISE = 40;

const center = (index: number) => FRAME + index * CELL + CELL / 2;

const placeName = (cell: number, size: number) =>
  `${String.fromCharCode(65 + (cell % size))}${size - Math.floor(cell / size)}`;

function Wood({ size }: { size: number }) {
  const total = size * CELL + 2 * FRAME;
  const grain = useMemo(() => grainPath(total - 4, total - 4, size, 0.16, 11), [size, total]);
  const from = center(0);
  const length = (size - 1) * CELL;
  const stars = size === 15 ? [3, 7, 11] : size === 13 ? [3, 6, 9] : [];
  return (
    <>
      <rect width={total} height={total} fill={WOOD.outline} />
      <rect x="1" y="1" width={total - 2} height={total - 2} fill={WOOD.edge} />
      <rect x="2" y="2" width={total - 4} height={total - 4} fill={WOOD.board} />
      <path transform="translate(2 2)" d={grain} fill={WOOD.grain} />
      <path
        fill={WOOD.line}
        d={Array.from(
          { length: size },
          (_, i) =>
            `M${from} ${center(i)}h${length + 1}v1h${-length - 1}zM${center(i)} ${from}h1v${length + 1}h-1z`,
        ).join('')}
      />
      {stars.flatMap((row) =>
        stars.map((col) => (
          <rect
            key={`${row}-${col}`}
            x={center(col) - 1}
            y={center(row) - 1}
            width="3"
            height="3"
            fill={WOOD.star}
          />
        )),
      )}
    </>
  );
}

function Stone({
  seat,
  cell,
  size,
  ...props
}: {
  seat: Seat;
  cell: number;
  size: number;
  opacity?: number;
  className?: string;
}) {
  return (
    <Piece
      seat={seat}
      cx={center(cell % size)}
      cy={center(Math.floor(cell / size))}
      n={14}
      {...props}
    />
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
}: BoardProps<GomokuState, GomokuMove>) {
  const t = boardTexts[locale];
  const { size, cells, last, line } = view;
  const total = size * CELL + 2 * FRAME;
  const box = useRef<HTMLDivElement>(null);
  const cellPx = useCellSize(box, size, size);
  const confirm = cellPx !== null && cellPx < PRECISE;
  const middle = Math.floor(size / 2);
  const { cellProps } = useGridNav(size, size, [middle, middle]);

  const { selected, playSelected, surfaceProps, placeProps } = usePress({
    enabled: isActive,
    confirm,
    locate: (x, y) => {
      const col = Math.floor((x * total - FRAME) / CELL);
      const row = Math.floor((y * total - FRAME) / CELL);
      const clamp = (value: number) => Math.min(size - 1, Math.max(0, value));
      return clamp(row) * size + clamp(col);
    },
    isLegal: (cell) => cells[cell] === null,
    onPlay: (cell) => {
      if (cells[cell] === null) playSound('place');
      onMove({ type: 'place', cell });
    },
  });

  const lastOwner = last === null ? null : cells[last];
  const label =
    last === null || lastOwner === null || lastOwner === undefined
      ? t.board
      : `${t.board}. ${t.lastStone(names[lastOwner], placeName(last, size))}`;

  return (
    <div ref={box} className="h-full w-full">
      <BoardLayout
        controls={
          confirm && view.winner === null && (mode === 'local' || isActive) ? (
            <ActionButton
              className="w-full max-w-sm duel-wide:w-40"
              disabled={selected === null}
              onClick={playSelected}
            >
              {selected === null ? t.choose : t.place}
            </ActionButton>
          ) : null
        }
      >
        <BoardFrame ratio={1} maxWidth={760}>
          <svg
            aria-hidden
            viewBox={`0 0 ${total} ${total}`}
            shapeRendering="crispEdges"
            className="absolute inset-0 h-full w-full"
          >
            <Wood size={size} />
            {selected !== null && (
              <path
                fill={WOOD.mark}
                d={`M${FRAME} ${center(Math.floor(selected / size))}h${size * CELL}v1h${-size * CELL}zM${center(selected % size)} ${FRAME}h1v${size * CELL}h-1z`}
              />
            )}
            {cells.map((owner, cell) =>
              owner === null ? null : (
                <Stone
                  key={cell}
                  seat={owner}
                  cell={cell}
                  size={size}
                  opacity={line.length > 0 && !line.includes(cell) ? 0.45 : undefined}
                  className={cell === last ? styles.place : undefined}
                />
              ),
            )}
            {selected !== null && <Stone seat={seat} cell={selected} size={size} opacity={0.8} />}
            {(line.length > 0 ? line : last === null ? [] : [last]).map((cell) => (
              <Corners
                key={cell}
                cx={center(cell % size)}
                cy={center(Math.floor(cell / size))}
                size={16}
                arm={5}
                fill={WOOD.mark}
                className={line.length > 0 ? styles.win : undefined}
              />
            ))}
          </svg>
          <div
            role="group"
            aria-label={label}
            {...surfaceProps}
            className="absolute inset-0 grid touch-none"
            style={{
              gridTemplateColumns: `repeat(${size}, 1fr)`,
              padding: `${(FRAME / total) * 100}%`,
            }}
          >
            {cells.map((owner, cell) => {
              const nav = cellProps(Math.floor(cell / size), cell % size);
              const place = placeProps(cell);
              return (
                <button
                  key={cell}
                  type="button"
                  {...nav}
                  {...place}
                  onFocus={(e) => {
                    nav.onFocus();
                    place.onFocus(e);
                  }}
                  aria-label={`${placeName(cell, size)}, ${owner === null ? t.free : names[owner]}`}
                  aria-pressed={selected === cell}
                  className="focus-visible:outline-3 focus-visible:outline-white focus-visible:outline-solid"
                />
              );
            })}
          </div>
        </BoardFrame>
      </BoardLayout>
    </div>
  );
}

export function Illustration() {
  const size = 7;
  const total = size * CELL + 2 * FRAME;
  const line = [15, 16, 17, 18, 19];
  const others = [8, 9, 11, 14, 23, 24, 25, 32];
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      className="w-full"
    >
      <Wood size={size} />
      {others.map((cell) => (
        <Stone key={cell} seat={1} cell={cell} size={size} />
      ))}
      {line.map((cell) => (
        <g key={cell}>
          <Stone seat={0} cell={cell} size={size} />
          <Corners
            cx={center(cell % size)}
            cy={center(Math.floor(cell / size))}
            size={16}
            arm={5}
            fill={WOOD.mark}
          />
        </g>
      ))}
    </svg>
  );
}
