'use client';

import { useEffect, useRef } from 'react';

import { cn } from '@/lib/utils';

import { pixelPath } from '../../kit/pixel-path';
import { INK, PAPER } from './colors';
import type { Flag, ObjectId, ShapeId, Turn, Way } from './exhibits';
import { paintThing, PICTURE } from './pictures';

/** A thing in the room. Decorative, the name always stands next to it. */
export function ThingPicture({ id, className }: { id: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = ref.current?.getContext('2d');
    if (!context) return;
    const picture = paintThing(id);
    const image = context.createImageData(PICTURE.w, PICTURE.h);
    image.data.set(picture.data);
    for (let i = 3; i < image.data.length; i += 4) if (image.data[i]) image.data[i] = 255;
    context.putImageData(image, 0, 0);
  }, [id]);
  return (
    <canvas
      ref={ref}
      aria-hidden
      width={PICTURE.w}
      height={PICTURE.h}
      className={cn('pointer-events-none [image-rendering:pixelated]', className)}
    />
  );
}

const rows = (text: string) => text.trim().split(/\s+/);

const OBJECT_ROWS: Record<ObjectId, string[]> = {
  clock: rows(`
    ...#####... .##.....##. .#...#...#. #....#....# #....#....# #....####.#
    #.........# #.........# .#.......#. .##.....##. ...#####...`),
  moon: rows(`
    ...####.... .####...... ####....... ###........ ###........ ###........
    ###........ ####......# .####...### ..########. ...#####...`),
  star: rows(`
    .....#..... .....#..... ....###.... ########### .#########. ..#######..
    ...#####... ..#######.. ..###.###.. .##.....##. .#.......#.`),
  fish: rows(`
    ........... ...####.... ..######..# .##.#####.# ########### ###########
    .########.# ..######..# ...####.... ........... ...........`),
  anchor: rows(`
    ....###.... ....#.#.... ....###.... .....#..... ..#######.. .....#.....
    #....#....# ##...#...## .##..#..##. ..#######.. ....###....`),
  crown: rows(`
    ........... #....#....# ##..###..## ##..###..## ####.#.#### ###########
    ########### .#########. ........... .#########. ...........`),
  lamp: rows(`
    ...#####... ...#####... ..#######.. ..#######.. .#########. ###########
    .....#..... .....#..... .....#..... ....###.... ..#######..`),
  bird: rows(`
    ........... ..###...... .##.##..... #######.... ..######..# ..#########
    ..########. ...######.. ....###.... ....#.#.... ...##.##...`),
  candle: rows(`
    .....#..... ....##..... ....###.... .....#..... ........... ....###....
    ....###.... ....###.... ....###.... ....###.... ..#######..`),
  tree: rows(`
    ....###.... ..#######.. .#########. ########### ########### .#########.
    ..#######.. .....#..... ....##..... .....#..... ...#####...`),
  heart: rows(`
    ........... .###...###. #####.##### ########### ########### ###########
    .#########. ..#######.. ...#####... ....###.... .....#.....`),
  key: rows(`
    ..####..... .##..##.... .#....#.... .##..##.... ..####..... ...##......
    ...##...... ...####.... ...##...... ...####.... ...##......`),
};

const TURN_ROWS: Record<Turn, string[]> = {
  left: rows(`
    ...#....... ..##....... .########.. #########.. .########.. ..##...##..
    ...#...##.. .......##.. .......##.. .......##.. .......##..`),
  straight: rows(`
    .....#..... ....###.... ...#####... ..#######.. ....###.... ....###....
    ....###.... ....###.... ....###.... ....###.... ....###....`),
  right: rows(`
    .......#... .......##.. ..########. ..######### ..########. ..##...##..
    ..##...#... ..##....... ..##....... ..##....... ..##.......`),
};

const LIGHTHOUSE = rows(`
  ....###.... ...#####... ..#.###.#.. ...#####... ....###.... ....###....
  ...##.##... ...#####... ...##.##... ..#######.. .#########.`);

const SHAPE_ROWS: Record<ShapeId, string[]> = {
  round: rows(`
    ...#####... ..#######.. .#########. ########### ########### ###########
    ########### ########### .#########. ..#######.. ...#####...`),
  square: Array.from({ length: 11 }, () => '#'.repeat(11)),
  pointed: rows(`
    .....#..... .....#..... ....###.... ....###.... ...#####... ...#####...
    ..#######.. ..#######.. .#########. .#########. ###########`),
};

function Icon({ art, size = 22, className }: { art: string[]; size?: number; className?: string }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 11 11"
      shapeRendering="crispEdges"
      className={cn('shrink-0', className)}
    >
      <path d={pixelPath(art, '#')} fill="currentColor" />
    </svg>
  );
}

type IconProps = { size?: number; className?: string };
export const ObjectIcon = ({ id, ...props }: { id: ObjectId } & IconProps) => (
  <Icon art={OBJECT_ROWS[id]} {...props} />
);
export const TurnIcon = ({ turn, ...props }: { turn: Turn } & IconProps) => (
  <Icon art={TURN_ROWS[turn]} {...props} />
);
export const LighthouseIcon = (props: IconProps) => <Icon art={LIGHTHOUSE} {...props} />;
export const ShapeIcon = ({ shape, ...props }: { shape: ShapeId } & IconProps) => (
  <Icon art={SHAPE_ROWS[shape]} {...props} />
);

const DEGREES: Record<Way, number> = { up: 0, right: 90, down: 180, left: 270 };
export function WayIcon({ way, size = 22 }: { way: Way; size?: number }) {
  return (
    <span aria-hidden className="shrink-0" style={{ rotate: `${DEGREES[way]}deg` }}>
      <Icon art={TURN_ROWS.straight} size={size} />
    </span>
  );
}

export function FlagPicture({ flag }: { flag: Flag }) {
  return (
    <svg
      aria-hidden
      width={48}
      height={36}
      viewBox="0 0 16 12"
      shapeRendering="crispEdges"
      className="shrink-0"
    >
      <rect width={16} height={12} fill={INK} />
      <rect x={1} y={1} width={14} height={10} fill={PAPER} />
      <g fill="#4a5a86">
        {flag === 'cross' && <path d="M7 1h2v4h6v2H9v4H7V7H1V5h6z" />}
        {flag === 'stripes' && <path d="M1 1h14v2H1zM1 5h14v2H1zM1 9h14v2H1z" />}
        {flag === 'dot' && <path d="M6 3h4v1h1v4h-1v1H6V8H5V4h1z" />}
        {flag === 'halves' && <path d="M1 1h7v10H1z" />}
        {flag === 'checks' && (
          <path d="M1 1h4v3H1zM9 1h4v3H9zM5 4h4v4H5zM13 4h2v4h-2zM1 8h4v3H1zM9 8h4v3H9z" />
        )}
        {flag === 'frame' && <path fillRule="evenodd" d="M1 1h14v10H1zM4 4v4h8V4z" />}
      </g>
    </svg>
  );
}

const BARS: Record<string, string> = {
  a: 'M2 0h4v2H2z',
  f: 'M0 2h2v4H0z',
  b: 'M6 2h2v4H6z',
  g: 'M2 6h4v2H2z',
  e: 'M0 8h2v4H0z',
  c: 'M6 8h2v4H6z',
  d: 'M2 12h4v2H2z',
};
export function SegmentDigit({ on, lit, off }: { on: string; lit: string; off: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 8 14"
      shapeRendering="crispEdges"
      className="w-full max-w-14 min-w-0"
    >
      {Object.entries(BARS).map(([id, d]) => (
        <path key={id} d={d} fill={on.includes(id) ? lit : off} />
      ))}
    </svg>
  );
}
