import { type Body, type Frame, simulate, speedOf, type World } from '../../kit/physics';
import type { Knock } from '../../kit/shot/sound';
import { BACK_Y, BALL_R, GUTTER_W, LANE_W, PIN_R, PINS, START_Y } from './lane';

export interface Bowl {
  /** Numbers of the pins that stand, 0 to 9. */
  standing: readonly number[];
  x: number;
  dx: number;
  dy: number;
  /** 0 to 1. */
  power: number;
  /** -1 curves to the left, 1 to the right. */
  spin: number;
}

export interface Rolled {
  /** Pins that fell. */
  down: number[];
  gutter: boolean;
  time: number;
  /** Body 0 is the ball, then the pins in the order of `standing`. */
  frames: Frame[];
  knocks: Knock[];
  /** When a pin starts to fall, by number. */
  falls: { pin: number; time: number }[];
}

/** From this speed on a pin falls over. */
const TOPPLE = 1.1;
/** A pin that lies reaches further than one that stands. */
const LYING_R = 0.33;
const PIN_BRAKE = 10;
const BALL_BRAKE = 0.35;
/** The front part of a lane is oiled: spin only grips behind it. */
const OIL_END = 1.6;
const HOOK = 7.5;

export const speedFor = (power: number) => 8.5 + 8 * power;

/** One ball down the lane. The engine and the replay both use it. */
export function roll({ standing, x, dx, dy, power, spin }: Bowl, record = false): Rolled {
  const length = Math.sqrt(dx * dx + dy * dy);
  const speed = speedFor(power);
  const bodies: Body[] = [
    {
      id: 0,
      x,
      y: START_Y,
      vx: (dx / length) * speed,
      vy: (dy / length) * speed,
      r: BALL_R,
      mass: 1,
    },
    ...standing.map((pin, i) => ({
      id: i + 1,
      x: PINS[pin]!.x,
      y: PINS[pin]!.y,
      vx: 0,
      vy: 0,
      r: PIN_R,
      mass: 0.23,
    })),
  ];
  const knocks: Knock[] = [];
  const falls: { pin: number; time: number }[] = [];
  const fallen = new Set<number>();
  let gutter = false;
  const side = LANE_W + GUTTER_W;
  const world: World = {
    bodies,
    segments: [
      { ax: -side, ay: START_Y + 2, bx: -side, by: BACK_Y - 2 },
      { ax: side, ay: START_Y + 2, bx: side, by: BACK_Y - 2 },
    ],
    friction: 0,
    bounce: 0.62,
    wallBounce: 0.45,
    stopSpeed: 0.05,
    force: (body) => {
      const now = speedOf(body);
      const brake = body.id === 0 ? BALL_BRAKE : Math.min(PIN_BRAKE, now * 100);
      const bx = (-body.vx / now) * brake;
      const by = (-body.vy / now) * brake;
      if (body.id !== 0 || gutter || body.y > OIL_END) return [bx, by];
      return [bx + spin * HOOK, by];
    },
  };
  const end = simulate(world, {
    maxTime: 9,
    record,
    onEvent: (event) => {
      if (event.type !== 'bodies') return;
      const ball = event.a.id === 0 || event.b.id === 0;
      knocks.push({ time: event.time, kind: 'pin', strength: event.speed / (ball ? 12 : 9) });
    },
    afterStep: ({ bodies: now }, time) => {
      let busy = false;
      for (const body of now) {
        if (body.out) continue;
        if (body.y < BACK_Y) {
          body.out = true;
          continue;
        }
        if (body.id === 0) {
          if (Math.abs(body.x) > LANE_W) {
            if (!gutter) knocks.push({ time, kind: 'wall', strength: 0.6 });
            gutter = true;
          }
          if (gutter) {
            // Lies lower than the lane there, so it passes all pins
            body.r = 0.3;
            const to = (body.x > 0 ? 1 : -1) * (LANE_W + GUTTER_W / 2);
            body.x += (to - body.x) * 0.12;
            body.vx = 0;
          }
          // Hardly any speed left after many pins: nothing more will happen
          if (speedOf(body) < 1.2) body.vx = body.vy = 0;
          else busy = true;
          continue;
        }
        const moving = speedOf(body);
        if (moving > 0) busy = true;
        if (moving > TOPPLE && !fallen.has(body.id)) {
          fallen.add(body.id);
          falls.push({ pin: standing[body.id - 1]!, time });
        }
        if (fallen.has(body.id) && body.r < LYING_R) body.r += 0.006;
      }
      return !busy;
    },
  });
  return {
    down: falls.map((fall) => fall.pin).sort((a, b) => a - b),
    gutter,
    time: end.time,
    frames: end.frames,
    knocks,
    falls,
  };
}
