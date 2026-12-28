import type { ArenaThing } from '@/components/pixel';

import { SEAT_COLORS, SEAT_FG, SeatShape } from '../../kit/seats';
import type { Seat } from '../../types';
import { COLORS } from './colors';
import { CORNER, GOAL, HALF_D, HALF_W, PADDLE_R, PUCK_R } from './sim';

export function PaddleMark({ seat }: { seat: Seat }) {
  return (
    <g>
      <circle r={PADDLE_R} fill={SEAT_COLORS[seat]} stroke={COLORS.night} strokeWidth="0.1" />
      <circle r={PADDLE_R * 0.68} fill="none" stroke={COLORS.night} strokeWidth="0.06" />
      <SeatShape seat={seat} r={0.26} stroke={SEAT_FG} strokeWidth="0.08" />
    </g>
  );
}

export function PuckMark() {
  return (
    <g>
      <circle r={PUCK_R} fill={COLORS.puck} stroke={COLORS.night} strokeWidth="0.09" />
      <circle r={PUCK_R * 0.45} fill={COLORS.puckLight} />
    </g>
  );
}

export function FlatTable({ wide = false }: { wide?: boolean }) {
  return (
    <g transform={wide ? 'rotate(90)' : undefined}>
      <rect
        x={-HALF_W - 0.42}
        y={-HALF_D - 0.42}
        width={HALF_W * 2 + 0.84}
        height={HALF_D * 2 + 0.84}
        rx="0.3"
        fill={COLORS.wood}
        stroke={COLORS.night}
        strokeWidth="0.12"
      />
      {[-1, 1].map((side) => (
        <rect
          key={side}
          x={-GOAL}
          y={side < 0 ? -HALF_D - 0.42 : HALF_D - 0.1}
          width={GOAL * 2}
          height="0.52"
          fill={COLORS.goal}
        />
      ))}
      <rect
        x={-HALF_W}
        y={-HALF_D}
        width={HALF_W * 2}
        height={HALF_D * 2}
        rx={CORNER}
        fill={COLORS.table}
      />
      <g fill="none" strokeWidth="0.1">
        <path d={`M${-HALF_W} 0H${HALF_W}`} stroke={COLORS.middle} />
        <circle r="1.1" stroke={COLORS.middle} />
        <path
          d={`M-1.9 ${-HALF_D}a1.9 1.9 0 0 0 3.8 0M-1.9 ${HALF_D}a1.9 1.9 0 0 1 3.8 0`}
          stroke={COLORS.line}
        />
      </g>
    </g>
  );
}

export function drawHockeyThing({ kind }: ArenaThing) {
  switch (kind) {
    case 'paddle-0':
      return <PaddleMark seat={0} />;
    case 'paddle-1':
      return <PaddleMark seat={1} />;
    case 'puck':
      return <PuckMark />;
    default:
      return null;
  }
}

/** The table on its side, one paddle at each end. */
export function Illustration() {
  return (
    <svg aria-hidden viewBox="-6.2 -3.8 12.4 7.6" className="w-full">
      <FlatTable wide />
      <path
        d="M-2.6 0.5L1.2 -2.6L3.6 -0.6"
        fill="none"
        stroke={COLORS.night}
        strokeWidth="0.12"
        strokeDasharray="0.3 0.25"
      />
      <g transform="translate(-3.6 0.9)">
        <PaddleMark seat={0} />
      </g>
      <g transform="translate(4.4 0)">
        <PaddleMark seat={1} />
      </g>
      <g transform="translate(1.2 -2.6)">
        <PuckMark />
      </g>
    </svg>
  );
}
