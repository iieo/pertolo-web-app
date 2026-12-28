import { z } from 'zod';

export { pick, randomInt, rollDie, shuffled } from '@/duels/kit/random';

/**
 * Seeded generator (mulberry32) whose position can be saved. Put `random.state()` into the run and
 * go on later with `createRandom(state)`, so a reload never changes what comes next.
 */
export interface SavableRandom {
  (): number;
  state: () => number;
}

export function createRandom(state: number): SavableRandom {
  let a = state >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Object.assign(next, { state: () => a });
}

/** The same text always gives the same whole number, for example `seedOf('angelsee', today)`. */
export function seedOf(...parts: readonly (string | number)[]): number {
  let h = 0x811c9dc5;
  for (const char of parts.join('|')) h = Math.imul(h ^ char.codePointAt(0)!, 0x01000193);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Largest value of `freshSeed`, `seedOf` and `random.state()`. */
export const MAX_SEED = 4294967295;

/** For every seed and every saved `random.state()` in a run, so no save is refused for its size. */
export const seedSchema = z.number().int().min(0).max(MAX_SEED);

/** A new seed for a new game. Not for rendering, only for handlers. */
export function freshSeed(): number {
  return Math.floor(Math.random() * (MAX_SEED + 1));
}
