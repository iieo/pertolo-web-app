import { useEffect, useRef } from 'react';

/**
 * Panels swap their buttons when the phase changes. If the focused one is gone, the keyboard goes
 * on at the element marked with `data-game-focus`, like after a dialog of the kit, instead of at the start of the page.
 */
export function useKeptFocus<T extends HTMLElement>(key: string) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const now = document.activeElement;
    if (now && now !== document.body) return;
    ref.current?.querySelector<HTMLElement>('[data-game-focus]')?.focus({ preventScroll: true });
  }, [key]);
  return ref;
}
