/** Helpers for engines. Pass `ctx.random`, never Math.random. */

type Random = () => number;

/** Whole number from 0 to `max` - 1. */
export function randomInt(random: Random, max: number): number {
  return Math.min(max - 1, Math.floor(random() * max));
}

export function pick<T>(random: Random, items: readonly T[]): T {
  const item = items[randomInt(random, items.length)];
  if (item === undefined) throw new Error('pick() needs at least one item');
  return item;
}

/** Fisher-Yates on a copy. */
export function shuffled<T>(random: Random, items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(random, i + 1);
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

export function rollDie(random: Random): number {
  return randomInt(random, 6) + 1;
}

/** Small seeded generator (mulberry32) for tests and repeatable content. */
export function seededRandom(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
