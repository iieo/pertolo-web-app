import { R, type RampName } from '@/components/pixel/art/palette';
import { hash, Pixels, step } from '@/components/pixel/art/pixels';
import { tiles } from '@/components/pixel/art/textures';
import type { Framing, Stage } from '@/components/pixel/engine/stage';
import type { ThingPainter } from '@/components/pixel/props/things';
import { type ArenaState, arenaScene } from '@/components/pixel/scenes/arena';
import type { SceneFactory } from '@/components/pixel/scenes/types';

import { BASE } from './tower';

const flat = (stage: Stage, color: RampName, tone: number) =>
  stage.art.add(`flat-${color}-${tone}`, () => tiles.flat(color, tone));

const plate: ThingPainter = (s, stage) => {
  const stone = stage.art.add('masonry', () => tiles.masonry());
  s.box(0, 0, 0, BASE.w, BASE.h, 1.6, { front: stone });
};

/** Trolley with rope and claw. The origin is the lower end of the claw. */
const hook: ThingPainter = (s, stage) => {
  const iron = flat(stage, 'iron', 3);
  const dark = flat(stage, 'iron', 1);
  const rope = stage.art.add('tower-rope', () =>
    new Pixels(4, 8).fill((x, y) => step(R.timber, (x + y) % 4 < 2 ? 5 : 3)),
  );
  s.box(0, 0.16, 0, 0.09, 1.1, 0.09, { front: rope });
  s.box(0, 0.08, 0, 0.62, 0.12, 0.3, { front: iron });
  for (const side of [-1, 1]) s.box(side * 0.28, -0.04, 0, 0.09, 0.16, 0.3, { front: dark });
  s.box(0, 1.2, 0, 0.7, 0.22, 0.5, { front: flat(stage, 'brass', 3) });
  for (const side of [-1, 1]) {
    s.box(side * 0.22, 1.34, 0.26, 0.16, 0.16, 0.06, { front: dark });
  }
};

const rail: ThingPainter = (s, stage) => {
  const beam = stage.art.add('tower-rail', () =>
    new Pixels(16, 6).fill((x, y) => {
      if (y === 0 || y === 5) return step(R.berry, y === 0 ? 4 : 1);
      return (x + y) % 8 < 2 || (x - y + 16) % 8 < 2 ? step(R.berry, 3) : step(R.iron, 1);
    }),
  );
  s.box(0, 1.42, 0, 12, 0.375, 0.4, { front: beam });
};

/** Part where two blocks touch. Its width is the size of the thing. */
const joint =
  (color: RampName): ThingPainter =>
  (s, stage, { size = [1, 1, 1] }) => {
    s.box(0, -0.06, 0, Math.max(0.1, size[0]), 0.12, 0.05, { front: flat(stage, color, 4) });
  };

/** Weight that hangs down from the middle of mass. */
const mass: ThingPainter = (s, stage) => {
  const light = flat(stage, 'cream', 5);
  const dark = stage.art.add('tower-ink', () =>
    new Pixels(4, 4).fill((x, y) => step(R.iron, hash(x, y) > 2 ? 1 : 0)),
  );
  const steps = [0.1, 0.2, 0.3, 0.4];
  steps.forEach((w, i) => {
    s.box(0, i * 0.09, 0, w + 0.1, 0.1, 0.05, { front: dark });
    s.box(0, i * 0.09 + 0.02, 0.03, w, 0.09, 0.05, { front: light });
  });
};

const arena = arenaScene({
  plate,
  hook,
  rail,
  mass,
  'joint-good': joint('grass'),
  'joint-bad': joint('berry'),
});

/** The arena with a camera that follows the thing called `camera` upwards. */
export const createScene: SceneFactory<ArenaState> = async (stage, first) => {
  const goal = (state: ArenaState) => state.things.find((t) => t.id === 'camera')?.y ?? 0;
  let state = first;
  let now = goal(first);
  let shown = -1;
  const look = () => {
    if (!state.framing || Math.abs(now - shown) < 0.002) return;
    shown = now;
    stage.frame({ ...state.framing, target: [0, now, 0] } as Framing);
    stage.changed(true);
  };
  const scene = await arena(stage, first);
  const stop = stage.onFrame((_, dt) => {
    const wish = goal(state);
    now += (wish - now) * (1 - Math.exp(-dt * 6));
    if (Math.abs(wish - now) < 0.002) now = wish;
    look();
  });
  return {
    ...scene,
    update(next) {
      state = next;
      scene.update(next);
    },
    async layout(free, inset) {
      await scene.layout?.(free, inset);
      shown = -1;
      look();
    },
    dispose() {
      stop();
      scene.dispose?.();
    },
  };
};
