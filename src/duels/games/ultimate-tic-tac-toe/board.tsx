'use client';

import { useRef } from 'react';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { SEAT_DARK } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { useGridNav } from '../../kit/use-grid-nav';
import { otherSeat, type Seat } from '../../types';
import { Corners, grainPath, Piece } from '../../kit/piece';
import { useCellSize, usePress } from '../../kit/use-press';
import styles from './board.module.css';
import { TABLE } from './colors';
import { afterMark, isAllowed, type UltimateMove, type UltimateState } from './engine';
import { boardTexts } from './i18n';

const CELL = 18;
const SMALL = 3 * CELL;
const GAP = 6;
const EDGE = 7;
const TOTAL = 3 * SMALL + 2 * GAP + 2 * EDGE;
/** Below this many px per square a mark has to be confirmed. */
const PRECISE = 40;

const GRAIN = grainPath(TOTAL - 4, TOTAL - 4, 3, 0.16, 11);

const boardX = (board: number) => EDGE + (board % 3) * (SMALL + GAP);
const boardY = (board: number) => EDGE + Math.floor(board / 3) * (SMALL + GAP);
const cellX = (cell: number) => boardX(Math.floor(cell / 9)) + (cell % 3) * CELL;
const cellY = (cell: number) => boardY(Math.floor(cell / 9)) + Math.floor((cell % 9) / 3) * CELL;

const inBoard = (value: number) => {
  const index = Math.min(2, Math.max(0, Math.floor((value - EDGE + GAP / 2) / (SMALL + GAP))));
  const inner = value - EDGE - index * (SMALL + GAP);
  return [index, Math.min(2, Math.max(0, Math.floor(inner / CELL)))] as const;
};

function cellAt(x: number, y: number): number {
  const [boardCol, col] = inBoard(x);
  const [boardRow, row] = inBoard(y);
  return (boardRow * 3 + boardCol) * 9 + row * 3 + col;
}

function Field({
  view,
  selected = null,
  seat = 0,
  target = null,
}: {
  view: UltimateState;
  selected?: number | null;
  seat?: Seat;
  /** Board the other person would have to play on. */
  target?: number | null;
}) {
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${TOTAL} ${TOTAL}`}
      shapeRendering="crispEdges"
      className="absolute inset-0 h-full w-full"
    >
      <rect width={TOTAL} height={TOTAL} fill={TABLE.outline} />
      <rect x="1" y="1" width={TOTAL - 2} height={TOTAL - 2} fill={TABLE.edge} />
      <rect x="2" y="2" width={TOTAL - 4} height={TOTAL - 4} fill={TABLE.wood} />
      <path transform="translate(2 2)" d={GRAIN} fill={TABLE.grain} />
      {view.boards.map((owner, board) => {
        const x = boardX(board);
        const y = boardY(board);
        const lit =
          view.winner === null && owner === null && (view.next === null || view.next === board);
        const seated = owner === 0 || owner === 1;
        const back = seated
          ? SEAT_DARK[owner]
          : owner === 'draw'
            ? TABLE.drawn
            : lit
              ? TABLE.lit
              : TABLE.dark;
        const front = owner === 'draw' ? TABLE.drawnCell : lit ? TABLE.litCell : TABLE.darkCell;
        return (
          <g key={board}>
            <rect x={x - 3} y={y - 3} width={SMALL + 6} height={SMALL + 6} fill={TABLE.outline} />
            {lit && (
              <rect
                x={x - 2}
                y={y - 2}
                width={SMALL + 4}
                height={SMALL + 4}
                fill={TABLE.lantern}
                className={styles.lit}
              />
            )}
            <rect x={x} y={y} width={SMALL} height={SMALL} fill={back} />
            {!seated &&
              Array.from({ length: 9 }, (_, square) => (
                <rect
                  key={square}
                  x={cellX(board * 9 + square) + 1}
                  y={cellY(board * 9 + square) + 1}
                  width={CELL - 2}
                  height={CELL - 2}
                  fill={front}
                />
              ))}
            {Array.from({ length: 9 }, (_, square) => {
              const cell = board * 9 + square;
              const mark = view.cells[cell];
              return mark === null || mark === undefined ? null : (
                <Piece
                  key={square}
                  seat={mark}
                  cx={cellX(cell) + CELL / 2}
                  cy={cellY(cell) + CELL / 2}
                  n={12}
                  opacity={seated ? 0.3 : owner === 'draw' ? 0.6 : lit ? 1 : 0.85}
                  className={cell === view.last ? styles.place : undefined}
                />
              );
            })}
            {seated && (
              <Piece
                seat={owner}
                cx={x + SMALL / 2}
                cy={y + SMALL / 2}
                n={14}
                scale={3}
                opacity={view.line.length > 0 && !view.line.includes(board) ? 0.45 : 1}
                className={
                  view.last !== null && Math.floor(view.last / 9) === board ? styles.won : undefined
                }
              />
            )}
          </g>
        );
      })}
      {view.last !== null && view.winner === null && (
        <Corners
          cx={cellX(view.last) + CELL / 2}
          cy={cellY(view.last) + CELL / 2}
          size={CELL}
          arm={5}
          fill={TABLE.mark}
        />
      )}
      {target !== null && (
        <Corners
          cx={boardX(target) + SMALL / 2}
          cy={boardY(target) + SMALL / 2}
          size={SMALL + 6}
          arm={16}
          width={3}
          fill={TABLE.mark}
        />
      )}
      {selected !== null && (
        <>
          <rect
            x={cellX(selected)}
            y={cellY(selected)}
            width={CELL}
            height={CELL}
            fill={TABLE.mark}
          />
          <rect
            x={cellX(selected) + 1}
            y={cellY(selected) + 1}
            width={CELL - 2}
            height={CELL - 2}
            fill={TABLE.lit}
          />
          <Piece
            seat={seat}
            cx={cellX(selected) + CELL / 2}
            cy={cellY(selected) + CELL / 2}
            n={12}
          />
        </>
      )}
      {view.line.map((board) => (
        <Corners
          key={board}
          cx={boardX(board) + SMALL / 2}
          cy={boardY(board) + SMALL / 2}
          size={SMALL + 6}
          arm={16}
          width={3}
          fill={TABLE.mark}
          className={styles.lit}
        />
      ))}
    </svg>
  );
}

const SCREEN_ORDER = Array.from({ length: 81 }, (_, index) => {
  const row = Math.floor(index / 9);
  const col = index % 9;
  return {
    row,
    col,
    cell: (Math.floor(row / 3) * 3 + Math.floor(col / 3)) * 9 + (row % 3) * 3 + (col % 3),
  };
});

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  mode,
  onMove,
}: BoardProps<UltimateState, UltimateMove>) {
  const t = boardTexts[locale];
  const box = useRef<HTMLDivElement>(null);
  const cellPx = useCellSize(box, TOTAL / CELL, TOTAL / CELL + 1.5);
  const confirm = cellPx !== null && cellPx < PRECISE;
  const { cellProps } = useGridNav(9, 9, [4, 4]);

  const { selected, playSelected, surfaceProps, placeProps } = usePress({
    enabled: isActive,
    confirm,
    locate: (x, y) => cellAt(x * TOTAL, y * TOTAL),
    isLegal: (cell) => isAllowed(view, cell),
    onPlay: (cell) => {
      if (isAllowed(view, cell)) {
        const wins = afterMark(view, seat, cell).boards[Math.floor(cell / 9)] === seat;
        playSound(wins ? 'good' : 'place');
      }
      onMove({ type: 'mark', cell });
    },
  });

  const after = selected === null ? null : afterMark(view, seat, selected);
  const other = names[otherSeat(seat)];
  let hint = '';
  if (after) {
    if (after.winner !== null) hint = t.thenOver;
    else if (after.next === null) hint = t.thenFree(other);
    else hint = t.thenBoard(other, t.places[after.next]!);
  }

  const cellName = (cell: number) => t.cell(t.places[Math.floor(cell / 9)]!, t.places[cell % 9]!);
  const describe = (cell: number) => {
    const mark = view.cells[cell];
    if (mark !== null && mark !== undefined) return names[mark];
    const owner = view.boards[Math.floor(cell / 9)];
    if (owner === 'draw') return t.drawn;
    if (owner === 0 || owner === 1) return t.won(names[owner]);
    return isAllowed(view, cell) ? t.free : `${t.free}, ${t.blocked}`;
  };
  const lastOwner = view.last === null ? null : view.cells[view.last];
  const label =
    view.last === null || lastOwner === null || lastOwner === undefined
      ? t.field
      : `${t.field}. ${t.lastMark(names[lastOwner], t.places[Math.floor(view.last / 9)]!, t.places[view.last % 9]!)}`;

  return (
    <div ref={box} className="h-full w-full">
      <BoardLayout
        controls={
          confirm && view.winner === null && (mode === 'local' || isActive) ? (
            <div className="flex w-full max-w-sm flex-col gap-2 duel-wide:w-40">
              <p className="flex min-h-10 items-center justify-center text-center text-base leading-tight text-balance text-white duel-wide:min-h-24">
                {hint}
              </p>
              <ActionButton className="w-full" disabled={selected === null} onClick={playSelected}>
                {selected === null ? t.choose : t.set}
              </ActionButton>
            </div>
          ) : null
        }
      >
        <BoardFrame ratio={1} maxWidth={720}>
          <Field
            view={view}
            selected={selected}
            seat={seat}
            target={after && after.winner === null ? after.next : null}
          />
          <div
            role="group"
            aria-label={label}
            {...surfaceProps}
            className="absolute inset-0 touch-none"
          >
            {SCREEN_ORDER.map(({ row, col, cell }) => {
              const nav = cellProps(row, col);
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
                  aria-label={`${cellName(cell)}, ${describe(cell)}`}
                  aria-pressed={selected === cell}
                  className="absolute focus-visible:outline-3 focus-visible:outline-white focus-visible:outline-solid"
                  style={{
                    left: `${(cellX(cell) / TOTAL) * 100}%`,
                    top: `${(cellY(cell) / TOTAL) * 100}%`,
                    width: `${(CELL / TOTAL) * 100}%`,
                    height: `${(CELL / TOTAL) * 100}%`,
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

const EXAMPLE: UltimateState = (() => {
  const marks: [number, Seat][] = [
    [0, 0],
    [4, 0],
    [8, 0],
    [1, 1],
    [6, 1],
    [36, 1],
    [40, 0],
    [44, 1],
    [38, 0],
    [21, 1],
    [24, 0],
    [58, 1],
    [67, 0],
    [76, 1],
    [30, 0],
    [49, 1],
  ];
  const cells: (Seat | null)[] = Array.from({ length: 81 }, () => null);
  for (const [cell, seat] of marks) cells[cell] = seat;
  return {
    cells,
    boards: [0, null, null, null, null, null, null, null, null],
    next: 2,
    turn: 1,
    last: 38,
    line: [],
    winner: null,
  };
})();

/** The mark at the top right of the middle board sends the other person to the top right board. */
export function Illustration() {
  return (
    <div className="relative aspect-square w-full">
      <Field view={EXAMPLE} />
    </div>
  );
}
