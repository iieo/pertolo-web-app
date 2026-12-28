import { describe, expect, it } from 'vitest';

import { createRandom, seedOf } from '../../kit/random';
import { checkSave, testSeeds } from '../../testing';
import { FISH_W, paintBait, paintFish, paintGear } from './art';
import { playFight, playYears, relaxedFight } from './bot';
import {
  BAITS,
  ELDER,
  FISH,
  FISH_IDS,
  fishOf,
  type FishId,
  GEAR,
  LEGENDS,
  LETTERS,
  OPENS,
  PLACES,
  type Reach,
  type Season,
  type Time,
  TIMES,
  trophySize,
} from './data';
import {
  type Bite,
  bite,
  chances,
  isAround,
  momentAt,
  nextPart,
  nextSeason,
  type Spot,
  startFight,
  stepFight,
  wishOfDay,
  YEAR,
} from './engine';
import { gameTexts } from './i18n';
import save, {
  buyBait,
  buyGear,
  castOff,
  goTo,
  land,
  letterState,
  lose,
  newRun,
  openLetters,
  type Progress,
  readLetters,
  spotOf,
  tipOf,
  told,
  untold,
  wait,
  waitSeason,
} from './save';

const NONE = { rod: 0, reel: 0, line: 0, float: 0 };
const BEST = { rod: 3, reel: 3, line: 3, float: 3 };
const spot = (more: Partial<Spot> = {}): Spot => ({
  place: 'dock',
  moment: { time: 0, season: 0, day: 1, sky: 'clear' },
  bait: 'worm',
  reach: 0,
  levels: NONE,
  known: [],
  dry: 0,
  ...more,
});
const catchOf = (fish: Bite['fish'], size = fishOf(fish).size[1]): Bite => ({
  fish,
  size,
  wait: 3,
  seed: 5,
});

describe('the lake', () => {
  it('has at least 45 real fish and every one has a sound entry', () => {
    const real = FISH_IDS.filter((id) => !fishOf(id).legend);
    expect(real.length).toBeGreaterThanOrEqual(45);
    expect(new Set(FISH_IDS).size).toBe(FISH.length);
    for (const id of FISH_IDS) {
      const { size, places, times, seasons, baits, reach } = fishOf(id);
      expect(size[0] < size[1] && size[1] < size[2], id).toBe(true);
      for (const list of [places, times, seasons, baits, reach])
        expect(list.length).toBeGreaterThan(0);
      expect(trophySize(id)).toBeLessThan(size[2]);
    }
  });

  it('turns through the day, four seasons and only fitting weather', () => {
    for (const seed of testSeeds()) {
      const a = momentAt(seed, seed % YEAR);
      expect(momentAt(seed, seed % YEAR)).toEqual(a);
      if (a.sky === 'snow') expect(a.season).toBe(3);
      if (a.sky === 'storm') expect(a.season).toBe(1);
    }
    expect(momentAt(1, nextPart(0)).time).toBe(1);
    expect(momentAt(1, nextSeason(5)).season).toBe(1);
    expect(momentAt(1, YEAR).season).toBe(0);
  });

  it('always has something that bites', () => {
    for (const place of PLACES)
      for (let time = 0; time < TIMES.length; time++)
        for (let season = 0; season < 4; season++)
          for (const levels of [NONE, BEST]) {
            const moment = {
              time: time as Time,
              season: season as Season,
              day: 1,
              sky: 'clear' as const,
            };
            const all = chances(spot({ place, moment, levels }));
            expect(all.length, `${place} ${time} ${season}`).toBeGreaterThan(0);
            expect(all.reduce((sum, one) => sum + one.share, 0)).toBeCloseTo(1);
          }
  });

  it('can bring every fish within four years on every seed', () => {
    for (const seed of testSeeds().slice(0, 40)) {
      const left = new Set<string>(FISH_IDS.filter((id) => id !== ELDER));
      for (let clock = 0; clock < YEAR * 4 && left.size > 0; clock = nextPart(clock)) {
        const moment = momentAt(seed, clock);
        for (const id of left)
          if (fishOf(id as never).places.some((p) => isAround(fishOf(id as never), p, moment)))
            left.delete(id);
      }
      expect([...left], String(seed)).toEqual([]);
    }
  });

  it('keeps big fish away from weak rods and sizes inside of their limits', () => {
    for (const seed of testSeeds()) {
      const levels = seed % 2 ? NONE : BEST;
      const at = spot({ levels, place: PLACES[seed % 5]!, reach: (seed % 3) as Reach });
      const on = bite(at, createRandom(seed));
      const [small, , big] = fishOf(on.fish).size;
      expect(on.size).toBeGreaterThanOrEqual(small);
      expect(on.size).toBeLessThanOrEqual(Math.min(big, levels === NONE ? 45 : 250));
    }
  });

  it('shows the old one only to those who know the other legends', () => {
    const others = LEGENDS.filter((id) => id !== ELDER);
    const base = { place: 'isle', levels: BEST, bait: 'dough' } as const;
    const comes = (known: readonly Bite['fish'][]) =>
      ([0, 1, 2, 3] as const).some((time) =>
        ([0, 1, 2, 3] as const).some((season) =>
          chances(spot({ ...base, known, moment: { time, season, day: 1, sky: 'clear' } })).some(
            (one) => one.fish.id === ELDER,
          ),
        ),
      );
    expect(comes(others.slice(1))).toBe(false);
    expect(comes(others)).toBe(true);
  });
});

describe('the fight', () => {
  const all = FISH_IDS.map((id, i): Bite => ({ ...catchOf(id), seed: i * 97 + 3 }));

  it('is always won by waiting and in the relaxed way', () => {
    for (const on of all) {
      const levels = fishOf(on.fish).size[1] > 45 ? BEST : NONE;
      expect(relaxedFight(on, levels).over, on.fish).toBe('landed');
    }
  });

  it('forgives slow hands with better equipment', () => {
    const share = (levels: typeof NONE, late: number) =>
      all.filter((on) => playFight(on, levels, late).over === 'landed').length / all.length;
    expect(share(NONE, 0.45)).toBeGreaterThan(0.95);
    expect(share(BEST, 1.2)).toBeGreaterThan(0.8);
    expect(share(BEST, 1.2)).toBeGreaterThan(share(NONE, 1.2));
  });

  it('never breaks while nobody winds, and does when somebody never stops', () => {
    const f = startFight(catchOf('pike'), NONE);
    for (let i = 0; i < 60 * 60; i++) stepFight(f, false, 1 / 60);
    expect(f.over).toBe(null);
    const g = startFight(catchOf('pike'), NONE);
    for (let i = 0; i < 60 * 60; i++) stepFight(g, true, 1 / 60);
    expect(g.over).toBe('gone');
  });
});

describe('the notebook', () => {
  const fresh = (): Progress => save.newProgress();

  it('writes down new kinds, records and money', () => {
    const a = land(fresh(), 7, catchOf('roach', 20), null);
    expect(a.outcome).toMatchObject({ isNew: true, record: null });
    expect(a.progress).toMatchObject({ seed: 7, clock: 1, known: ['roach'] });
    const b = land(a.progress, 7, catchOf('roach', 25), null);
    expect(b.outcome).toMatchObject({ isNew: false, record: 20 });
    expect(b.progress.caught.roach).toEqual({ n: 2, best: 25 });
    expect(b.progress.coins).toBe(a.outcome.pay + b.outcome.pay);
    const c = land(b.progress, 7, catchOf('roach', 22), null);
    expect(c.outcome.record).toBe(null);
    expect(c.progress.caught.roach!.best).toBe(25);
  });

  it('costs nothing but time when a fish gets away', () => {
    const p = { ...fresh(), coins: 50 };
    expect(lose(p, 3)).toEqual({ ...p, seed: 3, clock: 1 });
  });

  it('counts a cast at once, so leaving in the middle does not bring the same fish back', () => {
    const p = castOff(fresh(), 3);
    expect(p).toEqual({ ...fresh(), seed: 3, casts: 1 });
    expect(land(p, 3, catchOf('roach', 20), null).progress.casts).toBe(1);
    expect(lose(p, 3).casts).toBe(1);
  });

  it('shows somebody who never changes anything three kinds within seven casts', () => {
    let poor = 0;
    for (let seed = 1; seed <= 300; seed++) {
      let p: Progress = { ...fresh(), seed };
      for (let i = 0; i < 7; i++) {
        const on = bite(spotOf(p, seed), createRandom(seedOf('cast', String(seed), String(i))));
        p = land(castOff(p, seed), seed, on, null).progress;
      }
      if (p.known.length < 3) poor++;
    }
    expect(poor).toBeLessThan(30);
  });

  it('hints at another distance or bait only when that helps, and only now and then', () => {
    const p: Progress = { ...fresh(), seed: 1, known: ['roach', 'perch', 'bream', 'bleak'] };
    const tips = Array.from({ length: 12 }, (_, dry) => tipOf({ ...p, dry }, 1));
    expect(tips.filter(Boolean).length).toBeGreaterThan(0);
    tips.forEach((tip, dry) => dry % 4 !== 3 && expect(tip).toBe(null));
    expect(tipOf({ ...p, known: [...FISH_IDS], dry: 3 }, 1)).toBe(null);
  });

  it('opens the places and never sends anybody to a closed one', () => {
    for (const place of PLACES) {
      const p = { ...fresh(), known: FISH_IDS.slice(0, Math.max(0, OPENS[place] - 1)) };
      if (OPENS[place] > 0) expect(goTo(p, place)).toBe(p);
      const q = { ...fresh(), known: FISH_IDS.slice(0, OPENS[place]) };
      expect(goTo(q, place).place).toBe(place);
    }
  });

  it('sells only what can be paid, and every thing once', () => {
    const poor = fresh();
    expect(buyGear(poor, 'rod')).toBe(poor);
    expect(buyBait(poor, 'corn')).toBe(poor);
    let rich: Progress = { ...fresh(), coins: 100_000 };
    for (const gear of GEAR) for (let i = 0; i < 9; i++) rich = buyGear(rich, gear);
    expect(rich.levels).toEqual(BEST);
    for (const bait of [...BAITS, ...BAITS]) rich = buyBait(rich, bait);
    expect(new Set(rich.baits).size).toBe(BAITS.length);
    expect(rich.baits.length).toBe(BAITS.length);
    expect(rich.coins).toBeGreaterThan(0);
  });

  it('can fulfil every letter', () => {
    for (let i = 0; i < LETTERS.length; i++) {
      const { wish, after } = LETTERS[i]!;
      const id = wish.what === 'fish' ? wish.fish : null;
      if (id) {
        const f = fishOf(id);
        expect(f.size[2], id).toBeGreaterThan(wish.what === 'fish' ? (wish.size ?? 0) : 0);
        if (wish.what === 'fish' && wish.time !== undefined) expect(f.times).toContain(wish.time);
      }
      expect(after).toBeLessThan(FISH_IDS.length);
    }
    let p = land(fresh(), 1, catchOf('roach'), null).progress;
    p = land(p, 1, catchOf('roach'), null).progress;
    const third = land(p, 1, catchOf('bleak'), null);
    expect(third.outcome.letters).toContain(0);
    expect(third.progress.done).toContain(0);
    expect(openLetters(third.progress)).not.toContain(0);
    for (const i of openLetters(third.progress)) {
      const { now, goal } = letterState(third.progress, i);
      expect(now).toBeLessThanOrEqual(goal);
    }
    expect(readLetters(readLetters(p)).read).toEqual(readLetters(p).read);
  });

  it('thanks at once when a new letter asks for something that is known already', () => {
    const at = (known: FishId[], done: number[] = []): Progress => ({
      ...fresh(),
      known,
      caught: Object.fromEntries(known.map((id) => [id, { n: 1, best: 9 }])),
      done,
    });
    // The sixth kind brings the letter about the reed bay, three of them live there.
    const bay = land(
      at(['bream', 'eel', 'carp', 'perch', 'ruffe'], [0, 1, 2]),
      1,
      catchOf('rudd'),
      null,
    );
    expect(bay.outcome.letters).toEqual([3]);
    const star = LETTERS.findIndex((l) => l.wish.what === 'fish' && l.wish.fish === 'star');
    const early = [...FISH_IDS.filter((id) => !fishOf(id).legend).slice(0, 40), 'star'] as FishId[];
    const before = LETTERS.map((_, i) => i).filter((i) => i !== star);
    const late = land(at(early, before), 1, catchOf('wels'), null);
    expect(late.outcome.letters).toEqual([star]);
    // Any other fish has to be caught for the letter.
    const perch = LETTERS.findIndex((l) => l.wish.what === 'fish' && l.wish.fish === 'perch');
    expect(land(fresh(), 1, catchOf('perch'), null).outcome.letters).not.toContain(perch);
  });

  it('changes the wish of the day only for a fish that was out of reach before', () => {
    for (let i = 1; i <= 28; i++) {
      const day = `2026-02-${String(i).padStart(2, '0')}` as never;
      const [before, after] = [wishOfDay(day, 5, NONE), wishOfDay(day, 6, NONE)];
      if (after !== before) expect(fishOf(after).places).not.toContain('dock');
    }
  });

  it('pays the wish of the day once', () => {
    const day = '2026-03-04' as never;
    const wanted = wishOfDay(day, 0, NONE);
    expect(wishOfDay(day, 0, NONE)).toBe(wanted);
    const a = land(fresh(), 1, catchOf(wanted), day);
    expect(a.outcome.board).toBe(true);
    expect(land(a.progress, 1, catchOf(wanted), day).outcome.board).toBe(false);
  });

  it('tells the end once', () => {
    const others = FISH_IDS.filter((id) => id !== ELDER);
    const p: Progress = {
      ...fresh(),
      known: others,
      caught: Object.fromEntries(others.map((id) => [id, { n: 1, best: 9 }])),
    };
    expect(untold(p)).toEqual({ elder: false, full: false });
    // Still waiting after a reload with the fish in the hand.
    const { progress } = land(p, 1, catchOf(ELDER), null);
    expect(untold(progress)).toEqual({ elder: true, full: true });
    const after = land(told(progress), 1, catchOf(ELDER), null).progress;
    expect(untold(after)).toEqual({ elder: false, full: false });
  });

  it('reads and writes every save that a player can have', () => {
    for (const seed of [1, 2, 3]) {
      const { progress } = playYears(seed, { plan: false, most: 160 });
      checkSave(save, { progress, run: newRun({ progress, seed }) });
      checkSave(save, { progress: waitSeason(wait(progress)), run: newRun({ progress, seed: 9 }) });
      expect(JSON.stringify(progress).length).toBeLessThan(8000);
      expect(spotOf(progress, 1).known).toBe(progress.known);
    }
  });
});

describe('the way through the game', () => {
  it('fills the notebook with the hints and never gets stuck', () => {
    for (const seed of [4, 5]) {
      const { progress, diary } = playYears(seed, { plan: true, most: 1500 });
      expect(progress.known.length).toBe(FISH_IDS.length);
      expect(progress.ended && progress.full).toBe(true);
      const hours = diary.at(-1)!.minutes / 60;
      expect(hours).toBeGreaterThan(1.3);
      expect(hours).toBeLessThan(5);
    }
  });
});

describe('texts and pictures', () => {
  it('says everything in both languages, without dashes', () => {
    for (const locale of ['de', 'en'] as const) {
      const t = gameTexts[locale];
      expect(t.letters.length).toBe(LETTERS.length);
      const said = [
        ...FISH_IDS.flatMap((id) => [t.fish[id].name, t.fish[id].text, ...t.hint(id)]),
        ...t.letters.flat(),
        ...LETTERS.map((l) => t.wish(l.wish)),
        ...Object.values(t.baitWhat),
        t.endText,
        t.fullText,
      ];
      for (const text of said) {
        expect(text.length, text).toBeGreaterThan(2);
        expect(text).not.toMatch(/undefined|NaN|[–—]| - |ß{2}/);
      }
      expect(new Set(FISH_IDS.map((id) => t.fish[id].name)).size).toBe(FISH_IDS.length);
    }
  });

  it('paints every fish differently', () => {
    const seen = new Set<string>();
    for (const id of FISH_IDS) {
      const p = paintFish(id);
      expect(p.w).toBe(FISH_W);
      let filled = 0;
      for (let i = 3; i < p.data.length; i += 4) if (p.data[i]) filled++;
      expect(filled, id).toBeGreaterThan(90);
      seen.add(p.data.join());
    }
    expect(seen.size).toBe(FISH_IDS.length);
    for (const bait of BAITS) expect(paintBait(bait)).toMatchObject({ w: 16, h: 16 });
    for (const gear of GEAR) expect(paintGear(gear)).toMatchObject({ w: 16, h: 16 });
  });
});
