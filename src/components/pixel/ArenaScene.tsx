'use client';

import { type PointerEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { PixelStage, type StageStatus } from './PixelStage';
import { R } from './art/palette';
import type { ArenaPose, ArenaState } from './scenes/arena';
import type { SceneModule } from './scenes/types';
import type { Inset, ScreenPoint, StagePointer, StageStats } from './types';
import css from './ui/pixel.module.css';

const loadArena = () => import('./scenes/arena');

export interface ArenaSceneProps extends ArenaState {
  /** 0 night, 0.5 dusk, 1 day. */
  daylight?: number;
  inset?: Inset;
  /** Stops all motion except `drive`, as `prefers-reduced-motion` does. Can change at any time. */
  still?: boolean;
  /** For arenas with their own things. Has to keep its identity. */
  load?: () => Promise<SceneModule<ArenaState>>;
  onPick?: (id: string) => void;
  /** Aiming: points on the ground in units, the middle of the board is 0, 0. */
  onPointer?: (p: StagePointer) => void;
  onAnchors?: (anchors: Record<string, ScreenPoint>) => void;
  onStatus?: (status: StageStatus) => void;
  onStats?: (stats: StageStats) => void;
  /** Replaces the flat drawing that is shown without WebGL. */
  fallback?: ReactNode;
}

/** A board seen from above at an angle. Everything on it follows the state from outside. */
export function ArenaScene(props: ArenaSceneProps) {
  const {
    board,
    things,
    view,
    framing,
    smooth,
    drive,
    load = loadArena,
    onStatus,
    ...rest
  } = props;
  const [status, setStatus] = useState<StageStatus>('loading');
  const state = useMemo<ArenaState>(
    () => ({ board, things, view, framing, smooth, drive }),
    [board, things, view, framing, smooth, drive],
  );
  return (
    <>
      <PixelStage
        {...rest}
        load={load}
        state={state}
        onStatus={(s) => {
          setStatus(s);
          onStatus?.(s);
        }}
      />
      {status === 'fallback' && (rest.fallback ?? <FlatArena {...props} />)}
    </>
  );
}

const rgb = (c: readonly [number, number, number]) => `rgb(${c.join(' ')})`;

/** The same state from straight above as SVG, so a game stays playable without WebGL. */
function FlatArena({ board, things, drive, inset, onPick, onPointer }: ArenaSceneProps) {
  const nodes = useRef(new Map<string, SVGGElement>());
  const w = board.width + 1;
  const d = board.depth + 1;
  const surface = {
    grass: R.grass[2],
    green: R.grass[3],
    dirt: R.dirt[2],
    cobble: R.cobble[2],
    sand: R.sand[3],
    planks: R.timber[3],
    ice: R.ice[4],
    water: R.water[2],
    stone: R.cobble[3],
  }[board.surface];

  useEffect(() => {
    if (!drive) return;
    let last = performance.now();
    let id = 0;
    const move = (key: string, pose: Partial<ArenaPose>) => {
      const node = nodes.current.get(key);
      if (!node) return;
      const x = pose.x ?? Number(node.dataset.x);
      const z = pose.z ?? Number(node.dataset.z);
      node.dataset.x = String(x);
      node.dataset.z = String(z);
      node.setAttribute('transform', `translate(${x} ${z})`);
    };
    const loop = (now: number) => {
      drive(Math.min(0.1, (now - last) / 1000), move);
      last = now;
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [drive]);

  const point = (phase: StagePointer['phase']) => (e: PointerEvent<SVGSVGElement>) => {
    const matrix = e.currentTarget.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    const id = (e.target as Element).closest<SVGGElement>('[data-id]')?.dataset.id ?? null;
    if (phase === 'down') e.currentTarget.setPointerCapture(e.pointerId);
    if (phase === 'up' && id) onPick?.(id);
    onPointer?.({ phase, pointerId: e.pointerId, x: p.x, z: p.y, id });
  };

  return (
    <svg
      className={css.canvas}
      data-ready=""
      aria-hidden="true"
      viewBox={`${-w / 2} ${-d / 2} ${w} ${d}`}
      style={{
        inset: 'auto',
        top: inset?.top ?? 0,
        left: inset?.left ?? 0,
        width: `calc(100% - ${(inset?.left ?? 0) + (inset?.right ?? 0)}px)`,
        height: `calc(100% - ${(inset?.top ?? 0) + (inset?.bottom ?? 0)}px)`,
      }}
      onPointerDown={point('down')}
      onPointerMove={point('move')}
      onPointerUp={point('up')}
      onPointerCancel={point('cancel')}
    >
      <rect x={-w / 2} y={-d / 2} width={w} height={d} fill={rgb(R.timber[1])} />
      <rect
        x={-board.width / 2}
        y={-board.depth / 2}
        width={board.width}
        height={board.depth}
        fill={rgb(surface)}
      />
      {board.marks?.map((m, i) => {
        const fill = `rgb(${m.color
          .slice(0, 3)
          .map((v) => Math.round(v * 255))
          .join(' ')} / ${m.color[3]})`;
        return m.kind === 'square' ? (
          <rect
            key={i}
            x={m.x - m.rx}
            y={m.z - m.rz}
            width={m.rx * 2}
            height={m.rz * 2}
            fill={fill}
          />
        ) : (
          <ellipse key={i} cx={m.x} cy={m.z} rx={m.rx} ry={m.rz} fill={fill} />
        );
      })}
      {board.walls?.map((b, i) => (
        <rect
          key={i}
          x={b.x - b.w / 2}
          y={b.z - b.d / 2}
          width={b.w}
          height={b.d}
          fill={rgb(R[b.color ?? 'timber'][2])}
        />
      ))}
      {things.map((t) => {
        if (t.hidden) return null;
        const [tw, , td] = t.size ?? [0.6, 0.6, 0.6];
        const fill = rgb(t.kind === 'hole' ? R.iron[0] : R[t.color ?? 'cream'][3]);
        const look = {
          fill,
          stroke: rgb(t.highlighted ? R.honey[4] : R.iron[0]),
          strokeWidth: 0.08,
        };
        return (
          <g
            key={t.id}
            data-id={t.pickable ? t.id : undefined}
            data-x={t.x}
            data-z={t.z}
            transform={`translate(${t.x} ${t.z})`}
            ref={(node) => {
              if (node) nodes.current.set(t.id, node);
              else nodes.current.delete(t.id);
            }}
          >
            {t.kind === 'flag' ? (
              <path d="M0 0V-1L0.6 -0.75L0 -0.5" {...look} />
            ) : t.kind === 'block' || t.kind === 'ship' ? (
              <rect
                x={-tw / 2}
                y={-td / 2}
                width={tw}
                height={td}
                transform={`rotate(${(-(t.turn ?? 0) * 180) / Math.PI})`}
                {...look}
              />
            ) : (
              <circle r={tw / 2} {...look} />
            )}
          </g>
        );
      })}
    </svg>
  );
}
