'use client';

import { useEffect, useRef } from 'react';

import { hash, Pixels } from '@/components/pixel/art/pixels';

import { shade } from './art/brush';
import { toCanvas } from './art/canvas';
import { foeSize, paintFoe } from './art/foes';
import { HERO_H, LANTERN, paintPortrait } from './art/heroes';

const SIZE = 96;

/** Runa with her lantern, something old at the edge of the light. */
export function Illustration() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const p = new Pixels(SIZE, SIZE);
    const lx = 4 + LANTERN.x;
    const ly = 84 - LANTERN.y;
    p.fill((x, y) => {
      const row = Math.floor(y / 8);
      const px = x + (row % 2) * 8;
      const joint = y % 8 === 7 || px % 16 === 15;
      const near = Math.ceil((1 - Math.hypot(x - lx, y - ly) / 56) * 4) / 4;
      if (y > 80) return shade('dirt', 0.2 + Math.max(0, near) * 3.4);
      return shade(
        near > 0.3 ? 'dirt' : 'iron',
        joint ? 0 : Math.max(0, near) * 3.6 + hash(Math.floor(px / 16), row) * 0.8,
      );
    });
    p.blit(paintPortrait('runa'), 4, 84 - HERO_H);
    const foe = paintFoe('shade');
    const size = foeSize('shade');
    const one = new Pixels(size.w, size.h);
    one.blit(foe, 0, 0);
    p.blit(one, 58, 84 - size.h);
    const sheet = toCanvas(p);
    canvas.width = SIZE;
    canvas.height = SIZE;
    canvas.getContext('2d')?.drawImage(sheet, 0, 0);
  }, []);
  return (
    <canvas
      ref={ref}
      width={SIZE}
      height={SIZE}
      aria-hidden="true"
      className="aspect-square w-full [image-rendering:pixelated]"
    />
  );
}
