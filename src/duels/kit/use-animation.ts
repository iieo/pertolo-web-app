import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void) {
  const list = window.matchMedia(QUERY);
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
}

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

/**
 * Runs `onFrame` on every animation frame while `running`, for real-time games. `dt` is in seconds
 * and never above 0.05, so a tab that was in the background does not jump.
 */
export function useAnimationLoop(onFrame: (dt: number) => void, running: boolean): void {
  const callback = useRef(onFrame);
  useEffect(() => {
    callback.current = onFrame;
  });
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      callback.current(Math.min(0.05, Math.max(0, (now - last) / 1000)));
      last = now;
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [running]);
}

/**
 * Plays a replay of `duration` seconds whenever `playKey` changes, for example the number of the
 * last shot. `onFrame` gets the time in seconds and always gets a last call with `duration`. With
 * reduced motion that is the only call. Call `skip` when people tap.
 */
export function usePlayback({
  playKey,
  duration,
  onFrame,
  onDone,
  playOnMount = false,
}: {
  playKey: string | number;
  duration: number;
  onFrame: (time: number) => void;
  onDone?: () => void;
  /** Also play when the board appears, for example after the phone was passed. */
  playOnMount?: boolean;
}): { playing: boolean; skip: () => void } {
  const reduced = useReducedMotion();
  const [doneKey, setDoneKey] = useState<string | number | null>(playOnMount ? null : playKey);
  const latest = useRef({ onFrame, onDone, duration });
  useEffect(() => {
    latest.current = { onFrame, onDone, duration };
  });

  const playing = doneKey !== playKey;

  const finish = useCallback(() => {
    latest.current.onFrame(latest.current.duration);
    latest.current.onDone?.();
    setDoneKey(playKey);
  }, [playKey]);

  useEffect(() => {
    if (!playing) return;
    let start: number | null = null;
    let id = requestAnimationFrame(function tick(now) {
      start ??= now;
      const time = (now - start) / 1000;
      if (reduced || time >= latest.current.duration) return finish();
      latest.current.onFrame(time);
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [playing, reduced, finish]);

  const skip = useCallback(() => {
    if (playing) finish();
  }, [playing, finish]);

  return { playing, skip };
}
