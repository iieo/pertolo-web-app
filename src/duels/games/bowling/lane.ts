/** Lane seen from above: x to the right, y towards the player. The pins stand far away. */

export const LANE_W = 2.1;
export const GUTTER_W = 0.8;
export const BALL_R = 0.43;
export const PIN_R = 0.24;
export const PIN_H = 1.5;
export const START_Y = 6.2;
export const BACK_Y = -8.2;
/** The ball can be put this far to the side. */
export const MAX_X = 1.6;
export const MAX_ANGLE = 9;

const GAP = 1.22;
const ROW = GAP * 0.866;
export const HEAD_Y = -3.8;

/** Pin 1 in front, then row by row from left to right, as they are numbered on real lanes. */
export const PINS: readonly { x: number; y: number }[] = [0, 1, 2, 3].flatMap((row) =>
  Array.from({ length: row + 1 }, (_, k) => ({ x: (k - row / 2) * GAP, y: HEAD_Y - row * ROW })),
);
export const ALL_PINS = PINS.map((_, i) => i);

/** The front edge of the picture and the line the ball starts behind. */
export const FRONT_Y = 7.4;
export const FOUL_Y = 5.4;
/** Marks on the lane that help to aim. */
export const ARROWS = [-3, -2, -1, 0, 1, 2, 3].map((i) => ({
  x: i * 0.55,
  y: 1.2 + Math.abs(i) * 0.3,
}));
