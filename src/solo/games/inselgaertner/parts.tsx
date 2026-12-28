import { useMemo } from 'react';

import type { Locale } from '../../types';
import { dots, GROUND_ICONS, GUEST_ICONS, KIND_ICONS } from './art';
import type { Island, Kind } from './engine';
import { GUESTS } from './i18n';
import type { Goal } from './save';

function Dots({ icon, size, x, y }: { icon: string; size: number; x?: number; y?: number }) {
  const list = useMemo(() => dots(icon), [icon]);
  return (
    <svg
      viewBox="0 0 12 12"
      width={size}
      height={size}
      x={x}
      y={y}
      shapeRendering="crispEdges"
      aria-hidden
      className="shrink-0"
    >
      {list.map((dot) => (
        <rect
          key={`${dot.x} ${dot.y}`}
          x={dot.x}
          y={dot.y}
          width={1.02}
          height={1.02}
          fill={dot.fill}
        />
      ))}
    </svg>
  );
}

export const KindIcon = ({ kind, size = 24 }: { kind: Kind; size?: number }) => (
  <Dots icon={KIND_ICONS[kind]} size={size} />
);

export function Guest({ goal, here, locale }: { goal: Goal; here: boolean; locale: Locale }) {
  return (
    <span
      aria-hidden
      title={GUESTS[goal][locale].name}
      className={here ? undefined : 'opacity-60 brightness-0 invert-[0.35]'}
    >
      <Dots icon={GUEST_ICONS[goal]} size={36} />
    </span>
  );
}

export interface Spot {
  x: number;
  y: number;
}

/** The island seen from above, for the time before the scene is there and for screens without it. */
export function flatSpots(
  island: Island,
  season: number,
  box: { w: number; h: number },
): { spots: Spot[]; size: Spot } {
  const at = island.cells.map(({ q, r }) => ({ x: Math.sqrt(3) * (q + r / 2), y: 1.5 * r }));
  const seen = at.filter((_, i) => island.cells[i]!.season <= season);
  const xs = seen.map((p) => p.x);
  const ys = seen.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const unit = Math.min(box.w / (x1 - x0 + 2), box.h / (y1 - y0 + 2.2), 56);
  return {
    spots: at.map((p) => ({
      x: box.w / 2 + (p.x - (x0 + x1) / 2) * unit,
      y: box.h / 2 + (p.y - (y0 + y1) / 2) * unit,
    })),
    size: { x: Math.sqrt(3) * unit, y: 1.5 * unit },
  };
}

const TURF = ['#4b8543', '#6fa96c', '#8a8f46', '#a9c2c8'];

export function FlatIsland({
  island,
  board,
  season,
  spots,
  size,
}: {
  island: Island;
  board: readonly (Kind | null)[];
  season: number;
  spots: readonly Spot[];
  size: Spot;
}) {
  const r = size.x / Math.sqrt(3);
  const hex = (scale: number) =>
    [0, 1, 2, 3, 4, 5]
      .map((i) => {
        const a = (i * Math.PI) / 3;
        return `${(Math.sin(a) * r * scale).toFixed(1)},${(Math.cos(a) * r * scale).toFixed(1)}`;
      })
      .join(' ');
  const seen = island.cells.flatMap((cell, i) => (cell.season <= season ? [i] : []));
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
      {[1.35, 0.95].map((scale, layer) =>
        seen.map((i) => (
          <polygon
            key={`${layer} ${i}`}
            points={hex(scale)}
            transform={`translate(${spots[i]!.x} ${spots[i]!.y})`}
            fill={layer === 0 ? '#dbb98a' : TURF[season % 4]}
          />
        )),
      )}
      {seen.map((i) => {
        const { ground } = island.cells[i]!;
        const kind = board[i];
        const icon = kind ? KIND_ICONS[kind] : ground === 'grass' ? null : GROUND_ICONS[ground];
        const px = size.x * 0.62;
        return (
          icon && (
            <Dots key={i} icon={icon} size={px} x={spots[i]!.x - px / 2} y={spots[i]!.y - px / 2} />
          )
        );
      })}
    </svg>
  );
}
