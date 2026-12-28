import { type Body, type Frame, simulate, type World } from '../../kit/physics';
import type { Knock } from '../../kit/shot/sound';
import { BACK_Y, HALF_W, HOG_Y, type Stone, START, STONE_R } from './sheet';

export type Curl = 'left' | 'right';

export interface Throw {
  /** Stones on the ice, the new one is not among them. */
  stones: readonly Stone[];
  dx: number;
  dy: number;
  /** 0 to 1. */
  power: number;
  curl: Curl;
}

export interface Glide {
  /** In the order of `stones`, the new one at the end. null: out of play. */
  ends: ({ x: number; y: number } | null)[];
  time: number;
  frames: Frame[];
  knocks: Knock[];
}

export const BRAKE = 1;
const CURL = 0.17;

export const speedFor = (power: number) => 3.1 + 1.9 * power + 3 * power * power;
/** How far a stone slides when nothing is in its way. */
export const reachOf = (power: number) => speedFor(power) ** 2 / (2 * BRAKE);

/** One stone from the hand to the stop. The engine and the replay both use it. */
export function glide({ stones, dx, dy, power, curl }: Throw, record = false): Glide {
  const length = Math.sqrt(dx * dx + dy * dy);
  const speed = speedFor(power);
  const own = stones.length;
  const bodies: Body[] = stones.map(({ x, y }, id) => ({
    id,
    x,
    y,
    vx: 0,
    vy: 0,
    r: STONE_R,
    mass: 1,
  }));
  bodies.push({
    id: own,
    x: START.x,
    y: START.y,
    vx: (dx / length) * speed,
    vy: (dy / length) * speed,
    r: STONE_R,
    mass: 1,
  });
  const side = curl === 'right' ? CURL : -CURL;
  let touched = false;
  const knocks: Knock[] = [];
  const world: World = {
    bodies,
    segments: [],
    friction: BRAKE,
    bounce: 0.88,
    wallBounce: 0,
    stopSpeed: 0.04,
    force: (body) => {
      if (body.id !== own || touched) return [0, 0];
      const now = Math.sqrt(body.vx * body.vx + body.vy * body.vy);
      // The slower the stone, the more its way bends
      const bend = (side * (now < 3.4 ? 1.35 : 0.8)) / now;
      return [-body.vy * bend, body.vx * bend];
    },
  };
  const end = simulate(world, {
    maxTime: 25,
    record,
    onEvent: (event) => {
      if (event.type !== 'bodies') return;
      if (event.a.id === own || event.b.id === own) touched = true;
      knocks.push({ time: event.time, kind: 'stone', strength: event.speed / 7 });
    },
    afterStep: ({ bodies: now }) => {
      for (const body of now) {
        if (Math.abs(body.x) > HALF_W - STONE_R || body.y < BACK_Y - STONE_R) body.out = true;
      }
    },
  });
  return {
    ends: end.world.bodies.map((body) =>
      body.out || (body.id === own && !touched && body.y + STONE_R > HOG_Y)
        ? null
        : { x: body.x, y: body.y },
    ),
    time: end.time,
    frames: end.frames,
    knocks,
  };
}
