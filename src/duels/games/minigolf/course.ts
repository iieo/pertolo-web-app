/** The nine holes. x runs to the right, y towards the tee, the middle of the lane is 0, 0. */

export const LANE_W = 8;
export const LANE_D = 13;
export const BALL_R = 0.2;
export const CUP_R = 0.36;

export interface Rect {
  /** Middle. */
  x: number;
  y: number;
  w: number;
  d: number;
}

export interface Point {
  x: number;
  y: number;
}

export type BlockLook = 'beam' | 'hedge' | 'stone';

export interface Hole {
  key: string;
  par: number;
  tee: Point;
  cup: Point;
  blocks?: readonly (Rect & { look: BlockLook })[];
  /** Slanted beams between two points. */
  slants?: readonly { a: Point; b: Point }[];
  /** Round bumpers. */
  bumpers?: readonly (Point & { r: number })[];
  water?: readonly Rect[];
  sand?: readonly Rect[];
  /** Pushes the ball with `ax`, `ay` units per second². */
  slopes?: readonly (Rect & { ax: number; ay: number })[];
  /** Height of the ridge for the picture. The slopes on both sides belong to it. */
  ridge?: Rect & { h: number };
  bowl?: Point & { r: number; pull: number };
  /** Beam that slides from `from` to `to` and back. */
  gate?: { y: number; w: number; d: number; from: number; to: number; speed: number };
  /** Wall across the lane with crossed pipes: into `mouths[i]` and out behind the wall. */
  pipes?: { y: number; d: number; mouths: readonly { x: number; exit: number }[] };
}

export const MOUTH = 1.1;

export const HOLES: readonly Hole[] = [
  {
    key: 'start',
    par: 2,
    tee: { x: 0, y: 5.3 },
    cup: { x: 0, y: -4.6 },
    blocks: [
      { x: -2.7, y: 1.2, w: 2.6, d: 0.6, look: 'beam' },
      { x: 2.7, y: 1.2, w: 2.6, d: 0.6, look: 'beam' },
    ],
  },
  {
    key: 'corner',
    par: 2,
    tee: { x: 2.5, y: 5.3 },
    cup: { x: -2.8, y: -4.7 },
    blocks: [{ x: -1.5, y: 2, w: 5, d: 9, look: 'hedge' }],
    slants: [{ a: { x: 1.4, y: -6.5 }, b: { x: 4, y: -3.9 } }],
  },
  {
    key: 'hill',
    par: 2,
    tee: { x: 0, y: 5.3 },
    cup: { x: 0.9, y: -4.8 },
    ridge: { x: 0, y: 0.4, w: 8, d: 4.4, h: 0.95 },
    slopes: [
      { x: 0, y: 1.5, w: 8, d: 2.2, ax: 0, ay: 8 },
      { x: 0, y: -0.7, w: 8, d: 2.2, ax: 0, ay: -8 },
    ],
  },
  {
    key: 'slalom',
    par: 3,
    tee: { x: -2.4, y: 5.4 },
    cup: { x: -2.4, y: -5.2 },
    blocks: [
      { x: -1.3, y: 3.2, w: 5.4, d: 0.6, look: 'beam' },
      { x: 1.3, y: 0.2, w: 5.4, d: 0.6, look: 'beam' },
      { x: -1.3, y: -2.8, w: 5.4, d: 0.6, look: 'beam' },
    ],
  },
  {
    key: 'pond',
    par: 3,
    tee: { x: 0, y: 5.4 },
    cup: { x: 2.6, y: -4.9 },
    water: [
      { x: -1.6, y: 0.2, w: 2.1, d: 4.4 },
      { x: 1.6, y: 0.2, w: 2.1, d: 4.4 },
    ],
    blocks: [{ x: 2.6, y: -3, w: 2.8, d: 0.6, look: 'stone' }],
    sand: [{ x: -2.4, y: -4.7, w: 2.4, d: 2.2 }],
  },
  {
    key: 'pipes',
    par: 2,
    tee: { x: 0, y: 5.4 },
    cup: { x: 2.5, y: -4.9 },
    pipes: {
      y: 0,
      d: 0.9,
      mouths: [
        { x: -2.5, exit: 2.5 },
        { x: 2.5, exit: -2.5 },
      ],
    },
    blocks: [{ x: 0, y: -3.4, w: 0.6, d: 6.2, look: 'stone' }],
  },
  {
    key: 'gate',
    par: 3,
    tee: { x: 0, y: 5.4 },
    cup: { x: 0, y: -4.9 },
    blocks: [
      { x: -3, y: 0, w: 2, d: 0.8, look: 'stone' },
      { x: 3, y: 0, w: 2, d: 0.8, look: 'stone' },
      { x: 0, y: -2.9, w: 2.2, d: 0.6, look: 'beam' },
    ],
    gate: { y: 0.85, w: 2.1, d: 0.5, from: -1, to: 1, speed: 1.7 },
  },
  {
    key: 'bumpers',
    par: 3,
    tee: { x: 0, y: 5.4 },
    cup: { x: 0, y: -3.6 },
    bumpers: [
      { x: 0, y: 2.4, r: 0.55 },
      { x: -2.2, y: 1.3, r: 0.55 },
      { x: 2.2, y: 1.3, r: 0.55 },
      { x: -1.1, y: -0.8, r: 0.55 },
      { x: 1.1, y: -0.8, r: 0.55 },
      { x: -3, y: -2, r: 0.55 },
      { x: 3, y: -2, r: 0.55 },
    ],
    sand: [{ x: 0, y: -5.6, w: 4.4, d: 1.4 }],
  },
  {
    key: 'crater',
    par: 3,
    tee: { x: -1, y: 5.4 },
    cup: { x: 0.4, y: -4.2 },
    water: [
      { x: -3, y: 0.7, w: 2, d: 5 },
      { x: 3, y: 0.7, w: 2, d: 5 },
    ],
    slopes: [{ x: 0, y: 0.7, w: 4, d: 5, ax: 2, ay: 0 }],
    bowl: { x: 0.4, y: -4.2, r: 1.9, pull: 3.2 },
    bumpers: [{ x: 0.4, y: -1.6, r: 0.5 }],
  },
];

/** Which holes a round has, by the option. */
export const ROUNDS: Record<string, readonly number[]> = {
  '5': [0, 2, 4, 5, 8],
  '9': [0, 1, 2, 3, 4, 5, 6, 7, 8],
};

export const inRect = (p: Point, r: Rect) =>
  p.x > r.x - r.w / 2 && p.x < r.x + r.w / 2 && p.y > r.y - r.d / 2 && p.y < r.y + r.d / 2;

/** Middle of the gate after `clock` seconds. */
export function gateX(gate: NonNullable<Hole['gate']>, clock: number): number {
  const span = gate.to - gate.from;
  const way = (clock * gate.speed) / span;
  const phase = way - Math.floor(way / 2) * 2;
  return gate.from + span * (phase < 1 ? phase : 2 - phase);
}

/** Height of the ground, only for the picture. */
export function heightAt(hole: Hole, x: number, y: number): number {
  const { ridge, bowl } = hole;
  if (ridge) {
    const share = 1 - Math.abs(y - ridge.y) / (ridge.d / 2);
    return share > 0 ? share * ridge.h : 0;
  }
  if (bowl) {
    const dx = x - bowl.x;
    const dy = y - bowl.y;
    const share = 1 - Math.sqrt(dx * dx + dy * dy) / bowl.r;
    return share > 0 ? -share * 0.02 : 0;
  }
  return 0;
}
