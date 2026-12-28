import { cn } from '@/lib/utils';

import { SEAT_COLORS, SeatShape } from '../../kit/seats';
import { SEATS, type Seat } from '../../types';
import styles from './board.module.css';
import { COLORS } from './colors';
import type { Dice } from './engine';

export const SCENE_WIDTH = 160;
export const SCENE_HEIGHT = 84;

/** Corners of the pips on a die of 22 x 22 pixels. */
const PIPS: readonly (readonly (readonly [number, number])[])[] = [
  [],
  [[9, 9]],
  [
    [4, 4],
    [14, 14],
  ],
  [
    [4, 4],
    [9, 9],
    [14, 14],
  ],
  [
    [4, 4],
    [14, 4],
    [4, 14],
    [14, 14],
  ],
  [
    [4, 4],
    [14, 4],
    [9, 9],
    [4, 14],
    [14, 14],
  ],
  [
    [4, 3],
    [14, 3],
    [4, 9],
    [14, 9],
    [4, 15],
    [14, 15],
  ],
];

function PixelDie({ value, x, y }: { value: number; x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M2 20H22V24H2Z" fill={COLORS.clothDark} />
      <path d="M1 0H21V1H22V21H21V22H1V21H0V1H1Z" fill={COLORS.outline} />
      <path d="M1 1H21V21H1Z" fill={COLORS.dieFace} />
      <path d="M1 18H21V21H1Z" fill={COLORS.paperShade} />
      {PIPS[value]!.map(([px, py]) => (
        <rect key={`${px}-${py}`} x={px} y={py} width="4" height="4" fill={COLORS.ink} />
      ))}
    </g>
  );
}

const CUP_ROWS = 42;

/** Half the width of the cup, which stands upside down, in one row. */
const halfWidth = (row: number) => (row < 2 ? 13 + row : 15 + Math.floor(row / 7));

/** Vertical bands of the leather from left to right, as share of the width. */
const BANDS = [
  [0, 0.16, COLORS.leatherDark],
  [0.16, 0.34, COLORS.leather],
  [0.34, 0.5, COLORS.leatherLight],
  [0.5, 0.78, COLORS.leather],
  [0.78, 1, COLORS.leatherDark],
] as const;

function Cup() {
  const rows = Array.from({ length: CUP_ROWS }, (_, row) => {
    const half = halfWidth(row);
    const brass = row >= CUP_ROWS - 7 && row < CUP_ROWS - 1;
    const stitch = row === 6 || row === CUP_ROWS - 10;
    return (
      <g key={row}>
        <rect x={-half} y={row} width={half * 2} height="1" fill={COLORS.outline} />
        {row > 0 &&
          row < CUP_ROWS - 1 &&
          BANDS.map(([from, to, color], band) => {
            const inner = half * 2 - 2;
            const left = Math.round(inner * from);
            const right = Math.round(inner * to);
            const shine =
              band === 2 ? COLORS.paper : band % 4 === 0 ? COLORS.brassDark : COLORS.brass;
            return (
              <rect
                key={band}
                x={left - half + 1}
                y={row}
                width={right - left}
                height="1"
                fill={brass ? shine : color}
              />
            );
          })}
        {stitch &&
          Array.from({ length: Math.floor(half / 2) }, (_, i) => (
            <rect
              key={i}
              x={i * 4 - half + 3}
              y={row}
              width="2"
              height="1"
              fill={COLORS.paperShade}
            />
          ))}
      </g>
    );
  });
  return <g>{rows}</g>;
}

const HEART = 'M1 0H3V1H4V0H6V1H7V3H6V4H5V5H4V6H3V5H2V4H1V3H0V1H1Z';

function Lives({ seat, lives, max }: { seat: Seat; lives: number; max: number }) {
  const step = 9;
  return (
    <g>
      <g transform={`translate(${seat === 0 ? 11 : SCENE_WIDTH - 11} 11)`}>
        <SeatShape seat={seat} r={4.5} fill={COLORS.outline} />
        <SeatShape seat={seat} r={3.5} fill={SEAT_COLORS[seat]} />
      </g>
      {Array.from({ length: max }, (_, i) => {
        const x = seat === 0 ? 18 + i * step : SCENE_WIDTH - 18 - 7 - i * step;
        const full = i < lives;
        return (
          <g key={i} transform={`translate(${x} 8)`}>
            <path d={HEART} fill={full ? COLORS.heart : COLORS.heartEmpty} />
            {full && <rect x="1" y="1" width="2" height="1" fill={COLORS.heartLight} />}
          </g>
        );
      })}
    </g>
  );
}

function Plate({
  x,
  y,
  width,
  seat,
  children,
}: {
  x: number;
  y: number;
  width: number;
  /** Who said it. */
  seat: Seat;
  children: string;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d={`M1 0H${width - 1}V1H${width}V23H${width - 1}V24H1V23H0V1H1Z`}
        fill={COLORS.outline}
      />
      <rect x="1" y="1" width={width - 2} height="22" fill={COLORS.paper} />
      <rect x="1" y="20" width={width - 2} height="3" fill={COLORS.paperShade} />
      <path d="M-4 11H0V16H-2V14H-4Z" fill={COLORS.outline} />
      <text
        x={width / 2}
        y="17"
        textAnchor="middle"
        fontSize="16"
        fontWeight="800"
        fill={COLORS.ink}
      >
        {children}
      </text>
      <g transform={`translate(${width - 2} 1)`}>
        <SeatShape seat={seat} r={5} fill={COLORS.outline} />
        <SeatShape seat={seat} r={4} fill={SEAT_COLORS[seat]} />
      </g>
    </g>
  );
}

/** The table: cup, dice as far as this person may see them, last announcement and lives. */
export function Scene({
  lives,
  startLives,
  dice,
  claim,
  claimBy,
  mode,
  rolls,
}: {
  lives: readonly [number, number];
  startLives: number;
  dice: Dice | null;
  claim: string | null;
  claimBy: Seat;
  /** `peek`: the own roll was just made. `open`: the cup is off for both. */
  mode: 'closed' | 'peek' | 'open';
  rolls: number;
}) {
  const lifted = dice !== null && mode !== 'closed';
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`}
      shapeRendering="crispEdges"
      className="absolute inset-0 h-full w-full"
    >
      <rect width={SCENE_WIDTH} height={SCENE_HEIGHT} fill={COLORS.outline} />
      <rect x="1" y="1" width={SCENE_WIDTH - 2} height={SCENE_HEIGHT - 2} fill={COLORS.wood} />
      <rect x="1" y="1" width={SCENE_WIDTH - 2} height="1" fill={COLORS.woodLight} />
      <rect x="1" y={SCENE_HEIGHT - 3} width={SCENE_WIDTH - 2} height="2" fill={COLORS.woodDark} />
      <rect x="4" y="4" width={SCENE_WIDTH - 8} height={SCENE_HEIGHT - 9} fill={COLORS.outline} />
      <rect x="5" y="5" width={SCENE_WIDTH - 10} height={SCENE_HEIGHT - 11} fill={COLORS.cloth} />
      {Array.from({ length: 60 }, (_, i) => (
        <rect
          key={i}
          x={8 + ((i * 37) % (SCENE_WIDTH - 18))}
          y={17 + ((i * 23) % (SCENE_HEIGHT - 26))}
          width={1 + (i % 2)}
          height="1"
          fill={i % 3 === 0 ? COLORS.clothDark : COLORS.clothLight}
        />
      ))}
      {SEATS.map((seat) => (
        <Lives key={seat} seat={seat} lives={lives[seat]} max={startLives} />
      ))}
      <rect x="20" y="71" width="48" height="4" fill={COLORS.clothDark} />
      {lifted && (
        <g key={`dice-${rolls}`} className={mode === 'peek' ? styles.appear : undefined}>
          <PixelDie value={dice[0]} x={20} y={51} />
          <PixelDie value={dice[1]} x={46} y={51} />
        </g>
      )}
      <g
        key={`cup-${rolls}`}
        className={cn(rolls > 0 && !(lifted && mode === 'open') && styles.shake)}
      >
        <g
          className={lifted && mode === 'peek' ? styles.lift : undefined}
          transform={lifted ? `translate(${claim ? 94 : 104} 30)` : 'translate(44 30)'}
        >
          <Cup />
        </g>
      </g>
      {claim && (
        <Plate x={lifted ? 119 : 90} y={38} width={34} seat={claimBy}>
          {claim}
        </Plate>
      )}
    </svg>
  );
}

export function Illustration() {
  return (
    <div className="relative w-full" style={{ aspectRatio: SCENE_WIDTH / SCENE_HEIGHT }}>
      <Scene
        lives={[5, 4]}
        startLives={5}
        dice={[5, 3]}
        claim="62"
        claimBy={0}
        mode="open"
        rolls={0}
      />
    </div>
  );
}
