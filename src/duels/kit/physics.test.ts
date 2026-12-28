import { describe, expect, test } from 'vitest';

import { type Body, frameAt, simulate, speedOf, type World } from './physics';
import { seededRandom } from './random';

const ball = (id: number, x: number, y: number, vx = 0, vy = 0, r = 10): Body => ({
  id,
  x,
  y,
  vx,
  vy,
  r,
  mass: 1,
});

const box = (width: number, height: number) => [
  { ax: 0, ay: 0, bx: width, by: 0 },
  { ax: width, ay: 0, bx: width, by: height },
  { ax: width, ay: height, bx: 0, by: height },
  { ax: 0, ay: height, bx: 0, by: 0 },
];

const world = (bodies: Body[], more: Partial<World> = {}): World => ({
  bodies,
  segments: box(400, 300),
  friction: 100,
  bounce: 0.95,
  wallBounce: 0.8,
  ...more,
});

describe('physics', () => {
  test('constant friction stops a ball after v² / 2a', () => {
    const end = simulate(world([ball(0, 20, 150, 200)])).world.bodies[0]!;
    expect(end.x - 20).toBeGreaterThan(196);
    expect(end.x - 20).toBeLessThan(202);
    expect(end.y).toBe(150);
  });

  test('a head-on hit passes the speed on', () => {
    const { world: end } = simulate(
      world([ball(0, 50, 150, 200), ball(1, 100, 150)], { bounce: 1 }),
    );
    expect(end.bodies[0]!.x).toBeLessThan(85);
    expect(end.bodies[1]!.x).toBeGreaterThan(200);
  });

  test('a heavy stone keeps going after hitting a light one', () => {
    const heavy = { ...ball(0, 50, 150, 200), mass: 5 };
    const { world: end } = simulate(world([heavy, ball(1, 100, 150)]));
    expect(end.bodies[0]!.x).toBeGreaterThan(100);
  });

  test('walls reflect and take speed away', () => {
    const speeds: number[] = [];
    const { world: end } = simulate(world([ball(0, 350, 150, 300)]), {
      onEvent: (event) => event.type === 'wall' && speeds.push(speedOf(event.body)),
    });
    expect(speeds).toHaveLength(1);
    expect(speeds[0]).toBeLessThan(300 * 0.8);
    expect(end.bodies[0]!.x).toBeLessThan(390);
  });

  test('posts reflect', () => {
    const { world: end } = simulate(
      world([ball(0, 50, 150, 300)], { posts: [{ x: 200, y: 150, r: 20 }] }),
    );
    expect(end.bodies[0]!.x).toBeLessThan(171);
  });

  test('very fast balls never leave the table, whatever the angle', () => {
    const random = seededRandom(3);
    for (let i = 0; i < 60; i++) {
      const bodies = Array.from({ length: 6 }, (_, id) =>
        ball(id, 40 + id * 60, 60 + random() * 180, random() * 8000 - 4000, random() * 8000 - 4000),
      );
      for (const body of simulate(world(bodies)).world.bodies) {
        expect(body.x).toBeGreaterThan(5);
        expect(body.x).toBeLessThan(395);
        expect(body.y).toBeGreaterThan(5);
        expect(body.y).toBeLessThan(295);
      }
    }
  });

  test('a fast ball does not jump over a thin ball', () => {
    const { world: end } = simulate(
      world([ball(0, 20, 150, 6000), ball(1, 200, 150, 0, 0, 3)], { friction: 4000 }),
    );
    expect(end.bodies[1]!.x).not.toBe(200);
  });

  test('balls do not overlap once they stand still', () => {
    const rack = Array.from({ length: 10 }, (_, id) =>
      ball(id, 250 + Math.floor(id / 4) * 21, 100 + (id % 4) * 21),
    );
    const { bodies } = simulate(world([ball(99, 40, 130, 900), ...rack])).world;
    bodies.forEach((a, i) =>
      bodies.slice(i + 1).forEach((b) => {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(19.5);
      }),
    );
  });

  test('is deterministic, does not touch its input and gives the same end with frames', () => {
    const start = world([ball(0, 50, 150, 700, 120), ball(1, 200, 160), ball(2, 240, 140)]);
    const before = JSON.stringify(start);
    const plain = simulate(start);
    const recorded = simulate(start, { record: true });
    expect(JSON.stringify(start)).toBe(before);
    expect(recorded.world.bodies).toEqual(plain.world.bodies);
    expect(recorded.frames[0]!.bodies[0]).toMatchObject({ x: 50, y: 150 });
    expect(frameAt(recorded.frames, 1e9)[0]!.x).toBe(plain.world.bodies[0]!.x);
    expect(JSON.parse(JSON.stringify(plain.world.bodies))).toEqual(plain.world.bodies);
  });

  test('afterStep can pot a ball, and potted balls touch nothing', () => {
    const { world: end } = simulate(world([ball(0, 50, 150, 300), ball(1, 200, 150)]), {
      afterStep: ({ bodies }) => {
        if (bodies[0]!.x > 120) bodies[0]!.out = true;
      },
    });
    expect(end.bodies[0]!.out).toBe(true);
    expect(end.bodies[1]!.x).toBe(200);
  });

  test('a force bends the path', () => {
    const { world: end } = simulate(world([ball(0, 50, 150, 200)], { force: () => [0, 30] }));
    expect(end.bodies[0]!.y).toBeGreaterThan(155);
  });

  test('stops at maxTime when nothing brakes', () => {
    const { time } = simulate(world([ball(0, 50, 150, 200)], { friction: 0, wallBounce: 1 }), {
      maxTime: 2,
    });
    expect(time).toBeCloseTo(2);
  });
});
