import { describe, expect, it } from 'vitest';

import { dangerOf, fits, mirrored, newWorld, step, wayTime } from './engine';
import { TIME_GOALS } from './goals';
import { CHAPTER_SIZE, CHAPTERS, levelOf, SPECS } from './levels';
import { PROOFS } from './proofs';
import { replayWay } from './solver';

it('has five chapters of nine levels', () => {
  expect(CHAPTERS.map((chapter) => chapter.length)).toEqual(Array(5).fill(CHAPTER_SIZE));
  expect(PROOFS).toHaveLength(SPECS.length);
});

/**
 * Each level comes with two recorded ways: one unseen in time, one unseen with all crates. They were
 * found with a margin of 0.2 seconds, so nobody has to be perfect. New ways: `solve` in solver.ts.
 */
describe.each(SPECS.map((spec, i) => [i + 1, spec] as const))('level %i', (n, spec) => {
  const level = levelOf(n);
  const [fast, full] = PROOFS[n - 1]!;

  it('is well formed', () => {
    expect(spec.map).toHaveLength(17);
    for (const row of spec.map) expect(row).toMatch(/^[.#H=~<>^vSGcb|w]{11}$/);
    for (const at of [level.start, level.goal, ...level.crates])
      expect(fits(level, at.x, at.y, false)).toBe(true);
    expect(level.crates.length).toBeGreaterThan(0);
    expect(spec.map.join('').includes('|')).toBe(level.winch !== null);
  });

  it('can be done unseen in time', () => {
    const world = replayWay(level, fast);
    expect(world).toMatchObject({ state: 'won', seen: false });
    expect(wayTime(world) * 1.2).toBeLessThan(TIME_GOALS[n - 1]!);
  });

  it('can be done unseen with all crates', () => {
    const world = replayWay(level, full);
    expect(world).toMatchObject({ state: 'won', seen: false });
    expect(world.crates).toBe((1 << level.crates.length) - 1);
  });

  it('can be done in the mirror too', () => {
    const swap: Record<string, string> = { 1: '5', 2: '4', 4: '2', 5: '1', 6: '8', 8: '6' };
    const world = replayWay(mirrored(level), [...full].map((move) => swap[move] ?? move).join(''));
    expect(world.state).toBe('won');
  });

  it('leaves a waiting boat alone', () => {
    const world = newWorld(level);
    for (let i = 0; i < 60 * 40; i++) step(level, world, { x: 0, y: 0 }, 1 / 60);
    expect(dangerOf(world)).toBe(0);
    expect(world.began).toBeNull();
  });
});
