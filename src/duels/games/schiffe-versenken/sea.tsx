import { useId } from 'react';

import { pixelPath } from '../../kit/pixel-path';
import { type SeaView, type Ship, shipCells, SIZE } from './engine';

export const CELL = 100;
export const SEA = SIZE * CELL;

const WATER = '#17527C';
const WATER_LIGHT = '#256A97';
const LINES = '#4C94BF';
const INK = '#1E1420';
const WOOD = '#A8693F';
const WOOD_LIGHT = '#CC9160';
const WOOD_DARK = '#6B4029';
const SAIL = '#FFF3D6';
const SAIL_DARK = '#D9BE8C';
const FIRE = '#C4243A';
const LIGHT = '#FFFBEF';
const HONEY = '#FFD166';

/** Wooden ship from above: stern left, bow right, a sail on every cell. */
export function ShipShape({
  ship,
  sunk = false,
  bad = false,
  stripes,
}: {
  ship: Ship;
  sunk?: boolean;
  bad?: boolean;
  /** Id of the pattern for misplaced ships. */
  stripes?: string;
}) {
  const length = ship.length * CELL;
  const bow = length - 8;
  const hull = `M 16 18 H ${bow - 32} V 26 H ${bow - 20} V 34 H ${bow - 10} V 42 H ${bow} V 58 H ${bow - 10} V 66 H ${bow - 20} V 74 H ${bow - 32} V 82 H 16 V 74 H 8 V 26 H 16 Z`;
  return (
    <g
      transform={`translate(${ship.col * CELL} ${ship.row * CELL})${ship.vertical ? ` translate(${CELL} 0) rotate(90)` : ''}`}
    >
      <path d={hull} fill={sunk ? '#3B2F3A' : WOOD} stroke={INK} strokeWidth="6" />
      {!sunk && (
        <>
          <path d={`M 18 26 H ${bow - 32} V 34 H 18 Z`} fill={WOOD_LIGHT} />
          <path d={`M 18 66 H ${bow - 32} V 74 H 18 Z`} fill={WOOD_DARK} />
          <path d={`M 18 48 H ${bow - 14} V 52 H 18 Z`} fill={WOOD_DARK} />
        </>
      )}
      {bad && stripes && <path d={hull} fill={`url(#${stripes})`} stroke={FIRE} strokeWidth="9" />}
      {!sunk &&
        Array.from({ length: ship.length }, (_, i) => {
          const half = i === Math.floor(ship.length / 2) ? 26 : 18;
          const x = i * CELL + 40;
          return (
            <g key={i}>
              <rect x={x} y={50 - half} width="18" height={2 * half} fill={SAIL} />
              <rect x={x + 12} y={50 - half} width="6" height={2 * half} fill={SAIL_DARK} />
              <rect x={x - 6} y="44" width="10" height="12" fill={INK} />
            </g>
          );
        })}
    </g>
  );
}

export function Stripes({ id }: { id: string }) {
  return (
    <pattern
      id={id}
      width="24"
      height="24"
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(45)"
    >
      <rect width="11" height="24" fill={FIRE} />
    </pattern>
  );
}

const HIT_ROWS = [
  '...rr...r..',
  '.r.rrr.rrr.',
  '.rwrrrrrwr.',
  '..rwrrrwrr.',
  'rrrrwrwrrrr',
  '.rrrrwrrrrr',
  'rrrrwrwrrr.',
  '.rrwrrrwrrr',
  '.rwrrrrrwr.',
  '.rr.rrr.rr.',
  '..r..rr....',
];
const HIT_FIRE = pixelPath(
  HIT_ROWS.map((row) => row.replaceAll('w', 'r')),
  'r',
  8,
  -44,
  -44,
);
const HIT_CROSS = pixelPath(HIT_ROWS, 'w', 8, -44, -44);

const MISS = pixelPath(
  ['..www..', '.w...w.', 'w.....w', 'w..w..w', 'w.....w', '.w...w.', '..www..'],
  'w',
  9,
  -31.5,
  -31.5,
);

function Hit({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} shapeRendering="crispEdges">
      <path d={HIT_FIRE} fill={FIRE} />
      <path d={HIT_CROSS} fill={LIGHT} />
    </g>
  );
}

function Miss({ x, y }: { x: number; y: number }) {
  return (
    <path transform={`translate(${x} ${y})`} shapeRendering="crispEdges" d={MISS} fill={LIGHT} />
  );
}

/** Quiet dashes of light, the same on every sea. */
const WAVES = Array.from({ length: 34 }, (_, i) => {
  const x = ((i * 373) % 97) * 10;
  const y = ((i * 611) % 99) * 10 + 5;
  return `M${x} ${y}h${i % 3 === 0 ? 50 : 30}v8h${i % 3 === 0 ? -50 : -30}z`;
}).join('');

/** One sea as a drawing. Purely visual, the controls sit on top of it. */
export function Sea({
  sea,
  target = null,
  hideShips = false,
  children,
}: {
  sea: SeaView;
  target?: number | null;
  hideShips?: boolean;
  children?: React.ReactNode;
}) {
  const id = useId();
  const center = (cell: number) =>
    [(cell % SIZE) * CELL + CELL / 2, Math.floor(cell / SIZE) * CELL + CELL / 2] as const;
  const sunkCells = new Set(sea.ships.filter((ship) => ship.sunk).flatMap(shipCells));

  return (
    <svg aria-hidden viewBox={`0 0 ${SEA} ${SEA}`} className="absolute inset-0 h-full w-full">
      <defs>
        <Stripes id={`${id}-stripes`} />
      </defs>
      <rect width={SEA} height={SEA} fill={WATER} />
      <path d={WAVES} fill={WATER_LIGHT} />
      <path
        d={Array.from(
          { length: SIZE - 1 },
          (_, i) => `M ${(i + 1) * CELL} 0 V ${SEA} M 0 ${(i + 1) * CELL} H ${SEA}`,
        ).join(' ')}
        stroke={LINES}
        strokeWidth="4"
      />
      {!hideShips &&
        sea.ships.map((ship) => (
          <ShipShape key={`${ship.row}-${ship.col}`} ship={ship} sunk={ship.sunk} />
        ))}
      {children}
      {sea.empty.map((cell) => {
        const [x, y] = center(cell);
        return <rect key={cell} x={x - 8} y={y - 8} width="16" height="16" fill={LIGHT} />;
      })}
      {sea.shots.map(({ cell, hit }) => {
        const [x, y] = center(cell);
        return (
          <g key={cell}>
            {sea.fresh.includes(cell) && (
              <rect
                x={x - 46}
                y={y - 46}
                width="92"
                height="92"
                fill={hit && !sunkCells.has(cell) ? '#5A0F18' : 'none'}
                stroke={HONEY}
                strokeWidth="8"
              />
            )}
            <g
              className={
                sea.fresh.includes(cell)
                  ? 'origin-center [transform-box:fill-box] motion-safe:animate-[duel-pop_300ms_ease-out]'
                  : undefined
              }
            >
              {hit ? <Hit x={x} y={y} /> : <Miss x={x} y={y} />}
            </g>
          </g>
        );
      })}
      {target !== null && (
        <g
          transform={`translate(${center(target)[0]} ${center(target)[1]})`}
          fill="none"
          stroke={HONEY}
          strokeWidth="10"
        >
          <path d="M-40 -16 V-40 H-16 M16 -40 H40 V-16 M40 16 V40 H16 M-16 40 H-40 V16" />
          <path d="M0 -26 V-8 M0 26 V8 M-26 0 H-8 M26 0 H8" />
        </g>
      )}
    </svg>
  );
}

const EXAMPLE: SeaView = {
  shots: [
    { cell: 12, hit: true },
    { cell: 13, hit: true },
    { cell: 14, hit: true },
    { cell: 67, hit: true },
    { cell: 45, hit: false },
    { cell: 81, hit: false },
    { cell: 28, hit: false },
    { cell: 52, hit: false },
  ],
  ships: [{ row: 1, col: 2, length: 3, vertical: false, sunk: true }],
  empty: [1, 2, 3, 4, 5, 11, 15, 21, 22, 23, 24, 25],
  fresh: [],
  shipsLeft: 4,
};

export function Illustration() {
  return (
    <div className="relative aspect-square w-full">
      <Sea sea={EXAMPLE} target={77} />
    </div>
  );
}
