import type { ArenaThing } from '@/components/pixel';

import { SeatShape } from '../../kit/seats';
import type { Seat } from '../../types';
import { COLORS } from './colors';
import { BACK_Y, HALF_D, HALF_W, HOG_Y, HOUSE, RINGS, START, STONE_R } from './sheet';

const RING_COLORS = [COLORS.ringBlue, COLORS.white, COLORS.ringRed, COLORS.white];

export function StoneMark({ seat, r = STONE_R }: { seat: Seat; r?: number }) {
  return (
    <g>
      <circle r={r} fill={COLORS.stone} stroke={COLORS.night} strokeWidth={r * 0.18} />
      <circle r={r * 0.78} fill={COLORS.stoneLight} />
      <SeatShape seat={seat} r={r * 0.6} stroke={COLORS.night} strokeWidth={r * 0.12} />
    </g>
  );
}

export function FlatSheet() {
  return (
    <g>
      <rect
        x={-HALF_W - 0.3}
        y={-HALF_D - 0.3}
        width={HALF_W * 2 + 0.6}
        height={HALF_D * 2 + 0.6}
        fill={COLORS.wood}
        stroke={COLORS.night}
        strokeWidth="0.12"
      />
      <rect x={-HALF_W} y={-HALF_D} width={HALF_W * 2} height={HALF_D * 2} fill={COLORS.ice} />
      {RINGS.map((r, i) => (
        <circle key={r} cx={HOUSE.x} cy={HOUSE.y} r={r} fill={RING_COLORS[i]} />
      ))}
      <path
        d={`M0 ${-HALF_D}V${HALF_D}M${-HALF_W} ${HOUSE.y}H${HALF_W}M${-HALF_W} ${BACK_Y}H${HALF_W}`}
        stroke={COLORS.line}
        strokeWidth="0.06"
      />
      <path d={`M${-HALF_W} ${HOG_Y}H${HALF_W}`} stroke={COLORS.hog} strokeWidth="0.16" />
      <path
        d={`M-0.24 ${START.y + 0.5}v0.4M0.24 ${START.y + 0.5}v0.4`}
        stroke={COLORS.night}
        strokeWidth="0.2"
      />
    </g>
  );
}

export function drawCurlingThing({ kind }: ArenaThing) {
  if (kind === 'stone-0') return <StoneMark seat={0} />;
  if (kind === 'stone-1') return <StoneMark seat={1} />;
  if (kind === 'dot') return <circle r="0.1" fill={COLORS.night} />;
  return null;
}

/** The house with four stones. The two nearest ones bring points. */
export function Illustration() {
  const stones: [Seat, number, number][] = [
    [0, 0.15, 0.25],
    [0, -1.15, 0.5],
    [1, 1.2, -1.35],
    [1, -0.4, 3.9],
  ];
  return (
    <svg aria-hidden viewBox="-3.9 -3.2 7.8 9.6" className="mx-auto max-h-72 w-full">
      <g transform={`translate(0 ${-HOUSE.y})`}>
        <FlatSheet />
      </g>
      <path
        d="M1.4 6.2C1.6 4 1.4 2 0.4 0.9"
        fill="none"
        stroke={COLORS.night}
        strokeWidth="0.12"
        strokeDasharray="0.3 0.22"
      />
      {stones.map(([seat, x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <StoneMark seat={seat} />
          {i < 2 && <circle r="0.56" fill="none" stroke={COLORS.night} strokeWidth="0.1" />}
        </g>
      ))}
    </svg>
  );
}
