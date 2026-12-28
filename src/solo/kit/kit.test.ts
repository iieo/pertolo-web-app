import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { checkSave, playRandomRuns, playScript, simulate } from '../testing';
import {
  addDay,
  countedDay,
  currentStreak,
  dayKey,
  dayNumber,
  NO_STREAK,
  shiftDay,
  weekdayOf,
} from './daily';
import { createRandom, seedOf } from './random';
import {
  claimRun,
  createSaveStore,
  emptySave,
  MAX_PARKED,
  ownsPlace,
  readSave,
  replacesRun,
  savedRun,
  type SaveRules,
  withoutRun,
  withRun,
  writeSave,
} from './save';

interface Progress {
  coins: number;
}
interface Run {
  hp: number;
}
const rules: SaveRules<Progress, Run> = {
  version: 2,
  progress: z.object({ coins: z.number().int().min(0) }),
  newProgress: () => ({ coins: 0 }),
  run: z.object({ hp: z.number() }),
  migrate: (old) => ({ progress: { coins: (old.progress as { gold: number }).gold }, run: null }),
};
const save = { progress: { coins: 5 }, run: { hp: 3 }, parked: [], best: { main: 9 }, plays: 4 };

describe('saving', () => {
  it('survives a round trip and junk', () => {
    checkSave(rules, save);
  });

  it('drops only the broken part', () => {
    const text = writeSave(rules, save).replace('"hp":3', '"hp":"x"');
    const { data, intact } = readSave(rules, text);
    expect(intact).toBe(true);
    expect(data).toEqual({ ...save, run: null });
  });

  it('migrates old versions, also when the migration fails', () => {
    const old = JSON.stringify({ v: 1, progress: { gold: 7 }, run: { hp: 1 }, best: {}, plays: 1 });
    expect(readSave(rules, old).data).toEqual({
      progress: { coins: 7 },
      run: null,
      parked: [],
      best: {},
      plays: 1,
    });
    const empty = readSave(rules, '{"v":1}');
    expect(empty.intact).toBe(false);
    expect(empty.data.progress).toEqual({ coins: 0 });
  });

  describe('store', () => {
    const memory = new Map<string, string>();
    beforeEach(() => {
      memory.clear();
      vi.stubGlobal('localStorage', {
        getItem: (key: string) => memory.get(key) ?? null,
        setItem: (key: string, value: string) => void memory.set(key, value),
      });
    });
    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    it('writes every change and reads it again', () => {
      createSaveStore('test', rules).update((old) => ({ ...old, progress: { coins: 8 } }));
      expect(createSaveStore('test', rules).get().progress.coins).toBe(8);
    });

    it('keeps a copy of data it cannot read', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      memory.set('solo-test', '{"v":2,"progress":"broken"}');
      const store = createSaveStore('test', rules);
      expect(store.get().progress.coins).toBe(0);
      store.update((old) => ({ ...old, plays: 1 }));
      expect(memory.get('solo-test-copy')).toBe('{"v":2,"progress":"broken"}');
    });

    it('works without storage', () => {
      vi.stubGlobal('localStorage', {
        getItem: () => {
          throw new Error('blocked');
        },
        setItem: () => {
          throw new Error('full');
        },
      });
      const store = createSaveStore('test', rules);
      store.update((old) => ({ ...old, plays: 1 }));
      expect(store.isSaved()).toBe(false);
      expect(store.get().plays).toBe(1);
    });

    it('says when the storage is full, keeps the data, and recovers', () => {
      const store = createSaveStore('test', rules);
      const set = localStorage.setItem;
      localStorage.setItem = () => {
        throw new Error('full');
      };
      store.update((old) => ({ ...old, plays: 1 }));
      store.update((old) => ({ ...old, plays: old.plays + 1 }));
      expect([store.isSaved(), store.get().plays, memory.size]).toEqual([false, 2, 0]);
      localStorage.setItem = set;
      store.update((old) => ({ ...old, plays: old.plays + 1 }));
      expect([store.isSaved(), createSaveStore('test', rules).get().plays]).toEqual([true, 3]);
    });

    it('starts from what another tab has stored', () => {
      const [a, b] = [createSaveStore('test', rules), createSaveStore('test', rules)];
      a.get();
      b.update((old) => ({ ...old, progress: { coins: 8 } }));
      a.update((old) => ({ ...old, plays: old.plays + 1 }));
      expect(createSaveStore('test', rules).get()).toMatchObject({
        progress: { coins: 8 },
        plays: 1,
      });
    });

    it('reads again when somebody comes back to the game', () => {
      vi.stubGlobal('window', { addEventListener: vi.fn(), removeEventListener: vi.fn() });
      const [a, b] = [createSaveStore('test', rules), createSaveStore('test', rules)];
      a.subscribe(() => {})();
      a.get();
      b.update((old) => ({ ...old, progress: { coins: 8 } }));
      const changed = vi.fn();
      a.subscribe(changed);
      expect(changed).toHaveBeenCalledTimes(1);
      expect(a.get().progress.coins).toBe(8);
    });

    it('keeps a copy when somebody starts from scratch', () => {
      const store = createSaveStore('test', rules);
      store.update(() => save);
      const before = memory.get('solo-test');
      store.reset();
      expect(store.get()).toEqual(emptySave(rules));
      expect(memory.get('solo-test-copy')).toBe(before);
    });
  });
});

describe('several runs', () => {
  type Slot = { at: string; steps: number };
  const slots: SaveRules<Progress, Slot> = {
    version: 2,
    progress: rules.progress,
    newProgress: rules.newProgress,
    run: z.object({ at: z.string(), steps: z.number() }),
    slotOf: (run) => run.at,
    isBegun: (run) => run.steps > 0,
    migrate: (old) => old,
  };
  const at = (name: string, steps: number): Slot => ({ at: name, steps });
  const play = (...runs: Slot[]) =>
    runs.reduce((data, run) => withRun(slots, data, run), emptySave(slots));

  it('puts begun runs aside and brings them back', () => {
    const data = play(at('day', 2), at('empty', 0), at('story', 1));
    expect(data).toMatchObject({ run: at('story', 1), parked: [at('day', 2)] });
    expect(savedRun(slots, data, at('day', 0))).toEqual(at('day', 2));
    expect(savedRun(slots, data, at('empty', 0))).toBeNull();
    expect(withRun(slots, data, at('day', 2)).parked).toEqual([at('story', 1)]);
  });

  it('asks only when a begun run would be lost', () => {
    const data = play(at('day', 2), at('story', 0));
    expect(replacesRun(slots, data, at('day', 0))).toBe(true);
    expect(replacesRun(slots, data, at('story', 0))).toBe(false);
    expect(replacesRun(slots, data, at('other', 0))).toBe(false);
    // Games with one place always lose the run before.
    expect(replacesRun(rules, save, { hp: 9 })).toBe(true);
    expect(withRun(rules, save, { hp: 9 })).toMatchObject({ run: { hp: 9 }, parked: [] });
  });

  it('saves them, drops broken ones and keeps the newest', () => {
    const data = play(...Array.from({ length: MAX_PARKED + 3 }, (_, i) => at(`${i}`, 1)));
    expect(data.parked).toHaveLength(MAX_PARKED);
    expect(data.parked[0]).toEqual(at(`${MAX_PARKED + 1}`, 1));
    const text = writeSave(slots, data);
    expect(readSave(slots, text).data).toEqual(data);
    const broken = readSave(slots, text.replace('"at":"5"', '"at":5'));
    expect(broken.data.parked).toHaveLength(MAX_PARKED - 1);
    expect(readSave(slots, text.replace('"v":2', '"v":1')).data.parked).toEqual(data.parked);
    expect(readSave(slots, text.replace('"v":2', '"v":3')).data.parked).toEqual([]);
  });
});

describe('the same game in two tabs', () => {
  type Slot = { at: string; steps: number };
  const slots: SaveRules<Progress, Slot> = {
    version: 1,
    progress: rules.progress,
    newProgress: rules.newProgress,
    run: z.object({ at: z.string(), steps: z.number() }),
    slotOf: (run) => run.at,
    isBegun: (run) => run.steps > 0,
  };
  const at = (name: string, steps: number): Slot => ({ at: name, steps });

  it('keeps both runs when the tabs play in different places', () => {
    let data = claimRun(slots, emptySave(slots), at('a', 0), 'tab1');
    // Not begun, so the run itself goes, but its tab may still write.
    data = claimRun(slots, data, at('b', 0), 'tab2');
    expect(data.parked).toEqual([]);
    expect([ownsPlace(data, 'a', 'tab1'), ownsPlace(data, 'b', 'tab2')]).toEqual([true, true]);
    data = withRun(slots, withRun(slots, data, at('b', 1)), at('a', 1));
    expect(data).toMatchObject({ run: at('a', 1), parked: [at('b', 1)] });
    expect(withoutRun(slots, data, 'b')).toMatchObject({ run: at('a', 1), parked: [] });
    expect(withoutRun(slots, data, 'a')).toMatchObject({ run: null, parked: [at('b', 1)] });
  });

  it('gives a place to whoever opened it last, also after the end of the run', () => {
    let data = claimRun(slots, emptySave(slots), at('a', 1), 'tab1');
    data = claimRun(slots, data, at('a', 1), 'tab2');
    data = withoutRun(slots, data, 'a');
    expect([ownsPlace(data, 'a', 'tab1'), ownsPlace(data, 'a', 'tab2')]).toEqual([false, true]);
    expect(readSave(slots, writeSave(slots, data)).data).toEqual(data);
  });

  it('reads saves without or with broken owners', () => {
    const { owners, ...old } = claimRun(slots, emptySave(slots), at('a', 1), 'tab1');
    expect(owners).toHaveLength(1);
    expect(readSave(slots, writeSave(slots, old)).data).toEqual(old);
    const text = JSON.stringify({ v: 1, ...old, owners: [['a'], 3, ['a', 1]] });
    expect(readSave(slots, text)).toEqual({ data: old, intact: true });
  });
});

describe('days', () => {
  it('moves through the calendar', () => {
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
    expect([weekdayOf('2026-12-28'), weekdayOf('2027-01-03')]).toEqual([1, 7]);
  });

  it('counts calendar days, also over the change of the clocks', () => {
    expect(dayKey(new Date(2026, 2, 9, 23, 59))).toBe('2026-03-09');
    expect(dayNumber('2026-01-01')).toBe(0);
    expect(dayNumber('2026-03-30') - dayNumber('2026-03-28')).toBe(2);
    expect(dayNumber('2026-10-26') - dayNumber('2026-10-24')).toBe(2);
    expect(dayNumber('2027-01-01')).toBe(365);
  });

  it('counts a daily puzzle for its own day when it was opened in time', () => {
    const run = { day: '2026-05-01', onTime: true } as const;
    const streak = { last: '2026-04-30', count: 3, best: 3 };
    expect(countedDay(run, streak, '2026-05-02')).toBe('2026-05-01');
    expect(countedDay(run, NO_STREAK, '2026-05-02')).toBe('2026-05-01');
    expect(countedDay({ day: '2026-05-01' }, streak, '2026-05-02')).toBe('2026-05-02');
    expect(countedDay(run, { ...streak, last: '2026-05-04' }, '2026-05-05')).toBe('2026-05-05');
    expect(countedDay({ day: null }, streak, '2026-05-02')).toBe('2026-05-02');
  });

  it('keeps a streak', () => {
    const one = addDay(NO_STREAK, '2026-05-01');
    const two = addDay(one, '2026-05-02');
    expect(two).toEqual({ last: '2026-05-02', count: 2, best: 2 });
    expect(addDay(two, '2026-05-02')).toBe(two);
    expect(currentStreak(two, '2026-05-03')).toBe(2);
    expect(currentStreak(two, '2026-05-04')).toBe(0);
    expect(addDay(two, '2026-05-04')).toEqual({ last: '2026-05-04', count: 1, best: 2 });
  });

  it('recovers from a wrong clock', () => {
    const two = { last: '2026-05-02', count: 2, best: 2 };
    // One day back, for example on a journey to the west.
    expect(addDay(two, '2026-05-01')).toBe(two);
    const wrong = { last: '2031-01-01', count: 3, best: 3 };
    const right = addDay(wrong, '2026-05-02');
    expect(right).toEqual({ last: '2026-05-02', count: 3, best: 3 });
    expect(addDay(right, '2026-05-03').count).toBe(4);
  });
});

describe('random', () => {
  it('goes on from a saved position', () => {
    const random = createRandom(42);
    random();
    const later = createRandom(random.state());
    expect([later(), later()]).toEqual([random(), random()]);
  });

  it('gives different seeds for neighbouring days', () => {
    const seeds = Array.from({ length: 31 }, (_, i) => seedOf('angelsee', `2026-05-${i + 1}`));
    expect(new Set(seeds).size).toBe(31);
    expect(seedOf('a', 1)).toBe(seedOf('a', 1));
  });
});

describe('test helpers', () => {
  const count = {
    start: () => ({ n: 0 }),
    isOver: (s: { n: number }) => s.n >= 5,
    games: 2,
  };
  it('plays random games and finds what goes wrong', () => {
    const add = (s: { n: number }) => ({ n: s.n + 1 });
    expect(playRandomRuns({ ...count, act: add }).longest).toBe(5);
    expect(() => playRandomRuns({ ...count, act: () => null })).toThrow('No action');
    expect(() => playRandomRuns({ ...count, act: (s) => s, maxActions: 9 })).toThrow('Not over');
    expect(() => playRandomRuns({ ...count, act: () => ({ n: NaN }) })).toThrow('NaN');
    expect(() =>
      playRandomRuns({ ...count, act: (s) => Object.assign(s, { n: s.n + 1 }) }),
    ).toThrow();
    expect(() =>
      playRandomRuns({ ...count, act: add, schema: z.object({ n: z.number().max(3) }) }),
    ).toThrow('Schema');
  });

  it('plays scripts and real time', () => {
    const sum = (a: number, b: number) => (b < 0 ? null : a + b);
    expect(playScript(0, sum, [1, 2])).toBe(3);
    expect(() => playScript(0, sum, [1, -2])).toThrow('Refused action 1');
    const world = simulate({ t: 0 }, (w, dt) => void (w.t += dt), 2);
    expect(world.t).toBeCloseTo(2);
  });

  it('notices a save that forgets something', () => {
    const forgetful = { ...rules, run: z.object({}) as unknown as typeof rules.run };
    expect(() => checkSave(forgetful, save)).toThrow('does not survive');
  });
});
