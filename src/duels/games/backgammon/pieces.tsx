import { SEAT_COLORS, SEAT_DARK, SeatShape } from '../../kit/seats';
import type { Seat } from '../../types';
import { COLORS } from './colors';

/** Half widths of the rows of a pixel disc. */
function disc(halves: readonly number[]): string {
  const top = -halves.length / 2;
  return halves.map((half, row) => `M${-half} ${top + row}h${half * 2}v1h${-half * 2}z`).join('');
}

const RIM = disc([3, 5, 6, 7, 8, 8, 9, 9, 9, 9, 9, 9, 8, 8, 7, 6, 5, 3]);
const FACE = disc([3, 5, 6, 7, 7, 8, 8, 8, 8, 8, 8, 7, 7, 6, 5, 3]);
const SHADOW = 'M-7 3H-6V4H-5V5H-4V6H-2V7H2V6H4V5H5V4H6V3H7V5H6V6H5V7H3V8H-3V7H-5V6H-6V5H-7Z';

export function Checker({
  seat,
  count = 0,
  fresh = false,
  ring,
}: {
  seat: Seat;
  /** Written on the top checker of a large pile. */
  count?: number;
  /** Moved in the last turn. */
  fresh?: boolean;
  ring?: 'movable' | 'picked';
}) {
  return (
    <>
      <path d={RIM} fill={ring ? COLORS.light : COLORS.outline} />
      {ring === 'movable' && <path d={RIM} fill={COLORS.light} />}
      <path d={FACE} fill={ring === 'picked' ? COLORS.light : SEAT_COLORS[seat]} />
      <path d={SHADOW} fill={SEAT_DARK[seat]} opacity="0.55" />
      {count > 0 ? (
        <text
          y="4"
          textAnchor="middle"
          fontSize="11"
          fontWeight="800"
          fill={COLORS.outline}
          shapeRendering="auto"
        >
          {count}
        </text>
      ) : (
        <SeatShape seat={seat} r={3.5} fill={fresh ? '#FFFFFF' : SEAT_DARK[seat]} />
      )}
    </>
  );
}

/** Stepped triangle, 20 wide and `length` long, with its base on y = 0, pointing up. */
export function Spike({ length, dark }: { length: number; dark: boolean }) {
  const steps = 9;
  const rise = length / steps;
  const at = (i: number) => Math.round(i * rise);
  return (
    <>
      {Array.from({ length: steps }, (_, i) => (
        <g key={i}>
          <rect
            x={i + 1}
            y={-at(i + 1)}
            width={18 - i * 2}
            height={at(i + 1) - at(i)}
            fill={dark ? COLORS.pointB : COLORS.pointA}
          />
          <rect
            x={i + 1}
            y={-at(i + 1)}
            width="1"
            height={at(i + 1) - at(i)}
            fill={dark ? COLORS.pointBLight : COLORS.pointALight}
          />
        </g>
      ))}
    </>
  );
}

/** Arrow head of 5 x 9 pixels, pointing right. */
export const CHEVRON = 'M-2 -4H-1V-3H0V-2H1V-1H2V1H1V2H0V3H-1V4H-2Z';
