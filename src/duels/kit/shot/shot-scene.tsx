'use client';

import { type PointerEvent, type ReactNode, useEffect, useMemo, useRef } from 'react';

import {
  type ArenaPose,
  ArenaScene,
  type ArenaSceneProps,
  type ArenaThing,
  type ScreenPoint,
  type StagePointer,
  type StageStatus,
} from '@/components/pixel';

import { AWAY } from './away';

export type Drive = NonNullable<ArenaSceneProps['drive']>;

/**
 * The 3D board of a shot game in the space of its parent. `draw` paints a thing seen from straight
 * above and `ground` the board itself, for devices without WebGL.
 */
export function ShotScene({
  ground,
  draw,
  margin = 1,
  flat = false,
  children,
  onReady,
  things,
  rolling = true,
  ...rest
}: Omit<ArenaSceneProps, 'fallback' | 'onStatus'> & {
  ground: ReactNode;
  draw: (thing: ArenaThing) => ReactNode;
  /** Units around the board in the flat drawing. */
  margin?: number;
  /** Always uses the flat drawing, for games that have to move even with reduced motion. */
  flat?: boolean;
  /** false while nothing can come back from `AWAY`, parked things are not drawn then. */
  rolling?: boolean;
  children?: ReactNode;
  onReady?: (status: StageStatus) => void;
}) {
  const { onAnchors } = rest;
  // Parked things cost as much as visible ones
  const shown = useMemo(
    () =>
      things.map((thing) =>
        thing.x >= AWAY && (!rolling || thing.kind === 'dot') ? { ...thing, hidden: true } : thing,
      ),
    [things, rolling],
  );
  const scene = { ...rest, things: shown };
  // The drawing is also there while the 3D board loads. Once that has said where things are, the
  // drawing on its way out must not overrule it.
  const from3D = useRef(false);
  const fromDrawing = useRef<Record<string, ScreenPoint> | null>(null);
  const board = (
    <FlatBoard
      {...scene}
      ground={ground}
      draw={draw}
      margin={margin}
      onAnchors={(anchors) => {
        fromDrawing.current = anchors;
        if (flat || !from3D.current) onAnchors?.(anchors);
      }}
    />
  );
  return (
    <div className="relative h-full min-h-0 w-full min-w-0 overflow-hidden rounded-lg border-4 border-[#221a2c] bg-[#221a2c]">
      {flat ? (
        board
      ) : (
        <ArenaScene
          {...scene}
          onAnchors={(anchors) => {
            from3D.current = true;
            onAnchors?.(anchors);
          }}
          onStatus={(status) => {
            if (status === 'fallback') {
              from3D.current = false;
              if (fromDrawing.current) onAnchors?.(fromDrawing.current);
            }
            onReady?.(status);
          }}
          fallback={board}
        />
      )}
      {children}
    </div>
  );
}

function FlatBoard({
  board,
  things,
  drive,
  onPointer,
  onAnchors,
  ground,
  draw,
  margin,
}: ArenaSceneProps & {
  ground: ReactNode;
  draw: (thing: ArenaThing) => ReactNode;
  margin: number;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const nodes = useRef(new Map<string, SVGGElement>());
  const w = board.width + margin * 2;
  const d = board.depth + margin * 2;

  useEffect(() => {
    if (!drive) return;
    let last = performance.now();
    let id = 0;
    const set = (key: string, pose: Partial<ArenaPose>) => {
      const node = nodes.current.get(key);
      if (node) node.setAttribute('transform', place(pose));
    };
    const loop = (now: number) => {
      drive(Math.min(0.1, (now - last) / 1000), set);
      last = now;
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [drive]);

  const anchorsRef = useRef(onAnchors);
  const thingsRef = useRef(things);
  useEffect(() => {
    anchorsRef.current = onAnchors;
    thingsRef.current = things;
  });
  useEffect(() => {
    const node = svg.current;
    if (!node) return;
    const observer = new ResizeObserver(() => {
      const matrix = node.getScreenCTM();
      if (!matrix || !anchorsRef.current) return;
      const box = node.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) return;
      const anchors: Record<string, ScreenPoint> = {};
      for (const { id, x, z } of thingsRef.current) {
        const p = new DOMPoint(x, z).matrixTransform(matrix);
        anchors[id] = { x: p.x - box.left, y: p.y - box.top };
      }
      anchorsRef.current(anchors);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const point = (phase: StagePointer['phase']) => (e: PointerEvent<SVGSVGElement>) => {
    const matrix = e.currentTarget.getScreenCTM();
    if (!matrix || !onPointer) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    if (phase === 'down') e.currentTarget.setPointerCapture(e.pointerId);
    onPointer({ phase, pointerId: e.pointerId, x: p.x, z: p.y, id: null });
  };

  return (
    <svg
      ref={svg}
      aria-hidden
      viewBox={`${-w / 2} ${-d / 2} ${w} ${d}`}
      className="absolute inset-0 h-full w-full touch-none"
      onPointerDown={point('down')}
      onPointerMove={point('move')}
      onPointerUp={point('up')}
      onPointerCancel={point('cancel')}
    >
      {ground}
      {things.map((thing) =>
        thing.hidden ? null : (
          <g
            key={thing.id}
            transform={place(thing)}
            ref={(node) => {
              if (node) nodes.current.set(thing.id, node);
              else nodes.current.delete(thing.id);
            }}
          >
            {draw(thing)}
          </g>
        ),
      )}
    </svg>
  );
}

const place = ({ x = 0, z = 0, turn = 0 }: Partial<ArenaPose>) =>
  `translate(${x} ${z}) rotate(${(-turn * 180) / Math.PI})`;
