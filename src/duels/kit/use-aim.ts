import { useCallback, useRef, useState } from 'react';

export interface Aim {
  /** Unit vector of the shot direction in board units (y points down). */
  dx: number;
  dy: number;
  /** 0 to 1. */
  power: number;
}

/**
 * Aiming by dragging anywhere on the board, plus arrow keys and Enter. Spread `props` on the element
 * that covers the board. In `pull` mode people drag away from the target like a slingshot, in `push`
 * mode towards it. Letting go close to where the drag started cancels the shot.
 */
export function useAim({
  boardWidth,
  maxDrag,
  mode = 'pull',
  enabled,
  onShoot,
  keyboardStart = { dx: 0, dy: -1, power: 0.5 },
}: {
  /** Width of the board in its own units, so drags are measured in them. */
  boardWidth: number;
  /** Length of a drag for full power, in board units. */
  maxDrag: number;
  mode?: 'pull' | 'push';
  enabled: boolean;
  onShoot: (aim: Aim) => void;
  keyboardStart?: Aim;
}) {
  const [aim, setAim] = useState<Aim | null>(null);
  const start = useRef<{ id: number; x: number; y: number } | null>(null);

  const measure = useCallback(
    (e: React.PointerEvent<Element>): Aim | null => {
      if (!start.current) return null;
      const scale = boardWidth / e.currentTarget.getBoundingClientRect().width;
      const sign = mode === 'pull' ? -1 : 1;
      const x = (e.clientX - start.current.x) * scale * sign;
      const y = (e.clientY - start.current.y) * scale * sign;
      const length = Math.sqrt(x * x + y * y);
      if (length < maxDrag * 0.08) return null;
      return { dx: x / length, dy: y / length, power: Math.min(1, length / maxDrag) };
    },
    [boardWidth, maxDrag, mode],
  );

  const cancel = useCallback(() => {
    start.current = null;
    setAim(null);
  }, []);

  const props = {
    tabIndex: enabled ? 0 : -1,
    style: { touchAction: 'none' } as const,
    onPointerDown: (e: React.PointerEvent<Element>) => {
      if (!enabled || start.current || e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      setAim(null);
    },
    onPointerMove: (e: React.PointerEvent<Element>) => {
      if (enabled && start.current?.id === e.pointerId) setAim(measure(e));
    },
    onPointerUp: (e: React.PointerEvent<Element>) => {
      if (start.current?.id !== e.pointerId) return;
      const shot = enabled ? measure(e) : null;
      cancel();
      if (shot) onShoot(shot);
    },
    onPointerCancel: cancel,
    onKeyDown: (e: React.KeyboardEvent<Element>) => {
      if (!enabled || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Escape' && aim) {
        e.preventDefault();
        cancel();
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (aim) {
          cancel();
          onShoot(aim);
        } else setAim(keyboardStart);
        return;
      }
      const turn = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
      const more = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
      if (turn === 0 && more === 0) return;
      e.preventDefault();
      const from = aim ?? keyboardStart;
      const angle = Math.atan2(from.dy, from.dx) + turn * (e.shiftKey ? 0.01 : 0.05);
      setAim({
        dx: Math.cos(angle),
        dy: Math.sin(angle),
        power: Math.max(0.05, Math.min(1, from.power + more * 0.05)),
      });
    },
  };

  return { aim, props };
}
