import type { ArenaThing } from '@/components/pixel';

import { BALL_HEX, COLORS } from './colors';
import { BALL_R, CUSHIONS, EIGHT, groupOf, HALF_D, HALF_W, HEAD_Y, POCKETS } from './table';

/** One ball from above, centred on 0, 0. */
export function BallMark({ ball, r = BALL_R }: { ball: number; r?: number }) {
  const edge = { stroke: COLORS.night, strokeWidth: r * 0.2 };
  if (ball === 0) return <circle r={r} fill={COLORS.cream} {...edge} />;
  if (ball === EIGHT) {
    return (
      <g>
        <circle r={r} fill="#2b293b" {...edge} />
        <circle r={r * 0.45} fill={COLORS.cream} />
        <circle r={r * 0.2} fill="#2b293b" />
      </g>
    );
  }
  const color = BALL_HEX[(ball - 1) % 8];
  if (groupOf(ball) === 'solid') return <circle r={r} fill={color} {...edge} />;
  return (
    <g>
      <circle r={r} fill={COLORS.cream} />
      <path d={`M${-r * 0.5} ${-r * 0.86}H${r * 0.5}V${r * 0.86}H${-r * 0.5}Z`} fill={color} />
      <circle r={r} fill="none" {...edge} />
    </g>
  );
}

export function FlatTable() {
  const w = HALF_W + 0.95;
  const d = HALF_D + 0.95;
  return (
    <g>
      <rect
        x={-w}
        y={-d}
        width={w * 2}
        height={d * 2}
        fill={COLORS.wood}
        stroke={COLORS.night}
        strokeWidth="0.16"
      />
      <rect
        x={-HALF_W - 0.36}
        y={-HALF_D - 0.36}
        width={HALF_W * 2 + 0.72}
        height={HALF_D * 2 + 0.72}
        fill={COLORS.cushion}
      />
      <rect x={-HALF_W} y={-HALF_D} width={HALF_W * 2} height={HALF_D * 2} fill={COLORS.cloth} />
      <path d={`M${-HALF_W} ${HEAD_Y}H${HALF_W}`} stroke="#88b545" strokeWidth="0.06" />
      {CUSHIONS.filter((c) => c.bounce === undefined).map((c, i) => (
        <path key={i} d={`M${c.ax} ${c.ay}L${c.bx} ${c.by}`} stroke="#558f3c" strokeWidth="0.12" />
      ))}
      {POCKETS.map(({ x, y, r }) => (
        <circle
          key={`${x} ${y}`}
          cx={x}
          cy={y}
          r={r}
          fill={COLORS.hole}
          stroke={COLORS.brass}
          strokeWidth="0.12"
        />
      ))}
    </g>
  );
}

export function drawPoolThing({ kind }: ArenaThing) {
  if (kind.startsWith('pool-')) return <BallMark ball={Number(kind.slice(5))} />;
  switch (kind) {
    case 'dot':
      return <circle r="0.09" fill={COLORS.cream} />;
    case 'ghost':
      return (
        <circle
          r={BALL_R}
          fill="none"
          stroke={COLORS.cream}
          strokeWidth="0.09"
          strokeDasharray="0.16 0.1"
        />
      );
    case 'cross':
      return (
        <path
          d="M-0.32 -0.32L0.32 0.32M0.32 -0.32L-0.32 0.32"
          stroke={COLORS.bad}
          strokeWidth="0.16"
        />
      );
    case 'called':
      return <circle r="0.86" fill="none" stroke={COLORS.brass} strokeWidth="0.18" />;
    case 'cue':
      return (
        <g>
          <path d="M0 0.4V4.4" stroke={COLORS.woodLight} strokeWidth="0.18" />
          <path d="M0 4.4V6.8" stroke="#74203c" strokeWidth="0.26" />
        </g>
      );
    default:
      return null;
  }
}

/** Table with a few balls, turned to its side. */
export function Illustration() {
  const balls: [number, number, number][] = [
    [0, 0, 5],
    [3, 0.5, 0.4],
    [11, -2.6, -2.4],
    [EIGHT, 1.8, -4.6],
    [1, 3, 2.4],
    [14, -1.4, -6.6],
    [10, -3.4, 4],
    [6, 2.6, -7.4],
  ];
  return (
    <svg aria-hidden viewBox="-10.4 -6.4 20.8 12.8" className="w-full">
      <g transform="rotate(90)">
        <FlatTable />
        <path
          d="M0.05 4.4L0.4 1.1"
          stroke={COLORS.cream}
          strokeWidth="0.14"
          strokeDasharray="0.3 0.25"
        />
        <g transform="translate(0 5) rotate(-6)">
          <path d="M0 0.5V3.6" stroke={COLORS.woodLight} strokeWidth="0.26" />
        </g>
        {balls.map(([ball, x, y]) => (
          <g key={ball} transform={`translate(${x} ${y})`}>
            <BallMark ball={ball} r={0.48} />
          </g>
        ))}
      </g>
    </svg>
  );
}
