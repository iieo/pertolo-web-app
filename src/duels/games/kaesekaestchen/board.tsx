'use client';

import { useMemo, useRef } from 'react';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { SEAT_COLORS, SEAT_DARK } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import type { Seat } from '../../types';
import { grainPath, pixelPath } from '../../kit/piece';
import { useArrowFocus, useCellSize, usePress } from '../../kit/use-press';
import styles from './board.module.css';
import { BOARD } from './colors';
import {
  boxesOfLine,
  type DotsMove,
  type DotsState,
  lineIndex,
  linePlace,
  linesOfBox,
} from './engine';
import { boardTexts } from './i18n';

const CELL = 22;
const EDGE = 9;
/** Below this many px between two nails a line has to be confirmed. */
const PRECISE = 52;

const nail = (index: number) => EDGE + index * CELL;

const HOLES: readonly [string, string] = [
  pixelPath(18, 18, (x, y) =>
    [
      [4, 4, 2.2],
      [13.5, 3, 1.6],
      [3, 13, 1.7],
      [14, 13.5, 2.4],
    ].some(([cx, cy, r]) => (x - cx!) ** 2 + (y - cy!) ** 2 <= r! * r!),
  ),
  pixelPath(18, 18, (x, y) =>
    [
      [4, 4, 2],
      [13, 3, 1],
      [3, 13, 1],
      [14, 14, 2],
      [9, 2, 1],
      [2, 9, 1],
    ].some(([cx, cy, r]) => Math.abs(x - cx!) + Math.abs(y - cy!) <= r!),
  ),
];

/** The shape of the seat, large enough to tell the owners apart without colour. */
const EMBLEMS: readonly [string, string] = [
  pixelPath(18, 18, (x, y) => (x - 8.5) ** 2 + (y - 8.5) ** 2 <= 4.2 ** 2),
  pixelPath(18, 18, (x, y) => Math.abs(x - 8.5) + Math.abs(y - 8.5) <= 5),
];

/** A slice of cheese: round holes for seat 0, blue mould for seat 1. */
function Cheese({
  seat,
  x,
  y,
  className,
}: {
  seat: Seat;
  x: number;
  y: number;
  className?: string;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={className}>
        <rect width="18" height="18" fill={BOARD.outline} />
        <rect x="1" y="1" width="16" height="16" fill={SEAT_COLORS[seat]} />
        <path d="M1 1h16v1H2v15H1z" fill="#FFF6DC" />
        <path d="M17 2v15H2v-1h14V2z" fill={SEAT_DARK[seat]} />
        <path d={HOLES[seat]} fill={SEAT_DARK[seat]} />
        <path d={EMBLEMS[seat]} fill={BOARD.outline} />
      </g>
    </g>
  );
}

function lineRect(size: number, line: number, thick: number) {
  const { flat, row, col } = linePlace(size, line);
  const long = CELL - 4;
  return flat
    ? { x: nail(col) + 2, y: nail(row) - thick / 2, width: long, height: thick }
    : { x: nail(col) - thick / 2, y: nail(row) + 2, width: thick, height: long };
}

function Field({
  size,
  lines,
  boxes,
  last = null,
  closed = [],
  selected = null,
  seat = 0,
}: Pick<DotsState, 'size' | 'lines' | 'boxes'> & {
  last?: number | null;
  closed?: readonly number[];
  selected?: number | null;
  seat?: Seat;
}) {
  const total = size * CELL + 2 * EDGE;
  const grain = useMemo(() => grainPath(total - 4, total - 4, size, 0.16, 11), [size, total]);
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      className="absolute inset-0 h-full w-full"
    >
      <rect width={total} height={total} fill={BOARD.outline} />
      <rect x="1" y="1" width={total - 2} height={total - 2} fill={BOARD.edge} />
      <rect x="2" y="2" width={total - 4} height={total - 4} fill={BOARD.wood} />
      <path transform="translate(2 2)" d={grain} fill={BOARD.grain} />
      {boxes.map((owner, box) => {
        const x = nail(box % size) + 2;
        const y = nail(Math.floor(box / size)) + 2;
        return owner === null ? (
          <rect key={box} x={x + 1} y={y + 1} width="16" height="16" fill={BOARD.hollow} />
        ) : (
          <Cheese
            key={box}
            seat={owner}
            x={x}
            y={y}
            className={closed.includes(box) ? styles.cheese : undefined}
          />
        );
      })}
      {lines.map((drawn, line) =>
        drawn ? (
          <g key={line} className={line === last ? styles.line : undefined}>
            <rect {...lineRect(size, line, 6)} fill={BOARD.outline} />
            <rect {...lineRect(size, line, 4)} fill={line === last ? '#FFFFFF' : BOARD.line} />
            {line !== last && <rect {...lineRect(size, line, 2)} fill={BOARD.lineShade} />}
          </g>
        ) : (
          <rect key={line} {...lineRect(size, line, 2)} fill={BOARD.groove} />
        ),
      )}
      {selected !== null && (
        <g>
          <rect {...lineRect(size, selected, 8)} fill={BOARD.line} />
          <rect {...lineRect(size, selected, 6)} fill={SEAT_COLORS[seat]} />
        </g>
      )}
      {Array.from({ length: (size + 1) ** 2 }, (_, index) => {
        const x = nail(index % (size + 1));
        const y = nail(Math.floor(index / (size + 1)));
        return (
          <g key={index}>
            <path
              d={`M${x - 2} ${y - 4}h4v1h1v1h1v4h-1v1h-1v1h-4v-1h-1v-1h-1v-4h1v-1h1z`}
              fill={BOARD.outline}
            />
            <path d={`M${x - 2} ${y - 3}h4v1h1v4h-1v1h-4v-1h-1v-4h1z`} fill={BOARD.nail} />
            <path d={`M${x + 2} ${y - 2}h1v4h-1v1h-4v-1h4z`} fill={BOARD.nailDark} />
          </g>
        );
      })}
    </svg>
  );
}

/** The free middle of the closest edge of the box under the point. */
function nearestLine(size: number, x: number, y: number): number | null {
  const u = (x - EDGE) / CELL;
  const v = (y - EDGE) / CELL;
  const col = Math.min(size - 1, Math.max(0, Math.floor(u)));
  const row = Math.min(size - 1, Math.max(0, Math.floor(v)));
  const sides: [number, number][] = [
    [Math.abs(v - row), 0],
    [Math.abs(v - row - 1), 1],
    [Math.abs(u - col), 2],
    [Math.abs(u - col - 1), 3],
  ];
  sides.sort((a, b) => a[0] - b[0]);
  return linesOfBox(size, row * size + col)[sides[0]![1]] ?? null;
}

export default function Board({
  view,
  seat,
  isActive,
  locale,
  mode,
  onMove,
}: BoardProps<DotsState, DotsMove>) {
  const t = boardTexts[locale];
  const { size, lines, boxes, last, closed } = view;
  const total = size * CELL + 2 * EDGE;
  const box = useRef<HTMLDivElement>(null);
  const cellPx = useCellSize(box, total / CELL, total / CELL);
  const confirm = cellPx !== null && cellPx < PRECISE;
  const over = boxes.every((owner) => owner !== null);

  const closing = (line: number) =>
    boxesOfLine(size, line).filter((index) =>
      linesOfBox(size, index).every((side) => side === line || lines[side]),
    ).length;

  const { selected, playSelected, surfaceProps, placeProps } = usePress({
    enabled: isActive,
    confirm,
    locate: (x, y) => nearestLine(size, x * total, y * total),
    isLegal: (line) => !lines[line],
    onPlay: (line) => {
      if (!lines[line]) playSound(closing(line) > 0 ? 'good' : 'place');
      onMove({ type: 'draw', line });
    },
  });

  const arrowProps = useArrowFocus(0, (line, key) => {
    const place = linePlace(size, line);
    // Lines lie on a grid of half steps: flat ones on even rows, upright ones on odd rows.
    let row = place.row * 2 + (place.flat ? 0 : 1);
    let { col } = place;
    if (key === 'ArrowUp') row -= 1;
    if (key === 'ArrowDown') row += 1;
    if (key === 'ArrowLeft') col -= 1;
    if (key === 'ArrowRight') col += 1;
    const flat = row % 2 === 0;
    const columns = flat ? size : size + 1;
    if (row < 0 || row > 2 * size || col < 0) return null;
    if (col >= columns) {
      if (key === 'ArrowRight') return null;
      col = columns - 1;
    }
    return lineIndex(size, { flat, row: Math.floor(row / 2), col });
  });

  const nameOf = (line: number) => {
    const { flat, row, col } = linePlace(size, line);
    return flat ? t.flat(row + 1, col + 1) : t.upright(row + 1, col + 1);
  };
  const share = (value: number) => `${(value / total) * 100}%`;

  return (
    <div ref={box} className="h-full w-full">
      <BoardLayout
        controls={
          confirm && !over && (mode === 'local' || isActive) ? (
            <ActionButton
              className="w-full max-w-sm duel-wide:w-40"
              disabled={selected === null}
              onClick={playSelected}
            >
              {selected === null ? t.choose : t.draw}
            </ActionButton>
          ) : null
        }
      >
        <BoardFrame ratio={1} maxWidth={680}>
          <Field
            size={size}
            lines={lines}
            boxes={boxes}
            last={last}
            closed={closed}
            selected={selected}
            seat={seat}
          />
          <div
            role="group"
            aria-label={last === null ? t.board : `${t.board}. ${t.lastLine(nameOf(last))}`}
            {...surfaceProps}
            className="absolute inset-0 touch-none"
          >
            {lines.map((drawn, line) => {
              const rect = lineRect(size, line, 12);
              const nav = arrowProps(line);
              const closes = drawn ? 0 : closing(line);
              return (
                <button
                  key={line}
                  type="button"
                  {...nav}
                  {...placeProps(line)}
                  aria-label={[
                    nameOf(line),
                    drawn ? t.drawn : t.free,
                    ...(closes > 0 ? [t.closes(closes)] : []),
                  ].join(', ')}
                  aria-pressed={selected === line}
                  className="absolute focus-visible:outline-3 focus-visible:outline-white focus-visible:outline-solid"
                  style={{
                    left: share(rect.x),
                    top: share(rect.y),
                    width: share(rect.width),
                    height: share(rect.height),
                  }}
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
  const size = 3;
  const boxes: (Seat | null)[] = [0, 0, null, 1, null, null, null, null, null];
  const lines = Array.from({ length: 24 }, () => false);
  boxes.forEach((owner, index) => {
    if (owner !== null) linesOfBox(size, index).forEach((line) => (lines[line] = true));
  });
  lines[linesOfBox(size, 4)[1]!] = true;
  lines[linesOfBox(size, 8)[3]!] = true;
  return (
    <div className="relative aspect-square w-full">
      <Field size={size} lines={lines} boxes={boxes} selected={linesOfBox(size, 4)[3]!} seat={0} />
    </div>
  );
}
