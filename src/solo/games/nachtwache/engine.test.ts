import { describe, expect, it } from 'vitest';

import { createRandom } from '../../kit/random';
import { STEP } from '../../kit/use-game-loop';
import { checkSave, deepFreeze } from '../../testing';
import { playDay, playNight, playRun, watch } from './bots';
import {
  BUILDINGS,
  CELLS,
  EVENTS,
  FINDS,
  HELPERS,
  openedBy,
  START_WOOD,
  STEPS,
  UNLOCKS,
  WOLF_KINDS,
} from './data';
import { act, bossOf, canChoose, fitting, newHunt, planNight, startRun, step } from './engine';
import { buildingAt, connected, isFree, lightOf, nodeAt, nodeOfCell } from './field';
import texts, { gameTexts } from './i18n';
import { hurt, nightAct, oilUse } from './night';
import save, { asChosen, extrasOf, newRun, remember } from './save';
import type { Run, Wolf } from './types';
import { Plane } from './view';

const LANTERN = 17;
const TOWER = 22;
const start = (seed = 5) => startRun({ seed, first: true });
const night = (run: Run) => act(run, { type: 'night' })!;
const steps = (run: Run, seconds: number) => {
  for (let i = 0; i < seconds / STEP; i++) step(run, STEP);
};

describe('day', () => {
  it('builds, improves and takes down, and never changes its input', () => {
    const run = deepFreeze(start());
    const one = act(run, { type: 'build', kind: 'lantern', at: LANTERN })!;
    expect(one.wood).toBe(START_WOOD - BUILDINGS.lantern.cost[0]!);
    const two = act(one, { type: 'improve', at: LANTERN })!;
    expect(buildingAt(two, LANTERN)?.level).toBe(2);
    expect(act(two, { type: 'remove', at: LANTERN })!.wood).toBe(START_WOOD);
    expect(run.buildings).toHaveLength(0);
  });

  it('refuses what is not possible', () => {
    const run = start();
    const house = run.houses[0]!.at;
    expect(act(run, { type: 'build', kind: 'fence', at: house })).toBeNull();
    expect(act(run, { type: 'build', kind: 'brazier', at: LANTERN })).toBeNull();
    expect(act({ ...run, wood: 1 }, { type: 'build', kind: 'tower', at: TOWER })).toBeNull();
    expect(act(run, { type: 'accuse', suspect: 0 })).toBeNull();
    expect(act(run, { type: 'find', id: 'saw' })).toBeNull();
    expect(act(run, { type: 'improve', at: LANTERN })).toBeNull();
  });

  it('gives back half of what is older than today', () => {
    let run = act(start(), { type: 'build', kind: 'tower', at: TOWER })!;
    run = { ...run, buildings: run.buildings.map((b) => ({ ...b, fresh: 0 })) };
    expect(act(run, { type: 'remove', at: TOWER })!.wood).toBe(run.wood + 3);
  });

  it('teaches the lantern first and the tower second', () => {
    for (let seed = 0; seed < 60; seed++) {
      let run = start(seed);
      expect(isFree(run, LANTERN) && isFree(run, TOWER)).toBe(true);
      run = act(run, { type: 'build', kind: 'lantern', at: LANTERN })!;
      expect(run.lesson).toBe(2);
      expect(act(run, { type: 'build', kind: 'tower', at: TOWER })!.lesson).toBe(3);
    }
  });
});

describe('maps, plans and the hunt', () => {
  it('always leaves ways and brings the three big ones on their nights', () => {
    for (let seed = 0; seed < 150; seed++) {
      const run = startRun({ seed, nights: 99, step: 4 });
      expect(connected([...run.tiles])).toBe(true);
      expect(run.houses.length).toBeGreaterThan(2);
      const random = createRandom(seed);
      for (const day of [1, 3, 5, 7, 14, 30]) {
        const plan = planNight({ ...run, day }, random);
        const kinds = plan.waves.flatMap((w) => w.units.map((u) => u.kind));
        const boss = bossOf(day);
        if (boss) expect(kinds).toContain(boss);
        expect(plan.waves.every((w) => w.units.length > 0)).toBe(true);
      }
    }
  });

  it('clears people sign by sign until only the werewolf is left', () => {
    for (let seed = 0; seed < 300; seed++) {
      const hunt = newHunt(createRandom(seed));
      expect([0, 1, 2, 3, 4].map((found) => fitting({ ...hunt, found }).length)).toEqual([
        6, 4, 3, 2, 1,
      ]);
      expect(fitting({ ...hunt, found: 4 })).toEqual([hunt.wolf]);
    }
  });

  it('makes the werewolf weaker after the right accusation', () => {
    const base = startRun({ seed: 3 });
    const courage = (accused: number | null) => {
      const run = night({
        ...base,
        day: 7,
        plan: {
          gates: base.plan.gates,
          waves: [{ at: 0, units: [{ kind: 'werewolf', gate: 0 }] }],
        },
        hunt: { ...base.hunt, accused, accusedOn: 6 },
      });
      steps(run, 0.1);
      return run.night!.wolves[0]!.max;
    };
    const { wolf } = base.hunt;
    expect(courage(wolf)).toBeLessThan(courage(null) * 0.8);
    expect(courage((wolf + 1) % 6)).toBeGreaterThan(courage(null));
  });
});

const wolf = (part: Partial<Wolf>): Wolf => ({
  id: 900,
  kind: 'grey',
  x: 3,
  y: 1,
  hp: 500,
  max: 500,
  state: 'rest',
  wait: 99,
  to: -1,
  goal: -1,
  held: 0,
  slow: 0,
  boost: 0,
  under: false,
  seen: false,
  loot: 0,
  trick: 99,
  tricks: 0,
  left: false,
  hurt: 9,
  ...part,
});
const alone = (run: Run, w: Wolf) => {
  const next = night({
    ...run,
    helpers: [],
    plan: { ...run.plan, waves: [{ at: 90, units: [{ kind: 'grey', gate: 0 }] }] },
  });
  next.night!.wolves.push(w);
  return next;
};

describe('night', () => {
  const ready = () => {
    let run = act(start(), { type: 'build', kind: 'lantern', at: LANTERN })!;
    run = act(run, { type: 'build', kind: 'tower', at: 9 })!;
    return run;
  };

  it('lets towers throw only at what stands in the light', () => {
    const run = alone(ready(), wolf({}));
    steps(run, 3);
    const lit = run.night!.wolves[0]!.hp;
    expect(lit).toBeLessThan(497);
    nightAct(run, { type: 'lantern', at: LANTERN });
    steps(run, 1);
    const dark = run.night!.wolves[0]!.hp;
    steps(run, 3);
    expect(run.night!.wolves[0]!.hp).toBe(dark);
  });

  it('burns oil only while a lantern shines and goes dark without it', () => {
    const run = alone(ready(), wolf({ x: -1, y: 8 }));
    const before = run.oil;
    steps(run, 2);
    expect(run.oil).toBeLessThan(before);
    nightAct(run, { type: 'lantern', at: LANTERN });
    const off = run.oil;
    steps(run, 2);
    expect(run.oil).toBe(off);
    run.oil = 0;
    expect(nightAct(run, { type: 'lantern', at: LANTERN })).toBe(false);
    expect(lightOf(run).burn[nodeOfCell(LANTERN)]).toBe(0);
  });

  it('stops a trick of the giant with a torch, not with the bell', () => {
    for (const [action, stopped] of [
      [{ type: 'torch', x: 3, y: 1 } as const, true],
      [{ type: 'bell' } as const, false],
    ] as const) {
      const run = alone(
        start(),
        wolf({ kind: 'giant', state: 'wind', wait: 9, trick: 3, tricks: 1 }),
      );
      expect(nightAct(run, action)).toBe(true);
      steps(run, 0.6);
      expect(run.night!.wolves[0]!.state === 'wind').toBe(!stopped);
    }
  });

  it('gives stolen oil back when the thief is scared', () => {
    const run = alone(start(), wolf({ kind: 'thief', hp: 1, loot: 6 }));
    const { oil } = run;
    hurt(run, run.night!.wolves[0]!, 5);
    expect(run.oil).toBe(oil + 6);
    expect(run.night!.wolves[0]!.state).toBe('flee');
  });

  it('gives no oil for the werewolf, who never steals', () => {
    const run = alone(start(), wolf({ kind: 'werewolf', hp: 1, loot: 2, seen: true }));
    const { oil } = run;
    hurt(run, run.night!.wolves[0]!, 5);
    expect(run.oil).toBe(oil);
  });

  it('tells how much oil the lanterns really burn', () => {
    const lit = act(start(), { type: 'build', kind: 'lantern', at: LANTERN })!;
    for (const [helpers, finds] of [
      [[], []],
      [[{ who: 'jette', at: LANTERN + 1, hp: 20, wait: 0, calm: 0 }], ['thrift', 'mirrorplate']],
    ] as [Run['helpers'], Run['finds']][]) {
      const run = alone({ ...lit, helpers, finds }, wolf({}));
      const { oil } = run;
      const use = oilUse(run);
      steps(run, 10);
      expect((oil - run.oil) / 10).toBeCloseTo(use, 1);
    }
  });

  it('lets the howler finish when the last other wolf leaves', () => {
    const run = night(start());
    const howler = wolf({ kind: 'howler', id: 901, x: 0.2, y: 0.2, hp: 40, max: 40, trick: 0.05 });
    run.night!.wolves = [howler, wolf({ id: 902, x: 6, y: 8, hp: 40, max: 40 })];
    for (let i = 0; i < 100 && howler.tricks === 0; i++) step(run, STEP);
    expect(howler.tricks).toBe(1);
    run.night!.wolves = [howler];
    const { x, y } = howler;
    for (let i = 0; i < 10 / STEP && run.night; i++) {
      run.night.wolves = run.night.wolves.filter((w) => w === howler);
      step(run, STEP);
    }
    expect(howler.tricks).toBe(2);
    expect(Math.hypot(howler.x - x, howler.y - y)).toBeGreaterThan(0.5);
  });

  it('limits torches, bell and dog', () => {
    const run = alone(start(), wolf({}));
    const throws = [1, 2, 3].map(() => nightAct(run, { type: 'torch', x: 0, y: 0 }));
    expect(throws).toEqual([true, true, false]);
    expect([1, 2].map(() => nightAct(run, { type: 'bell' }))).toEqual([true, false]);
    expect([1, 2].map(() => nightAct(run, { type: 'dog', x: 3, y: 1 }))).toEqual([true, false]);
    expect(nightAct(run, { type: 'torch', x: NaN, y: 0 })).toBe(false);
  });
});

describe('whole games', () => {
  it('runs the same twice and after a reload in the middle of a night', () => {
    const random = createRandom(4);
    const day = playDay(startRun({ seed: 11 }), 'good', random);
    const once = playNight(day, 'good');
    expect(playNight(day, 'good')).toEqual(once);
    const half = structuredClone(day);
    for (let i = 0; i < 1200; i++) {
      if (i % 24 === 0) watch(half, 'good');
      step(half, STEP);
    }
    const back = save.run.parse(JSON.parse(JSON.stringify(half)));
    expect(back).toEqual(half);
    for (const world of [half, back]) for (let i = 0; i < 600; i++) step(world, STEP);
    expect(back.night?.wolves.length).toBe(half.night?.wolves.length);
    expect(back.houses).toEqual(half.houses);
  });

  it('keeps every moment of many games valid', () => {
    for (let seed = 1; seed <= 14; seed++) {
      let run = startRun({
        seed,
        nights: 99,
        step: 1 + (seed % 8),
        extras: ['thorns', 'mirror'],
        endless: seed % 2 === 0,
      });
      const random = createRandom(seed);
      const bot = seed % 3 === 0 ? 'good' : 'simple';
      while (run.phase !== 'won' && run.phase !== 'lost' && run.day < 12) {
        expect(save.run.safeParse(run).error).toBeUndefined();
        run = playNight(playDay(run, bot, random), bot, (w) => {
          if (w.night && w.night.ticks % 400 === 0) {
            expect(save.run.safeParse(w).error).toBeUndefined();
            expect(w.oil).toBeGreaterThanOrEqual(0);
          }
        });
      }
      expect(save.run.safeParse(run).error).toBeUndefined();
    }
  });

  it('is lost early by whoever does nothing, also in the easy step', () => {
    for (let seed = 1; seed <= 16; seed++) {
      const end = playRun(startRun({ seed, step: 1 + (seed % 3) }), 'idle');
      expect(end.phase).toBe('lost');
      expect([2, 3]).toContain(end.day);
    }
  });

  it('offers nothing before the last night that only pays later', () => {
    const later = ['oilmill', 'saw', 'carpenter', 'markings'];
    let endless = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const morning = (day: number, long: boolean) => {
        const run = structuredClone({
          ...startRun({ seed, nights: 99, endless: long }),
          day,
          met: [...WOLF_KINDS],
        });
        const dark = alone(run, wolf({ hp: 1 }));
        for (let i = 0; i < 400 / STEP && dark.phase === 'night'; i++) {
          dark.night!.wolves = [];
          step(dark, STEP);
        }
        return dark;
      };
      const last = morning(6, false);
      expect(last.day).toBe(7);
      expect(last.offerFinds.filter((f) => later.includes(f))).toEqual([]);
      for (const run of [last, morning(5, false)]) expect(run.event?.id).not.toBe('neighbour');
      const long = morning(6, true);
      if (long.event?.id === 'neighbour' || long.offerFinds.some((f) => later.includes(f)))
        endless++;
    }
    expect(endless).toBeGreaterThan(0);
  });

  it('survives all events and finds', () => {
    const base = { ...startRun({ seed: 8, nights: 99 }), day: 2, phase: 'event' as const };
    base.buildings =
      act({ ...base, phase: 'build' }, { type: 'build', kind: 'fence', at: 0 })?.buildings ?? [];
    for (const id of EVENTS)
      for (const option of [0, 1] as const) {
        const run: Run = { ...base, event: { id, chosen: -1, lucky: true } };
        if (!canChoose(run, id, option)) continue;
        const next = act(run, { type: 'choose', option })!;
        expect(save.run.safeParse(next).error).toBeUndefined();
        if (id === 'smith' && option === 0)
          expect(buildingAt(next, next.event!.at!)?.level).toBeGreaterThan(1);
        const end = playNight(playDay(next, 'simple', createRandom(1)), 'simple');
        expect(end.phase).not.toBe('night');
      }
    const all = { ...startRun({ seed: 8, nights: 99 }), finds: [...FINDS], day: 6 };
    expect(playNight(playDay(all, 'good', createRandom(2)), 'good').phase).not.toBe('night');
  });
});

describe('save, texts, picture', () => {
  it('keeps a game', () => {
    const progress = save.newProgress();
    const run = newRun({ progress, seed: 12345, today: '2026-01-01' });
    checkSave(save, { progress, run });
    expect(run.lesson).toBe(1);
    expect(save.isBegun!(run)).toBe(false);
    expect(save.isBegun!(act(run, { type: 'build', kind: 'lantern', at: LANTERN })!)).toBe(true);
    expect(save.isBegun!(night(run))).toBe(true);
    expect(save.run.safeParse({ ...run, tiles: 'x'.repeat(CELLS) }).success).toBe(false);
    const later = remember(progress, { ...run, phase: 'won' }, 7);
    expect([later.nights, later.won, later.taught]).toEqual([7, 1, true]);
    expect(newRun({ progress: later, seed: 1, today: '2026-01-01' }).lesson).toBe(0);
  });

  it('opens everything in the end', () => {
    const all = openedBy(UNLOCKS.at(-1)!.nights);
    expect(all.finds).toHaveLength(FINDS.length);
    expect(all.helpers).toHaveLength(HELPERS.length);
    expect(openedBy(0).finds.length).toBeGreaterThanOrEqual(40);
  });

  it('opens one step after the other and has a text for each', () => {
    let progress = save.newProgress();
    expect(progress.step).toBe(1);
    for (let step = 1; step <= STEPS; step++) {
      const run = newRun({ progress: { ...progress, step }, seed: 3, today: '2026-01-01' });
      expect(run.step).toBe(step);
      // A step that is not open yet is never played.
      const early = { ...progress, step: STEPS };
      expect(newRun({ progress: early, seed: 3, today: '2026-01-01' }).step).toBe(step);
      progress = remember(progress, { ...run, phase: 'won' }, 7);
      expect(progress.won).toBe(step);
      expect(save.progress.safeParse(progress).success).toBe(true);
    }
    for (const locale of ['de', 'en'] as const)
      expect(new Set(gameTexts[locale].steps).size).toBe(STEPS);
  });

  it('gives two extra buildings to whoever has not chosen, and the chosen ones afterwards', () => {
    const at = (nights: number, extras = save.newProgress().extras) => ({
      ...save.newProgress(),
      nights,
      extras,
    });
    const all = openedBy(27).extras;
    expect(all.length).toBeGreaterThan(2);
    for (const nights of [26, 27, 40])
      expect(newRun({ progress: at(nights), seed: 1 }).extras).toEqual(openedBy(26).extras);
    expect(extrasOf(at(27, [all[2]!]))).toEqual([all[2]]);
  });

  it('takes the last choice as long as nothing was built', () => {
    const old = { ...save.newProgress(), taught: true, won: 2 };
    const run = newRun({ progress: old, seed: 7 });
    expect(asChosen(run, old)).toBe(run);
    const harder = { ...old, step: 3 };
    expect(asChosen(run, harder)).toEqual(newRun({ progress: harder, seed: 7 }));
    const begun = act(run, { type: 'build', kind: 'lantern', at: LANTERN })!;
    expect(asChosen(begun, harder)).toBe(begun);
  });

  it('has every text in both languages and no dashes', () => {
    for (const locale of ['de', 'en'] as const) {
      const t = gameTexts[locale];
      for (const k of WOLF_KINDS) expect(t.wolves[k].tip.length).toBeGreaterThan(5);
      expect(t.names).toHaveLength(24);
      expect(JSON.stringify([t, texts[locale]])).not.toMatch(/[\u2013\u2014]| - /);
    }
  });

  it('maps fields to the screen and back', () => {
    for (const flip of [false, true]) {
      const plane = new Plane(
        [
          { x: 40, y: 90 },
          { x: 300, y: 95 },
          { x: 330, y: 420 },
          { x: 10, y: 410 },
        ],
        flip,
      );
      for (const [x, y] of [
        [0, 0],
        [6, 8],
        [3, 4.5],
        [-1, 2],
      ] as const) {
        const p = plane.screen(x, y);
        const q = plane.board(p.x, p.y);
        expect(q.x).toBeCloseTo(x, 5);
        expect(q.y).toBeCloseTo(y, 5);
      }
    }
    expect(nodeAt(0, 0)).toBe(nodeOfCell(0));
  });
});
