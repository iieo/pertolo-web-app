'use client';

import { type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import type { Stage } from './engine/stage';
import { StageLoadingHint } from './loading-hint';
import { PixelBackdrop } from './PixelBackdrop';
import type { SceneHandle, SceneModule } from './scenes/types';
import type { Inset, ScreenPoint, StagePointer, StageStats } from './types';
import css from './ui/pixel.module.css';

export type StageStatus = 'loading' | 'ready' | 'fallback';

export interface PixelStageProps<S> {
  /** Loads the scene, for example `() => import('./my-scene')`. Has to keep its identity. */
  load: () => Promise<SceneModule<S>>;
  state: S;
  /** 0 night to 1 day, changes run softly. */
  daylight?: number;
  /** Area covered by controls, in CSS pixels. The scene moves its subject into the free part. */
  inset?: Inset;
  /** Stops all motion, as `prefers-reduced-motion` does on its own. Can change at any time. */
  still?: boolean;
  onPick?: (id: string) => void;
  onPointer?: (p: StagePointer) => void;
  /** Places of things in CSS pixels, after every change of the layout. */
  onAnchors?: (anchors: Record<string, ScreenPoint>) => void;
  onStatus?: (status: StageStatus) => void;
  onStats?: (stats: StageStats) => void;
  /** Shown behind the scene while it loads, and instead of it without WebGL. */
  fallback?: ReactNode;
}

const reducedMotion = '(prefers-reduced-motion: reduce)';

/**
 * Mounts a three.js scene as decoration. It fills its positioned parent, loads after the page is
 * there, sleeps when nobody sees it, and shows a painted picture when WebGL is missing.
 */
export function PixelStage<S>(props: PixelStageProps<S>) {
  const { load, state, daylight = 1, inset, still = false } = props;
  const loadingHint = useContext(StageLoadingHint);
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  const live = useRef<{ stage: Stage; scene: SceneHandle<S>; relayout: () => void } | null>(null);
  const [status, setStatus] = useState<StageStatus>('loading');
  const [attempt, setAttempt] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [settled, setSettled] = useState(false);
  const motionless = still || reduced;
  const quiet = useRef(motionless);
  const insetKey = `${inset?.top ?? 0},${inset?.right ?? 0},${inset?.bottom ?? 0},${inset?.left ?? 0}`;

  useEffect(() => {
    latest.current = props;
    quiet.current = motionless;
  });

  useEffect(() => {
    const query = window.matchMedia(reducedMotion);
    const read = () => setReduced(query.matches);
    read();
    query.addEventListener('change', read);
    return () => query.removeEventListener('change', read);
  }, []);

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    let gone = false;
    let stage: Stage | null = null;
    let scene: SceneHandle<S> | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let settling: ReturnType<typeof setTimeout> | undefined;
    let layoutRun = 0;
    const { onPick, onPointer, onStats } = latest.current;
    const canvas = document.createElement('canvas');
    canvas.className = css.canvas ?? '';
    canvas.setAttribute('aria-hidden', 'true');
    if (!onPick && !onPointer) canvas.style.pointerEvents = 'none';

    const report = () => {
      const anchors = scene?.anchors?.();
      if (anchors) latest.current.onAnchors?.(anchors);
    };
    const layout = async () => {
      if (!stage || !scene) return;
      const run = ++layoutRun;
      const wait = scene.layout?.(stage.free, latest.current.inset ?? {});
      report();
      await wait;
      if (!gone && run === layoutRun) report();
    };
    const relayout = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void layout(), 120);
    };

    let onScreen = true;
    const wake = () => stage?.setRunning(onScreen && !document.hidden);
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      wake();
    });
    const sized = new ResizeObserver(() => {
      if (!stage || !box.clientWidth || !box.clientHeight) return;
      const { w, h } = stage.size;
      if (w === box.clientWidth && h === box.clientHeight) return;
      stage.resize(box.clientWidth, box.clientHeight);
      relayout();
    });
    const lost = (e: Event) => {
      e.preventDefault();
      if (gone) return;
      // One new try, after that the picture stays
      if (attempt < 1) setAttempt(attempt + 1);
      else {
        stage?.setRunning(false);
        clearTimeout(settling);
        delete canvas.dataset.ready;
        setSettled(false);
        setStatus('fallback');
      }
    };

    const start = async () => {
      const [engine, module] = await Promise.all([import('./engine/stage'), latest.current.load()]);
      if (gone) return;
      box.append(canvas);
      stage = new engine.Stage({
        canvas,
        still: quiet.current,
        daylight: latest.current.daylight ?? 1,
        onPick: onPick && ((id) => latest.current.onPick?.(id)),
        onPointer: onPointer && ((p) => latest.current.onPointer?.(p)),
        onStats: onStats && ((s) => latest.current.onStats?.(s)),
      });
      canvas.addEventListener('webglcontextlost', lost);
      stage.resize(box.clientWidth, box.clientHeight);
      stage.setInset(latest.current.inset ?? {});
      scene = await module.createScene(stage, latest.current.state);
      if (gone) return;
      await layout();
      if (gone) return;
      await stage.warmUp();
      if (gone) return;
      live.current = { stage, scene, relayout };
      stage.setStill(quiet.current);
      scene.update(latest.current.state);
      stage.setDaylight(latest.current.daylight ?? 1);
      report();
      seen.observe(box);
      sized.observe(box);
      document.addEventListener('visibilitychange', wake);
      wake();
      canvas.dataset.ready = '';
      setStatus('ready');
      settling = setTimeout(() => setSettled(true), 700);
    };
    start().catch(() => {
      // No WebGL, or the chunk is not stored while offline
      if (gone) return;
      stage?.dispose();
      stage = null;
      canvas.remove();
      setStatus('fallback');
    });

    return () => {
      gone = true;
      live.current = null;
      clearTimeout(timer);
      clearTimeout(settling);
      seen.disconnect();
      sized.disconnect();
      document.removeEventListener('visibilitychange', wake);
      canvas.removeEventListener('webglcontextlost', lost);
      scene?.dispose?.();
      stage?.dispose();
      canvas.remove();
      setSettled(false);
    };
  }, [attempt, load]);

  useEffect(() => {
    if (!live.current) return;
    live.current.stage.setStill(motionless);
    live.current.scene.update(latest.current.state);
  }, [motionless]);

  useEffect(() => {
    live.current?.scene.update(state);
    const anchors = live.current?.scene.anchors?.();
    if (anchors) latest.current.onAnchors?.(anchors);
  }, [state]);

  useEffect(() => {
    live.current?.stage.setDaylight(daylight);
  }, [daylight]);

  useEffect(() => {
    live.current?.stage.setInset(latest.current.inset ?? {});
    live.current?.relayout();
  }, [insetKey]);

  useEffect(() => {
    latest.current.onStatus?.(status);
  }, [status]);

  return (
    <div ref={host} className={css.stage}>
      {!settled && (props.fallback ?? <PixelBackdrop daylight={daylight} />)}
      {status === 'loading' && loadingHint && (
        <p aria-hidden className={css.loading}>
          {loadingHint}
        </p>
      )}
    </div>
  );
}
