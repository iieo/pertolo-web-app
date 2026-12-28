import { SEAT_COLORS, SeatShape } from '../../kit/seats';
import { type Seat, SEATS } from '../../types';
import styles from './board.module.css';
import { COLORS } from './colors';
import { BAR, countAt, mirrored, OFF, type Position, type Trail } from './engine';
import {
  boxOf,
  checkerAt,
  FAR_BAR,
  FAR_TRAY,
  FRAME,
  isNear,
  type Layout,
  MOST_SHOWN,
} from './geometry';
import { CHEVRON, Checker, Spike } from './pieces';

const POINTS = Array.from({ length: 24 }, (_, i) => i + 1);

/** A place counted by `seat`, seen by the person at the near edge. */
export function placeFor(place: number, seat: Seat, near: Seat): number {
  if (seat === near) return place;
  if (place === BAR) return FAR_BAR;
  if (place === OFF) return FAR_TRAY;
  return mirrored(place);
}

function Board({ layout }: { layout: Layout }) {
  const { width, height, wide, across } = layout;
  const length = Math.min(84, across / 2 - FRAME - 5);
  return (
    <>
      <rect width={width} height={height} fill={COLORS.outline} />
      <rect x="1" y="1" width={width - 2} height={height - 2} fill={COLORS.frame} />
      <rect x="1" y="1" width={width - 2} height="1" fill={COLORS.frameLight} />
      <rect x="1" y="1" width="1" height={height - 2} fill={COLORS.frameLight} />
      <rect x="1" y={height - 2} width={width - 2} height="1" fill={COLORS.frameDark} />
      <rect x={width - 2} y="1" width="1" height={height - 2} fill={COLORS.frameDark} />
      <rect
        x={FRAME - 1}
        y={FRAME - 1}
        width={width - FRAME * 2 + 2}
        height={height - FRAME * 2 + 2}
        fill={COLORS.outline}
      />
      <rect
        x={FRAME}
        y={FRAME}
        width={width - FRAME * 2}
        height={height - FRAME * 2}
        fill={COLORS.felt}
      />
      {POINTS.map((place) => {
        const box = boxOf(layout, place, FRAME, FRAME);
        const near = isNear(place);
        const turn = wide ? (near ? 0 : 180) : near ? 90 : -90;
        const x = wide ? box.x + (near ? 0 : box.width) : box.x;
        const y = wide ? box.y : box.y + (near ? 0 : box.height);
        return (
          <g key={place} transform={`translate(${x} ${y}) rotate(${turn})`}>
            <Spike length={length} dark={place % 2 === 0} />
          </g>
        );
      })}
      {[FAR_BAR, BAR].map((place) => (
        <g key={place}>
          <rect {...boxOf(layout, place, FRAME, across / 2)} fill={COLORS.outline} />
          <rect {...boxOf(layout, place, FRAME, across / 2, 1)} fill={COLORS.bar} />
        </g>
      ))}
      {[OFF, FAR_TRAY].map((place) => (
        <g key={place}>
          <rect {...boxOf(layout, place, FRAME, across / 2)} fill={COLORS.outline} />
          <rect {...boxOf(layout, place, FRAME, across / 2 - 1, 1)} fill={COLORS.tray} />
        </g>
      ))}
    </>
  );
}

/** Arrow heads on the frame, along the way of one person. */
function Way({ layout, seat, near }: { layout: Layout; seat: Seat; near: Seat }) {
  const { wide, across } = layout;
  const marks = [30, 70, 110, 160, 200, 240];
  // On the side of the own home everybody walks towards the trays, on the other side away from them.
  return (
    <>
      {[true, false].flatMap((nearEdge) =>
        marks.map((along) => {
          const towards = nearEdge === (seat === near);
          const edge = nearEdge !== wide ? 5 : across - 5;
          const angle = (wide ? 0 : 90) + (towards ? 0 : 180);
          return (
            <path
              key={`${nearEdge}-${along}`}
              d={CHEVRON}
              fill={SEAT_COLORS[seat]}
              transform={`translate(${wide ? along : edge} ${wide ? edge : along}) rotate(${angle})`}
            />
          );
        }),
      )}
    </>
  );
}

function Tray({
  layout,
  place,
  seat,
  count,
}: {
  layout: Layout;
  place: number;
  seat: Seat;
  count: number;
}) {
  const mark = boxOf(layout, place, FRAME + 10, FRAME + 10);
  const text = boxOf(layout, place, layout.across / 2 - 12, layout.across / 2 - 12);
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <g key={i}>
          <rect
            {...boxOf(layout, place, FRAME + 2 + i * 3, FRAME + 5 + i * 3, 3)}
            fill={COLORS.outline}
          />
          <rect
            {...boxOf(layout, place, FRAME + 2 + i * 3, FRAME + 4 + i * 3, 4)}
            fill={SEAT_COLORS[seat]}
          />
        </g>
      ))}
      {count === 0 && (
        <g
          opacity="0.75"
          transform={`translate(${mark.x + mark.width / 2} ${mark.y + mark.height / 2})`}
        >
          <SeatShape seat={seat} r={6} fill="none" stroke={SEAT_COLORS[seat]} strokeWidth="2" />
        </g>
      )}
      <text
        x={text.x + text.width / 2}
        y={text.y + text.height / 2 + 4}
        textAnchor="middle"
        fontSize="12"
        fontWeight="800"
        fill={COLORS.paper}
        shapeRendering="auto"
      >
        {count}
      </text>
    </>
  );
}

/** Everything one sees of the board. All places are counted by `near`, the person at that edge. */
export function Field({
  layout,
  position,
  near,
  turn,
  movable,
  picked,
  targets,
  trail,
  trailKey,
}: {
  layout: Layout;
  position: Position;
  near: Seat;
  /** Whose way the arrows show. */
  turn: Seat;
  movable: readonly number[];
  picked: number | null;
  targets: readonly number[];
  /** Moves to mark, places as in the layout. */
  trail: { seat: Seat; moves: readonly Trail[] } | null;
  trailKey: string;
}) {
  const last = trail?.moves[trail.moves.length - 1];
  const spots = SEATS.flatMap((seat) =>
    [BAR, ...POINTS].flatMap((own) => {
      const count = countAt(position, seat, own);
      return count > 0 ? [{ seat, place: placeFor(own, seat, near), count }] : [];
    }),
  );

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      shapeRendering="crispEdges"
      className="absolute inset-0 h-full w-full"
    >
      <Board layout={layout} />
      <Way layout={layout} seat={turn} near={near} />
      {SEATS.map((seat) => (
        <Tray
          key={seat}
          layout={layout}
          place={placeFor(OFF, seat, near)}
          seat={seat}
          count={position.off[seat]}
        />
      ))}
      {spots.map(({ seat, place, count }) => {
        const shown = Math.min(count, MOST_SHOWN);
        const marked = trail?.seat === seat && trail.moves.some((move) => move.to === place);
        return (
          <g key={`${seat}-${place}`}>
            {Array.from({ length: shown }, (_, i) => {
              const { x, y } = checkerAt(layout, place, i, count);
              const top = i === shown - 1;
              const moving = top && marked && last?.to === place;
              const start = moving ? checkerAt(layout, last.from, 0, 1) : null;
              return (
                <g
                  key={moving ? trailKey : i}
                  className={moving ? styles.slide : undefined}
                  style={
                    start
                      ? ({
                          '--dx': `${start.x - x}px`,
                          '--dy': `${start.y - y}px`,
                        } as React.CSSProperties)
                      : undefined
                  }
                >
                  <g transform={`translate(${x} ${y})`}>
                    <Checker
                      seat={seat}
                      count={top && count > MOST_SHOWN ? count : 0}
                      fresh={top && marked}
                      ring={
                        !top
                          ? undefined
                          : place === picked
                            ? 'picked'
                            : picked === null && movable.includes(place)
                              ? 'movable'
                              : undefined
                      }
                    />
                  </g>
                </g>
              );
            })}
          </g>
        );
      })}
      {targets.map((place) => {
        const count = spots.find((spot) => spot.place === place)?.count ?? 0;
        const tray = place === OFF || place === FAR_TRAY;
        const { x, y } = checkerAt(
          layout,
          place,
          tray ? 2 : Math.min(count, 4),
          tray ? 3 : count + 1,
        );
        return (
          <g key={place} transform={`translate(${x} ${y})`} className={styles.target}>
            <path
              d="M-3 -5H3V-4H4V-3H5V3H4V4H3V5H-3V4H-4V3H-5V-3H-4V-4H-3Z"
              fill={COLORS.outline}
            />
            <path d="M-3 -4H3V-3H4V3H3V4H-3V3H-4V-3H-3Z" fill={COLORS.light} />
          </g>
        );
      })}
    </svg>
  );
}
