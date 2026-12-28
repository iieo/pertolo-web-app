import { expect, it } from 'vitest';

import { checkSave } from '../../testing';
import { newWorld, step } from './engine';
import { emptySave, savedRun, withRun } from '../../kit/save';
import { countsOf, restart, type Sea } from './sea';
import { TIME_GOALS } from './goals';
import { gameTexts } from './i18n';
import { CHAPTERS, levelOf } from './levels';
import save, {
  addResult,
  addTrip,
  isOpen,
  LEVELS,
  nextLevel,
  starCount,
  startLevel,
  startTrip,
} from './save';

const none = save.newProgress();
const miss = { time: false, unseen: false, cargo: false };

it('survives saving in the middle of every level', () => {
  for (let n = 1; n <= LEVELS; n++) {
    const level = levelOf(n);
    const world = newWorld(level);
    for (let i = 0; i < 90; i++) step(level, world, { x: 0.3, y: -1, decoy: i === 20 }, 1 / 60);
    checkSave(save, {
      progress: addTrip(addResult(none, n, { ...miss, unseen: true }, 83), '2026-03-01', 412),
      run: { ...startLevel(n), world, tries: 4 },
    });
  }
  const trip = startTrip('2026-03-01');
  checkSave(save, { progress: none, run: trip });
});

it('drops a world that does not belong to the level', () => {
  const run = { ...startLevel(2), world: newWorld(levelOf(1)) };
  expect(save.run.safeParse(run).success).toBe(false);
});

it('adds stars up over several tries and keeps the best time', () => {
  const one = addResult(none, 3, { ...miss, time: true }, 80);
  const two = addResult(one, 3, { ...miss, cargo: true }, 120);
  expect(starCount(two.stars[3]!)).toBe(2);
  expect(two.times[3]).toBe(80);
});

it('lets people skip two levels, not more, and arriving is enough', () => {
  expect([1, 2, 3, 4].map((n) => isOpen(none, n))).toEqual([true, true, true, false]);
  expect(isOpen(addResult(none, 1, miss, 300), 4)).toBe(true);
  expect(nextLevel(addResult(none, 1, miss, 300))).toBe(2);
});

it('has the same trip for everyone, and a new one every day', () => {
  expect(startTrip('2026-03-01')).toEqual(startTrip('2026-03-01'));
  const trips = new Set<string>();
  for (let day = 1; day <= 28; day++) {
    const { trip } = startTrip(`2026-02-${String(day).padStart(2, '0')}`);
    expect(new Set(trip!.levels).size).toBe(3);
    expect(trip!.levels).not.toContain(1);
    trips.add(trip!.levels.join());
  }
  expect(trips.size).toBeGreaterThan(24);
  expect(addTrip(addTrip(none, '2026-03-01', 300), '2026-03-01', 350).trip!.best).toBe(300);
});

it('has a name, a time and a chapter for every level', () => {
  expect(TIME_GOALS).toHaveLength(LEVELS);
  for (const t of Object.values(gameTexts)) {
    expect(new Set(t.names).size).toBe(LEVELS);
    expect(t.chapters).toHaveLength(CHAPTERS.length);
  }
});

it('keeps a trip aside however many nights were only opened', () => {
  const begin = startTrip('2026-05-01');
  const trip = { ...begin, trip: { ...begin.trip!, leg: 2, time: 400 } };
  let data = withRun(save, emptySave(save), trip);
  for (let n = 1; n <= 13; n++) {
    data = withRun(save, data, { ...startLevel(n), world: newWorld(levelOf(n)) });
  }
  expect(savedRun(save, data, begin)?.trip?.leg).toBe(2);
});

it('counts a night as begun once something happened', () => {
  const world = newWorld(levelOf(29));
  const isBegun = save.isBegun!;
  expect(isBegun({ ...startLevel(29), world })).toBe(false);
  expect(isBegun({ ...startLevel(29), world: { ...world, began: 0 } })).toBe(true);
  expect(isBegun({ ...startLevel(29), world: { ...world, decoys: 0 } })).toBe(true);
  expect(isBegun({ ...startLevel(29), tries: 2 })).toBe(true);
});

it('counts a failed try at once and only once', () => {
  const level = levelOf(2);
  const world = { ...newWorld(level), began: 0, time: 30, state: 'caught' as const };
  const sea: Sea = { level, world, path: [], tries: 1, lost: 50, back: 0 };
  expect(countsOf(sea)).toEqual({ tries: 2, lost: 350 });
  restart(sea);
  expect(countsOf(sea)).toEqual({ tries: 2, lost: 350 });
});
