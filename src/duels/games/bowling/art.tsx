import type { ArenaThing } from '@/components/pixel';

import { SEAT_COLORS } from '../../kit/seats';
import type { Seat } from '../../types';
import { COLORS } from './colors';
import {
  ALL_PINS,
  ARROWS,
  BACK_Y,
  BALL_R,
  FOUL_Y,
  FRONT_Y,
  GUTTER_W,
  LANE_W,
  PIN_R,
  PINS,
} from './lane';

export function BallMark({ seat }: { seat: Seat }) {
  return (
    <g>
      <circle r={BALL_R} fill={SEAT_COLORS[seat]} stroke={COLORS.night} strokeWidth="0.1" />
      <path
        d="M-0.13 -0.06h0.1v0.1h-0.1zM0.04 -0.06h0.1v0.1h-0.1zM-0.04 0.1h0.1v0.1h-0.1z"
        fill={COLORS.night}
      />
    </g>
  );
}

function PinMark() {
  return (
    <g>
      <circle r={PIN_R} fill={COLORS.cream} stroke={COLORS.night} strokeWidth="0.08" />
      <circle r={PIN_R * 0.45} fill="none" stroke={COLORS.red} strokeWidth="0.08" />
    </g>
  );
}

export function FlatLane() {
  const w = LANE_W + GUTTER_W;
  const long = FRONT_Y - BACK_Y;
  return (
    <g>
      <rect
        x={-w}
        y={BACK_Y}
        width={w * 2}
        height={long}
        fill={COLORS.gutter}
        stroke={COLORS.night}
        strokeWidth="0.12"
      />
      <rect x={-LANE_W} y={BACK_Y} width={LANE_W * 2} height={long} fill={COLORS.lane} />
      {[-1.4, -0.7, 0, 0.7, 1.4].map((x) => (
        <path key={x} d={`M${x} ${BACK_Y}v${long}`} stroke={COLORS.laneDark} strokeWidth="0.05" />
      ))}
      <path d={`M${-LANE_W} ${FOUL_Y}H${LANE_W}`} stroke={COLORS.arrow} strokeWidth="0.12" />
      {ARROWS.map(({ x, y }) => (
        <path key={x} d={`M${x - 0.11} ${y + 0.42}h0.22l-0.11 -0.42z`} fill={COLORS.arrow} />
      ))}
    </g>
  );
}

export function drawBowlingThing({ kind }: ArenaThing) {
  switch (kind) {
    case 'bowl-0':
      return <BallMark seat={0} />;
    case 'bowl-1':
      return <BallMark seat={1} />;
    case 'pin':
      return <PinMark />;
    case 'dot':
      return <circle r="0.1" fill={COLORS.cream} stroke={COLORS.night} strokeWidth="0.05" />;
    default:
      return null;
  }
}

/** The far part of the lane with all pins and a ball that curves into the gap beside pin 1. */
export function Illustration() {
  return (
    <svg aria-hidden viewBox="-3 -8.3 6 10.6" className="mx-auto max-h-72 w-full">
      <FlatLane />
      <path
        d="M1.7 1.2C1.8 -1 1.2 -2.4 0.5 -3.2"
        fill="none"
        stroke={COLORS.cream}
        strokeWidth="0.14"
        strokeDasharray="0.3 0.22"
      />
      {ALL_PINS.map((pin) => (
        <g key={pin} transform={`translate(${PINS[pin]!.x} ${PINS[pin]!.y})`}>
          <PinMark />
        </g>
      ))}
      <g transform="translate(1.7 1.5)">
        <BallMark seat={0} />
      </g>
    </svg>
  );
}
