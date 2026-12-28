'use client';

import { useEffect, useRef } from 'react';
import { paintBackdrop } from './art/backdrop';
import type { Pixels } from './art/pixels';
import css from './ui/pixel.module.css';

export function drawPixels(canvas: HTMLCanvasElement, p: Pixels, opaque = true): void {
  canvas.width = p.w;
  canvas.height = p.h;
  const context = canvas.getContext('2d');
  if (!context) return;
  const image = context.createImageData(p.w, p.h);
  image.data.set(p.data);
  if (opaque) for (let i = 3; i < image.data.length; i += 4) if (image.data[i]) image.data[i] = 255;
  context.putImageData(image, 0, 0);
}

interface BackdropProps {
  daylight?: number;
  /** Where the ground starts, 0 top to 1 bottom. */
  skyline?: number;
  /** Place of a camp fire, 0 to 1 in both directions. */
  fire?: { x: number; y: number };
}

/** Dithered sky with a village in silhouette, without WebGL. Fills its positioned parent. */
export function PixelBackdrop({ daylight = 0, skyline = 0.6, fire }: BackdropProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const level = Math.round(daylight * 12) / 12;
  const x = fire?.x;
  const y = fire?.y;
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let size = '';
    const draw = () => {
      const w = Math.max(40, Math.round(canvas.clientWidth / 4));
      const h = Math.max(40, Math.round(canvas.clientHeight / 4));
      if (size === `${w}x${h}`) return;
      size = `${w}x${h}`;
      drawPixels(
        canvas,
        paintBackdrop(
          w,
          h,
          level,
          skyline,
          x === undefined || y === undefined ? undefined : { x, y },
        ),
      );
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [level, skyline, x, y]);
  return <canvas ref={ref} className={css.backdrop} aria-hidden="true" />;
}
