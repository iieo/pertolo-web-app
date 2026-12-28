import type { ArenaThing } from '@/components/pixel';

import { COLORS } from './colors';
import { CUP_R, type Hole, LANE_D, LANE_W, MOUTH, type Rect } from './course';

const box = ({ x, y, w, d }: Rect) => ({ x: x - w / 2, y: y - d / 2, width: w, height: d });

function Arrows({ x, y, w, d, ax, ay }: Rect & { ax: number; ay: number }) {
  const turn = ax > 0 ? -90 : ay > 0 ? 0 : 180;
  const spots = [-0.33, 0, 0.33].flatMap((h) => [-0.25, 0.25].map((v) => [h, v] as const));
  return (
    <g>
      <rect {...box({ x, y, w, d })} fill={COLORS.slope} />
      {spots.map(([h, v]) => (
        <path
          key={`${h} ${v}`}
          d="M-0.35 -0.2L0 0.15L0.35 -0.2"
          transform={`translate(${x + h * w} ${y + v * d}) rotate(${turn})`}
          fill="none"
          stroke={COLORS.greenLight}
          strokeWidth="0.14"
        />
      ))}
    </g>
  );
}

/** A hole from straight above. */
export function FlatHole({ hole }: { hole: Hole }) {
  return (
    <g shapeRendering="crispEdges">
      <rect
        {...box({ x: 0, y: 0, w: LANE_W + 0.8, d: LANE_D + 0.8 })}
        fill={COLORS.wood}
        stroke={COLORS.night}
        strokeWidth="0.12"
      />
      <rect {...box({ x: 0, y: 0, w: LANE_W, d: LANE_D })} fill={COLORS.green} />
      {hole.slopes?.map((slope, i) => (
        <Arrows key={i} {...slope} />
      ))}
      {hole.water?.map((r, i) => (
        <g key={i}>
          <rect {...box(r)} fill={COLORS.water} stroke={COLORS.sand} strokeWidth="0.12" />
          <path
            d={`M${r.x - 0.6} ${r.y - 0.6}h0.7M${r.x - 0.1} ${r.y + 0.5}h0.7`}
            stroke={COLORS.waterLight}
            strokeWidth="0.12"
          />
        </g>
      ))}
      {hole.sand?.map((r, i) => (
        <rect key={i} {...box(r)} fill={COLORS.sand} />
      ))}
      {hole.bowl &&
        [1, 0.7, 0.45].map((share) => (
          <circle
            key={share}
            cx={hole.bowl!.x}
            cy={hole.bowl!.y}
            r={hole.bowl!.r * share}
            fill={COLORS.hedge}
            opacity="0.4"
          />
        ))}
      {hole.blocks?.map((r, i) => (
        <rect
          key={i}
          {...box(r)}
          fill={
            r.look === 'hedge' ? COLORS.hedge : r.look === 'stone' ? COLORS.stone : COLORS.woodLight
          }
          stroke={COLORS.night}
          strokeWidth="0.1"
        />
      ))}
      {hole.slants?.map(({ a, b }, i) => (
        <path
          key={i}
          d={`M${a.x} ${a.y}L${b.x} ${b.y}L${LANE_W / 2} ${-LANE_D / 2}Z`}
          fill={COLORS.woodLight}
          stroke={COLORS.night}
          strokeWidth="0.1"
        />
      ))}
      {hole.bumpers?.map(({ x, y, r }, i) => (
        <g key={i}>
          <circle
            cx={x}
            cy={y}
            r={r}
            fill={COLORS.bumper}
            stroke={COLORS.night}
            strokeWidth="0.1"
          />
          <circle cx={x} cy={y} r={r * 0.5} fill={COLORS.bumperLight} />
        </g>
      ))}
      {hole.pipes && (
        <g>
          <rect
            {...box({ x: 0, y: hole.pipes.y, w: LANE_W, d: hole.pipes.d })}
            fill={COLORS.stone}
            stroke={COLORS.night}
            strokeWidth="0.1"
          />
          {hole.pipes.mouths.map(({ x, exit }, i) => (
            <g key={x}>
              <path
                d={`M${x} ${hole.pipes!.y + 0.4}L${exit} ${hole.pipes!.y - 0.4}`}
                stroke={i ? COLORS.water : COLORS.sand}
                strokeWidth="0.24"
              />
              <rect {...box({ x, y: hole.pipes!.y + 0.35, w: MOUTH, d: 0.3 })} fill={COLORS.cup} />
            </g>
          ))}
        </g>
      )}
      <circle
        cx={hole.cup.x}
        cy={hole.cup.y}
        r={CUP_R}
        fill={COLORS.cup}
        stroke={COLORS.cream}
        strokeWidth="0.08"
      />
    </g>
  );
}

export function drawGolfThing(thing: ArenaThing) {
  switch (thing.kind) {
    case 'ball':
      return (
        <circle
          r="0.22"
          fill={thing.color === 'sky' ? COLORS.balls[1] : COLORS.balls[0]}
          stroke={COLORS.night}
          strokeWidth="0.07"
        />
      );
    case 'dot':
      return <circle r="0.1" fill={COLORS.cream} />;
    case 'golfFlag':
      return (
        <path
          d="M0 0V-1.5L0.9 -1.15L0 -0.8"
          fill={COLORS.flag}
          stroke={COLORS.cream}
          strokeWidth="0.08"
        />
      );
    case 'gate': {
      const [w, , d] = thing.size ?? [2, 0.6, 0.5];
      return (
        <rect
          {...box({ x: 0, y: 0, w, d })}
          fill={COLORS.bumper}
          stroke={COLORS.cream}
          strokeWidth="0.1"
        />
      );
    }
    default:
      return null;
  }
}
