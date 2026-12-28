import { describe, expect, it } from 'vitest';

import { simulate } from '../../testing';
import {
  BOAT,
  dangerOf,
  fits,
  isHidden,
  type Level,
  lightReach,
  medalsOf,
  mirrored,
  newWorld,
  parseLevel,
  poseOf,
  SEEN,
  step,
  type Steer,
  wayTime,
  wrap,
} from './engine';
import { route } from './route';

const map = (rows: Record<number, string>) =>
  Array.from(
    { length: 17 },
    (_, i) => rows[i] ?? (i === 1 ? '.....G.....' : i === 15 ? '.....S.....' : '...........'),
  );
const go = (level: Level, steer: (time: number) => Steer, seconds: number) => {
  const world = newWorld(level);
  simulate(world, (one, dt) => step(level, one, steer(one.time), dt), seconds);
  return world;
};
const up = () => ({ x: 0, y: -1 });

describe('light', () => {
  const level = parseLevel({ map: map({ 8: '....#......' }), guards: ['lamp 10,8 180 r9 w20'] });
  it('stops at rocks and goes on beside them', () => {
    expect(lightReach(level, 10.5, 8.5, Math.PI, 9)).toBeCloseTo(5.5);
    expect(lightReach(level, 10.5, 8.5, Math.PI - 0.3, 9)).toBe(9);
  });
  it('leaves the shadow behind a rock dark', () => {
    const shadow = { ...level, start: { x: 2.8, y: 8.5 } };
    const world = newWorld(shadow);
    world.x = 2.8;
    simulate(
      world,
      (one, dt) => step({ ...shadow, start: { x: 0, y: 0 } }, one, { x: 0, y: 0 }, dt),
      2,
    );
    expect(dangerOf(world)).toBe(0);
  });
  it('shines over the rock a tower stands on', () => {
    const tower = parseLevel({
      map: map({ 7: '....###....', 8: '....###....', 9: '....###....' }),
      guards: ['lamp 5,8 0 r5'],
    });
    expect(lightReach(tower, 5.5, 8.5, 0, 5)).toBe(5);
  });
});

describe('being seen', () => {
  const level = parseLevel({ map: map({}), guards: ['lamp 0,8 0 r11 w20'] });
  it('gives a moment to escape, and calms down in the dark', () => {
    const events: string[] = [];
    const world = newWorld(level);
    world.y = 8.5;
    const still = { x: 0, y: 0 };
    let time = 0;
    while (world.state === 'play' && time < 5) {
      step(level, world, still, 1 / 60, (event) => events.push(event));
      time += 1 / 60;
    }
    expect(time).toBeGreaterThan(0.6);
    expect(time).toBeLessThan(1.8);
    expect(events).toEqual(['spotted', 'caught']);

    const lucky = newWorld(level);
    lucky.y = 9.6;
    simulate(lucky, (one, dt) => step(level, one, { x: 0, y: 1 }, dt), 3);
    expect(lucky.state).toBe('play');
    expect(lucky.seen).toBe(true);
    expect(dangerOf(lucky)).toBe(0);
    expect(medalsOf(level, lucky, 60).unseen).toBe(false);
  });
  it('never sees the boat at the start', () => {
    const lit = parseLevel({ map: map({}), guards: ['lamp 5,12 90 r6 w30'] });
    expect(dangerOf(go(lit, () => ({ x: 0, y: 0 }), 10))).toBe(0);
  });
  it('sees into reeds only from close by', () => {
    const reeds = parseLevel({ map: map({ 8: '....~~~....' }), guards: ['lamp 0,8 0 r11 w20'] });
    expect(isHidden(reeds, 5.5, 8.5, 0)).toBe(true);
    const world = newWorld(reeds);
    world.y = 8.5;
    simulate(world, (one, dt) => step(reeds, one, { x: 0, y: 0 }, dt), 3);
    expect(dangerOf(world)).toBeLessThan(SEEN);
  });
});

describe('things in the water', () => {
  it('turns heads with bells and decoys, and only for a while', () => {
    const level = parseLevel({ map: map({}), guards: ['lamp 0,8 -90 r4'], decoys: 1 });
    const world = newWorld(level);
    simulate(world, (one, dt) => step(level, one, { x: 0, y: 0, decoy: one.time === 0 }, dt), 3);
    const to = Math.atan2(level.start.y - 8.5, level.start.x - 0.5);
    expect(Math.abs(wrap(poseOf(level, world, 0).aim - to))).toBeGreaterThan(0.5);
    const near = parseLevel({ map: map({ 13: '.....b.....' }), guards: ['lamp 0,8 -90 r4'] });
    const rung = go(near, up, 1.8);
    expect(rung.call?.bell).toBe(0);
    expect(Math.sin(poseOf(near, rung, 0).aim)).toBeGreaterThan(0);
    simulate(rung, (one, dt) => step(near, one, { x: 0, y: 0 }, dt), 9);
    expect(Math.sin(poseOf(near, rung, 0).aim)).toBeLessThan(-0.9);
  });
  it('carries the boat with the current', () => {
    const level = parseLevel({ map: map({ 14: '>>>>>>>>>>>' }), guards: [] });
    const world = newWorld(level);
    world.y = 14.5;
    simulate(world, (one, dt) => step(level, one, { x: 0, y: 0 }, dt), 2);
    expect(world.x).toBeGreaterThan(7);
  });
  it('keeps the chain closed until the winch is turned', () => {
    const level = parseLevel({ map: map({ 6: '|||||||||||', 10: 'w..........' }), guards: [] });
    expect(go(level, up, 8).y).toBeGreaterThan(7);
    const world = newWorld(level);
    world.x = 0.5;
    simulate(world, (one, dt) => step(level, one, up(), dt), 7);
    expect(world.open).toBe(true);
    expect(world.y).toBeLessThan(6);
  });
});

it('starts the clock with the first move', () => {
  const level = parseLevel({ map: map({}), guards: [] });
  const world = go(level, (time) => (time < 5 ? { x: 0, y: 0 } : up()), 14);
  expect(world.state).toBe('won');
  expect(wayTime(world)).toBeGreaterThan(5);
  expect(wayTime(world)).toBeLessThan(7);
});

it('never leaves the water, however wild the steering', () => {
  const level = parseLevel({
    map: map({ 5: '##.##.##.##', 8: '..#.....#..', 11: '=====.=====' }),
    guards: [],
  });
  const world = newWorld(level);
  let k = 0;
  simulate(
    world,
    (one, dt) => {
      step(level, one, { x: Math.sin(k * 0.7) * 2, y: Math.cos(k++ * 0.031) * 2 }, dt);
      if (one.state === 'won') one.state = 'play';
      if (!fits(level, one.x, one.y, false, BOAT - 0.001)) throw new Error(`${one.x},${one.y}`);
    },
    60,
  );
});

it('finds ways round rocks, and to the nearest water', () => {
  const level = parseLevel({ map: map({ 9: '.##########' }), guards: [] });
  const way = route(level, level.start, level.goal, false);
  expect(way.length).toBeGreaterThan(1);
  expect(way.at(-1)).toEqual(level.goal);
  const land = route(level, level.start, { x: 5.5, y: 9.5 }, false).at(-1)!;
  expect(Math.hypot(land.x - 5.5, land.y - 9.5)).toBeLessThan(1.3);
});

it('is the same game in the mirror', () => {
  const level = parseLevel({
    map: map({ 8: '...#....~~.', 10: '>>>>.......' }),
    guards: ['lamp 0,6 -30:40 r8', 'boat 2,4>8,4'],
    fog: ['2,7>8,7'],
  });
  const flipped = mirrored(level);
  const steer = (time: number) => ({ x: Math.sin(time * 1.3), y: -0.6 });
  const [a, b] = [go(level, steer, 9), go(flipped, (time) => ({ x: -steer(time).x, y: -0.6 }), 9)];
  expect(b.x).toBeCloseTo(level.w - a.x, 6);
  expect(b.y).toBeCloseTo(a.y, 6);
  expect(dangerOf(b)).toBeCloseTo(dangerOf(a), 6);
});
