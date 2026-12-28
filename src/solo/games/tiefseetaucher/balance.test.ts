import { describe, expect, it } from 'vitest';

import { type Habit, playStory } from './bot';

/**
 * Bots play the whole story. The first one knows where things lie, the second one sees as far as a
 * person and turns back late. Nobody may get stuck or save for long.
 */
const longestDry = (diary: ReturnType<typeof playStory>['diary']) => {
  let dry = 0;
  return diary.reduce((most, d) => {
    dry = d.bought.length > 0 ? 0 : dry + 1;
    return Math.max(most, dry);
  }, 0);
};

describe('prices', () => {
  it.each<[Habit, number]>([
    ['balanced', 1],
    ['cheapest', 2],
    ['random', 3],
    ['greedy', 1],
  ])('lead a player who buys %s to the bell', (habit, seed) => {
    const { diary, purse } = playStory(seed, habit);
    expect(purse.rung).toBe(true);
    expect(diary.length).toBeGreaterThan(18);
    expect(diary.length).toBeLessThan(50);
    expect(longestDry(diary)).toBeLessThanOrEqual(5);
  });

  it.each([2, 3, 4, 18, 23])('pay a careless diver enough to go on, sea %i', (seed) => {
    const { diary } = playStory(seed, 'balanced', { care: 1, pace: 0.68, sight: 11, most: 16 });
    expect(diary.some((d) => d.lost) || diary.every((d) => d.haul >= 0)).toBe(true);
    expect(longestDry(diary)).toBeLessThanOrEqual(4);
    expect(diary.at(-1)!.zone).toBeGreaterThanOrEqual(1);
  });
});
