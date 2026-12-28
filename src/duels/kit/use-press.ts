'use client';

import { useRef, useState } from 'react';

import { useSize } from './board-frame';

/**
 * Choosing one of many small places on a board. Finger or mouse go through one surface: pressing
 * shows a preview, sliding corrects it, letting go chooses. With `confirm` the place only gets
 * selected, a second tap or a button plays it. The buttons on the board are for the keyboard and
 * screen readers.
 */
export function usePress({
  enabled,
  confirm,
  locate,
  isLegal,
  onPlay,
}: {
  enabled: boolean;
  confirm: boolean;
  /** Place under a point, both as share (0 to 1) of the surface. */
  locate: (x: number, y: number) => number | null;
  isLegal: (place: number) => boolean;
  /** Also gets illegal places that were tapped, so the engine can say why. */
  onPlay: (place: number) => void;
}) {
  const [chosen, setChosen] = useState<number | null>(null);
  const press = useRef<{ before: number | null; start: number | null; moved: boolean } | null>(
    null,
  );
  const selected = enabled && chosen !== null && isLegal(chosen) ? chosen : null;

  const at = (e: React.PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect();
    return locate((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
  };
  const preview = (place: number | null) =>
    setChosen(place !== null && isLegal(place) ? place : null);
  const play = (place: number) => {
    setChosen(null);
    onPlay(place);
  };

  return {
    selected,
    /** For the confirm button. */
    playSelected: () => {
      if (selected !== null) play(selected);
    },
    surfaceProps: {
      onPointerDown: (e: React.PointerEvent) => {
        if (!enabled || !e.isPrimary || e.button !== 0) return;
        const place = at(e);
        press.current = { before: selected, start: place, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
        preview(place);
      },
      onPointerMove: (e: React.PointerEvent) => {
        if (!enabled || !e.isPrimary) return;
        const now = press.current;
        if (!now) {
          if (e.pointerType === 'mouse' && !confirm) preview(at(e));
          return;
        }
        const place = at(e);
        if (place !== now.start) now.moved = true;
        preview(place);
      },
      onPointerUp: (e: React.PointerEvent) => {
        const now = press.current;
        press.current = null;
        if (!now || !enabled) return;
        const place = at(e);
        if (place === null) return;
        if (!isLegal(place)) {
          if (!now.moved) play(place);
          return;
        }
        if (!confirm || (!now.moved && now.before === place)) play(place);
      },
      onPointerCancel: () => {
        press.current = null;
        setChosen(null);
      },
      onPointerLeave: () => {
        if (!press.current && !confirm) setChosen(null);
      },
    },
    /** For the button of a place. Clicks of a pointer are already handled by the surface. */
    placeProps: (place: number) => ({
      'aria-disabled': !enabled || !isLegal(place),
      onClick: (e: React.MouseEvent) => {
        if (!enabled || e.detail !== 0) return;
        if (confirm && isLegal(place) && selected !== place) setChosen(place);
        else play(place);
      },
      onFocus: (e: React.FocusEvent) => {
        if (enabled && e.currentTarget.matches(':focus-visible')) preview(place);
      },
      onBlur: () => {
        if (!confirm) setChosen(null);
      },
    }),
  };
}

const CONTROLS = 56;

/**
 * Size of one cell in px for a board of `cols` by `rows` cells that fills the measured box. Room
 * for a button is always taken off, so showing the button cannot change the answer.
 */
export function useCellSize(
  ref: React.RefObject<HTMLElement | null>,
  cols: number,
  rows: number,
): number | null {
  const { width, height } = useSize(ref);
  return width === 0 ? null : Math.min(width / cols, (height - CONTROLS) / rows);
}

/**
 * Arrow keys for places that do not form a plain grid. `next` names the neighbour in a direction.
 * All places together are one tab stop.
 */
export function useArrowFocus(
  start: number,
  next: (place: number, key: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight') => number | null,
) {
  const [current, setCurrent] = useState(start);
  const places = useRef(new Map<number, HTMLElement>());
  return (place: number) => ({
    tabIndex: place === current ? 0 : -1,
    ref: (element: HTMLElement | null) => {
      if (element) places.current.set(place, element);
      else places.current.delete(place);
    },
    onFocusCapture: () => setCurrent(place),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (
        e.key !== 'ArrowUp' &&
        e.key !== 'ArrowDown' &&
        e.key !== 'ArrowLeft' &&
        e.key !== 'ArrowRight'
      ) {
        return;
      }
      const target = next(place, e.key);
      if (target === null) return;
      e.preventDefault();
      places.current.get(target)?.focus();
    },
  });
}
