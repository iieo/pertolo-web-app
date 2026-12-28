import { type RefObject, useEffect } from 'react';

/**
 * Rooms and cards swap their buttons. If the focused one is gone or can no longer be pressed, the
 * keyboard goes on at the element marked with `data-game-focus` instead of at the start of the page.
 */
export function useKeptFocus(root: RefObject<HTMLElement | null>, ...changes: unknown[]) {
  useEffect(() => {
    const now = document.activeElement;
    if (now && now !== document.body && !now.matches(':disabled')) return;
    root.current?.querySelector<HTMLElement>('[data-game-focus]')?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller says what counts as a change
  }, changes);
}
