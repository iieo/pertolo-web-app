'use client';

import { useEffect, useRef } from 'react';
import { type Look, lookFrom, paintPerson, paintWolf } from './art/people';
import { seedFrom } from './art/pixels';
import { paintGrave } from './art/things';
import { drawPixels } from './PixelBackdrop';
import css from './ui/pixel.module.css';

interface Props {
  seed: string | number;
  /** Overrides the look that follows from the seed, for groups see `looksFor`. */
  look?: Look;
  alive?: boolean;
  asleep?: boolean;
  voted?: boolean;
  figure?: 'villager' | 'wolf';
  /** CSS pixels per texel, whole numbers look best. */
  scale?: number;
}

/** The same figure as in the 3D scene as a flat picture, for lists, cards and the fallback. */
export function PixelPerson({
  seed,
  look,
  alive = true,
  asleep = false,
  voted = false,
  figure = 'villager',
  scale = 2,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const chosen = JSON.stringify(look ?? lookFrom(seed));
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const p = !alive
      ? paintGrave(Math.abs(seedFrom(seed)) % 6)
      : figure === 'wolf'
        ? paintWolf()
        : paintPerson(
            JSON.parse(chosen) as Look,
            'front',
            asleep ? 'sleep' : voted ? 'vote' : 'stand',
          );
    drawPixels(canvas, p);
    const frames = alive ? 2 : 1;
    canvas.style.width = `${(p.w / frames) * scale}px`;
    canvas.style.height = `${p.h * scale}px`;
    if (frames === 2) {
      // Only the first frame of the strip is shown
      const context = canvas.getContext('2d');
      const image = context?.getImageData(0, 0, p.w / 2, p.h);
      canvas.width = p.w / 2;
      if (image) context?.putImageData(image, 0, 0);
    }
  }, [seed, chosen, alive, asleep, voted, figure, scale]);
  return <canvas ref={ref} className={css.person} width={1} height={1} aria-hidden="true" />;
}
