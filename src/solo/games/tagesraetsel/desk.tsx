'use client';

import { memo, useEffect, useRef } from 'react';

import { R } from '@/components/pixel/art/palette';
import { hash, lerp, mixRgb, noise, Pixels, type RGB } from '@/components/pixel/art/pixels';
import { drawPixels } from '@/components/pixel/PixelBackdrop';

const NIGHT: RGB = [22, 18, 38];

function paintDesk(w: number, h: number): Pixels {
  const p = new Pixels(w, h);
  const board = 26;
  const glow = { x: w > h ? w - 30 : w - 16, y: h - 30, r: Math.max(w, h) * 0.75 };
  p.fill((x, y) => {
    const row = Math.floor(y / board);
    const seam = y % board === 0;
    const joint = Math.floor(hash(row, 3) * 90);
    const grain = noise(x / 22 + row * 9, y / 1.7, row);
    let tone = 1.2 + grain * 1.5 + (hash(row, 8) - 0.5);
    if (seam || (x + joint) % 110 === 0) tone = 0;
    else if (y % board === 1) tone += 0.8;
    const color = R.timber[Math.max(0, Math.min(4, Math.round(tone))) as 0];
    const away = Math.hypot(x - glow.x, (y - glow.y) * 1.15) / glow.r;
    // Light falls off in steps, the pattern hides their edges.
    const stepped = Math.floor((away + ((x + y) % 2) * 0.025) * 9) / 9;
    const lit = mixRgb(mixRgb(color, NIGHT, 0.5), NIGHT, Math.min(0.62, stepped * 0.8));
    const warm = Math.max(0, 0.3 - stepped * 0.55);
    return mixRgb(lit, R.honey[2], warm);
  });
  // Only big screens have room beside the board.
  if (w > 250 && h > 170 && w > h) {
    paintCandle(p, glow.x, glow.y);
    paintPencil(p, 8, h - 20);
    paintCup(p, 19, Math.round(h * 0.42));
  }
  return p;
}

function paintCandle(p: Pixels, x: number, y: number): void {
  p.ellipse(x, y + 15, 12, 5, R.iron[0]);
  p.ellipse(x, y + 13, 11, 4.5, (nx) => R.brass[nx < -0.3 ? 3 : 2]);
  p.ellipse(x, y + 12, 7, 2.6, R.brass[1]);
  for (let j = -4; j < 13; j++) {
    for (let i = -4; i <= 4; i++) {
      p.set(x + i, y + j, R.cream[(i < -2 ? 3 : i < 2 ? 5 : 4) as 3]);
    }
  }
  p.rect(x - 4, y - 5, 9, 1, R.cream[5]);
  p.rect(x + 3, y - 3, 2, 7, R.cream[5]);
  p.rect(x, y - 8, 1, 3, R.iron[1]);
  for (let j = 0; j < 9; j++) {
    const half = Math.round(lerp(0.2, 2.6, Math.sin((j / 9) * Math.PI * 0.8)));
    for (let i = -half; i <= half; i++)
      p.set(x + i, y - 16 + j, R.honey[Math.abs(i) < half ? 5 : 4]);
  }
}

function paintPencil(p: Pixels, x: number, y: number): void {
  for (let i = 0; i < 46; i++) {
    const top = y - Math.floor(i / 6);
    const color = i < 5 ? R.berry : i < 8 ? R.iron : i > 40 ? R.paper : R.honey;
    const thick = i > 42 ? 1 : 3;
    for (let j = 0; j < thick; j++) p.set(x + i, top + j, color[(3 - j) as 1]);
  }
  p.set(x + 46, y - 7, R.iron[0]);
}

function paintCup(p: Pixels, x: number, y: number): void {
  p.ellipse(x + 2, y + 3, 17, 16, R.bark[0]);
  p.ellipse(x, y, 16, 15, (nx, ny) => R.ice[nx + ny < -0.4 ? 3 : 1]);
  p.ellipse(x, y, 11, 10, (nx, ny) => R.ice[nx + ny < 0 ? 4 : 2]);
  p.ellipse(x, y, 9, 8, (nx, ny) => R.bark[nx + ny < -0.6 ? 3 : 1]);
  p.rect(x + 11, y - 2, 6, 4, R.ice[3]);
}

/** Wooden desk by candle light. Behind every puzzle, purely decorative. */
export const Desk = memo(function Desk() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let size = '';
    const draw = () => {
      const scale = window.innerWidth > 1000 ? 4 : 3;
      const w = Math.ceil(canvas.clientWidth / scale);
      const h = Math.ceil(canvas.clientHeight / scale);
      if (!w || !h || size === `${w}x${h}`) return;
      size = `${w}x${h}`;
      drawPixels(canvas, paintDesk(w, h));
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);
  return (
    <canvas
      ref={ref}
      aria-hidden
      className="absolute inset-0 size-full [image-rendering:pixelated]"
    />
  );
});
