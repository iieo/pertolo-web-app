'use client';

import { useEffect, useRef } from 'react';

import { PixelPerson } from '@/components/pixel';
import { Pixels } from '@/components/pixel/art/pixels';

import {
  HELPER_LOOKS,
  paintCottage,
  paintIcon,
  paintLamp,
  paintTower,
  paintWolf,
  suspectLook,
} from './art';
import type { BuildingKind, HelperId, WolfKind } from './data';
import { toCanvas } from './flat';
import type { Suspect } from './types';
import { spriteOf } from './view';

/** First frame of a sprite as a small picture. Decoration, the text next to it says the same. */
export function Sprite({
  name,
  scale = 1,
  className,
}: {
  name: string;
  scale?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const { paint, frames } = iconOf(name) ?? spriteOf(name);
    const sheet = toCanvas(paint());
    canvas.width = sheet.width / frames;
    canvas.height = sheet.height;
    canvas.style.width = `${canvas.width * scale}px`;
    canvas.getContext('2d')?.drawImage(sheet, 0, 0);
  }, [name, scale]);
  return (
    <canvas
      ref={ref}
      width={1}
      height={1}
      aria-hidden="true"
      className={`max-h-full max-w-full object-contain [image-rendering:pixelated] ${className ?? ''}`}
    />
  );
}

const ICONS = ['torch', 'bell', 'wood', 'oil'] as const;
const iconOf = (name: string) => {
  const icon = ICONS.find((i) => i === name);
  return icon && { paint: () => paintIcon(icon), frames: 1 };
};

export const buildingSprite = (kind: BuildingKind, level = 1) =>
  kind === 'fence' ? `fence:${level}:0` : `build:${kind}:${level}:on`;
export const wolfSprite = (kind: WolfKind) => `wolf:${kind}:run`;

export function HelperPicture({ who, scale = 1.5 }: { who: HelperId; scale?: number }) {
  return <PixelPerson seed={who} look={HELPER_LOOKS[who]} scale={scale} />;
}
export function SuspectPicture({ suspect, scale = 1.5 }: { suspect: Suspect; scale?: number }) {
  return <PixelPerson seed={suspect.look} look={suspectLook(suspect)} scale={scale} />;
}

/** Lantern light in front of a dark forest, with one wolf that does not dare to come closer. */
export function Illustration() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const p = new Pixels(112, 112);
    p.fill((x, y) => {
      const d = Math.hypot((x - 38) / 1.15, y - 74) / 46;
      const lit = d < 1 ? Math.ceil((1 - d) * 4) / 4 : 0;
      if (y < 52 + ((x * 7) % 11) - (x % 17 > 8 ? 5 : 0)) return [24, 22, 52];
      return [30 + lit * 120, 44 + lit * 82, 58 + lit * 6];
    });
    p.blit(paintCottage(0, 3), -4, 42);
    p.blit(paintTower(2), 66, 14);
    p.blit(paintLamp(1, true), 38, 50);
    const wolf = paintWolf('grey', 'wind');
    const first = new Pixels(wolf.w / 4, wolf.h);
    for (let y = 0; y < first.h; y++)
      for (let x = 0; x < first.w; x++) {
        const alpha = wolf.alpha(first.w - 1 - x, y);
        if (alpha) first.set(x, y, wolf.at(first.w - 1 - x, y), alpha);
      }
    p.blit(first, 64, 74);
    const sheet = toCanvas(p);
    canvas.width = p.w;
    canvas.height = p.h;
    canvas.getContext('2d')?.drawImage(sheet, 0, 0);
  }, []);
  return (
    <canvas
      ref={ref}
      width={112}
      height={112}
      aria-hidden="true"
      className="aspect-square w-full [image-rendering:pixelated]"
    />
  );
}
