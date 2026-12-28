import type { Seat } from '../../types';
import { SEAT_COLORS, SEAT_DARK } from '../../kit/seats';
import { C } from './colors';
import { GOAL, type Pose, type Scene } from './flight';

/** Whole numbers, 24 to one unit of the 3D picture. */
const U = 24;
export const FLAT = { w: 204, h: 146 };
const MIDDLE = FLAT.w / 2;
const LINE = 104;

const flat = ({ x, y, z }: Pose) => ({
  x: Math.round(MIDDLE + x * U),
  y: Math.round(LINE - y * U + (z - GOAL.z) * 7),
});

/** Where the goal is, in shares of the picture. */
export const FLAT_GOAL = {
  left: (MIDDLE - GOAL.half * U) / FLAT.w,
  right: (MIDDLE + GOAL.half * U) / FLAT.w,
  top: (LINE - GOAL.height * U) / FLAT.h,
  bottom: LINE / FLAT.h,
};

function Figure({ seat, pose, keeper }: { seat: Seat; pose: Pose; keeper?: boolean }) {
  const at = flat(pose);
  const deg = (-(pose.lean ?? 0) * 180) / Math.PI;
  return (
    <g transform={`translate(${at.x} ${at.y}) rotate(${deg})`}>
      <path d="M-9-56h18v18h5v26h-4v12h-20v-12h-4v-26h5z" fill={C.ink} />
      <path d="M-7-54h14v14h-14z" fill={keeper ? C.skin : C.hair} />
      <path d="M-7-54h14v5h-14z" fill={C.hair} />
      {keeper && <path d="M-4-46h2v3h-2zM2-46h2v3h-2z" fill={C.ink} />}
      <path d="M-10-36h20v20h-20z" fill={SEAT_COLORS[seat]} />
      <path d="M-10-28h20v4h-20z" fill={SEAT_DARK[seat]} />
      <path d="M-8-16h7v14h-7zM1-16h7v14h-7z" fill={C.trousers} />
      {keeper && (
        <>
          <path d="M-22-54h10v10h2v10h-6v-8h-6zM12-54h10v12h-6v8h-6v-10h2z" fill={C.ink} />
          <path d="M-20-52h6v8h-6zM14-52h6v8h-6z" fill={C.glove} />
        </>
      )}
    </g>
  );
}

/** The same picture without WebGL, also used next to the rules. */
export function FlatPitch({
  scene,
  shooter,
  className,
}: {
  scene: Scene;
  shooter: Seat;
  className?: string;
}) {
  const left = MIDDLE - GOAL.half * U;
  const top = LINE - GOAL.height * U;
  const wide = GOAL.half * 2 * U;
  const high = GOAL.height * U;
  const ball = flat(scene.ball);
  const net: string[] = [];
  for (let x = 8; x < wide; x += 8) net.push(`M${left + x} ${top}v${high}`);
  for (let y = 8; y < high; y += 8) net.push(`M${left} ${top + y}h${wide}`);
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${FLAT.w} ${FLAT.h}`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className={className}
    >
      <path d={`M0 0h${FLAT.w}v${FLAT.h}H0z`} fill={C.sky} />
      <path d="M0 40h20v-8h24v6h22v-10h30v8h26v-6h28v10h24v-6h30v80H0z" fill={C.trees} />
      <path d="M0 74h30v-6h40v8h44v-8h36v6h54v40H0z" fill={C.treesDark} />
      <path d={`M0 96h${FLAT.w}v50H0z`} fill={C.grass} />
      <path d={`M0 108h${FLAT.w}v12H0zM0 132h${FLAT.w}v14H0z`} fill={C.grassDark} />
      <path d={`M0 ${LINE - 1}h${FLAT.w}v2H0z`} fill={C.chalk} />
      <path d={net.join('')} stroke={C.net} strokeWidth="1" opacity="0.6" />
      <path
        d={`M${left - 3} ${LINE}V${top - 3}h${wide + 6}V${LINE}h-3V${top}h${-wide}V${LINE}z`}
        fill={C.chalk}
      />
      <Figure seat={shooter === 0 ? 1 : 0} pose={scene.keeper} keeper />
      <Figure seat={shooter} pose={scene.shooter} />
      <g transform={`translate(${ball.x} ${ball.y})`}>
        <path d="M-4-12h8v2h2v2h2v6h-2v2h-2v2h-8v-2h-2v-2h-2v-6h2v-2h2z" fill={C.ink} />
        <path d="M-4-10h8v2h2v6h-2v2h-8v-2h-2v-6h2z" fill={C.glove} />
        <path d="M-2-7h4v4h-4z" fill={C.ink} />
      </g>
    </svg>
  );
}
