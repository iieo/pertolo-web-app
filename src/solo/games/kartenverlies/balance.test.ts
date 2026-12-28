import { expect, it } from 'vitest';

import { type Bot, goodBot, playRun, randomBot, simpleBot } from './bots';
import { HERO_IDS, startRun } from './engine';
import { RELAXED } from './fight';

/** Small samples. The numbers of thousands of runs are in the report, this only guards them. */
const share = (bot: Bot, hero: (typeof HERO_IDS)[number], runs: number, depth = 0) => {
  let won = 0;
  for (let seed = 1; seed <= runs; seed++) {
    const end = playRun(startRun({ seed: seed * 101, hero, depth, wave: 7 }), bot, seed);
    if (end.phase.k === 'over' && end.phase.won) won++;
  }
  return won / runs;
};

it.each(HERO_IDS)(
  '%s is winnable for good players and not by luck',
  (hero) => {
    const good = share(goodBot('smart', 2), hero, 60);
    expect(good).toBeGreaterThan(0.2);
    expect(good).toBeLessThan(0.75);
    expect(share(randomBot, hero, 100)).toBeLessThan(0.03);
  },
  60_000,
);

it('lets beginners see the end on the relaxed way', () => {
  const won = share(simpleBot, 'runa', 150, RELAXED);
  expect(won).toBeGreaterThan(0.2);
  expect(won).toBeLessThan(0.5);
}, 60_000);
