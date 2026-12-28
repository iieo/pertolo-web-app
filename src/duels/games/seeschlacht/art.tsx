'use client';

import { useEffect, useRef } from 'react';

import { cn } from '@/lib/utils';

import type { BeastId, BeastType } from './beasts';
import { INK, LANTERN, TYPE_COLORS } from './colors';
import { paintBeast, PICTURE } from './pictures';

/** The animal as a flat pixel picture. Decorative, the name always stands next to it. */
export function BeastPicture({
  id,
  flip = false,
  className,
}: {
  id: BeastId;
  flip?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = ref.current?.getContext('2d');
    if (!context) return;
    const picture = paintBeast(id);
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
      className={cn('pointer-events-none aspect-4/3 [image-rendering:pixelated]', className)}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    />
  );
}

/** Ten by ten: # white, + tint. */
const ICONS: Record<BeastType, readonly string[]> = {
  jaw: [
    '..........',
    '.########.',
    '.########.',
    '.##++++##.',
    '..######..',
    '..#####+..',
    '...###+...',
    '...###+...',
    '....#+....',
    '....#.....',
  ],
  shell: [
    '..........',
    '...####...',
    '..#+##+#..',
    '.##+##+##.',
    '.##+##+##.',
    '.#+####+#.',
    '.#+####+#.',
    '..#+##+#..',
    '...####...',
    '..........',
  ],
  spark: [
    '......##..',
    '.....##...',
    '....##....',
    '...##.....',
    '..#######.',
    '.....##+..',
    '....##+...',
    '...##+....',
    '..##+.....',
    '..#+......',
  ],
  wave: [
    '..........',
    '...####...',
    '..######..',
    '.###..##..',
    '.##....+..',
    '.##.......',
    '.###....##',
    '.#########',
    '++#####+++',
    '..........',
  ],
  venom: [
    '....##....',
    '....##....',
    '...####...',
    '...####...',
    '..######..',
    '.###+####.',
    '.##+#####.',
    '.########.',
    '..######..',
    '..........',
  ],
};

export function TypeIcon({
  type,
  size = 20,
  className,
}: {
  type: BeastType;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="-1 -1 12 12"
      shapeRendering="crispEdges"
      className={cn('shrink-0', className)}
    >
      <rect x={-1} y={-1} width={12} height={12} fill={INK} />
      <rect x={0} y={0} width={10} height={10} fill={TYPE_COLORS[type]} />
      {ICONS[type].flatMap((row, y) =>
        [...row].map((cell, x) =>
          cell === '.' ? null : (
            <rect
              key={`${x},${y}`}
              x={x}
              y={y}
              width={1}
              height={1}
              fill={cell === '#' ? '#fffcf2' : LANTERN}
            />
          ),
        ),
      )}
    </svg>
  );
}
