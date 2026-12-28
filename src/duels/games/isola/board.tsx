'use client';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { SEAT_COLORS, SEAT_DARK } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { useGridNav } from '../../kit/use-grid-nav';
import { SEATS, type Seat } from '../../types';
import { Corners, pixelPath, speckle, spritePaths } from '../../kit/piece';
import { usePress } from '../../kit/use-press';
import styles from './board.module.css';
import { SEA } from './colors';
import { canRemove, type IsolaMove, type IsolaState, stepsOf } from './engine';
import { boardTexts } from './i18n';

const CELL = 20;
const EDGE = 5;

const FIGURES = [
  spritePaths([
    '.....oooo.....',
    '....occcco....',
    '...ohcccddo...',
    '.oooooooooooo.',
    'ohccccccccdddo',
    '.oooooooooooo.',
    '...osssssso...',
    '...osesseso...',
    '...osssssso...',
    '..oohccccdoo..',
    '.ohcccoocccdo.',
    '.occcoooocddo.',
    '.occcoooocddo.',
    '.occccoocccdo.',
    '.occccccccddo.',
    '..oooooooooo..',
  ]),
  spritePaths([
    '......oo......',
    '.....ohdo.....',
    '....ohcddo....',
    '....occcdo....',
    '...ohcccddo...',
    '..ohccccccdo..',
    '..ocssssssdo..',
    '..ocsessesdo..',
    '..ocssssssdo..',
    '..oohccccdoo..',
    '.ohccccccccdo.',
    '.occccoocccdo.',
    '.occcoooocddo.',
    '.occccoocccdo.',
    '.occcccccccdo.',
    '..oooooooooo..',
  ]),
] as const;

function Figure({ seat }: { seat: Seat }) {
  const colors: Record<string, string> = {
    o: SEA.outline,
    e: SEA.outline,
    c: SEAT_COLORS[seat],
    d: SEAT_DARK[seat],
    h: SEA.shine,
    s: SEA.skin,
  };
  return (
    <g transform="translate(3 0)">
      {FIGURES[seat].map(([letter, d]) => (
        <path key={letter} d={d} fill={colors[letter]} />
      ))}
    </g>
  );
}

const corner = (x: number, y: number) => {
  const cx = Math.min(x, 17 - x);
  const cy = Math.min(y, 17 - y);
  return cx + cy < 2;
};
const SLAB = pixelPath(18, 18, (x, y) => !corner(x, y));
const TOP = pixelPath(18, 18, (x, y) => x > 0 && x < 17 && y > 0 && y < 14 && !corner(x, y));
const LIGHT = pixelPath(
  18,
  18,
  (x, y) => (y === 1 && x > 1 && x < 15) || (x === 1 && y > 1 && y < 11),
);
const SIDE = pixelPath(18, 18, (x, y) => y >= 14 && y < 17 && x > 0 && x < 17 && !corner(x, y));
/** Cracks and moss, a few versions so the stones do not all look the same. */
const DETAILS = [1, 2, 3, 4, 5].map((seed) => ({
  crack: pixelPath(18, 18, (x, y) => {
    if (x < 3 || x > 14 || y < 3 || y > 12) return false;
    return speckle(Math.floor(x / 3), y, seed) < 0.1;
  }),
  moss: pixelPath(18, 18, (x, y) => {
    if (x < 2 || x > 15 || y < 2 || y > 15) return false;
    const nearEdge = Math.min(x, 17 - x) < 5 && y > 9;
    return nearEdge && speckle(Math.floor(x / 2), Math.floor(y / 2), seed + 9) < 0.22;
  }),
}));

function Stone({ cell }: { cell: number }) {
  const detail = DETAILS[Math.floor(speckle(cell, 3) * DETAILS.length)]!;
  return (
    <>
      <path d={SLAB} fill={SEA.outline} />
      <path d={TOP} fill={SEA.stone} />
      <path d={SIDE} fill={SEA.stoneShade} />
      <path d={LIGHT} fill={SEA.stoneLight} />
      <path d={detail.crack} fill={SEA.crack} />
      <path d={detail.moss} fill={SEA.moss} />
    </>
  );
}

const WAVES = new Map<string, string>();
function wavePath(width: number, height: number) {
  const key = `${width}x${height}`;
  const known = WAVES.get(key);
  if (known) return known;
  const path = pixelPath(width, height, (x, y) =>
    y % 3 === 0 ? speckle(Math.floor((x + y) / 6), y, 4) < 0.16 : false,
  );
  WAVES.set(key, path);
  return path;
}

const RIPPLE =
  'M5 6h8v1H5zM3 7h2v1H3zM13 7h2v1h-2zM3 11h2v1H3zM13 11h2v1h-2zM5 12h8v1H5zM7 9h4v1H7z';

function Field({
  view,
  lit = [],
  selected = null,
}: {
  view: IsolaState;
  /** Stones the figure can step on. */
  lit?: readonly number[];
  selected?: number | null;
}) {
  const { cols, rows, stones, figures, from, removed, step } = view;
  const width = cols * CELL + 2 * EDGE;
  const height = rows * CELL + 2 * EDGE;
  const x = (cell: number) => EDGE + (cell % cols) * CELL;
  const y = (cell: number) => EDGE + Math.floor(cell / cols) * CELL;
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      className="absolute inset-0 h-full w-full"
    >
      <rect width={width} height={height} fill={SEA.outline} />
      <rect x="1" y="1" width={width - 2} height={height - 2} fill={SEA.water} />
      <path transform="translate(1 1)" d={wavePath(width - 2, height - 2)} fill={SEA.wave} />
      {stones.map((there, cell) => (
        <g key={cell} transform={`translate(${x(cell) + 1} ${y(cell) + 1})`}>
          {there ? (
            <Stone cell={cell} />
          ) : (
            cell === removed && (
              <>
                <path d={RIPPLE} fill={SEA.foam} className={styles.ripple} />
                <g className={styles.sink}>
                  <Stone cell={cell} />
                </g>
              </>
            )
          )}
        </g>
      ))}
      {from !== null && stones[from] && step === 'remove' && (
        <rect x={x(from) + 7} y={y(from) + 7} width="6" height="4" fill={SEA.stoneShade} />
      )}
      {lit.map((cell) => (
        <g key={cell}>
          <Corners
            cx={x(cell) + 10}
            cy={y(cell) + 10}
            size={18}
            arm={18}
            width={2}
            fill={SEA.lantern}
          />
          <rect x={x(cell) + 7} y={y(cell) + 6} width="6" height="6" fill={SEA.outline} />
          <rect x={x(cell) + 8} y={y(cell) + 7} width="4" height="4" fill={SEA.lantern} />
        </g>
      ))}
      {selected !== null && (
        <Corners
          cx={x(selected) + 10}
          cy={y(selected) + 10}
          size={20}
          arm={20}
          width={2}
          fill={SEA.mark}
        />
      )}
      {SEATS.map((seat) => (
        <g
          key={seat}
          className={styles.figure}
          style={{ transform: `translate(${x(figures[seat])}px, ${y(figures[seat])}px)` }}
        >
          <Figure seat={seat} />
        </g>
      ))}
    </svg>
  );
}

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  onMove,
}: BoardProps<IsolaState, IsolaMove>) {
  const t = boardTexts[locale];
  const { cols, rows, stones, figures, step, removed } = view;
  const width = cols * CELL + 2 * EDGE;
  const height = rows * CELL + 2 * EDGE;
  const steps = isActive && step === 'move' ? stepsOf(view, seat) : [];
  const isLegal = (cell: number) =>
    step === 'move' ? steps.includes(cell) : canRemove(view, cell);

  const { selected, surfaceProps, placeProps } = usePress({
    enabled: isActive,
    confirm: false,
    locate: (px, py) => {
      const col = Math.floor((px * width - EDGE) / CELL);
      const row = Math.floor((py * height - EDGE) / CELL);
      const inside = col >= 0 && row >= 0 && col < cols && row < rows;
      return inside ? row * cols + col : null;
    },
    isLegal,
    onPlay: (cell) => {
      if (isLegal(cell)) playSound(step === 'move' ? 'place' : 'miss');
      onMove({ type: step, cell });
    },
  });
  const { cellProps } = useGridNav(rows, cols, [
    Math.floor(figures[seat] / cols),
    figures[seat] % cols,
  ]);

  const placeName = (cell: number) => t.place(Math.floor(cell / cols) + 1, (cell % cols) + 1);
  const describe = (cell: number) => {
    if (figures[0] === cell) return t.figure(names[0]);
    if (figures[1] === cell) return t.figure(names[1]);
    if (!stones[cell]) return t.water;
    return steps.includes(cell) ? `${t.stone}, ${t.reachable}` : t.stone;
  };

  return (
    <BoardLayout>
      <BoardFrame ratio={width / height} maxWidth={560}>
        <Field view={view} lit={steps} selected={selected} />
        <div
          role="group"
          aria-label={removed === null ? t.board : `${t.board}. ${t.removed(placeName(removed))}`}
          {...surfaceProps}
          className="absolute inset-0 touch-none"
        >
          {stones.map((_, cell) => {
            const row = Math.floor(cell / cols);
            const col = cell % cols;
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
                aria-label={`${placeName(cell)}, ${describe(cell)}`}
                className="absolute focus-visible:outline-3 focus-visible:outline-white focus-visible:outline-solid"
                style={{
                  left: `${((EDGE + col * CELL) / width) * 100}%`,
                  top: `${((EDGE + row * CELL) / height) * 100}%`,
                  width: `${(CELL / width) * 100}%`,
                  height: `${(CELL / height) * 100}%`,
                }}
              />
            );
          })}
        </div>
      </BoardFrame>
    </BoardLayout>
  );
}

const EXAMPLE: IsolaState = {
  cols: 5,
  rows: 5,
  stones: Array.from({ length: 25 }, (_, cell) => ![0, 2, 6, 9, 13, 20, 24].includes(cell)),
  figures: [16, 8],
  turn: 0,
  step: 'move',
  from: null,
  removed: null,
  winner: null,
};

export function Illustration() {
  return (
    <div className="relative aspect-square w-full">
      <Field view={EXAMPLE} lit={stepsOf(EXAMPLE, 0)} />
    </div>
  );
}
