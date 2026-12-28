import { useCallback, useRef, useState } from 'react';

const STEPS: Record<string, readonly [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

/**
 * Arrow keys for boards made of buttons. The whole grid is one tab stop. Spread
 * `cellProps(row, col)` on every cell button. Use aria-disabled instead of disabled for cells that
 * can't be chosen, so the arrow keys can still cross them.
 */
export function useGridNav(rows: number, cols: number, start: readonly [number, number] = [0, 0]) {
  const [current, setCurrent] = useState(start);
  const cells = useRef(new Map<number, HTMLElement | SVGElement>());

  const cellProps = useCallback(
    (row: number, col: number) => ({
      tabIndex: current[0] === row && current[1] === col ? 0 : -1,
      ref: (element: HTMLElement | SVGElement | null) => {
        if (element) cells.current.set(row * cols + col, element);
        else cells.current.delete(row * cols + col);
      },
      onFocus: () => setCurrent([row, col]),
      onKeyDown: (e: React.KeyboardEvent) => {
        const step = STEPS[e.key];
        if (!step || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        const nextRow = row + step[0];
        const nextCol = col + step[1];
        if (nextRow < 0 || nextCol < 0 || nextRow >= rows || nextCol >= cols) return;
        e.preventDefault();
        cells.current.get(nextRow * cols + nextCol)?.focus();
      },
    }),
    [current, rows, cols],
  );

  return { cellProps, focused: current };
}
