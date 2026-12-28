'use client';

import { useEffect, useRef } from 'react';

import { paintBackdrop } from '@/components/pixel/art/backdrop';
import { R } from '@/components/pixel/art/palette';
import { hash, mixRgb, noise, Pixels, type RGB, step } from '@/components/pixel/art/pixels';
import { paintPerson } from '@/components/pixel/art/people';

import { FISH_W, paintFish } from './art';
import type { PlaceId, Season, Time, Weather } from './data';
import { ANGLER, type Eye, lengthOf, poseOf } from './pose';
import { ANGLER_LOOK, daylightOf, paintFloat } from './scenery';

const css = (c: RGB, a = 1) => `rgb(${c[0]} ${c[1]} ${c[2]} / ${a})`;
/** CSS pixels per texel. */
const PX = 3;

/** Draws `frame` about 20 times a second, or once per change when the picture stands still. */
function useCanvas(
  frame: (c: CanvasRenderingContext2D, w: number, h: number, time: number) => void,
  still: boolean,
  key: string,
) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(frame);
  const redraw = useRef<(() => void) | null>(null);
  useEffect(() => {
    latest.current = frame;
  });
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    let raf = 0;
    let last = 0;
    const draw = (now: number) => {
      if (!canvas.clientWidth || !canvas.clientHeight) return;
      const w = Math.max(40, Math.ceil(canvas.clientWidth / PX));
      const h = Math.max(40, Math.ceil(canvas.clientHeight / PX));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      context.imageSmoothingEnabled = false;
      context.clearRect(0, 0, w, h);
      latest.current(context, w, h, now / 1000);
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 48) return;
      last = now;
      draw(now);
    };
    redraw.current = () => draw(3000);
    if (still) draw(3000);
    else raf = requestAnimationFrame(loop);
    const sized = new ResizeObserver(() => still && draw(3000));
    sized.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      sized.disconnect();
      redraw.current = null;
    };
  }, [still, key]);
  return { ref, redraw };
}

const canvasClass = 'pointer-events-none absolute inset-0 size-full [image-rendering:pixelated]';

/** Rain, snow and fog in front of the lake. */
export function WeatherLayer({ sky, calm }: { sky: Weather; calm: boolean }) {
  const { ref } = useCanvas(
    (c, w, h, time) => {
      if (sky === 'rain' || sky === 'storm') {
        if (sky === 'storm') {
          c.fillStyle = 'rgb(18 20 46 / 0.12)';
          c.fillRect(0, 0, w, h);
          // A soft glow far away, never a hard flash.
          const beat = time % 11;
          if (!calm && beat < 0.9) {
            c.fillStyle = `rgb(200 210 255 / ${Math.sin((beat / 0.9) * Math.PI) * 0.16})`;
            c.fillRect(0, 0, w, h * 0.5);
          }
        }
        c.fillStyle = css(step(R.water, 5), 0.45);
        const count = Math.round((w * h) / (sky === 'storm' ? 320 : 520));
        for (let i = 0; i < count; i++) {
          const speed = 0.9 + hash(i, 1) * 0.5;
          const y = ((hash(i, 2) + time * speed) % 1) * (h + 8) - 6;
          const x = (hash(i, 3) * (w + 30) - y * 0.12 + w) % w;
          c.fillRect(Math.round(x), Math.round(y), 1, sky === 'storm' ? 6 : 4);
        }
      } else if (sky === 'snow') {
        c.fillStyle = css(step(R.paper, 5), 0.85);
        const count = Math.round((w * h) / 420);
        for (let i = 0; i < count; i++) {
          const y = ((hash(i, 2) + time * (0.05 + hash(i, 1) * 0.06)) % 1) * h;
          const x = (hash(i, 3) * w + Math.sin(time * 0.6 + i) * 5 + w) % w;
          const size = i % 4 === 0 ? 2 : 1;
          c.fillRect(Math.round(x), Math.round(y), size, size);
        }
      } else if (sky === 'fog') {
        for (let i = 0; i < 9; i++) {
          const y = Math.round(h * (0.1 + i * 0.075));
          const x = Math.sin(time * 0.05 + i * 1.7) * w * 0.2;
          for (let k = 0; k < 4; k++) {
            c.fillStyle = css(step(R.ice, 3), 0.11 - k * 0.018);
            const wide = w * (1.1 - k * 0.14);
            c.fillRect(Math.round(w / 2 - wide / 2 + x), y - k * 4, Math.round(wide), 12 + k * 8);
          }
        }
      }
    },
    calm || sky === 'clear' || sky === 'cloudy',
    sky,
  );
  return <canvas ref={ref} aria-hidden className={canvasClass} />;
}

const toCanvas = (p: Pixels, frames = 1): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  canvas.width = p.w / frames;
  canvas.height = p.h;
  const context = canvas.getContext('2d')!;
  const image = context.createImageData(p.w, p.h);
  image.data.set(p.data);
  for (let i = 3; i < image.data.length; i += 4) if (image.data[i]) image.data[i] = 255;
  context.putImageData(image, 0, 0);
  return canvas;
};

/** The same lake as a flat picture, while the scene loads and on devices without WebGL. */
export function FlatLake({
  eye,
  place,
  season,
  time,
  sky,
  calm,
  inset,
}: {
  eye: Eye;
  place: PlaceId;
  season: Season;
  time: Time;
  sky: Weather;
  calm: boolean;
  inset: { top: number; right: number; bottom: number; left: number };
}) {
  const parts = useRef<Record<string, HTMLCanvasElement>>({});
  const light = Math.round(daylightOf(time, sky) * 12) / 12;
  const part = (key: string, paint: () => Pixels, frames = 1) =>
    (parts.current[key] ??= toCanvas(paint(), frames));
  const { ref, redraw } = useCanvas(
    (c, w, h, now) => {
      const { view } = eye;
      const [left, right] = [inset.left / PX, inset.right / PX];
      const [top, bottom] = [inset.top / PX, inset.bottom / PX];
      const free = { w: Math.max(50, w - left - right), h: Math.max(50, h - top - bottom) };
      const shore = Math.round(top + free.h * 0.44);
      const unit = Math.min(16, free.w / 6.6, free.h / 7);
      const dim = 0.34 + light * 0.66;
      const tone = (color: RGB) => css(mixRgb(step(R.sky, 0), color, dim));
      c.drawImage(
        part(`back-${w}-${h}-${light}-${shore}`, () => paintBackdrop(w, h, light, shore / h)),
        0,
        0,
      );
      c.drawImage(
        part(`lake-${w}-${h}-${light}-${shore}-${place}-${season}`, () =>
          new Pixels(w, h).fill((x, y) => {
            const edge = shore + 4 + Math.round(noise(x / 9, 1, 4) * 4);
            if (y < shore) return null;
            const land =
              season === 3 ? step(R.ice, 4) : step(place === 'cliff' ? R.stone : R.grass, 2);
            const color =
              y < edge
                ? land
                : y < edge + 3
                  ? step(R.sand, 3)
                  : step(R.water, 1.4 + noise(x / 16, y / 3, 6) * 1.5);
            return mixRgb(step(R.sky, 0), color, dim);
          }),
        ),
        0,
        0,
      );
      const at = (p: { x: number; y: number; z: number }) => ({
        x: Math.round(left + free.w / 2 + (p.x - 0.1) * unit),
        y: Math.round(shore + 5 + (p.z + 1.9) * unit * 0.62 - p.y * unit),
      });
      const pose = poseOf(view, now);
      for (let i = 0; i < 22; i++) {
        const y = shore + 14 + Math.round(hash(i, 5) * (h - shore - 16));
        const x = (hash(i, 6) * w + now * 2) % w;
        c.fillStyle = css(step(R.water, 4), 0.35);
        c.fillRect(Math.round(x), y, 4 + (i % 5), 1);
      }
      // Jetty
      const base = at({ x: ANGLER.x, y: 0, z: -2.2 });
      const end = at({ ...ANGLER, y: 0, z: ANGLER.z + 0.5 });
      const wide = Math.round(unit * 1.4);
      for (let y = base.y; y < end.y; y++) {
        c.fillStyle = tone(step(R.timber, y % 4 === 0 ? 1 : 3));
        c.fillRect(base.x - (wide >> 1), y, wide, 1);
      }
      c.fillStyle = tone(step(R.timber, 1));
      for (const side of [-1, 1])
        c.fillRect(base.x + side * (wide >> 1) - 1, end.y, 3, Math.round(unit * 0.5));

      for (const r of pose.rings) {
        const p = at(r);
        c.strokeStyle = css(step(R.water, 5), r.strength);
        c.beginPath();
        c.ellipse(p.x + 0.5, p.y + 0.5, r.size * unit, r.size * unit * 0.4, 0, 0, 7);
        c.stroke();
      }
      if (pose.shade) {
        const p = at(pose.shade);
        c.fillStyle = 'rgb(8 14 34 / 0.55)';
        c.beginPath();
        c.ellipse(p.x, p.y, (pose.shade.long * unit) / 2, (pose.shade.long * unit) / 7, 0, 0, 7);
        c.fill();
      }
      const angler = part('angler', () => paintPerson(ANGLER_LOOK, 'front', 'stand'), 2);
      const feet = at(ANGLER);
      const tall = Math.max(1, unit / 16);
      c.drawImage(
        angler,
        Math.round(feet.x - (angler.width * tall) / 2),
        Math.round(feet.y - angler.height * tall),
        angler.width * tall,
        angler.height * tall,
      );
      const spots = (
        list: readonly { x: number; y: number; z: number }[],
        color: RGB,
        size: number,
      ) => {
        c.fillStyle = css(color);
        for (const one of list) {
          const p = at(one);
          c.fillRect(p.x, p.y, size, size);
        }
      };
      spots(pose.rod, step(R.timber, 4), 2);
      spots(pose.line, step(R.paper, 5), 1);
      spots(pose.drops, step(R.water, 5), 2);
      if (pose.float) {
        const p = at(pose.float);
        c.drawImage(part('float', paintFloat), p.x - 2, p.y - 5);
      }
      if (pose.leap && view.fish) {
        const id = view.fish;
        const p = at(pose.leap);
        const k = (lengthOf(view.size) * unit) / FISH_W;
        const fish = part(`fish-${id}`, () => paintFish(id));
        c.save();
        c.translate(p.x, p.y);
        c.rotate(-pose.leap.turn);
        c.drawImage(
          fish,
          (-fish.width * k) / 2,
          (-fish.height * k) / 2,
          fish.width * k,
          fish.height * k,
        );
        c.restore();
      }
    },
    calm,
    `${place}-${season}-${time}-${sky}`,
  );
  useEffect(() => (calm ? eye.watch(() => redraw.current?.()) : undefined), [calm, eye, redraw]);
  return <canvas ref={ref} aria-hidden className={canvasClass} />;
}
