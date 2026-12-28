'use client';

import { useEffect, useRef } from 'react';

import { hash, Pixels } from '@/components/pixel/art/pixels';

import { shade } from './art/brush';
import { sheetOf, toCanvas } from './art/canvas';
import { FLOATS, foeSize, paintFoe } from './art/foes';
import { HERO_H, HERO_W, LANTERN, paintHero } from './art/heroes';
import { paintProp, propFrames } from './art/props';
import { FLOOR, HERO_X, HOVER, PROP_X, slotX, texel, type VaultView } from './view';

const WALL = ['timber', 'tileMoss', 'fur'] as const;

function paintRoom(w: number, h: number, chapter: number): Pixels {
  const p = new Pixels(w, h);
  const floor = Math.round(h * 0.6);
  return p.fill((x, y) => {
    if (y < floor) {
      const row = Math.floor(y / 8);
      const px = x + (row % 2) * 8;
      const joint = y % 8 === 7 || px % 16 === 15;
      const arch = (x + 20) % 72;
      const inside = arch > 26 && arch < 58 && y > floor - 46 + Math.abs(arch - 42) ** 2 / 24;
      if (inside) return shade('iron', 0);
      const tone = 1.4 + hash(Math.floor(px / 16), row, 3) * 1.1;
      return shade(
        joint ? 'iron' : hash(Math.floor(px / 16), row, 9) > 0.8 ? WALL[chapter]! : 'stone',
        joint ? 0 : tone,
      );
    }
    const row = Math.floor((y - floor) / 7);
    const px = x + (row % 2) * 13;
    if ((y - floor) % 7 === 0 || px % 26 === 0) return shade('stone', 0);
    return shade('stone', 1.6 + hash(Math.floor(px / 26), row, 6));
  });
}

/** Only the last room is kept: its size changes with the window and with the enemies. */
let lastRoom: { key: string; canvas: HTMLCanvasElement } | null = null;
function roomOf(w: number, h: number, chapter: number): HTMLCanvasElement {
  const key = `${w}:${h}:${chapter}`;
  if (lastRoom?.key !== key) lastRoom = { key, canvas: toCanvas(paintRoom(w, h, chapter)) };
  return lastRoom.canvas;
}

/** The vault without WebGL, drawn by hand. Also stands there until the scene has loaded. */
export function FlatScene({
  view,
  box,
  still,
}: {
  view: VaultView;
  box: { left: number; top: number; width: number; height: number };
  still: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { left, top, width, height } = box;
  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext('2d');
    if (!canvas || !c || width < 8 || height < 8) return;
    const size = texel(
      width,
      height,
      view.foes.map((f) => f.id),
    );
    const w = (canvas.width = Math.ceil(width / size));
    const h = (canvas.height = Math.ceil(height / size));
    const room = roomOf(w, h, view.chapter);
    const dark = document.createElement('canvas');
    dark.width = w;
    dark.height = h;
    const foot = Math.round(h * FLOOR);
    const draw = (time: number) => {
      const f = Math.floor(time / 600) % 2;
      const sprite = (sheet: HTMLCanvasElement, sw: number, sh: number, x: number, y: number) =>
        c.drawImage(sheet, f * sw, 0, sw, sh, Math.round(x - sw / 2), Math.round(y - sh), sw, sh);
      c.drawImage(room, 0, 0);
      if (view.prop) {
        const { prop } = view;
        const sheet = sheetOf(`prop:${prop}`, () => paintProp(prop));
        const frames = propFrames(prop);
        const pw = sheet.width / frames;
        const x = Math.round(w * PROP_X - pw / 2);
        c.drawImage(
          sheet,
          (f % frames) * pw,
          0,
          pw,
          sheet.height,
          x,
          foot - sheet.height,
          pw,
          sheet.height,
        );
      }
      const hx = Math.round(w * HERO_X) - 15;
      const lit = view.light > 0;
      c.drawImage(
        sheetOf(`${view.hero}:${lit}`, () => paintHero(view.hero, lit)),
        f * HERO_W,
        0,
        HERO_W,
        HERO_H,
        hx,
        foot - HERO_H,
        HERO_W,
        HERO_H,
      );
      view.foes.forEach((foe, i) => {
        const s = foeSize(foe.id);
        const x = w * slotX(view.foes.length, i) - (foe.acts ? 9 : 0) + (foe.hurt ? 3 : 0);
        if (foe.marked) c.filter = 'brightness(1.35)';
        if (foe.hurt) c.filter = 'brightness(1.9)';
        sprite(
          sheetOf(`foe:${foe.id}`, () => paintFoe(foe.id)),
          s.w,
          s.h,
          x,
          foot - (FLOATS.has(foe.id) ? HOVER : 0),
        );
        c.filter = 'none';
      });
      const d = dark.getContext('2d')!;
      d.globalCompositeOperation = 'source-over';
      d.clearRect(0, 0, w, h);
      d.fillStyle = 'rgb(12 8 30 / 0.6)';
      d.fillRect(0, 0, w, h);
      d.globalCompositeOperation = 'destination-out';
      const lx = hx + LANTERN.x;
      const ly = foot - LANTERN.y;
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        d.fillStyle = `rgb(0 0 0 / 0.34)`;
        d.beginPath();
        d.arc(lx, ly, (18 + view.light * 17) * (1 - i / steps), 0, 7);
        d.fill();
      }
      c.drawImage(dark, 0, 0);
    };
    draw(0);
    if (still) return;
    const timer = setInterval(() => draw(performance.now()), 300);
    return () => clearInterval(timer);
  }, [view, width, height, still]);
  return (
    <canvas
      ref={ref}
      width={1}
      height={1}
      aria-hidden="true"
      className="absolute [image-rendering:pixelated]"
      style={{ left, top, width, height }}
    />
  );
}
