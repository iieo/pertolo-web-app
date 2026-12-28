'use client';

import { useEffect, useRef } from 'react';

import { drawPixels } from '@/components/pixel/PixelBackdrop';

import type { DuelSlug } from '../catalog';
import { paintPicture, PICTURE_SIZE } from './pictures';

/** The painted sign of a game. Decoration, the title always stands next to it. */
export function DuelPicture({ slug, scale = 2 }: { slug: DuelSlug; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawPixels(ref.current, paintPicture(slug));
  }, [slug]);
  const size = (PICTURE_SIZE + 2) * scale;
  return (
    <canvas
      ref={ref}
      aria-hidden
      width={1}
      height={1}
      className="block shrink-0 [image-rendering:pixelated]"
      style={{ width: size, height: size }}
    />
  );
}
