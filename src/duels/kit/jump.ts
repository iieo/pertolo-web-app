import type { MouseEvent } from 'react';

/**
 * For links to a place on the same page. A plain jump adds a history entry the router does not know.
 * Going back to it from another page would change the address but not the page. The target needs
 * `tabIndex={-1}`.
 */
export function jumpTo(e: MouseEvent, id: string) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const target = document.getElementById(id);
  if (!target) return;
  e.preventDefault();
  target.scrollIntoView();
  target.focus({ preventScroll: true });
}
