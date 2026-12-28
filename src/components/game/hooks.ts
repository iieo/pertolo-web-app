import { type RefObject, useCallback, useEffect, useRef } from 'react';

const TAP_LOCK_MS = 300;

/**
 * Ignores taps for a short moment whenever `resetKey` changes, so a double tap never skips a
 * screen. Wrap each tap handler with the returned `guard`.
 */
export function useTapGuard(
  resetKey: string | number,
  {
    focusRef,
    lockMs = TAP_LOCK_MS,
    enabled = true,
  }: { focusRef?: RefObject<HTMLElement | null>; lockMs?: number; enabled?: boolean } = {},
) {
  const lockedUntil = useRef(Infinity);

  useEffect(() => {
    if (!enabled) return;
    lockedUntil.current = performance.now() + lockMs;
    focusRef?.current?.focus({ preventScroll: true });
  }, [resetKey, lockMs, enabled, focusRef]);

  return useCallback(
    (action: () => void) => () => {
      if (performance.now() < lockedUntil.current) return;
      lockedUntil.current = Infinity;
      action();
    },
    [],
  );
}

export function useThemeColor(color: string) {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) return;
    const prev = meta.content;
    meta.content = color;
    return () => {
      meta.content = prev;
    };
  }, [color]);
}

let surfaces = 0;

/**
 * For surfaces that cover the whole page: the page behind does not scroll, and its footer cannot be
 * reached with the keyboard or a screen reader. Surfaces may lie on top of each other.
 */
export function useScrollLock() {
  useEffect(() => {
    const footer = document.querySelector<HTMLElement>('[data-page-footer]');
    surfaces++;
    if (footer) footer.inert = true;
    return () => {
      surfaces--;
      if (footer) footer.inert = surfaces > 0;
    };
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    const prevOverscroll = html.style.overscrollBehavior;
    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    return () => {
      html.style.overflow = prevOverflow;
      html.style.overscrollBehavior = prevOverscroll;
    };
  }, []);
}

export function useWakeLock() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    let sentinel: WakeLockSentinel | null = null;
    let disposed = false;

    const request = async () => {
      if (document.visibilityState !== 'visible' || (sentinel && !sentinel.released)) return;
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (disposed) lock.release().catch(() => {});
        else sentinel = lock;
      } catch {}
    };

    request();
    document.addEventListener('visibilitychange', request);
    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', request);
      sentinel?.release().catch(() => {});
    };
  }, []);
}
