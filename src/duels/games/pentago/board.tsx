'use client';

import { useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { useGridNav } from '../../kit/use-grid-nav';
import type { Seat } from '../../types';
import { Corners, grainPath, Piece, pixelPath, spritePaths } from '../../kit/piece';
import { usePress } from '../../kit/use-press';
import styles from './board.module.css';
import { WOOD } from './colors';
import {
  fivesOf,
  type PentagoMove,
  type PentagoState,
  quarterOf,
  SIZE,
  type Turned,
} from './engine';
import { boardTexts } from './i18n';

const CELL = 18;
const PLATE = 3 * CELL + 4;
const GAP = 4;
const EDGE = 5;
const TOTAL = 2 * PLATE + GAP + 2 * EDGE;

const GRAIN = [1, 2, 3, 4].map((seed) => grainPath(PLATE - 2, PLATE - 2, seed, 0.18, 9));
const round = (n: number) => (x: number, y: number) =>
  (x - (n - 1) / 2) ** 2 + (y - (n - 1) / 2) ** 2 <= (n / 2) ** 2;
const RIM = pixelPath(16, 16, round(16));
const HOLE = pixelPath(14, 14, round(14));

const plateAt = (index: number) => EDGE + index * (PLATE + GAP);
/** Middle of a cell on one axis. */
const middle = (index: number) =>
  plateAt(Math.floor(index / 3)) + 2 + (index % 3) * CELL + CELL / 2;

function indexAt(value: number): number {
  const plate = value < TOTAL / 2 ? 0 : 1;
  const inner = Math.floor((value - plateAt(plate) - 2) / CELL);
  return plate * 3 + Math.min(2, Math.max(0, inner));
}

function Quarter({
  quarter,
  cells,
  last,
  line,
  selected,
  seat,
}: {
  quarter: number;
  cells: PentagoState['cells'];
  last: number | null;
  line: readonly number[];
  selected: number | null;
  seat: Seat;
}) {
  const x = plateAt(quarter % 2);
  const y = plateAt(Math.floor(quarter / 2));
  const wood = quarter === 0 || quarter === 3 ? 0 : 1;
  return (
    <>
      <rect x={x} y={y} width={PLATE} height={PLATE} fill={WOOD.outline} />
      <rect x={x + 1} y={y + 1} width={PLATE - 2} height={PLATE - 2} fill={WOOD.plates[wood]} />
      <path transform={`translate(${x + 1} ${y + 1})`} d={GRAIN[quarter]} fill={WOOD.grain[wood]} />
      {cells.map((owner, cell) => {
        if (quarterOf(cell) !== quarter) return null;
        const cx = middle(cell % SIZE);
        const cy = middle(Math.floor(cell / SIZE));
        return (
          <g key={cell}>
            <path transform={`translate(${cx - 8} ${cy - 8})`} d={RIM} fill={WOOD.holeRim} />
            <path transform={`translate(${cx - 7} ${cy - 7})`} d={HOLE} fill={WOOD.hole} />
            {owner !== null && (
              <Piece
                seat={owner}
                cx={cx}
                cy={cy}
                n={14}
                opacity={line.length > 0 && !line.includes(cell) ? 0.45 : undefined}
                className={cell === last ? styles.place : undefined}
              />
            )}
            {cell === selected && <Piece seat={seat} cx={cx} cy={cy} n={14} opacity={0.75} />}
          </g>
        );
      })}
    </>
  );
}

function Field({
  cells,
  last = null,
  line = [],
  turned = null,
  turns = 0,
  selected = null,
  seat = 0,
  chosen = null,
  choosing = false,
}: Pick<PentagoState, 'cells'> & {
  last?: number | null;
  line?: readonly number[];
  turned?: Turned | null;
  turns?: number;
  selected?: number | null;
  seat?: Seat;
  /** Quarter to be turned. */
  chosen?: number | null;
  /** All quarters can be chosen now. */
  choosing?: boolean;
}) {
  // The turning quarter comes last, so its corners pass over the others.
  const order = [0, 1, 2, 3].filter((quarter) => quarter !== turned?.quarter);
  if (turned) order.push(turned.quarter);
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${TOTAL} ${TOTAL}`}
      shapeRendering="crispEdges"
      className="absolute inset-0 h-full w-full"
    >
      <rect width={TOTAL} height={TOTAL} fill={WOOD.outline} />
      <rect x="1" y="1" width={TOTAL - 2} height={TOTAL - 2} fill={WOOD.edge} />
      <rect x="2" y="2" width={TOTAL - 4} height={TOTAL - 4} fill={WOOD.frame} />
      {order.map((quarter) => {
        const active = turned?.quarter === quarter;
        return (
          <g
            key={active ? `${quarter}-${turns}` : quarter}
            className={active ? styles.turn : undefined}
            style={
              active
                ? ({ '--from': turned.clockwise ? '-90deg' : '90deg' } as React.CSSProperties)
                : undefined
            }
          >
            <Quarter
              quarter={quarter}
              cells={cells}
              last={turned === null ? last : null}
              line={line}
              selected={selected}
              seat={seat}
            />
          </g>
        );
      })}
      {choosing &&
        [0, 1, 2, 3].map((quarter) => (
          <Corners
            key={quarter}
            cx={plateAt(quarter % 2) + PLATE / 2}
            cy={plateAt(Math.floor(quarter / 2)) + PLATE / 2}
            size={PLATE + 4}
            arm={chosen === quarter ? PLATE + 4 : 10}
            width={3}
            fill={chosen === quarter ? WOOD.mark : WOOD.lantern}
          />
        ))}
      {(line.length > 0 ? line : last === null ? [] : [last]).map((cell) => (
        <Corners
          key={`${cell}-${turns}`}
          cx={middle(cell % SIZE)}
          cy={middle(Math.floor(cell / SIZE))}
          size={18}
          arm={5}
          fill={WOOD.mark}
          className={turned === null ? undefined : styles.win}
        />
      ))}
    </svg>
  );
}

const ARROW = spritePaths([
  '....oooo....',
  '..ooooooo...',
  '.ooo...ooo..',
  '.oo.....oo..',
  'oo....oooooo',
  'oo.....oooo.',
  'oo......oo..',
  'oo..........',
  '.oo.....o...',
  '.ooo...ooo..',
  '..ooooooo...',
  '....ooo.....',
])[0]![1];

function TurnArrow({ clockwise }: { clockwise: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className={cn('h-6 w-6 shrink-0', !clockwise && '-scale-x-100')}
    >
      <path d={ARROW} fill="currentColor" />
    </svg>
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
}: BoardProps<PentagoState, PentagoMove>) {
  const t = boardTexts[locale];
  const { cells, last, line, step, turned, turns } = view;
  const [chosenQuarter, setChosenQuarter] = useState<number | null>(null);
  const choosing = step === 'turn' && view.winner === null && (mode === 'local' || isActive);
  const chosen = choosing && isActive ? chosenQuarter : null;
  const { cellProps } = useGridNav(SIZE, SIZE, [2, 2]);

  const { selected, surfaceProps, placeProps } = usePress({
    enabled: isActive && step === 'place',
    confirm: false,
    locate: (x, y) => indexAt(y * TOTAL) * SIZE + indexAt(x * TOTAL),
    isLegal: (cell) => cells[cell] === null,
    onPlay: (cell) => {
      if (cells[cell] === null) {
        const next = [...cells];
        next[cell] = seat;
        playSound(fivesOf(next, seat).length > 0 ? 'good' : 'place');
      }
      setChosenQuarter(null);
      onMove({ type: 'place', cell });
    },
  });

  const turnButton = (clockwise: boolean) => (
    <ActionButton
      className="flex-1"
      aria-label={clockwise ? t.right : t.left}
      disabled={chosen === null}
      onClick={() => {
        if (chosen === null) return;
        playSound('flip');
        setChosenQuarter(null);
        onMove({ type: 'turn', quarter: chosen, clockwise });
      }}
    >
      <TurnArrow clockwise={clockwise} />
      {clockwise ? t.rightShort : t.leftShort}
    </ActionButton>
  );

  const placeName = (cell: number) => t.place(Math.floor(cell / SIZE) + 1, (cell % SIZE) + 1);
  const lastOwner = last === null ? null : cells[last];

  return (
    <BoardLayout
      controls={
        view.winner === null && (mode === 'local' || isActive) ? (
          <div className="flex w-full max-w-md flex-col gap-2 duel-wide:w-44">
            <div
              aria-hidden
              className="flex justify-between text-base text-white duel-wide:flex-col duel-wide:gap-1"
            >
              <span className={step === 'place' ? 'font-bold' : 'opacity-60'}>{t.stepPlace}</span>
              <span className={step === 'turn' ? 'font-bold' : 'opacity-60'}>{t.stepTurn}</span>
            </div>
            <div className="flex gap-2 duel-wide:flex-col">
              {turnButton(false)}
              {turnButton(true)}
            </div>
          </div>
        ) : null
      }
    >
      <BoardFrame ratio={1} maxWidth={640}>
        <Field
          cells={cells}
          last={last}
          line={line}
          turned={turned}
          turns={turns}
          selected={selected}
          seat={seat}
          chosen={chosen}
          choosing={choosing}
        />
        <div
          role="group"
          aria-label={
            last === null || lastOwner === null || lastOwner === undefined
              ? t.board
              : `${t.board}. ${t.lastMarble(names[lastOwner], placeName(last))}`
          }
          {...surfaceProps}
          className="absolute inset-0 touch-none"
        >
          {cells.map((owner, cell) => {
            const row = Math.floor(cell / SIZE);
            const col = cell % SIZE;
            const nav = cellProps(row, col);
            const place = placeProps(cell);
            const quarter = quarterOf(cell);
            const what = `${placeName(cell)}, ${owner === null ? t.free : names[owner]}`;
            return (
              <button
                key={cell}
                type="button"
                {...nav}
                {...place}
                aria-disabled={choosing ? !isActive : place['aria-disabled']}
                onFocus={(e) => {
                  nav.onFocus();
                  place.onFocus(e);
                }}
                onPointerDown={() => {
                  if (choosing && isActive) setChosenQuarter(quarter);
                }}
                onClick={(e) => {
                  if (!choosing) place.onClick(e);
                  else if (isActive && e.detail === 0) setChosenQuarter(quarter);
                }}
                aria-label={choosing ? `${t.quarter(t.quarters[quarter]!)}, ${what}` : what}
                aria-pressed={choosing ? chosen === quarter : selected === cell}
                className="absolute focus-visible:outline-3 focus-visible:outline-white focus-visible:outline-solid"
                style={{
                  left: `${((middle(col) - CELL / 2) / TOTAL) * 100}%`,
                  top: `${((middle(row) - CELL / 2) / TOTAL) * 100}%`,
                  width: `${(CELL / TOTAL) * 100}%`,
                  height: `${(CELL / TOTAL) * 100}%`,
                }}
              />
            );
          })}
        </div>
      </BoardFrame>
    </BoardLayout>
  );
}

const TWIST = pixelPath(40, 40, (x, y) => {
  const dx = x - 19.5;
  const dy = y - 19.5;
  const distance = Math.hypot(dx, dy);
  if (distance > 14.5 && distance < 18.5) return !(dx > 0 && dy > 0);
  return dy >= 0 && dy < 8 && Math.abs(dx - 16.5) <= 7.5 - dy;
});

/** A turn to the right brings the two marbles of the bottom right quarter into the row. */
export function Illustration() {
  const cells: (Seat | null)[] = Array.from({ length: SIZE * SIZE }, () => null);
  for (const cell of [18, 19, 20, 27, 33]) cells[cell] = 0;
  for (const cell of [7, 9, 14, 25, 35]) cells[cell] = 1;
  const at = plateAt(1) + PLATE / 2 - 20;
  return (
    <div className="relative aspect-square w-full">
      <Field cells={cells} choosing chosen={3} />
      <svg
        aria-hidden
        viewBox={`0 0 ${TOTAL} ${TOTAL}`}
        shapeRendering="crispEdges"
        className="absolute inset-0 h-full w-full"
      >
        <path transform={`translate(${at} ${at})`} d={TWIST} fill={WOOD.mark} />
      </svg>
    </div>
  );
}
