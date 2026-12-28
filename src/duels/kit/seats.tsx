import type { Seat } from '../types';
import { steppedPath } from './pixel-path';

/**
 * Colour and shape of the two people, the same in every game: seat 0 is a honey coloured disc, seat 1
 * a blue diamond. Always show both, colour alone is not enough. Text on them is SEAT_FG.
 */
export const SEAT_COLORS: readonly [string, string] = ['#F6B73C', '#6CC4F2'];
export const SEAT_DARK: readonly [string, string] = ['#8A5210', '#1B5C86'];
export const SEAT_FG = '#241A30';

const DISC = [2, 1, 0, 0, 0, 0, 1, 2];
const DIAMOND = [5, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5];

/** The mark of a seat as SVG content, centred on 0,0. `r` is half its size. */
export function SeatShape({
  seat,
  r,
  fill = SEAT_COLORS[seat],
  ...props
}: { seat: Seat; r: number; fill?: string } & Omit<React.SVGProps<SVGPathElement>, 'r' | 'd'>) {
  const d = seat === 0 ? steppedPath(DISC, r * 0.94) : steppedPath(DIAMOND, r * 1.16);
  return <path d={d} fill={fill} {...props} />;
}

export function SeatMark({
  seat,
  size = 16,
  fill,
  className,
}: {
  seat: Seat;
  size?: number;
  fill?: string;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="-10 -10 20 20"
      className={className}
      style={{ flexShrink: 0 }}
    >
      <SeatShape
        seat={seat}
        r={8.2}
        fill={fill}
        stroke={fill ? undefined : SEAT_FG}
        strokeWidth={fill ? undefined : 1.6}
      />
    </svg>
  );
}
