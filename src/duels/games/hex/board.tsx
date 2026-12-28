'use client';

import { useRef, useSyncExternalStore } from 'react';

import { BoardFrame, BoardLayout, useSize } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { SEAT_COLORS, SEAT_DARK, SeatShape } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { otherSeat, type Seat } from '../../types';
import { Piece, pixelPath } from '../../kit/piece';
import { useArrowFocus, usePress } from '../../kit/use-press';
import styles from './board.module.css';
import { PARCHMENT } from './colors';
import { canSwap, type HexMove, type HexState } from './engine';
import { boardTexts } from './i18n';

/** A field is 14 wide and 16 high. Rows lie 12 apart, so the slopes of neighbours fit together. */
const WIDE = 14;
const HIGH = 16;
const PITCH = 12;
const WIDTHS = [2, 6, 8, 12, 14, 14, 14, 14, 14, 14, 14, 14, 12, 8, 6, 2];

const hexPath = (inset: number, keep: (x: number, y: number) => boolean = () => true) =>
  pixelPath(
    WIDE,
    HIGH,
    (x, y) =>
      y >= inset && y < HIGH - inset && Math.abs(x - 6.5) < WIDTHS[y]! / 2 - inset && keep(x, y),
  );
const HEX = hexPath(0);
const INNER = hexPath(1);
const LIGHT = hexPath(1, (x, y) => y < 5 && Math.abs(x - 6.5) > WIDTHS[y]! / 2 - 3);
const SHADE = hexPath(1, (x, y) => y > 10 && Math.abs(x - 6.5) > WIDTHS[y]! / 2 - 3);

/** Below this many px per field a stone has to be confirmed. */
const PRECISE = 40;
const BUTTONS = 56;

interface Shape {
  size: number;
  upright: boolean;
  width: number;
  height: number;
  /** Middle of a field. */
  at: (cell: number) => readonly [number, number];
}

/** Upright the board stands on a corner and fills tall screens, flat it leans and fills wide ones. */
function shapeOf(size: number, upright: boolean): Shape {
  const marginX = 10;
  const marginY = upright ? 9 : 24;
  const width = (upright ? size * WIDE : size * WIDE + (size - 1) * 7) + 2 * marginX;
  const height = (upright ? 2 * size - 2 : size - 1) * PITCH + HIGH + 2 * marginY;
  return {
    size,
    upright,
    width,
    height,
    at: (cell) => {
      const row = Math.floor(cell / size);
      const col = cell % size;
      return upright
        ? [marginX + 7 + (size - 1 + col - row) * 7, marginY + 8 + (row + col) * PITCH]
        : [marginX + 7 + col * WIDE + row * 7, marginY + 8 + row * PITCH];
    },
  };
}

type Side = 'firstRow' | 'lastRow' | 'firstCol' | 'lastCol';

/** Steps outwards from a side, 6 to 7 pixels long. */
const OUT = {
  upright: { firstRow: [6, -3], lastRow: [-6, 3], firstCol: [-6, -3], lastCol: [6, 3] },
  flat: { firstRow: [0, -6], lastRow: [0, 6], firstCol: [-6, 3], lastCol: [6, -3] },
} as const;

const SIDES: readonly Side[] = ['firstRow', 'lastRow', 'firstCol', 'lastCol'];

function cellsOfSide(size: number, side: Side): number[] {
  return Array.from({ length: size }, (_, i) => {
    if (side === 'firstRow') return i;
    if (side === 'lastRow') return (size - 1) * size + i;
    return side === 'firstCol' ? i * size : i * size + size - 1;
  });
}

const seatOfSide = (rowsSeat: Seat, side: Side): Seat =>
  side === 'firstRow' || side === 'lastRow' ? rowsSeat : otherSeat(rowsSeat);

function Field({
  shape,
  cells,
  rowsSeat,
  last = null,
  path = [],
  selected = null,
  seat = 0,
}: Pick<HexState, 'cells' | 'rowsSeat'> & {
  shape: Shape;
  last?: number | null;
  path?: readonly number[];
  selected?: number | null;
  seat?: Seat;
}) {
  const { size, at, width, height } = shape;
  const out = OUT[shape.upright ? 'upright' : 'flat'];
  const move = (cell: number, dx = 0, dy = 0) => {
    const [x, y] = at(cell);
    return `translate(${x - WIDE / 2 + dx} ${y - HIGH / 2 + dy})`;
  };
  const marked = path.length > 0 ? path : last === null ? [] : [last];
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      className="absolute inset-0 h-full w-full"
    >
      {SIDES.map((side) => {
        const [dx, dy] = out[side];
        const owner = seatOfSide(rowsSeat, side);
        const edge = cellsOfSide(size, side);
        const [ax, ay] = at(edge[0]!);
        const [bx, by] = at(edge[size - 1]!);
        const length = Math.hypot(dx, dy);
        return (
          <g key={side}>
            {edge.map((cell) => (
              <path
                key={cell}
                transform={move(cell, dx * 1.34, dy * 1.34)}
                d={HEX}
                fill={PARCHMENT.outline}
              />
            ))}
            {edge.map((cell) => (
              <path key={cell} transform={move(cell, dx, dy)} d={HEX} fill={SEAT_COLORS[owner]} />
            ))}
            <SeatShape
              seat={owner}
              r={6}
              transform={`translate(${(ax + bx) / 2 + (dx / length) * 23} ${(ay + by) / 2 + (dy / length) * 23})`}
            />
          </g>
        );
      })}
      {cells.map((owner, cell) => (
        <g key={cell} transform={move(cell)}>
          <path d={HEX} fill={PARCHMENT.seam} />
          <path d={INNER} fill={owner === null ? PARCHMENT.field : SEAT_DARK[owner]} />
          {owner === null && (
            <>
              <path d={LIGHT} fill={PARCHMENT.fieldLight} />
              <path d={SHADE} fill={PARCHMENT.fieldShade} />
            </>
          )}
        </g>
      ))}
      {cells.map((owner, cell) => {
        if (owner === null) return null;
        const [cx, cy] = at(cell);
        return (
          <Piece
            key={cell}
            seat={owner}
            cx={cx}
            cy={cy}
            n={10}
            opacity={path.length > 0 && !path.includes(cell) ? 0.5 : undefined}
            className={cell === last ? styles.place : undefined}
          />
        );
      })}
      {marked.map((cell) => (
        <path
          key={cell}
          transform={move(cell)}
          fillRule="evenodd"
          d={`${HEX}${INNER}`}
          fill={PARCHMENT.mark}
          className={path.length > 0 ? styles.win : undefined}
        />
      ))}
      {selected !== null && (
        <g>
          <path transform={move(selected)} d={HEX} fill={PARCHMENT.mark} />
          <path transform={move(selected)} d={INNER} fill={SEAT_DARK[seat]} />
          <Piece seat={seat} cx={at(selected)[0]} cy={at(selected)[1]} n={10} />
        </g>
      )}
    </svg>
  );
}

const UPRIGHT = '(orientation: portrait)';

/** Taken from the screen, not from the free room, so the board does not turn over at the end. */
function useUprightScreen(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(UPRIGHT);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(UPRIGHT).matches,
    () => true,
  );
}

/** Neighbour on the screen in the direction of an arrow key. */
function arrowTarget(size: number, upright: boolean, cell: number, key: string): number | null {
  let row = Math.floor(cell / size);
  let col = cell % size;
  if (!upright) {
    if (key === 'ArrowUp') row--;
    if (key === 'ArrowDown') row++;
    if (key === 'ArrowLeft') col--;
    if (key === 'ArrowRight') col++;
  } else if (key === 'ArrowLeft') {
    row++;
    col--;
  } else if (key === 'ArrowRight') {
    row--;
    col++;
  } else {
    // Up and down zigzag, so the way stays straight.
    const down = key === 'ArrowDown';
    const byCol = ((row + col) % 2 === 0) === down;
    const step = down ? 1 : -1;
    const fits = (value: number) => value >= 0 && value < size;
    if (byCol ? fits(col + step) : !fits(row + step)) col += step;
    else row += step;
  }
  return row >= 0 && col >= 0 && row < size && col < size ? row * size + col : null;
}

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  mode,
  onMove,
}: BoardProps<HexState, HexMove>) {
  const t = boardTexts[locale];
  const { size, cells, rowsSeat, last, path } = view;
  const box = useRef<HTMLDivElement>(null);
  const room = useSize(box);
  const shape = shapeOf(size, useUprightScreen());
  const scale = Math.min(room.width / shape.width, (room.height - BUTTONS) / shape.height);
  const confirm = room.width > 0 && scale * WIDE < PRECISE;
  const swap = isActive && canSwap(view);

  const { selected, playSelected, surfaceProps, placeProps } = usePress({
    enabled: isActive,
    confirm,
    locate: (x, y) => {
      let best: number | null = null;
      let bestDistance = 13;
      cells.forEach((_, cell) => {
        const [cx, cy] = shape.at(cell);
        const distance = Math.hypot(x * shape.width - cx, y * shape.height - cy);
        if (distance < bestDistance) {
          best = cell;
          bestDistance = distance;
        }
      });
      return best;
    },
    isLegal: (cell) => cells[cell] === null,
    onPlay: (cell) => {
      if (cells[cell] === null) playSound('place');
      onMove({ type: 'place', cell });
    },
  });
  const arrowProps = useArrowFocus(Math.floor((size * size) / 2), (cell, key) =>
    arrowTarget(size, shape.upright, cell, key),
  );

  const placeName = (cell: number) => t.place(Math.floor(cell / size) + 1, (cell % size) + 1);
  const describe = (cell: number) => {
    const owner = cells[cell];
    const sides = SIDES.filter((side) => cellsOfSide(size, side).includes(cell)).map((side) =>
      t.side(names[seatOfSide(rowsSeat, side)]),
    );
    return [
      placeName(cell),
      owner === null || owner === undefined ? t.free : names[owner],
      ...new Set(sides),
    ].join(', ');
  };
  const lastOwner = last === null ? null : cells[last];
  const showButtons = view.winner === null && (mode === 'local' || isActive);

  return (
    <div ref={box} className="h-full w-full">
      <BoardLayout
        controls={
          showButtons && (confirm || swap) ? (
            <div className="flex w-full max-w-sm flex-col gap-2 duel-wide:w-40">
              {swap && (
                <p className="text-center text-base leading-tight text-balance text-white">
                  {mode === 'online'
                    ? t.swapHintYou(names[otherSeat(seat)])
                    : t.swapHint(names[seat], names[otherSeat(seat)])}
                </p>
              )}
              <div className="flex gap-2 duel-wide:flex-col">
                {swap && (
                  <ActionButton
                    variant="plain"
                    className="flex-1"
                    onClick={() => {
                      playSound('flip');
                      onMove({ type: 'swap' });
                    }}
                  >
                    {t.swap}
                  </ActionButton>
                )}
                {confirm && (
                  <ActionButton
                    className="flex-1"
                    disabled={selected === null}
                    onClick={playSelected}
                  >
                    {selected === null ? t.choose : t.put}
                  </ActionButton>
                )}
              </div>
            </div>
          ) : null
        }
      >
        <BoardFrame ratio={shape.width / shape.height} maxWidth={shape.upright ? 560 : 960}>
          <Field
            shape={shape}
            cells={cells}
            rowsSeat={rowsSeat}
            last={last}
            path={path}
            selected={selected}
            seat={seat}
          />
          <div
            role="group"
            aria-label={
              last === null || lastOwner === null || lastOwner === undefined
                ? t.board
                : `${t.board}. ${t.lastStone(names[lastOwner], placeName(last))}`
            }
            {...surfaceProps}
            className="absolute inset-0 touch-none"
          >
            {cells.map((_, cell) => {
              const [cx, cy] = shape.at(cell);
              return (
                <button
                  key={cell}
                  type="button"
                  {...arrowProps(cell)}
                  {...placeProps(cell)}
                  aria-label={describe(cell)}
                  aria-pressed={selected === cell}
                  className="absolute focus-visible:outline-3 focus-visible:outline-white focus-visible:outline-solid"
                  style={{
                    left: `${((cx - 6) / shape.width) * 100}%`,
                    top: `${((cy - 6) / shape.height) * 100}%`,
                    width: `${(12 / shape.width) * 100}%`,
                    height: `${(12 / shape.height) * 100}%`,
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

const SMALL = shapeOf(5, true);
const EXAMPLE_PATH = [2, 7, 11, 16, 20];

export function Illustration() {
  const cells: (Seat | null)[] = Array.from({ length: 25 }, () => null);
  for (const cell of EXAMPLE_PATH) cells[cell] = 0;
  for (const cell of [6, 5, 12, 13, 17]) cells[cell] = 1;
  return (
    <div
      className="relative mx-auto w-full max-w-64"
      style={{ aspectRatio: SMALL.width / SMALL.height }}
    >
      <Field shape={SMALL} cells={cells} rowsSeat={0} path={EXAMPLE_PATH} />
    </div>
  );
}
