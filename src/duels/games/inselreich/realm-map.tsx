import { pixelPath } from '../../kit/pixel-path';
import { SEAT_FG, SeatShape } from '../../kit/seats';
import type { Seat } from '../../types';
import { COLORS, LAND, PROPS } from './colors';
import { ISLAND_BONUS, islandsOf } from './engine';
import { CENTRES, MAP_SIZE } from './map';
import {
  COAST,
  ISLAND_CENTRES,
  BRIDGES,
  LAND_PATH,
  LIGHT_PATHS,
  PROP_PATHS,
  REGION_EDGES,
  REGION_PATHS,
} from './shapes';

const SWORD = ['..w.', '.ww.', '.ww.', '.ww.', '.ww.', 'yyyy', '.yy.', '.yy.'];
const SWORD_COLORS = { w: COLORS.selected, y: COLORS.brass };
const WAVES =
  'M31 6h3v1h-3zM33 8h3v1h-3zM30 30h4v1h-4zM33 33h3v1h-3zM2 31h3v1H2zM18 31h3v1h-3zM49 32h4v1h-4zM31 50h3v1h-3zM33 60h3v1h-3zM60 2h2v1h-2zM60 62h3v1h-3zM1 61h3v1H1z';

export type RegionMark = 'selected' | 'target' | 'attack' | 'move';

const MARK_COLORS: Record<RegionMark, string> = {
  selected: COLORS.selected,
  target: COLORS.selected,
  attack: COLORS.attack,
  move: COLORS.brass,
};

/** The whole world as a picture. The buttons for it are in board.tsx. */
export function RealmMap({
  owners,
  troops,
  added = [],
  marks = {},
  box = `0 0 ${MAP_SIZE} ${MAP_SIZE}`,
  className,
}: {
  owners: readonly (Seat | null)[];
  troops: readonly number[];
  /** New troops that are not confirmed yet. */
  added?: readonly number[];
  marks?: Partial<Record<number, RegionMark>>;
  box?: string;
  className?: string;
}) {
  const land = (i: number) => LAND[owners[i] ?? 'none'];
  return (
    <svg aria-hidden viewBox={box} className={className} shapeRendering="crispEdges">
      <path d={`M0 0h${MAP_SIZE}v${MAP_SIZE}H0z`} fill={COLORS.sea} />
      <path d={WAVES} fill={COLORS.seaLight} />
      <path d={LAND_PATH} fill="none" stroke={COLORS.foam} strokeWidth={2} />
      <path
        d={LAND_PATH}
        transform="translate(0 1.5)"
        fill={COLORS.cliff}
        stroke={COLORS.outline}
        strokeWidth={1}
      />
      {REGION_PATHS.map((d, i) => (
        <path key={i} d={d} fill={land(i).base} />
      ))}
      {LIGHT_PATHS.map((d, i) => (
        <path key={i} d={d} fill={land(i).light} />
      ))}
      <path d={REGION_EDGES.join('')} stroke={COLORS.outline} strokeWidth={0.6} opacity={0.75} />
      <path d={COAST} stroke={COLORS.outline} strokeWidth={0.8} strokeLinecap="square" />
      {BRIDGES.map((d) => (
        <g key={d}>
          <path d={d} stroke={COLORS.outline} strokeWidth={3} strokeLinecap="square" />
          <path d={d} stroke={COLORS.plank} strokeWidth={1.8} strokeDasharray="1 0.5" />
        </g>
      ))}
      {PROP_PATHS.map(([sign, d]) => (
        <path key={sign} d={d} fill={PROPS[sign]} />
      ))}
      {([0, 1] as const).flatMap((seat) =>
        islandsOf(owners, seat).map((island) => {
          const [x, y] = ISLAND_CENTRES[island]!;
          return (
            <g key={island} transform={`translate(${x} ${y})`}>
              <path d="M-4-3h8v6h-8z" fill={COLORS.outline} />
              <path d="M-3.4-2.4h6.8v4.8h-6.8z" fill={COLORS.parchment} />
              <text y={1.5} textAnchor="middle" fontSize={4.4} fontWeight={800} fill={COLORS.ink}>
                {`+${ISLAND_BONUS}`}
              </text>
            </g>
          );
        }),
      )}
      {REGION_EDGES.map((d, i) => {
        const mark = marks[i];
        return (
          mark && (
            <g key={i} strokeLinecap="square">
              <path d={d} stroke={COLORS.outline} strokeWidth={2} />
              <path d={d} stroke={MARK_COLORS[mark]} strokeWidth={mark === 'target' ? 0.8 : 1.2} />
            </g>
          )
        );
      })}
      {CENTRES.map(([cx, cy], i) => {
        const owner = owners[i] ?? null;
        const extra = added[i] ?? 0;
        return (
          <g key={i} transform={`translate(${cx + 0.5} ${cy + 0.5})`}>
            {owner === null ? (
              <>
                <path d="M-3.8-3.8h7.6v7.6h-7.6z" fill={COLORS.outline} />
                <path d="M-3.1-3.1h6.2v6.2h-6.2z" fill={COLORS.parchment} />
              </>
            ) : (
              <SeatShape
                seat={owner}
                r={owner === 0 ? 4.4 : 4.3}
                stroke={SEAT_FG}
                strokeWidth={0.8}
              />
            )}
            <text
              y={1.75}
              textAnchor="middle"
              fontSize={(troops[i] ?? 0) + extra > 99 ? 3.6 : 5}
              fontWeight={800}
              fill={COLORS.ink}
            >
              {(troops[i] ?? 0) + extra}
            </text>
            {extra > 0 && (
              <g transform="translate(4.2 -4.2)">
                <path d="M-3-2.4h6v4.8h-6z" fill={COLORS.outline} />
                <text
                  y={1.3}
                  textAnchor="middle"
                  fontSize={3.8}
                  fontWeight={800}
                  fill={COLORS.selected}
                >
                  {`+${extra}`}
                </text>
              </g>
            )}
          </g>
        );
      })}
      {CENTRES.map(
        ([cx, cy], i) =>
          marks[i] === 'attack' && (
            <g key={i} transform={`translate(${cx + 3} ${cy - 6.5})`}>
              <path d="M-1.2-1h5.6v8.4h-5.6z" fill={COLORS.outline} />
              {Object.entries(SWORD_COLORS).map(([sign, fill]) => (
                <path key={sign} d={pixelPath(SWORD, sign, 0.8)} fill={fill} />
              ))}
            </g>
          ),
      )}
    </svg>
  );
}
