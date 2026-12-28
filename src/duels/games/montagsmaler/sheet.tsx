'use client';

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';

import { cn } from '@/lib/utils';

import { INKS, OUTLINE, SHEET_COLOR } from './colors';
import {
  decodePoints,
  ERASER,
  MAX_STROKE,
  movePen,
  penData,
  type Pen,
  type Point,
  SHEET,
  startPen,
  type Stroke,
} from './strokes';

/** One coarse pixel covers this many units of the sheet. */
const PIXEL = 2;
const WIDTH = SHEET.width / PIXEL;
const HEIGHT = SHEET.height / PIXEL;

/** Thickness in pixels by `Stroke.s`. The eraser is wider. */
export const THICKNESS = [2, 4, 8] as const;

function dab(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const r = size / 2;
  for (let row = 0; row < size; row++) {
    const dy = row + 0.5 - r;
    const half = Math.max(1, Math.round(Math.sqrt(Math.max(0, r * r - dy * dy))));
    ctx.fillRect(Math.round(x) - half, Math.round(y - r) + row, half * 2, 1);
  }
}

function paint(ctx: CanvasRenderingContext2D, stroke: Stroke, from = 0) {
  const points = decodePoints(stroke.d.slice(from));
  const size = (THICKNESS[stroke.s] ?? 2) * (stroke.c === ERASER ? 2 : 1);
  ctx.fillStyle = INKS[stroke.c] ?? OUTLINE;
  let last = points[0];
  if (!last) return;
  dab(ctx, last.x / PIXEL, last.y / PIXEL, size);
  for (const point of points.slice(1)) {
    const dx = (point.x - last.x) / PIXEL;
    const dy = (point.y - last.y) / PIXEL;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / (size > 4 ? 2 : 1)));
    for (let i = 1; i <= steps; i++) {
      dab(ctx, last.x / PIXEL + (dx * i) / steps, last.y / PIXEL + (dy * i) / steps, size);
    }
    last = point;
  }
}

const sameInk = (a: Stroke, b: Stroke) => a.c === b.c && a.s === b.s;

/** Brings the canvas from `old` to `strokes`. Only paints what is new, if nothing went away. */
function update(ctx: CanvasRenderingContext2D, old: readonly Stroke[], strokes: readonly Stroke[]) {
  const last = old.length - 1;
  const grown = old.every((stroke, i) => {
    const now = strokes[i];
    if (!now || !sameInk(stroke, now)) return false;
    if (now === stroke || now.d === stroke.d) return true;
    // The newest point of a stroke still moves while the finger is down.
    return i === last && now.d.startsWith(stroke.d.slice(0, -4));
  });
  if (!grown) {
    ctx.fillStyle = SHEET_COLOR;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    strokes.forEach((stroke) => paint(ctx, stroke));
    return;
  }
  strokes.forEach((stroke, i) => {
    const before = old[i];
    if (!before) paint(ctx, stroke);
    else if (before.d !== stroke.d) paint(ctx, stroke, Math.max(0, before.d.length - 8));
  });
}

export interface SheetHandle {
  /** All strokes, including the one under the finger. */
  current: () => Stroke[];
}

/**
 * The sheet of paper. With `pen` people can draw on it: with a finger, a mouse or the arrow keys
 * (space puts the pen down and lifts it).
 */
export function Sheet({
  strokes,
  pen,
  label,
  className,
  ref,
}: {
  strokes: readonly Stroke[];
  pen?: { color: number; size: number; full: boolean; onStroke: (pieces: Stroke[]) => void };
  label: string;
  className?: string;
  ref?: Ref<SheetHandle>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = useRef<readonly Stroke[] | null>(null);
  const live = useRef<{ pieces: Stroke[]; pen: Pen; id: number } | null>(null);
  const [cursor, setCursor] = useState<(Point & { down: boolean }) | null>(null);

  const withLive = (): Stroke[] => {
    const now = live.current;
    if (!now) return [...strokes];
    return [...strokes, ...now.pieces.slice(0, -1), { ...now.pieces.at(-1)!, d: penData(now.pen) }];
  };

  const show = (next: readonly Stroke[]) => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    if (!shown.current) {
      ctx.fillStyle = SHEET_COLOR;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
    update(ctx, shown.current ?? [], next);
    shown.current = next;
  };

  useImperativeHandle(ref, () => ({ current: withLive }));
  useEffect(() => {
    show(withLive());
  });

  const begin = (point: Point, id: number) => {
    if (!pen || pen.full || live.current) return false;
    live.current = {
      pen: startPen(point),
      pieces: [{ c: pen.color, s: pen.size, d: '' }],
      id,
    };
    show(withLive());
    return true;
  };

  const move = (points: readonly Point[]) => {
    const now = live.current;
    if (!now || !pen) return;
    for (const point of points) {
      now.pen = movePen(now.pen, point);
      const data = penData(now.pen);
      if (data.length > MAX_STROKE - 16) {
        now.pieces[now.pieces.length - 1] = { ...now.pieces.at(-1)!, d: data };
        now.pieces.push({ c: now.pieces[0]!.c, s: now.pieces[0]!.s, d: '', j: true });
        now.pen = startPen(now.pen.line.at(-1) ?? now.pen.last);
      }
    }
    show(withLive());
  };

  const end = () => {
    if (!live.current) return;
    const pieces = withLive().slice(strokes.length);
    live.current = null;
    pen?.onStroke(pieces);
  };

  const at = (event: { clientX: number; clientY: number }): Point => {
    const box = canvas.current!.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * SHEET.width,
      y: ((event.clientY - box.top) / box.height) * SHEET.height,
    };
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = event.shiftKey ? 3 : 10;
    const spot = cursor ?? { x: SHEET.width / 2, y: SHEET.height / 2, down: false };
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (event.repeat) return;
      if (spot.down) end();
      const down = !spot.down && begin(spot, -1);
      setCursor({ ...spot, down });
      return;
    }
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
      event.key
    ];
    if (!by) return;
    event.preventDefault();
    const next = {
      x: Math.min(SHEET.width, Math.max(0, spot.x + by[0]! * step)),
      y: Math.min(SHEET.height, Math.max(0, spot.y + by[1]! * step)),
      down: spot.down,
    };
    if (spot.down) move([next]);
    setCursor(next);
  };

  return (
    <div
      className={cn('relative size-full border-[3px]', className)}
      style={{ borderColor: OUTLINE }}
    >
      <canvas
        ref={canvas}
        width={WIDTH}
        height={HEIGHT}
        role={pen ? 'application' : 'img'}
        aria-label={label}
        tabIndex={pen ? 0 : undefined}
        className={cn(
          'block size-full [image-rendering:pixelated]',
          pen &&
            'cursor-crosshair touch-none select-none focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-white',
        )}
        onKeyDown={pen && onKeyDown}
        onBlur={
          pen &&
          (() => {
            if (cursor?.down) end();
            setCursor(null);
          })
        }
        onPointerDown={
          pen &&
          ((event) => {
            if (event.button !== 0) return;
            if (cursor?.down) end();
            setCursor(null);
            if (begin(at(event), event.pointerId)) {
              event.currentTarget.setPointerCapture(event.pointerId);
            }
          })
        }
        onPointerMove={
          pen &&
          ((event) => {
            if (live.current?.id !== event.pointerId) return;
            const all = event.nativeEvent.getCoalescedEvents?.() ?? [];
            move((all.length > 0 ? all : [event]).map(at));
          })
        }
        onPointerUp={pen && ((event) => live.current?.id === event.pointerId && end())}
        onPointerCancel={pen && ((event) => live.current?.id === event.pointerId && end())}
      />
      {cursor && (
        <span
          aria-hidden
          className="pointer-events-none absolute size-4 -translate-1/2 border-2 border-white outline-2"
          style={{
            left: `${(cursor.x / SHEET.width) * 100}%`,
            top: `${(cursor.y / SHEET.height) * 100}%`,
            backgroundColor: cursor.down ? OUTLINE : 'transparent',
            outlineColor: OUTLINE,
          }}
        />
      )}
    </div>
  );
}
