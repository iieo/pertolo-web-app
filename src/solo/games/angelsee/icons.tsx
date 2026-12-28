'use client';

import { useEffect, useRef } from 'react';

import { drawPixels } from '@/components/pixel/PixelBackdrop';
import type { Pixels } from '@/components/pixel/art/pixels';

import { FISH_H, FISH_W, fit, paintBait, paintFish, paintGear, SHADOW, shadowOf } from './art';
import type { BaitId, FishId, GearId } from './data';

/** A small drawing. Decorative, the text next to it says the same. */
export function Picture({
  paint,
  scale = 2,
  id,
}: {
  paint: () => Pixels;
  scale?: number;
  /** Paints again when this changes. */
  id?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(paint);
  useEffect(() => {
    latest.current = paint;
  });
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const picture = latest.current();
    drawPixels(canvas, picture);
    canvas.style.width = `${picture.w * scale}px`;
    canvas.style.height = `${picture.h * scale}px`;
  }, [scale, id]);
  return (
    <canvas
      ref={ref}
      width={1}
      height={1}
      aria-hidden
      className="block max-w-none shrink-0 [image-rendering:pixelated]"
    />
  );
}

export const BaitIcon = ({ bait, scale = 2 }: { bait: BaitId; scale?: number }) => (
  <Picture id={bait} scale={scale} paint={() => paintBait(bait)} />
);
export const GearIcon = ({ gear, scale = 2 }: { gear: GearId; scale?: number }) => (
  <Picture id={gear} scale={scale} paint={() => paintGear(gear)} />
);
/** Unknown fish are only a shadow. */
export const FishPicture = ({
  id,
  known = true,
  scale = 4,
}: {
  id: FishId;
  known?: boolean;
  scale?: number;
}) => (
  <Picture
    id={`${id}${known}`}
    scale={scale}
    paint={() => fit(known ? paintFish(id) : shadowOf(paintFish(id), SHADOW), FISH_W, FISH_H)}
  />
);
export const FishIcon = ({ id, known }: { id: FishId; known: boolean }) => (
  <Picture
    id={`${id}${known}`}
    scale={1}
    paint={() => fit(known ? paintFish(id) : shadowOf(paintFish(id), SHADOW), 62, 36)}
  />
);
