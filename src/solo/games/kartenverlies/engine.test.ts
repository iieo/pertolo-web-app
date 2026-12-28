import { describe, expect, it } from 'vitest';

import { shiftDay } from '../../kit/daily';
import { checkSave, playRandomRuns, testSeeds } from '../../testing';
import { actionsOf, goodBot, playRun, randomBot } from './bots';
import { CARDS } from './data/cards';
import { EVENTS } from './data/events';
import { CHAPTERS, FOES } from './data/foes';
import { RELICS } from './data/relics';
import type { CardRef } from './data/types';
import { apply, DEPTHS, HERO_IDS, type Run, startRun } from './engine';
import {
  canPlay,
  copyFight,
  endTurn,
  type Fight,
  foeHit,
  forecast,
  playCard,
  MAX_MASONRY,
  preview,
  RELAXED,
  startFight,
} from './fight';
import texts, { gameTexts } from './i18n';
import { makeMap, ROWS } from './map';
import save, { addRun, addSeen, asChosen, dailyRun, joined, newRun, waveOf } from './save';
import { cardText, choiceText, plainText, planText, relicText } from './text';
import { WORDS } from './words';

const deck = (...ids: string[]): CardRef[] =>
  ids.map((id) => ({ c: id.replace('+', ''), u: id.endsWith('+') }));
/** A fight in which exactly these cards lie in the hand. */
function fight(cards: string[], more: Partial<Parameters<typeof startFight>[0]> = {}): Fight {
  const f = startFight({
    kind: 'fight',
    foes: ['barrel'],
    deck: deck(...cards),
    relics: [],
    hp: 50,
    max: 50,
    depth: 0,
    seed: 3,
    ...more,
  });
  f.hand = f.cards.map((_, i) => i);
  f.draw = [];
  return f;
}

describe('fight', () => {
  it('hits harder in bright light and weaker in the dark, on both sides', () => {
    for (const [light, hit] of [
      [6, 8],
      [4, 6],
      [2, 4],
    ] as const) {
      const f = fight(['strike']);
      f.light = light;
      const { hp, key } = f.foes[0]!;
      expect(foeHit(f, f.foes[0]!, 11)).toBe(11 + hit - 6);
      playCard(f, 0, key);
      expect(hp - f.foes[0]!.hp).toBe(hit);
      expect(f.breath).toBe(2);
      expect(f.discard).toEqual([0]);
    }
  });

  it('refuses cards without breath, target or cost', () => {
    const f = fight(['strike', 'soot', 'cover']);
    expect(playCard(f, 0, null)).toBe(false);
    expect(playCard(f, 0, 99)).toBe(false);
    expect(canPlay(f, 1)).toBe(false);
    f.breath = 0;
    expect(playCard(f, 2, null)).toBe(false);
  });

  it('takes guard first, then life, and masonry breaks', () => {
    const f = fight(['cover', 'cornerstone']);
    playCard(f, 1, null);
    expect(f.me.guard).toBe(4);
    endTurn(f);
    // Ghost bumps for 6 against 4 + 2 guard
    expect(f.me.hp).toBe(50);
    expect(f.me.st.masonry).toBe(2);
    expect(f.me.guard).toBe(0);
  });

  it('burns before the enemy acts and gets smaller', () => {
    const f = fight(['singe', 'singe']);
    const foe = f.foes[0]!;
    playCard(f, 0, foe.key);
    const { hp } = foe;
    endTurn(f);
    expect(f.foes[0]!.hp).toBe(hp - 5);
    expect(f.foes[0]!.st.burn).toBe(4);
  });

  it('calls a moth after three turns in bright light', () => {
    const f = fight(['cover']);
    f.me.hp = f.me.max = 900;
    for (let i = 0; i < 3; i++) {
      f.light = 9;
      endTurn(f);
    }
    expect(f.foes.map((x) => x.id)).toEqual(['barrel', 'moth']);
    expect(f.unrest).toBe(0);
    f.foes[0]!.hp = 1;
    f.hand = [f.cards.push({ c: 'strike', u: false }) - 1];
    f.breath = 3;
    playCard(f, f.hand[0]!, f.foes[0]!.key);
    expect(f.over).toBe('won');
  });

  it('keeps burdens annoying for the next turn', () => {
    const f = fight(['doubt', 'splinter']);
    f.me.guard = 99;
    endTurn(f);
    expect(f.me.st.weary).toBe(1);
    expect(f.me.hp).toBe(48);
  });

  it('previews exactly what happens and forecasts the enemy turn', () => {
    let checked = 0;
    for (let seed = 1; seed < 40; seed++) {
      let run = startRun({ seed, hero: HERO_IDS[seed % 3]!, depth: 0, wave: 7 });
      const random = () => ((seed * 9301 + checked * 49297) % 233280) / 233280;
      for (let i = 0; i < 150 && run.phase.k !== 'over'; i++) {
        const all = actionsOf(run).filter((a) => apply(run, a));
        const action = all[Math.floor(random() * all.length)]!;
        if (run.phase.k === 'fight' && action.k === 'end') {
          const f = run.phase.fight;
          const { life: want, saved } = forecast(f);
          const after = copyFight(f);
          endTurn(after, undefined, true);
          const real = f.me.hp - (after.over === 'lost' ? 0 : after.me.hp);
          expect(saved).toBe(after.revived && !f.revived && after.over !== 'lost');
          expect(want).toBe(saved ? f.me.hp : Math.max(0, real));
        }
        if (run.phase.k === 'fight' && action.k === 'play') {
          const f = run.phase.fight;
          const text = JSON.stringify([CARDS[f.cards[action.card]!.c], f.relics, f.powers]);
          const p = preview(f, action.card, action.target)!;
          const next = apply(run, action)!;
          if (next.phase.k === 'fight' && !/random|r:|bellows|knucklebone/.test(text)) {
            for (const foe of f.foes) {
              const left = next.phase.fight.foes.find((x) => x.key === foe.key)?.hp ?? 0;
              expect(foe.hp - left).toBe(p.foes[foe.key]!.life);
              checked++;
            }
          }
        }
        run = apply(run, action)!;
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(500);
  });
});

describe('map', () => {
  it('always leads to the boss and offers every kind of room', () => {
    for (let seed = 0; seed < 300; seed++) {
      const rooms = makeMap(seed, seed % 3);
      const boss = rooms.length - 1;
      rooms.forEach((room, i) => {
        if (i === boss) return;
        expect(room.next.length).toBeGreaterThan(0);
        for (const n of room.next) expect(rooms[n]!.row).toBe(room.row + 1);
        if (room.row > 0) expect(rooms.some((r) => r.next.includes(i))).toBe(true);
      });
      expect(rooms[boss]).toMatchObject({ row: ROWS, kind: 'boss' });
      for (const kind of ['elite', 'trader', 'event', 'camp'] as const) {
        expect(rooms.some((r) => r.kind === kind)).toBe(true);
      }
    }
  });
});

describe('run', () => {
  it('survives random play, saving and loading', () => {
    const { ends, largest } = playRandomRuns<Run>({
      games: 60,
      start: (seed) =>
        startRun({
          seed,
          hero: HERO_IDS[seed % 3]!,
          depth: seed % (DEPTHS + 1),
          wave: seed % 8,
          lesson: seed % 5 === 0,
        }),
      act: (run, random) => apply(run, randomBot(run, random)),
      isOver: (run) => run.phase.k === 'over',
      schema: save.run,
    });
    expect(ends).toHaveLength(60);
    expect(largest).toBeLessThan(20_000);
  });

  it('survives whole runs of a good player', () => {
    for (let seed = 1; seed <= 9; seed++) {
      const end = playRun(
        startRun({ seed, hero: HERO_IDS[seed % 3]!, depth: 0, wave: 7 }),
        goodBot('smart', 2),
        seed,
        (run) => {
          if (run.stats.rooms % 5 === 0) expect(save.run.safeParse(run).success).toBe(true);
        },
      );
      expect(end.phase.k).toBe('over');
    }
  });

  it('has an encounter for whoever has already met them all', () => {
    const run = startRun({ seed: 4, hero: 'runa', depth: 0, wave: 7 });
    for (let chapter = 0; chapter < CHAPTERS.length; chapter++) {
      const map = run.map.map((room) => ({ ...room, kind: 'event' as const }));
      const all = { ...run, chapter, map, events: Object.keys(EVENTS) };
      const { phase } = apply(all, { k: 'go', room: 0 })!;
      expect(phase.k === 'event' && EVENTS[phase.id]).toBeTruthy();
    }
  });

  it('gives the same result for the same action, so a reload changes nothing', () => {
    const run = startRun({ seed: 77, hero: 'runa', depth: 0, wave: 7 });
    const go = { k: 'go', room: 0 } as const;
    const a = apply(run, go)!;
    const b = apply(JSON.parse(JSON.stringify(run)) as Run, go)!;
    expect(apply(a, { k: 'end' })).toEqual(apply(b, { k: 'end' }));
  });

  it('starts the first fight with the hand of the lesson', () => {
    const run = apply(newRun({ progress: save.newProgress(), seed: 5, today: '2026-01-01' }), {
      k: 'go',
      room: 0,
    })!;
    if (run.phase.k !== 'fight') throw new Error('no fight');
    const { fight: f } = run.phase;
    expect(f.foes.map((x) => x.id)).toEqual(['rat']);
    expect(f.hand.map((i) => f.cards[i]!.c)).toEqual([
      'strike',
      'cover',
      'strike',
      'spark',
      'cover',
    ]);
  });
});

it('stops masonry from growing for ever', () => {
  const f = fight(Array.from({ length: 5 }, () => 'cornerstone+'));
  f.breath = 5;
  for (const card of [...f.hand]) playCard(f, card, null);
  expect(f.me.st.masonry).toBe(MAX_MASONRY);
});

it('warns when only a keepsake would save you', () => {
  const run = startRun({ seed: 3, hero: 'runa', depth: 0, wave: 7 });
  run.relics.push('spareHeart');
  const next = apply(run, { k: 'go', room: 0 })!;
  const f = next.phase.k === 'fight' ? next.phase.fight : null;
  f!.me = { ...f!.me, hp: 1, guard: 0, st: { burn: 5 } };
  expect(forecast(f!)).toEqual({ life: 1, saved: true });
  f!.relics = f!.relics.filter((id) => id !== 'spareHeart');
  expect(forecast(f!)).toEqual({ life: 1, saved: false });
});

it('still offers the cards to whoever wants no keepsake', () => {
  const run = startRun({ seed: 3, hero: 'runa', depth: 0, wave: 7 });
  run.phase = {
    k: 'reward',
    gold: 0,
    got: [],
    relics: ['haggle', 'mothPowder'],
    cards: [{ c: 'spark', u: false }],
    boss: true,
    healed: 0,
  };
  const cards = apply(run, { k: 'leave' })!;
  expect(cards.phase).toMatchObject({ k: 'reward', relics: [], cards: [{ c: 'spark' }] });
  expect(cards.chapter).toBe(0);
  const on = apply(cards, { k: 'leave' })!;
  expect([on.phase.k, on.chapter]).toEqual(['map', 1]);
});

it('lowers the prices on display when the promissory note is bought', () => {
  const run = startRun({ seed: 3, hero: 'runa', depth: 0, wave: 7 });
  run.gold = 500;
  const stock = {
    cards: [{ card: { c: 'spark', u: false }, price: 50 }, null],
    relics: [
      { id: 'haggle', price: 100 },
      { id: 'mothPowder', price: 90 },
    ],
    soup: true,
    removed: false,
  };
  run.phase = { k: 'trader', stock };
  const after = apply(run, { k: 'buyRelic', index: 0 })!;
  expect(after.gold).toBe(400);
  expect(after.phase).toMatchObject({
    stock: { cards: [{ price: 35 }, null], relics: [null, { price: 63 }] },
  });
  const other = apply(run, { k: 'buyRelic', index: 1 })!;
  expect(other.phase).toMatchObject({ stock: { cards: [{ price: 50 }, null] } });
});

describe('saving', () => {
  it('takes the last choice as long as no room was entered', () => {
    const old = { ...save.newProgress(), taught: true };
    const run = newRun({ progress: old, seed: 7 });
    expect(asChosen(run, old)).toBe(run);
    const normal = { ...old, depth: 0 };
    expect(asChosen(run, normal)).toEqual(newRun({ progress: normal, seed: 7 }));
    const begun = apply(run, { k: 'go', room: 0 })!;
    expect(asChosen(begun, normal)).toBe(begun);
    const daily = dailyRun('2026-05-04');
    expect(asChosen(daily, normal)).toBe(daily);
  });

  it('keeps progress and a run from the middle', () => {
    let run = dailyRun('2026-05-04');
    run = apply(run, { k: 'go', room: 0 })!;
    run = apply(run, { k: 'end' })!;
    checkSave(save, { progress: addSeen(save.newProgress(), run), run });
  });

  it('keeps runs from every seed and every day', () => {
    for (const seed of testSeeds()) {
      for (const depth of [RELAXED, 0, DEPTHS]) {
        const run = startRun({ seed, hero: HERO_IDS[seed % 3]!, depth, wave: 7 });
        expect(save.run.safeParse(apply(run, { k: 'go', room: 0 })).success).toBe(true);
      }
    }
    for (let i = 0; i < 400; i++)
      expect(save.run.safeParse(dailyRun(shiftDay('2026-01-01', i))).success).toBe(true);
  });

  it('starts relaxed, and a relaxed win opens everything except a depth', () => {
    const none = save.newProgress();
    const run = newRun({ progress: none, seed: 1, today: '2026-01-01' });
    expect(run.depth).toBe(RELAXED);
    run.phase = { k: 'over', won: true };
    run.stats = { rooms: 24, fights: 12, elites: 2, bosses: 3, turns: 60 };
    const after = addRun(none, run);
    expect(after.open).toEqual({ runa: 0, odo: 0, nela: 0 });
    expect(joined(after, 'odo') && joined(after, 'nela')).toBe(true);
    expect(after.sparks).toBeGreaterThan(0);
  });

  it('pays every vault of the day once, also a late one, and keeps the result of today', () => {
    const over = (day: string, rooms: number) => {
      const run = dailyRun(day);
      run.phase = { k: 'over', won: false };
      run.stats = { ...run.stats, rooms };
      return run;
    };
    const now = '2026-05-05';
    const first = addRun(save.newProgress(), over(now, 9), now);
    expect(first.sparks).toBe(9);
    const again = addRun(first, over(now, 12), now);
    expect(again.sparks).toBe(9);
    expect(again.daily!.score).toBeGreaterThan(first.daily!.score);
    const late = addRun(again, over('2026-05-04', 5), now);
    expect(late.sparks).toBe(14);
    expect(late.daily).toEqual(again.daily);
    expect(addRun(late, over('2026-05-04', 5), now).sparks).toBe(14);
    expect(addRun(late, over(now, 5), now).sparks).toBe(14);
    checkSave(save, { progress: late, run: dailyRun(now) });
    // An older save knows only the last day, and a clock that was wrong must not block today.
    const older = { ...first, paid: undefined };
    expect(addRun(older, over(now, 9), now).sparks).toBe(9);
    const wrong = addRun(save.newProgress(), over('2030-01-01', 9), now);
    expect(addRun(wrong, over(now, 3), now).daily!.day).toBe(now);
  });

  it('keeps the vault of the day beside the own run', () => {
    const own = startRun({ seed: 1, hero: 'runa', depth: 0, wave: 0 });
    expect(save.slotOf!(own)).not.toBe(save.slotOf!(dailyRun('2026-01-01')));
    expect(save.isBegun!(own)).toBe(false);
    expect(save.isBegun!(apply(own, { k: 'go', room: 0 })!)).toBe(true);
  });

  it('unlocks heroes, waves and depths', () => {
    const none = save.newProgress();
    expect(joined(none, 'odo')).toBe(false);
    const run = startRun({ seed: 1, hero: 'runa', depth: 0, wave: 0 });
    run.phase = { k: 'over', won: true };
    run.stats = { rooms: 24, fights: 12, elites: 2, bosses: 3, turns: 60 };
    const after = addRun(none, run);
    expect(after.open).toEqual({ runa: 1, odo: 0, nela: 0 });
    expect(joined(after, 'nela')).toBe(true);
    expect(waveOf(after.sparks)).toBe(2);
    expect(addSeen(addSeen(none, run), run)).toEqual(addSeen(none, run));
  });
});

describe('content', () => {
  it('has the promised size', () => {
    expect(Object.values(CARDS).filter((c) => c.owner !== 'burden').length).toBeGreaterThanOrEqual(
      60,
    );
    expect(Object.keys(FOES).length).toBeGreaterThanOrEqual(30);
    expect(Object.keys(RELICS).length).toBeGreaterThanOrEqual(30);
    expect(Object.keys(EVENTS).length).toBeGreaterThanOrEqual(12);
    for (const c of CHAPTERS) expect(c.bosses).toHaveLength(2);
  });

  it('knows every enemy, card and keepsake that is named somewhere', () => {
    for (const c of CHAPTERS) {
      for (const id of [...c.easy, ...c.hard, ...c.elites].flat()) expect(FOES).toHaveProperty(id);
      for (const group of [...c.easy, ...c.hard]) expect(group.length).toBeLessThanOrEqual(3);
    }
    for (const foe of Object.values(FOES)) {
      for (const plan of [foe.plan, foe.half ?? {}]) {
        for (const m of [
          ...(plan.first ?? []),
          ...(plan.loop ?? []),
          ...Object.keys(plan.mix ?? {}),
        ]) {
          expect(foe.moves).toHaveProperty(m);
        }
      }
    }
  });

  it('has complete texts without dashes, and every improvement changes the card', () => {
    const all: string[] = [];
    for (const locale of ['de', 'en'] as const) {
      const say = (text: string) => all.push(plainText(text, locale));
      for (const [c, def] of Object.entries(CARDS)) {
        say(def.name[locale]);
        say(cardText({ c, u: false }, locale));
        if (def.owner === 'burden') continue;
        const both = [false, true].map(
          (u) => cardText({ c, u }, locale) + JSON.stringify(def.cost),
        );
        if (typeof def.cost !== 'object' || def.cost === null) expect(both[0], c).not.toBe(both[1]);
      }
      for (const [id, def] of Object.entries(RELICS)) {
        expect(relicText(id, locale).length, id).toBeGreaterThan(5);
        [relicText(id, locale), def.name[locale], def.lore[locale]].forEach(say);
      }
      for (const def of Object.values(FOES)) {
        [def.name[locale], def.tip[locale]].forEach(say);
        Object.values(def.moves).forEach((m) => say(planText(m, locale)));
      }
      for (const def of Object.values(EVENTS)) {
        [def.name[locale], def.text[locale]].forEach(say);
        for (const c of def.choices) {
          [
            c.label[locale],
            c.after[locale],
            c.afterLose?.[locale] ?? '',
            choiceText(c, locale),
          ].forEach(say);
        }
      }
      for (const w of Object.values(WORDS)) [w.name[locale], w.text[locale]].forEach(say);
      const walk = (value: unknown): void => {
        if (typeof value === 'string') all.push(value);
        else if (typeof value === 'object' && value) Object.values(value).forEach(walk);
      };
      walk(texts[locale]);
      walk(gameTexts[locale]);
    }
    for (const text of all) expect(text).not.toMatch(/[\u2013\u2014]| - |undefined|NaN|\[|\{/);
  });
});
