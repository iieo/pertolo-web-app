import { SEAT_COLORS, SeatShape } from '../../kit/seats';
import type { Seat } from '../../types';
import styles from './board.module.css';
import { COLORS, STONES } from './colors';
import { isStore, ownerOf, PITS, RING, storeOf } from './engine';
import {
  ACROSS,
  beadArea,
  beadAt,
  type Box,
  boxOf,
  LENGTH,
  numberAt,
  plateAt,
  sizeOf,
  slotOf,
} from './geometry';

const PLACES = Array.from({ length: RING }, (_, i) => i);

/** Box with stepped corners. */
function hollow({ x, y, width: w, height: h }: Box, grow = 0): string {
  const left = x - grow;
  const top = y - grow;
  const right = x + w + grow;
  const bottom = y + h + grow;
  return `M${left + 6} ${top}H${right - 6}V${top + 1}H${right - 3}V${top + 3}H${right - 1}V${top + 6}H${right}V${bottom - 6}H${right - 1}V${bottom - 3}H${right - 3}V${bottom - 1}H${right - 6}V${bottom}H${left + 6}V${bottom - 1}H${left + 3}V${bottom - 3}H${left + 1}V${bottom - 6}H${left}V${top + 6}H${left + 1}V${top + 3}H${left + 3}V${top + 1}H${left + 6}Z`;
}

function Bead({ x, y, kind, fresh }: { x: number; y: number; kind: number; fresh: boolean }) {
  const [color, shadow] = STONES[kind % STONES.length]!;
  return (
    <g className={fresh ? styles.drop : undefined}>
      <g transform={`translate(${x} ${y})`}>
        <path
          d="M4 0H8V1H10V2H11V4H12V8H11V10H10V11H8V12H4V11H2V10H1V8H0V4H1V2H2V1H4Z"
          fill={COLORS.outline}
        />
        <path d="M4 1H8V2H10V4H11V8H10V10H8V11H4V10H2V8H1V4H2V2H4Z" fill={color} />
        <path d="M2 8H4V9H7V8H9V6H10V4H11V8H10V10H8V11H4V10H2Z" fill={shadow} />
        <path d="M4 2H6V3H4V5H3V3H4Z" fill={COLORS.light} />
      </g>
    </g>
  );
}

const CHEVRON = 'M-2 -4H-1V-3H0V-2H1V-1H2V1H1V2H0V3H-1V4H-2Z';

/** All of the board except the buttons. */
export function Table({
  wide,
  board,
  near,
  playable = [],
  hint = null,
  current = null,
  hand = 0,
  marked = [],
}: {
  wide: boolean;
  board: readonly number[];
  near: Seat;
  /** Pits that can be chosen. */
  playable?: readonly number[];
  /** Where the last stone of the pit in focus would fall. */
  hint?: number | null;
  /** Where a stone falls right now, with `hand` more to come. */
  current?: number | null;
  hand?: number;
  marked?: readonly number[];
}) {
  const { width, height } = sizeOf(wide);
  const arrows = [60, 115, 170, 225, 280];
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      className="absolute inset-0 h-full w-full"
    >
      <path d={hollow({ x: 0, y: 0, width, height })} fill={COLORS.outline} />
      <path d={hollow({ x: 1, y: 1, width: width - 2, height: height - 2 })} fill={COLORS.wood} />
      <rect x="7" y="1" width={width - 14} height="1" fill={COLORS.woodLight} />
      <rect x="7" y={height - 3} width={width - 14} height="2" fill={COLORS.woodDark} />
      {Array.from({ length: 34 }, (_, i) => {
        const along = 12 + ((i * 53) % (LENGTH - 50));
        const across = 5 + ((i * 29) % (ACROSS - 10));
        return (
          <rect
            key={i}
            x={wide ? along : across}
            y={wide ? across : along}
            width={wide ? 10 + (i % 4) * 5 : 1}
            height={wide ? 1 : 10 + (i % 4) * 5}
            fill={i % 4 === 0 ? COLORS.woodLight : COLORS.woodGrain}
          />
        );
      })}
      {arrows.flatMap((along) =>
        [true, false].map((nearEdge) => {
          const edge = nearEdge !== wide ? 5 : ACROSS - 5;
          const angle = (wide ? 0 : 90) + (nearEdge ? 0 : 180);
          return (
            <path
              key={`${along}-${nearEdge}`}
              d={CHEVRON}
              fill={COLORS.paper}
              transform={`translate(${wide ? along : edge} ${wide ? edge : along}) rotate(${angle})`}
            />
          );
        }),
      )}
      {PLACES.map((place) => {
        const slot = slotOf(place, near);
        const area = boxOf(wide, slot);
        const count = board[place]!;
        const owner = ownerOf(place);
        const open = playable.includes(place);
        const lit = current === place || marked.includes(place);
        return (
          <g key={place}>
            <path
              d={hollow(area, lit || open ? 2 : 1)}
              fill={open ? SEAT_COLORS[owner] : lit ? COLORS.light : COLORS.outline}
            />
            <path d={hollow(area)} fill={lit ? COLORS.light : COLORS.hollowDark} />
            <path
              d={hollow(
                lit
                  ? { x: area.x + 2, y: area.y + 2, width: area.width - 4, height: area.height - 4 }
                  : { ...area, y: area.y + 3, height: area.height - 3 },
              )}
              fill={COLORS.hollow}
            />
            {hint === place && (
              <path
                d={hollow({
                  x: area.x + 3,
                  y: area.y + 3,
                  width: area.width - 6,
                  height: area.height - 6,
                })}
                fill="none"
                stroke={COLORS.light}
                strokeWidth="2"
                strokeDasharray="4 4"
              />
            )}
            {Array.from({ length: count }, (_, i) => (
              <Bead
                key={i}
                {...beadAt(beadArea(wide, slot), i)}
                kind={i * 3 + place + (i >> 2)}
                fresh={current === place && i === count - 1}
              />
            ))}
            {!isStore(place) && (
              <text
                x={numberAt(wide, slot).x}
                y={numberAt(wide, slot).y + 5}
                textAnchor="middle"
                fontSize="14"
                fontWeight="800"
                fill={COLORS.outline}
                shapeRendering="auto"
              >
                {count}
              </text>
            )}
          </g>
        );
      })}
      {([0, 1] as const).map((seat) => {
        const area = boxOf(wide, slotOf(storeOf(seat), near));
        const { x, y } = plateAt(wide, area);
        return (
          <g key={seat} transform={`translate(${x} ${y})`}>
            <path d={hollow({ x: -17, y: -12, width: 34, height: 24 })} fill={COLORS.outline} />
            <path d={hollow({ x: -16, y: -11, width: 32, height: 22 })} fill={COLORS.paper} />
            <text
              y="6"
              textAnchor="middle"
              fontSize="17"
              fontWeight="800"
              fill={COLORS.outline}
              shapeRendering="auto"
            >
              {board[storeOf(seat)]}
            </text>
            <g transform={wide ? 'translate(0 -18)' : 'translate(-24 0)'}>
              <SeatShape seat={seat} r={6.5} fill={COLORS.outline} />
              <SeatShape seat={seat} r={5} fill={SEAT_COLORS[seat]} />
            </g>
          </g>
        );
      })}
      {current !== null && hand > 0 && (
        <Hand wide={wide} slot={slotOf(current, near)} count={hand} />
      )}
    </svg>
  );
}

/** How many stones are still in the hand, next to where the last one fell. */
function Hand({ wide, slot, count }: { wide: boolean; slot: number; count: number }) {
  const area = boxOf(wide, slot);
  const store = slot === PITS || slot === RING - 1;
  const x = area.x + (store && !wide ? area.width - 20 : area.width / 2);
  const y = area.y + (store && wide ? area.height - 16 : area.height / 2);
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={hollow({ x: -13, y: -11, width: 26, height: 22 })} fill={COLORS.outline} />
      <path d={hollow({ x: -12, y: -10, width: 24, height: 20 })} fill={COLORS.lantern} />
      <text
        y="5"
        textAnchor="middle"
        fontSize="15"
        fontWeight="800"
        fill={COLORS.outline}
        shapeRendering="auto"
      >
        {count}
      </text>
    </g>
  );
}

export function Illustration() {
  const { width, height } = sizeOf(true);
  const board = [4, 0, 5, 5, 5, 5, 0, 4, 4, 4, 4, 4, 4, 0];
  return (
    <div className="relative w-full" style={{ aspectRatio: width / height }}>
      <Table wide board={board} near={0} current={5} hand={0} playable={[]} marked={[1]} />
    </div>
  );
}
