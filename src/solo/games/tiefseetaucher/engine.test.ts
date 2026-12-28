import { describe, expect, it } from 'vitest';

import { shiftDay } from '../../kit/daily';
import { checkSave, simulate, testSeeds } from '../../testing';
import { playDive } from './bot';
import { isSeen, lookAround, NO_CHART, readChart, writeChart } from './chart';
import { ANIMALS, FINDS, HORNS, RELICS, WIDTH, WISHES, ZONE_TOP, zoneAt } from './data';
import {
  type Dive,
  type DiveEvent,
  homeward,
  rescued,
  saveDive,
  startDive,
  step,
  stow,
  usedOf,
  valueOf,
  wayHome,
} from './engine';
import { gameTexts } from './i18n';
import save, {
  buy,
  dailyRun,
  dayRule,
  DAY_RULES,
  diveIn,
  newRun,
  noLevels,
  noteFind,
  noteHorn,
  type Progress,
  rang,
  settleDaily,
  settleDive,
  startOf,
} from './save';
import { buildSea, cellOf, distances, NEVER, type Sea } from './world';

const fresh = (change: Partial<Progress> = {}): Progress => ({
  ...save.newProgress(),
  sea: 7,
  ...change,
});
const runOf = (progress: Progress) => newRun({ progress, seed: 42, today: '2026-05-01' });
const diveOf = (change: Partial<Progress> = {}): Dive => {
  const progress = fresh(change);
  return startDive(startOf(progress, runOf(progress)));
};
const d40 = () => buildSea(7).doors.map((_, i) => i);
const still = { x: 0, y: 0, flash: false };

describe('sea', () => {
  it('has everything that the story needs, in every sea, and nothing is walled in', () => {
    for (const seed of testSeeds()) {
      const sea = buildSea(seed);
      const reach = (p: { x: number; y: number }, name: string) =>
        expect(sea.home[cellOf(p.x, p.y)], `${name} in sea ${seed}`).toBeLessThan(NEVER);
      expect(sea.horns).toHaveLength(HORNS);
      expect(sea.relics).toHaveLength(RELICS.length);
      sea.horns.forEach((h, i) => {
        reach(h, `horn ${i}`);
        expect(Math.abs(zoneAt(h.y) - i)).toBeLessThanOrEqual(1);
      });
      sea.relics.forEach((r, i) => reach(r, `relic ${i}`));
      reach(sea.bell, 'bell');
      for (const spot of sea.spots) reach(spot, 'spot');
      expect(sea.dens.length).toBeGreaterThanOrEqual(12);
      expect(sea.pockets.length).toBeGreaterThan(2);
    }
  });

  it('is the same for the same number', () => {
    expect(buildSea(5).tiles).toEqual(buildSea(5).tiles);
    expect(buildSea(5).tiles).not.toEqual(buildSea(6).tiles);
  });

  it('keeps the bell behind the gate, and the first horn in the open', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const sea = buildSea(seed);
      const closed = distances(sea.tiles, 48, 1, false);
      expect(closed[cellOf(sea.bell.x, sea.bell.y)]).toBe(NEVER);
      expect(closed[cellOf(sea.horns[0]!.x, sea.horns[0]!.y)]).toBeLessThan(NEVER);
    }
  });
});

describe('dive', () => {
  it('uses up air under water and ends when it is gone', () => {
    const d = diveOf();
    d.y = 20;
    d.animals = [];
    const events: DiveEvent[] = [];
    simulate(d, (w, dt) => step(w, still, dt, (e) => events.push(e)), 60);
    expect(d.over).toBe('drowned');
    expect(d.time).toBeGreaterThan(40);
    expect(events.at(-1)).toEqual({ kind: 'over' });
  });

  it('does not end at the boat before the diver has left, and ends when he is back', () => {
    const d = diveOf();
    simulate(d, (w, dt) => step(w, still, dt), 5);
    expect(d.over).toBeNull();
    d.left = true;
    d.y = 1;
    step(d, still, 1 / 60);
    expect(d.over).toBe('home');
  });

  it('needs much more air below the depth of the suit', () => {
    const air = (suit: number) => {
      const d = diveOf({ levels: { ...noLevels(), tank: 4, suit } });
      d.x = 48.5;
      d.y = 200;
      d.animals = [];
      for (let i = 0; i < 300; i++) {
        d.x = 48.5;
        d.y = 200;
        step(d, still, 1 / 60);
      }
      return 136 - d.air;
    };
    expect(air(3)).toBeCloseTo(5, 0);
    expect(air(0)).toBeGreaterThan(air(3) * 3);
  });

  it('leaves cheap things behind for something better, never the other way round', () => {
    expect(stow(['shell', 'shell'], 'gold', 2)).toEqual({
      cargo: ['shell', 'gold'],
      dropped: ['shell'],
    });
    expect(stow(['gold', 'gold'], 'shell', 2)).toBeNull();
    const chest = stow(['shell', 'gold', 'shell', 'shell'], 'chest', 4)!;
    expect(usedOf(chest.cargo)).toBeLessThanOrEqual(4);
    expect(chest.cargo).toContain('gold');
  });

  it('survives saving in the middle', () => {
    const progress = fresh({ dives: 3 });
    const run = diveIn(runOf(progress));
    const start = startOf(progress, run);
    const d = startDive(start);
    simulate(d, (w, dt) => step(w, { x: 0.4, y: 1, flash: false }, dt), 9);
    const saved = saveDive(d);
    checkSave(save, { progress, run: { ...run, dive: saved } });
    const again = startDive(start, JSON.parse(JSON.stringify(saved)));
    expect(saveDive(again)).toEqual(saved);
  });

  it('knows the way home from every place', () => {
    const d = diveOf();
    const home = distances(d.tiles, 48, 1, false);
    for (const spot of d.sea.spots) {
      if (home[cellOf(spot.x, spot.y)] === NEVER) continue;
      d.x = spot.x + 0.5;
      d.y = spot.y + 0.5;
      expect(wayHome(d, home)).toBeGreaterThan(2);
      expect(homeward(d, home)).not.toBeNull();
    }
  });

  /** A diver in the water of one place, all alone. */
  const diverAt = (sea: Sea, x: number, y: number, levels = noLevels()) => {
    const progress = fresh({ levels });
    const start = { ...startOf(progress, runOf(progress)), sea };
    const d = startDive(start);
    Object.assign(d, { x, y, air: 999, left: true, animals: [] });
    return { start, d };
  };
  const ways = Array.from({ length: 8 }, (_, i) => [
    Math.cos((i * Math.PI) / 4),
    Math.sin((i * Math.PI) / 4),
  ]);

  it('never pins anybody to a wall in a current, with any fins', () => {
    for (const seed of [3, 7780, 15557])
      for (const fins of [0, 2, 5]) {
        const sea = buildSea(seed);
        for (const s of sea.spots) {
          const inside = (c: Sea['streams'][number]) =>
            s.x >= c.x && s.x < c.x + c.w && s.y >= c.y && s.y < c.y + c.h;
          if (!sea.streams.some(inside)) continue;
          const { d } = diverAt(sea, s.x + 0.5, s.y + 0.5, {
            ...noLevels(),
            tank: 6,
            suit: 4,
            fins,
          });
          for (let i = 0; i < 90; i++) step(d, still, 1 / 60);
          const from = { x: d.x, y: d.y };
          const far = ways.map(([x, y]) => {
            Object.assign(d, from, { vx: 0, vy: 0 });
            let most = 0;
            for (let i = 0; i < 150; i++) {
              step(d, { x: x!, y: y!, flash: false }, 1 / 60);
              most = Math.max(most, Math.hypot(d.x - from.x, d.y - from.y));
            }
            return most;
          });
          expect(Math.max(...far), `sea ${seed}, fins ${fins}, ${s.x} ${s.y}`).toBeGreaterThan(1);
        }
      }
  });

  it('goes on exactly where it was saved, and frees who was saved inside a wall', () => {
    const sea = buildSea(7);
    for (const s of sea.spots.slice(0, 60)) {
      const { start, d } = diverAt(sea, s.x + 0.5, s.y + 0.5);
      for (let i = 0; i < 60; i++) step(d, { x: 1, y: 1, flash: false }, 1 / 60);
      const saved = JSON.parse(JSON.stringify(saveDive(d)));
      expect(startDive(start, saved)).toMatchObject({ x: d.x, y: d.y });
      // Older saves were rounded, up to half a hundredth into the rock.
      const old = startDive(start, { ...saved, x: d.x + 0.005, y: d.y + 0.005 });
      expect(Math.hypot(old.x - d.x, old.y - d.y)).toBeLessThan(0.05);
      old.animals = [];
      const from = { x: old.x, y: old.y };
      const far = ways.map(([x, y]) => {
        Object.assign(old, from, { vx: 0, vy: 0 });
        for (let i = 0; i < 60; i++) step(old, { x: x!, y: y!, flash: false }, 1 / 60);
        return Math.hypot(old.x - from.x, old.y - from.y);
      });
      expect(Math.max(...far)).toBeGreaterThan(0.5);
    }
  });

  it('keeps the opened doors of a dive of the day', () => {
    const run = dailyRun('2027-01-05');
    const start = startOf(fresh(), run);
    const d = startDive(start);
    const [cell] = d.sea.doors[0]!.cells;
    d.doors.add(0);
    for (const c of d.sea.doors[0]!.cells) d.tiles[c] = 0;
    Object.assign(d, { x: (cell! % 96) + 0.5, y: Math.floor(cell! / 96) + 0.5, left: true });
    const saved = saveDive(d);
    checkSave(save, { progress: fresh(), run: { ...run, dive: saved } });
    const again = startDive(start, saved);
    expect([again.x, again.y]).toEqual([d.x, d.y]);
    expect(again.tiles[cell!]).toBe(0);
    // Older saves know no doors. The diver stays down there instead of winning at the boat.
    const old = startDive(start, { ...saved, doors: undefined });
    expect(Math.hypot(old.x - d.x, old.y - d.y)).toBeLessThan(9);
  });

  it('pays a relic once, with the find that follows', () => {
    const progress = fresh({ levels: { ...noLevels(), suit: 4 } });
    const d = startDive(startOf(progress, runOf(progress)));
    const relic = d.sea.relics[0]!;
    Object.assign(d, { x: relic.x + 0.5, y: relic.y + 0.5, left: true, animals: [] });
    const events: DiveEvent[] = [];
    step(d, still, 1 / 60, (e) => events.push(e));
    expect(events.map((e) => e.kind).filter((k) => k === 'relic' || k === 'find')).toEqual([
      'relic',
      'find',
    ]);
    const { pay, progress: next } = noteFind(progress, RELICS[0]!.id);
    expect(pay).toBe(RELICS[0]!.value);
    expect(next).toMatchObject({ coins: pay, relics: [0] });
  });

  it('lets the bell ring again after a reload in the middle of it', () => {
    const progress = fresh({
      levels: { ...noLevels(), tank: 6, suit: 4 },
      horns: [0, 1, 2, 3],
      doors: d40(),
    });
    const start = startOf(progress, runOf(progress));
    const ring = (d: Dive) => {
      d.animals = [];
      const kinds: string[] = [];
      for (let i = 0; i < 200 && !kinds.includes('bell'); i++)
        step(d, still, 1 / 60, (e) => kinds.push(e.kind));
      return kinds.includes('bell');
    };
    const d = startDive(start);
    Object.assign(d, { x: d.sea.bell.x + 0.5, y: d.sea.bell.y + 0.5, left: true });
    expect(ring(d)).toBe(true);
    const again = startDive(start, saveDive(d));
    expect(ring(again)).toBe(true);
    for (let i = 0; i < 400; i++) step(again, still, 1 / 60);
    expect(again.over).toBe('bell');
    expect(rang(progress)).toMatchObject({ rung: true, told: HORNS + 2 });
  });

  it('never leaves the water or breaks, whatever people press', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const d = diveOf({ levels: { ...noLevels(), tank: 6, suit: 4, tool: 2, flash: 3, fins: 5 } });
      d.y = 2;
      d.air = 200;
      let [x, y] = [0, 1];
      simulate(
        d,
        (w, dt) => {
          step(w, { x, y, flash: w.tick % 400 === 0 }, dt);
          if (w.tick % 40 === 0) {
            x = Math.sin(w.tick * seed);
            y = Math.cos(w.tick * 1.7 * seed) + 0.35;
          }
          expect(Number.isFinite(w.x + w.y + w.air)).toBe(true);
          expect(w.tiles[cellOf(Math.floor(w.x), Math.floor(w.y))]).toBe(0);
        },
        120,
      );
    }
  });
});

describe('progress', () => {
  it('pays a find once', () => {
    const one = noteFind(fresh(), 'turtle');
    expect(one.pay).toBeGreaterThan(0);
    expect(noteFind(one.progress, 'turtle').pay).toBe(0);
    const horn = noteHorn(fresh(), 2);
    expect(noteHorn(horn.progress, 2).pay).toBe(0);
  });

  it('saves more from a deep dive, but never the best', () => {
    const cargo = [...Array.from({ length: 12 }, () => 'nodule' as const), 'sapphire' as const];
    const saved = [10, 100, 200, 300, 400].map((deepest) => rescued(cargo, deepest));
    expect(saved.map((s) => s.length)).toEqual([3, 3, 5, 8, 10]);
    expect(saved.flat()).not.toContain('sapphire');
  });

  it('saves the three cheapest things when the air runs out', () => {
    const old = fresh({ coins: 50, dives: 4, levels: { ...noLevels(), tank: 2 } });
    const { progress, report } = settleDive(old, runOf(old), {
      safe: false,
      cargo: ['gold', 'shell', 'ring', 'glass', 'shell'],
      deepest: 30,
    });
    const saved = ['shell', 'shell', 'glass'] as const;
    expect(progress.coins).toBe(50 + valueOf(saved));
    expect(progress.brought[0]).toBe(2);
    expect(progress.levels).toEqual(old.levels);
    expect(progress.deepest).toBe(30);
    expect(report).toMatchObject({ safe: false, value: valueOf(saved), cargo: saved });
  });

  it('sells the net and fulfils requests, only the open ones count', () => {
    const old = fresh();
    const { progress, report } = settleDive(old, runOf(old), {
      safe: true,
      cargo: ['shell', 'shell', 'shell'],
      deepest: 20,
    });
    expect(report.wishes).toEqual([0]);
    expect(progress.coins).toBe(valueOf(['shell', 'shell', 'shell']) + WISHES[0]!.pay);
    checkSave(save, { progress, run: { ...runOf(progress), place: 'boat', report } });
  });

  it('never sells equipment without the money', () => {
    const poor = fresh({ coins: 10 });
    expect(buy(poor, 'tank')).toBe(poor);
    const rich = buy(fresh({ coins: 100 }), 'tank');
    expect(rich.levels.tank).toBe(1);
    expect(rich.coins).toBeGreaterThanOrEqual(0);
  });

  it('keeps the chart', () => {
    const seen = readChart(NO_CHART);
    lookAround(seen, 48, 100, 8);
    const again = readChart(writeChart(seen));
    expect(again).toEqual(seen);
    expect(isSeen(again, 48, 100)).toBe(true);
    expect(isSeen(again, 5, 300)).toBe(false);
  });

  it('keeps the best of the new day when a dive from before midnight ends', () => {
    const today = settleDaily(fresh(), '2026-05-02', 300);
    const late = settleDaily(today, '2026-05-01', 900);
    expect(late.daily).toEqual({ day: '2026-05-02', best: 300 });
    expect(late.streak).toEqual(today.streak);
    expect(settleDaily(late, '2026-05-03', 10).daily).toEqual({ day: '2026-05-03', best: 10 });
  });

  it('keeps the dive of the day beside the own sea', () => {
    expect(save.slotOf!(dailyRun('2026-05-01'))).not.toBe(save.slotOf!(runOf(fresh())));
  });
});

describe('dive of the day', () => {
  it('brings something home on every day and shows every rule', () => {
    const rules = new Set<string>();
    const values: number[] = [];
    for (let i = 0; i < 30; i++) {
      const day = shiftDay('2026-12-20', i);
      rules.add(dayRule(day));
      const start = startOf(fresh({ rung: true }), dailyRun(day));
      const { dive } = playDive(start, { care: 0.6, pace: 0.8 });
      if (dive.over === 'home') values.push(valueOf(dive.cargo));
    }
    expect(rules.size).toBe(DAY_RULES.length);
    // The bot does not evade animals, so now and then one costs it the dive.
    expect(values.length).toBeGreaterThanOrEqual(26);
    expect(Math.min(...values)).toBeGreaterThan(200);
    const done = settleDaily(settleDaily(fresh(), '2026-05-01', 500), '2026-05-01', 300);
    expect(done.daily?.best).toBe(500);
    expect(done.streak.count).toBe(1);
  });
});

describe('texts', () => {
  it('names and explains every find in both languages', () => {
    expect(FINDS.length).toBeGreaterThanOrEqual(40);
    expect(new Set(FINDS).size).toBe(FINDS.length);
    for (const locale of ['de', 'en'] as const) {
      const names = FINDS.map((id) => gameTexts[locale].names[id].name);
      expect(new Set(names).size).toBe(FINDS.length);
      for (const wish of WISHES) expect(gameTexts[locale].wish(wish).length).toBeGreaterThan(5);
      expect(JSON.stringify(gameTexts[locale])).not.toMatch(/[–—]| - /);
    }
  });

  it('has animals in all five zones', () => {
    for (const zone of [0, 1, 2, 3, 4])
      expect(ANIMALS.filter((a) => a.zone === zone).length).toBeGreaterThanOrEqual(5);
    expect(ZONE_TOP).toHaveLength(6);
    expect(WIDTH).toBe(96);
  });
});
