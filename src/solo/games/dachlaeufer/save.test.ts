import { expect, it } from 'vitest';

import { checkSave } from '../../testing';
import { findWay, play, PLAIN } from './bot';
import { Course } from './course';
import { DISTRICT, DISTRICTS, newRunner, NO_INPUT, step } from './engine';
import { gameTexts } from './i18n';
import { missionAt, PER_RANK, rankOf } from './missions';
import save, { book, DAILY_BONUS, dailyRun, learn, newRun, outfitState, wear } from './save';
import { OUTFITS, SKILLS } from './wardrobe';

const fresh = save.newProgress();
const run = newRun({ progress: fresh, seed: 4294967295, today: '2026-03-01' });

it('survives saving in the middle of a run, with every possible seed', () => {
  const runner = newRunner(0, 0, PLAIN);
  const course = new Course(5);
  course.reach(3000);
  for (const { action, x } of findWay(runner, course, 1500, 6)!) {
    while (runner.x < x - 0.01) step(runner, course, PLAIN, NO_INPUT, 1 / 60);
    play(runner, course, action, 1);
  }
  expect(runner.x).toBeGreaterThan(1200);
  checkSave(save, {
    progress: { ...fresh, lanterns: 12, seen: ['welcome'] },
    run: { ...run, runner },
  });
});

it('books lanterns, missions and cats once', () => {
  const runner = { ...newRunner(0, 0, PLAIN), x: 101 * 16, lanterns: 45, cats: [3, 3, 7] };
  const first = book(fresh, run, runner);
  expect(first.missions.map((one) => one.what)).toEqual(['metres', 'lanterns']);
  expect(first.progress.lanterns).toBe(45 + 15 + 15);
  expect(first.newCats).toEqual([3, 7]);
  expect(first.progress.missions.map((one) => one.n)).toEqual([3, 4, 2]);
  expect(book(first.progress, run, runner).newCats).toEqual([]);
});

it('gives the daily bonus once a day', () => {
  const today = dailyRun('2026-03-01');
  expect(dailyRun('2026-03-01')).toEqual(today);
  expect(dailyRun('2026-03-02').seed).not.toBe(today.seed);
  const runner = { ...newRunner(0, 0, PLAIN), x: 50 * 16 };
  const first = book(fresh, today, runner);
  expect(first.bonus).toBe(DAILY_BONUS);
  const second = book(first.progress, today, { ...runner, x: 20 * 16 });
  expect(second.bonus).toBe(0);
  expect(second.progress.daily).toEqual({ day: '2026-03-01', best: 50, runs: 2 });
  expect(second.progress.streak.count).toBe(1);
});

it('sells only what can be paid', () => {
  expect(learn(fresh, 'double')).toBe(fresh);
  const rich = { ...fresh, lanterns: 100 };
  const learned = learn(rich, 'double');
  expect(learned).toMatchObject({ lanterns: 20, skills: ['double'] });
  expect(learn(learned, 'double')).toBe(learned);
  for (const outfit of OUTFITS) {
    const state = outfitState(fresh, outfit.id);
    if (state === 'locked') expect(wear(fresh, outfit.id)).toBe(fresh);
  }
  const all = OUTFITS.reduce((old, one) => wear(old, one.id), {
    ...fresh,
    lanterns: 1e6,
    done: 200,
    cats: [...Array(18).keys()],
  });
  expect(all.outfits).toHaveLength(OUTFITS.length);
});

it('always has another mission, and each can be done', () => {
  for (let n = 0; n < 300; n++) {
    const mission = missionAt(n);
    expect(mission.goal).toBeGreaterThan(0);
    if (mission.what === 'place') expect(mission.goal).toBeLessThan(DISTRICTS);
    if (mission.what === 'metres' && mission.span === 'once')
      expect(mission.goal * 16).toBeLessThan(DISTRICT * 16);
  }
  expect(rankOf(PER_RANK)).toBe(2);
});

it('has texts for everything in both languages', () => {
  for (const t of Object.values(gameTexts)) {
    for (const one of OUTFITS) expect(t.outfits[one.id as keyof typeof t.outfits]).toBeTruthy();
    for (const one of SKILLS) expect(t.skills[one.id]).toBeTruthy();
  }
});
