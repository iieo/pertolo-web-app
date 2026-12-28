'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { PixelStage, type StageStatus } from '@/components/pixel';
import type { ScreenPoint, StageStats } from '@/components/pixel';
import { useGridNav } from '@/duels/kit/use-grid-nav';
import { cn } from '@/lib/utils';

import { FIELD } from './art';
import { CELLS, COLS, ROWS } from './data';
import { colOf, rowOf } from './field';
import { FlatPainter } from './flat';
import { drawMarks, type Marks } from './overlay';
import type { Eye, VillageState } from './scene';
import type { Run } from './types';
import { Plane } from './view';

const load = () => import('./scene');

export interface Inset {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Holds both pictures. The game asks it for a new one, React only knows its size. */
export class Screen {
  readonly eye: Eye = { show: null };
  plane: Plane | null = null;
  marks: CanvasRenderingContext2D | null = null;
  flat: { painter: FlatPainter; left: number; top: number } | null = null;

  setPlane(plane: Plane) {
    this.plane = plane;
  }
  setMarks(marks: CanvasRenderingContext2D | null) {
    this.marks = marks;
  }
  setFlat(flat: Screen['flat']) {
    this.flat = flat;
  }

  paint(run: Run, marks: Marks, time: number, calm: boolean): void {
    const { plane, flat } = this;
    if (flat && plane) flat.painter.paint(run, plane.flip, flat.left, flat.top, calm ? 0 : time);
    else this.eye.show?.(run);
    if (this.marks && plane) drawMarks(this.marks, run, plane, marks, time, calm);
  }
}

/** The picture of the village behind everything, with the marks above it. */
export function VillagePicture({
  run,
  flip,
  screen,
  inset,
  daylight,
  calm,
  onPlane,
  onStats,
}: {
  run: Run;
  flip: boolean;
  screen: Screen;
  inset: Inset;
  daylight: number;
  calm: boolean;
  onPlane: (plane: Plane) => void;
  onStats?: (stats: StageStats) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const marks = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<StageStatus>('loading');
  const [state, setState] = useState<VillageState>({ run, flip, eye: screen.eye });
  if (state.run !== run || state.flip !== flip) setState({ run, flip, eye: screen.eye });

  const shown = status !== 'loading';
  const show = useCallback(
    (plane: Plane) => {
      screen.setPlane(plane);
      if (shown) onPlane(plane);
    },
    [onPlane, screen, shown],
  );
  // Nothing may happen in the village before it can be seen.
  useEffect(() => {
    if (shown && screen.plane) onPlane(screen.plane);
  }, [onPlane, screen, shown]);

  useEffect(() => {
    const canvas = marks.current;
    const area = box.current;
    if (!canvas || !area) return;
    const size = () => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(area.clientWidth * ratio);
      canvas.height = Math.round(area.clientHeight * ratio);
      screen.setMarks(canvas.getContext('2d'));
      if (shown && screen.plane) onPlane(screen.plane);
    };
    size();
    const observer = new ResizeObserver(size);
    observer.observe(area);
    return () => observer.disconnect();
  }, [onPlane, screen, shown]);

  return (
    <div ref={box} className="absolute inset-0 overflow-hidden">
      <PixelStage
        load={load}
        state={state}
        daylight={daylight}
        inset={inset}
        still={calm}
        onStatus={setStatus}
        onStats={onStats}
        onAnchors={({ a, b, c, d }: Record<string, ScreenPoint>) => {
          if (a && b && c && d) show(new Plane([a, b, c, d], flip));
        }}
        fallback={
          status === 'fallback' ? (
            <FlatVillage flip={flip} inset={inset} screen={screen} onPlane={show} />
          ) : undefined
        }
      />
      <canvas
        ref={marks}
        aria-hidden="true"
        className={cn('pointer-events-none absolute inset-0 size-full', !shown && 'opacity-0')}
      />
    </div>
  );
}

function FlatVillage({
  flip,
  inset,
  screen,
  onPlane,
}: {
  flip: boolean;
  inset: Inset;
  screen: Screen;
  onPlane: (plane: Plane) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { top, right, bottom, left } = inset;
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const painter = new FlatPainter(context);
    const size = () => {
      const { clientWidth, clientHeight } = canvas;
      const w = flip ? ROWS : COLS;
      const h = flip ? COLS : ROWS;
      const free = { w: clientWidth - left - right, h: clientHeight - top - bottom };
      const scale = Math.max(
        0.2,
        Math.min(free.w / ((w + 0.9) * FIELD), free.h / ((h + 0.9) * FIELD)),
      );
      canvas.width = Math.ceil(clientWidth / scale);
      canvas.height = Math.ceil(clientHeight / scale);
      const x = Math.round((left + (free.w - w * FIELD * scale) / 2) / scale);
      const y = Math.round((top + (free.h - h * FIELD * scale) / 2) / scale);
      screen.setFlat({ painter, left: x, top: y });
      const [x0, y0] = [x * scale, y * scale];
      const [x1, y1] = [x0 + w * FIELD * scale, y0 + h * FIELD * scale];
      onPlane(
        new Plane(
          [
            { x: x0, y: y0 },
            { x: x1, y: y0 },
            { x: x1, y: y1 },
            { x: x0, y: y1 },
          ],
          flip,
        ),
      );
    };
    size();
    const observer = new ResizeObserver(size);
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      screen.setFlat(null);
    };
  }, [bottom, flip, left, onPlane, right, screen, top]);
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="absolute inset-0 size-full [image-rendering:pixelated]"
    />
  );
}

const TARGET = 44;

/** One real button per field, exactly above the picture. The arrow keys follow the picture. */
export function Fields({
  plane,
  offset,
  room,
  label,
  labels,
  onField,
}: {
  plane: Plane | null;
  offset: { x: number; y: number };
  /** Size of the free area, no button reaches beyond it. */
  room: { width: number; height: number };
  label: string;
  labels: readonly string[];
  /** Fields of the board as fractions. `cell` is the button that was hit. */
  onField: (x: number, y: number, cell: number) => void;
}) {
  const flip = plane?.flip ?? false;
  const rows = flip ? COLS : ROWS;
  const cols = flip ? ROWS : COLS;
  const { cellProps } = useGridNav(rows, cols, [rows >> 1, cols >> 1]);
  if (!plane) return null;

  const press = (e: React.MouseEvent, cell: number) => {
    e.stopPropagation();
    // The keyboard has no place, it means the middle of the field.
    if (e.detail === 0) return onField(colOf(cell), rowOf(cell), cell);
    const p = plane.board(e.clientX, e.clientY);
    onField(p.x, p.y, cell);
  };

  return (
    <div role="group" aria-label={label}>
      {Array.from({ length: CELLS }, (_, i) => {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const [x, y] = flip ? [row, col] : [col, row];
        const at = y * COLS + x;
        const [d, e] = flip ? [0, 0.5] : [0.5, 0];
        let left = plane.screen(x - d, y - e).x - offset.x;
        let right = plane.screen(x + d, y + e).x - offset.x;
        let top = plane.screen(x - e, y - d).y - offset.y;
        let bottom = plane.screen(x + e, y + d).y - offset.y;
        // Fields lie side by side, only the ones at the edge have room to become easier to hit.
        if (col === 0) left = Math.min(left, Math.max(0, right - TARGET));
        if (col === cols - 1) right = Math.max(right, Math.min(room.width, left + TARGET));
        if (row === 0) top = Math.min(top, Math.max(0, bottom - TARGET));
        if (row === rows - 1) bottom = Math.max(bottom, Math.min(room.height, top + TARGET));
        return (
          <button
            key={at}
            type="button"
            aria-label={labels[at]}
            {...cellProps(row, col)}
            onClick={(event) => press(event, at)}
            className={cn(
              'absolute touch-manipulation focus-visible:z-10 focus-visible:outline-3 focus-visible:-outline-offset-2 focus-visible:outline-(--px-moon)',
            )}
            style={{
              left,
              top,
              width: right - left,
              height: bottom - top,
            }}
          />
        );
      })}
    </div>
  );
}
