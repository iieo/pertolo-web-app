import { SeatShape } from '../../kit/seats';
import {
  BRICK,
  BRICK_LIGHT,
  CREAM,
  MOSS,
  MOSS_LIGHT,
  OUTLINE,
  PAPER,
  PAPER_LIGHT,
  PAPER_SHADE,
  WOOD,
  WOOD_LIGHT,
} from '../../kit/paper/colors';

/** A question sign with four answers. One is right, the other person took a wrong one. */
export function Illustration() {
  const rows = [
    { y: 38, fill: PAPER, light: PAPER_LIGHT, width: 40 },
    { y: 56, fill: MOSS, light: MOSS_LIGHT, width: 52, seat: 0 as const },
    { y: 74, fill: BRICK, light: BRICK_LIGHT, width: 34, seat: 1 as const },
    { y: 92, fill: PAPER, light: PAPER_LIGHT, width: 46 },
  ];
  return (
    <svg aria-hidden viewBox="0 0 120 112" shapeRendering="crispEdges" className="w-full">
      <rect x="4" y="4" width="112" height="28" fill={OUTLINE} />
      <rect x="6" y="6" width="108" height="24" fill={WOOD} />
      <rect x="6" y="6" width="108" height="3" fill={WOOD_LIGHT} />
      <rect x="22" y="14" width="76" height="4" fill={CREAM} />
      <rect x="36" y="21" width="48" height="4" fill={CREAM} />
      {rows.map(({ y, fill, light, width, seat }) => (
        <g key={y}>
          <rect x="10" y={y} width="100" height="15" fill={OUTLINE} />
          <rect x="12" y={y + 2} width="96" height="11" fill={fill} />
          <rect x="12" y={y + 2} width="96" height="2" fill={light} />
          <rect
            x="24"
            y={y + 6}
            width={width}
            height="3"
            fill={seat === undefined ? PAPER_SHADE : CREAM}
          />
          {seat !== undefined && (
            <>
              <rect x="93" y={y + 2} width="15" height="11" fill={OUTLINE} />
              <g transform={`translate(100.5 ${y + 7.5})`} shapeRendering="auto">
                <SeatShape seat={seat} r={4} />
              </g>
            </>
          )}
        </g>
      ))}
    </svg>
  );
}
