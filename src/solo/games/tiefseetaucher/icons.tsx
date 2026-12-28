'use client';

import { useEffect, useRef } from 'react';

import { drawPixels } from '@/components/pixel/PixelBackdrop';
import { INK, R } from '@/components/pixel/art/palette';
import { mixRgb, Pixels, type RGB } from '@/components/pixel/art/pixels';

import { paintFind, stamp } from './art';
import type { FindId, GearId } from './data';

const GEAR_ART: Record<GearId, readonly string[]> = {
  tank: [
    '......kkkk......',
    '......ksSk......',
    '.....kkkkkk.....',
    '....kwyyyYok....',
    '...kwyyyyYYok...',
    '...kwyyyyYYok...',
    '...kwyyyyYYok...',
    '...kkkkkkkkkk...',
    '...kwwwwwwWWk...',
    '...kkkkkkkkkk...',
    '...kwyyyyYYok...',
    '...kwyyyyYYok...',
    '...kyyyyYYYok...',
    '...kyyyyYYYok...',
    '....kYYYYook....',
    '.....kkkkkk.....',
  ],
  fins: [
    '................',
    '....kkk..kkk....',
    '...kndk..kndk...',
    '...kBnk..kBnk...',
    '...kBnk..kBnk...',
    '..kbBBnkkbBBnk..',
    '..kbBBnkkbBBnk..',
    '..kbBnnkkbBnnk..',
    '.kbbBBnkkbbBBnk.',
    '.kbBbBnkkbBbBnk.',
    '.kbBbBnkkbBbBnk.',
    'kbbBbBnkkbbBbBnk',
    'kbBBbBnkkbBBbBnk',
    'kbBBbBnkkbBBbBnk',
    '.kkBkBkk.kkBkBk.',
    '...k.k.....k.k..',
  ],
  net: [
    '................',
    '...kkkkkkkkkk...',
    '..kTttttttttmk..',
    '..kkkkkkkkkkkk..',
    '..kW.W.WW.W.Wk..',
    '..k.W.W..W.W.k..',
    '..kW.W.WW.W.Wk..',
    '..k.yYW..Wrr.k..',
    '..kWyYoWWrrRWk..',
    '...kWoWbBWRWk...',
    '...k.WbbBnW.k...',
    '...kW.WBnW.Wk...',
    '....kW.WW.Wk....',
    '.....kWkkWk.....',
    '......kkkk......',
    '................',
  ],
  suit: [
    '.....kkkkkk.....',
    '....kO....Ok....',
    '..kkkBkkkkBkkk..',
    '.kbBBBBnnBBBnnk.',
    '.kbBkBBnnBBkBnk.',
    '.kbBkbBnnBnkBnk.',
    '.kbBkbByyBnkBnk.',
    '.kbkkbBnnBnkknk.',
    '.kwk.bBnnBn.kwk.',
    '..k.kbBnnBnk.k..',
    '....kbBBBBnk....',
    '....kbBnkBnk....',
    '....kbBkkBnk....',
    '....kbBkkBnk....',
    '....kbBkkBnk....',
    '....kkkkkkkk....',
  ],
  lamp: [
    '................',
    '................',
    '...........kk..y',
    '..........kik.y.',
    '.kkkkkkkkkiik...',
    'ksSSSSSSddiik.yy',
    'kssskSSSddiiik..',
    'ksSSSSSSddiiik.y',
    'kSSSSSSdddiik...',
    '.kkkkkkkkkiik.y.',
    '..kddk....kik..y',
    '..kddk.....kk...',
    '..kddk..........',
    '...kk...........',
    '................',
    '................',
  ],
  vest: [
    '................',
    '...kkk....kkk...',
    '..kOOOk..kOOOk..',
    '..kOOOk..kOOOk..',
    '..kOOOOkkOOOOk..',
    '..kOyOOkkOOyOk..',
    '..kOyOOkkOOyOk..',
    '.kOOOOOkkOOOOOk.',
    '.kOOOOOyyOOOOOk.',
    '.kRkkkOkkOkkkRk.',
    '.kRkOkOkkOkOkRk.',
    '.kRkkkOyyOkkkRk.',
    '.kRRRRRkkRRRRRk.',
    '..kRRRRkkRRRRk..',
    '...kkkk..kkkk...',
    '................',
  ],
  flash: [
    '.......y........',
    '..y....y....y...',
    '...y.......y....',
    '................',
    '.....kkkkkk.....',
    '...kkwwiiwwkk...',
    '.y.kwwiiiiwwk.y.',
    '...kkwwiiwwkk...',
    '..kkkkkkkkkkkk..',
    '..ksSSSSSSSSdk..',
    '..kSSkkkkkkSdk..',
    '..kSkbBBBBnkdk..',
    '..kSkbBBBnnkdk..',
    '..kSSkkkkkkddk..',
    '..kkkkkkkkkkkk..',
    '................',
  ],
  sonar: [
    '.....kkkkkk.....',
    '...kkGGGGGGkk...',
    '..kGGkkkkkkGGk..',
    '.kGkkDDDDDDkkGk.',
    '.kGkDDDDDgDDkGk.',
    'kGkDDDDDDDgDDkGk',
    'kGkDDgDDDgDDDkGk',
    'kGkDDDDDgDDDDkGk',
    'kGkDDDDgDDDDDkGk',
    'kGkDDDDDDDDgDkGk',
    'kGkDDDDDDDDDDkGk',
    '.kGkDDDgDDDDkGk.',
    '.kGkkDDDDDDkkGk.',
    '..kGGkkkkkkGGk..',
    '...kkGGGGGGkk...',
    '.....kkkkkk.....',
  ],
  tool: [
    '................',
    '..kk............',
    '.krrk......kkk..',
    'krkkrk....kSSSk.',
    'krk.krk..kSkkSk.',
    '.k...krkkSk..k..',
    '......krSk......',
    '......kSrk......',
    '.....kSkkrk.....',
    '....kSk..krk....',
    '...kSk....krk...',
    '..kSk......krk..',
    '.kdk........krk.',
    'kddk.........krk',
    'kdk...........kk',
    '.k..............',
  ],
};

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
  return <canvas ref={ref} aria-hidden className="block shrink-0 [image-rendering:pixelated]" />;
}

export const GearIcon = ({ gear, scale = 2 }: { gear: GearId; scale?: number }) => (
  <Picture id={gear} scale={scale} paint={() => stamp(GEAR_ART[gear])} />
);

const SMALL = 22;
/** Fits every find into the same square. Big animals get smaller, unknown ones are a shadow. */
function paintSmall(id: FindId, known: boolean): Pixels {
  const full = paintFind(id);
  const k = Math.max(1, full.w / SMALL, full.h / SMALL);
  const p = new Pixels(SMALL, SMALL);
  const [w, h] = [Math.floor(full.w / k), Math.floor(full.h / k)];
  const [x0, y0] = [(SMALL - w) >> 1, (SMALL - h) >> 1];
  const shadow: RGB = mixRgb(INK, R.fur[3], 0.75);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [fx, fy] = [Math.floor(x * k), Math.floor(y * k)];
      if (full.alpha(fx, fy)) p.set(x0 + x, y0 + y, known ? full.at(fx, fy) : shadow);
    }
  return p;
}
export const FindIcon = ({
  id,
  known,
  scale = 2,
}: {
  id: FindId;
  known: boolean;
  scale?: number;
}) => <Picture id={`${id}${known}`} scale={scale} paint={() => paintSmall(id, known)} />;
