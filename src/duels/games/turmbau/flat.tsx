import type { Ref } from 'react';

import type { Seat } from '../../types';
import { C } from './colors';
import type { Picture, Piece } from './motion';
import { BASE, BLOCK_H } from './tower';

/** Pixels per unit of the 3D picture. */
const U = 20;
export const FLAT = { w: 156, h: 144 };
const MIDDLE = FLAT.w / 2;
const FLOOR = 132;
const px = (v: number) => Math.round(v * U);

function Crate({ piece, y }: { piece: Piece; y: number }) {
  const w = px(piece.w);
  const h = px(BLOCK_H);
  const [light, middle, dark] = C.block[piece.seat];
  const x = MIDDLE + px(piece.x);
  return (
    <g transform={`translate(${x} ${y}) rotate(${Math.round((-piece.lean * 180) / Math.PI)})`}>
      <path d={`M${-w / 2} ${-h}h${w}v${h}h${-w}z`} fill={C.ink} />
      <path d={`M${-w / 2 + 1} ${-h + 1}h${w - 2}v${h - 2}h${-w + 2}z`} fill={middle} />
      <path d={`M${-w / 2 + 1} ${-h + 1}h${w - 2}v2h${-w + 2}z`} fill={light} />
      <path d={`M${-w / 2 + 1} -3h${w - 2}v2h${-w + 2}z`} fill={dark} />
      <SeatSign seat={piece.seat} />
    </g>
  );
}

function SeatSign({ seat }: { seat: Seat }) {
  return (
    <path
      d={
        seat === 0
          ? 'M-1-10h3v1h1v3h-1v1h-3v-1h-1v-3h1z'
          : 'M0-11h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-1h1v-1h1v-1h1z'
      }
      fill={C.ink}
    />
  );
}

/** Side view without WebGL, with reduced motion and next to the rules. */
export function FlatTower({
  picture,
  className,
  ref,
}: {
  picture: Picture;
  className?: string;
  ref?: Ref<SVGSVGElement>;
}) {
  const { blocks, hanging, hook, joint, rise } = picture;
  const lift = px(rise);
  const y = (v: number) => FLOOR - px(v) + lift;
  const far = Math.round(lift / 3);
  const hookX = MIDDLE + px(hook.x);
  const hookY = y(hook.y);
  return (
    <svg
      ref={ref}
      aria-hidden
      viewBox={`0 0 ${FLAT.w} ${FLAT.h}`}
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
      className={className}
    >
      {C.sky.map((color, i) => (
        <path key={color} d={`M0 ${i * 32}h${FLAT.w}v${FLAT.h}H0z`} fill={color} />
      ))}
      <path
        d={`M0 ${98 + far}h16v-6h20v-5h26v7h18v-4h22v-8h24v6h16v8h14v200H0z`}
        fill={C.hillDark}
      />
      <path d={`M0 ${112 + far}h30v-6h34v5h40v-7h30v4h22v200H0z`} fill={C.hill} />
      <path d={`M0 ${FLOOR + lift}h${FLAT.w}v90H0z`} fill={C.grass} />
      <path d={`M0 ${FLOOR + 5 + lift}h${FLAT.w}v90H0z`} fill={C.grassDark} />
      <path
        d={`M${MIDDLE - px(BASE.w) / 2} ${y(BASE.h)}h${px(BASE.w)}v${px(BASE.h)}h${-px(BASE.w)}z`}
        fill={C.stone}
        stroke={C.ink}
      />
      {blocks.map((piece, i) => (
        <Crate key={i} piece={piece} y={y(piece.y)} />
      ))}
      <path d={`M0 ${hookY - 34}h${FLAT.w}v6H0z`} fill={C.ink} />
      <path d={`M0 ${hookY - 33}h${FLAT.w}v2H0z`} fill={C.wood} />
      <path d={`M${hookX - 7} ${hookY - 30}h14v6h-14z`} fill={C.ink} />
      <path d={`M${hookX - 1} ${hookY - 24}h2v22h-2z`} fill={C.rope} />
      <path d={`M${hookX - 7} ${hookY - 3}h14v3h-14z`} fill={C.steel} />
      {hanging && <Crate piece={hanging} y={y(hanging.y)} />}
      {joint && (
        <>
          <path
            d={`M${MIDDLE + px(joint.from)} ${y(joint.y) - 1}h${Math.max(2, px(joint.to - joint.from))}v2h${-Math.max(2, px(joint.to - joint.from))}z`}
            fill={joint.strain > 1 ? C.bad : C.good}
          />
          <path
            d={`M${MIDDLE + px(joint.x)} ${y(joint.y)}m-1-2h2v-2h2v-2h2v-3h-10v3h2v2h2z`}
            fill={C.mass}
            stroke={C.ink}
          />
        </>
      )}
    </svg>
  );
}
