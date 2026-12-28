import { R, type RampName } from '@/components/pixel/art/palette';
import { hash, Pixels, step } from '@/components/pixel/art/pixels';
import { tiles } from '@/components/pixel/art/textures';
import type { Solids } from '@/components/pixel/engine/solids';
import type { Stage } from '@/components/pixel/engine/stage';
import type { ThingPainter } from '@/components/pixel/props/things';
import { arenaScene } from '@/components/pixel/scenes/arena';

import { LIFT } from '../../kit/shot/away';
import { CORNER, GOAL, HALF_D, HALF_W, PADDLE_R, PUCK_R } from './sim';

const flat = (stage: Stage, color: RampName, tone: number) =>
  stage.art.add(`flat-${color}-${tone}`, () => tiles.flat(color, tone));

const RAIL = 0.42;

/** Flat ring in pieces, for lines on the table. */
function ring(s: Solids, x: number, z: number, r: number, art: ReturnType<typeof flat>, half = 0) {
  const parts = Math.round(r * 42);
  for (let i = 0; i < parts; i++) {
    const a = ((i + 0.5) / parts) * Math.PI * 2;
    const dz = Math.cos(a);
    if (half !== 0 && dz * half < 0) continue;
    s.box(x + Math.sin(a) * r, 0.03, z + dz * r, 0.16, 0.012, 0.16, { front: art });
  }
}

function paintTable(s: Solids, stage: Stage) {
  const top = stage.art.add('hockey-top', () =>
    new Pixels(32, 32).fill((x, y) => {
      if (x % 8 === 4 && y % 8 === 4) return step(R.ice, 1.6);
      return step(R.ice, 3.5 + (hash(x, y, 4) > 0.94 ? 0.5 : 0));
    }),
  );
  const wood = stage.art.add('beam', () => tiles.beam());
  const dark = flat(stage, 'iron', 1);
  const blue = flat(stage, 'sky', 2);
  const red = flat(stage, 'berry', 3);
  s.box(0, 0, 0, HALF_W * 2, 0.03, HALF_D * 2, { front: top });
  s.box(0, 0.03, 0, HALF_W * 2, 0.012, 0.12, { front: red });
  ring(s, 0, 0, 1.1, red);
  for (const side of [-1, 1] as const) {
    ring(s, 0, side * HALF_D, 1.9, blue, -side);
    s.box(side * (HALF_W + RAIL / 2), 0, 0, RAIL, 0.4, HALF_D * 2 + RAIL * 2, { front: wood });
    // End with the opening of the goal
    const wide = HALF_W - GOAL;
    for (const half of [-1, 1] as const) {
      s.box(half * (GOAL + wide / 2), 0, side * (HALF_D + RAIL / 2), wide, 0.4, RAIL, {
        front: wood,
      });
      // Round corner out of slanted blocks
      const cx = half * (HALF_W - CORNER);
      const cz = side * (HALF_D - CORNER);
      const steps = 7;
      for (let i = 0; i < steps; i++) {
        const a0 = (i / steps) * (Math.PI / 2);
        const a1 = ((i + 1) / steps) * (Math.PI / 2);
        const at = (a: number) =>
          [cx + half * Math.sin(a) * CORNER, cz + side * Math.cos(a) * CORNER] as const;
        const [x0, z0] = at(a0);
        const [x1, z1] = at(a1);
        const ox = half * HALF_W;
        const oz = side * HALF_D;
        const h = 0.38;
        const points = [
          [x0, h, z0],
          [x1, h, z1],
          [ox, h, oz],
        ] as const;
        const uv = [
          [0, 0],
          [3, 0],
          [3, 3],
        ] as const;
        const up = half * side > 0;
        s.triangle(up ? points : [points[1], points[0], points[2]], wood, uv);
        const wall = [
          [x0, 0, z0],
          [x1, 0, z1],
          [x1, h, z1],
          [x0, h, z0],
        ] as const;
        s.quad(up ? [wall[1], wall[0], wall[3], wall[2]] : wall, wood);
      }
    }
    s.box(0, 0, side * (HALF_D + RAIL / 2), GOAL * 2, 0.02, RAIL, { front: dark });
    s.box(0, 0.24, side * (HALF_D + RAIL * 0.8), GOAL * 2, 0.16, RAIL * 0.4, { front: dark });
  }
}

const table =
  (turn: number): ThingPainter =>
  (s, stage) => {
    s.move(0, -LIFT, 0, turn);
    paintTable(s, stage);
  };

function paddle(seat: 0 | 1): ThingPainter {
  return (s, stage) => {
    const [name, tone]: [RampName, number] = seat === 0 ? ['honey', 3] : ['sky', 2];
    const body = flat(stage, name, tone);
    const light = flat(stage, name, tone + 1);
    const dark = flat(stage, 'iron', 1);
    s.drum(0, 0, 0, PADDLE_R, PADDLE_R, 0.06, dark, dark, 20);
    s.drum(0, 0.06, 0, PADDLE_R * 0.96, PADDLE_R * 0.9, 0.2, body, light, 20);
    s.drum(0, 0.26, 0, PADDLE_R * 0.62, PADDLE_R * 0.62, 0.01, dark, dark, 20);
    // Handle: round for one person, a diamond for the other
    const sides = seat === 0 ? 14 : 4;
    const r = seat === 0 ? 0.27 : 0.34;
    s.drum(0, 0.27, 0, r, r * 0.86, 0.34, body, light, sides);
  };
}

export const createScene = arenaScene({
  table: table(0),
  'table-wide': table(-Math.PI / 2),
  'paddle-0': paddle(0),
  'paddle-1': paddle(1),
  puck(s, stage) {
    const red = flat(stage, 'berry', 3);
    const light = flat(stage, 'berry', 4);
    const dark = flat(stage, 'iron', 1);
    s.drum(0, 0, 0, PUCK_R, PUCK_R, 0.05, dark, dark, 18);
    s.drum(0, 0.05, 0, PUCK_R * 0.94, PUCK_R * 0.88, 0.1, red, red, 18);
    s.drum(0, 0.15, 0, PUCK_R * 0.5, PUCK_R * 0.5, 0.01, light, light, 14);
  },
  stud(s, stage) {
    const art = flat(stage, 'brass', 4);
    s.drum(0, 0.3, 0, 0.12, 0.08, 0.06, art, art, 8);
  },
});
