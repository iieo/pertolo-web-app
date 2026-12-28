import { useRef } from 'react';

import { useAnimationLoop } from '@/duels/kit/use-animation';

export const STEP = 1 / 60;

/**
 * Loop for real-time games. `step` always advances by the same `STEP` seconds, so the rules run the
 * same on every phone and in tests. `draw` runs once per picture, `rest` (0 to 1) is how far the
 * next step has come. Pass `running: !paused`.
 */
export function useGameLoop({
  step,
  draw,
  running,
}: {
  step: (dt: number) => void;
  draw: (rest: number, dt: number) => void;
  running: boolean;
}): void {
  const left = useRef(0);
  useAnimationLoop((dt) => {
    left.current += dt;
    while (left.current >= STEP) {
      left.current -= STEP;
      step(STEP);
    }
    draw(left.current / STEP, dt);
  }, running);
}
