import { otherSeat } from '../../types';
import type { Kick } from './engine';

/** The goal in units of the 3D picture. x to the right, y up, z towards the viewer. */
export const GOAL = { half: 3.2, height: 2.8, z: -3.2 };
export const SPOT_Z = 1.3;

export interface Pose {
  x: number;
  y: number;
  z: number;
  lean?: number;
}
export interface Scene {
  ball: Pose;
  keeper: Pose;
  shooter: Pose;
}

const RUN = 0.65;
const FLY = { safe: 0.62, hard: 0.42 };
const AFTER = 0.95;
export const lengthOf = (kick: Kick) => RUN + FLY[kick.shot.risk] + AFTER;
export const kickTime = RUN;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const part = (t: number, from: number, length: number) =>
  Math.max(0, Math.min(1, (t - from) / length));
const ease = (t: number) => 1 - (1 - t) ** 2;

export const REST: Scene = {
  ball: { x: 0, y: 0, z: SPOT_Z },
  keeper: { x: 0, y: 0, z: GOAL.z + 0.25 },
  shooter: { x: -1.7, y: 0, z: SPOT_Z + 1.7 },
};

const column = (col: number) => (col - 1) * 2.15;
const heightOf = (row: number) => (row === 0 ? 1.85 : 0.25);

/** Everything on the pitch, `time` seconds after the whistle. */
export function sceneAt(kick: Kick, time: number): Scene {
  const { shot, dive, outcome } = kick;
  const run = part(time, 0, RUN);
  const step = Math.abs(Math.sin(run * Math.PI * 3)) * 0.16;
  const shooter = {
    x: mix(REST.shooter.x, -0.75, run),
    y: run < 1 ? step : 0,
    z: mix(REST.shooter.z, SPOT_Z + 0.35, run),
  };

  const length = FLY[shot.risk];
  const fly = part(time, RUN, length);
  const rest = part(time, RUN + length, AFTER * 0.75);
  const target = { x: column(shot.col), y: heightOf(shot.row) };
  if (outcome === 'wide') {
    if (shot.col === 1) target.y = 3.7;
    else target.x = (shot.col - 1) * 4.1;
  }
  const arc = shot.risk === 'safe' ? 0.5 : 0.15;
  const ball = {
    x: mix(0, target.x, fly),
    y: mix(0, target.y, fly) + Math.sin(fly * Math.PI) * arc,
    z: mix(SPOT_Z, GOAL.z + (outcome === 'saved' ? 0.4 : 0), fly),
  };
  if (rest > 0) {
    if (outcome === 'saved') {
      ball.x = mix(target.x, target.x * 0.8 + (shot.col === 1 ? 0.9 : 0), ease(rest));
      ball.z = mix(ball.z, GOAL.z + 2.2, ease(rest));
      ball.y =
        Math.max(0, target.y * (1 - rest * 1.6)) + Math.abs(Math.sin(rest * 7)) * 0.3 * (1 - rest);
    } else {
      ball.z = mix(ball.z, GOAL.z - (outcome === 'goal' ? 0.85 : 4), ease(rest));
      ball.y = Math.max(0, target.y * (1 - (rest * 1.3) ** 2));
    }
  }

  const jump = ease(part(time, RUN - 0.05, length + 0.05));
  const down = part(time, RUN + length + 0.1, 0.35) ** 2;
  const side = dive.col - 1;
  const up = dive.row === 0 ? (side === 0 ? 0.75 : 0.85) : 0;
  const keeper = {
    x: side * 0.75 * jump,
    y: up * jump * (1 - down),
    z: REST.keeper.z,
    // Falls to the side, the feet stay near the middle
    lean: -side * (dive.row === 0 ? mix(1.05, 1.45, down) : 1.42) * jump,
  };
  return { ball, keeper, shooter };
}

export const keeperOf = (kick: Kick) => otherSeat(kick.shooter);
