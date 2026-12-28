import { createRandom, type SavableRandom } from '../../kit/random';
import { cardDef } from './data/cards';
import { eventDef } from './data/events';
import { relicDef } from './data/relics';
import type { CardRef } from './data/types';
import {
  type Action,
  apply,
  canChoose,
  canImprove,
  mayPick,
  priceOf,
  reachable,
  removePrice,
  type Run,
  SOUP,
} from './engine';
import { canPlay, copyFight, endTurn, type Fight, has, needsTarget, playCard } from './fight';

/** Players for the balance tests. Not part of the page. */

export type Bot = (run: Run, random: SavableRandom) => Action;

interface Play {
  card: number;
  target: number | null;
}
const plays = (f: Fight): Play[] =>
  f.hand
    .filter((i) => canPlay(f, i))
    .flatMap((card): Play[] =>
      needsTarget(f.cards[card]!)
        ? f.foes.map((foe) => ({ card, target: foe.key }))
        : [{ card, target: null }],
    );

/** Every action that is possible right now. */
export function actionsOf(run: Run): Action[] {
  const { phase } = run;
  switch (phase.k) {
    case 'map':
      return reachable(run).map((room) => ({ k: 'go', room }));
    case 'fight':
      if (phase.fight.over) return [{ k: 'claim' }];
      return [...plays(phase.fight).map((p) => ({ k: 'play' as const, ...p })), { k: 'end' }];
    case 'reward':
      return [
        ...phase.relics.map((_, index) => ({ k: 'takeRelic' as const, index })),
        ...phase.cards.map((_, index) => ({ k: 'takeCard' as const, index })),
        { k: 'leave' },
      ];
    case 'event': {
      if (phase.done) return [{ k: 'leave' }];
      return eventDef(phase.id).choices.flatMap((c, index) =>
        canChoose(run, c) ? [{ k: 'choose' as const, index }] : [],
      );
    }
    case 'camp':
      return (['rest', 'improve', 'story'] as const).map((what) => ({ k: 'camp', what }));
    case 'trader':
      return [
        ...phase.stock.cards.map((_, index) => ({ k: 'buyCard' as const, index })),
        ...phase.stock.relics.map((_, index) => ({ k: 'buyRelic' as const, index })),
        { k: 'soup' },
        { k: 'remove' },
        { k: 'leave' },
      ];
    case 'pick':
      return run.deck.flatMap((ref, index) =>
        mayPick(phase.why, ref) ? [{ k: 'pick' as const, index }] : [],
      );
    case 'changed':
      return [{ k: 'leave' }];
    case 'over':
      return [];
  }
}

export const randomBot: Bot = (run, random) => {
  const all = actionsOf(run).filter((a) => apply(run, a) !== null);
  return all[Math.floor(random() * all.length)]!;
};

/** Worth of the fight after the enemies had their turn. */
function worth(before: Fight): number {
  const f = copyFight(before);
  const { length } = f.hand;
  endTurn(f, undefined, true);
  if (f.over === 'lost') return -10_000 - f.foes.reduce((n, foe) => n + foe.hp, 0);
  if (f.over === 'won') return 5000 + f.me.hp * 3;
  const long = Math.min(1, f.foes.reduce((n, foe) => n + foe.hp, 0) / 90);
  let sum = f.me.hp * (f.me.hp < 20 ? 3.4 : 2.5);
  for (const foe of f.foes) {
    const burn = has(foe, 'burn');
    sum -= foe.hp + 9 - Math.min(foe.hp, (burn * (burn + 1)) / 2) * 0.8;
    sum -= foe.guard * 0.4 + has(foe, 'might') * 2.5 + has(foe, 'veil') * 2;
    sum += has(foe, 'crack') * 2.2 + has(foe, 'weary') * 2 + has(foe, 'dazzle') * 4;
  }
  sum += long * (has(f.me, 'might') * 8 + has(f.me, 'footing') * 6 + has(f.me, 'masonry') * 5);
  sum += long * (has(f.me, 'thorns') * 4 + f.powers.length * 13);
  sum += has(f.me, 'veil') * 4 - has(f.me, 'burn') * 4 - has(f.me, 'crack') * 2;
  sum += f.light * 0.4 - f.unrest * 2.5 + length * 0.3 + before.gold * 0.5;
  return sum;
}

/** Looks through the turn with a narrow beam and does not know what will be drawn. */
export function bestPlay(real: Fight, width = 3): Action {
  const root = copyFight(real);
  root.rng = 1234567;
  root.draw.sort((a, b) => ((a * 7919) % 101) - ((b * 7919) % 101));
  let best = { score: worth(root), first: null as Play | null };
  let beam: { f: Fight; first: Play | null }[] = [{ f: root, first: null }];
  for (let step = 0; step < 9 && beam.length > 0; step++) {
    const next: { f: Fight; first: Play; score: number }[] = [];
    for (const node of beam) {
      const seen = new Set<string>();
      for (const play of plays(node.f)) {
        const ref = node.f.cards[play.card]!;
        const name = `${ref.c}${ref.u}${play.target}`;
        if (seen.has(name)) continue;
        seen.add(name);
        const f = copyFight(node.f);
        playCard(f, play.card, play.target);
        const first = node.first ?? play;
        const score = f.over === 'won' ? 5000 + f.me.hp * 3 : worth(f);
        if (score > best.score + 0.01) best = { score, first };
        if (!f.over) next.push({ f, first, score: score + f.breath * 2 });
      }
    }
    beam = next.sort((a, b) => b.score - a.score).slice(0, width);
  }
  return best.first ? { k: 'play', ...best.first } : { k: 'end' };
}

const RARITY = { basic: 0, common: 2, uncommon: 3.4, rare: 5 };
/** How much a person who knows the game likes a card. */
function likes(run: Run, ref: CardRef): number {
  const def = cardDef(ref.c);
  if (def.type === 'burden') return -5;
  const same = run.deck.filter((x) => x.c === ref.c).length;
  const powers = run.deck.filter((x) => cardDef(x.c).type === 'power').length;
  const size = Math.max(0, run.deck.length - 13) * 0.35;
  return (
    RARITY[def.rarity] +
    (ref.u ? 0.8 : 0) -
    same * 0.9 -
    size -
    (def.type === 'power' ? powers * 0.5 : 0) +
    (def.owner === run.hero ? 0.4 : 0)
  );
}

function bestIndex<T>(list: readonly T[], value: (item: T) => number): number {
  let best = 0;
  list.forEach((item, i) => {
    if (value(item) > value(list[best]!)) best = i;
  });
  return best;
}

function plan(run: Run, random: SavableRandom, picks: 'smart' | 'any'): Action {
  const { phase } = run;
  const part = run.hp / run.max;
  switch (phase.k) {
    case 'map': {
      const value = (i: number, deep = 3): number => {
        const room = run.map[i]!;
        const own = {
          fight: 3,
          elite: part > 0.65 ? 5.5 : -4,
          event: 3.4,
          camp: part < 0.6 ? 6 : 3,
          trader: run.gold > 90 ? 5 : 1,
          boss: 0,
        }[room.kind];
        return (
          own +
          (deep && room.next.length
            ? 0.8 * Math.max(...room.next.map((n) => value(n, deep - 1)))
            : 0)
        );
      };
      const open = reachable(run);
      return { k: 'go', room: open[bestIndex(open, (i) => value(i))]! };
    }
    case 'reward': {
      if (phase.relics.length)
        return { k: 'takeRelic', index: Math.floor(random() * phase.relics.length) };
      if (phase.cards.length) {
        if (picks === 'any') {
          const n = Math.floor(random() * (phase.cards.length + 0.6));
          return n < phase.cards.length ? { k: 'takeCard', index: n } : { k: 'leave' };
        }
        const index = bestIndex(phase.cards, (ref) => likes(run, ref));
        if (likes(run, phase.cards[index]!) > 0.6) return { k: 'takeCard', index };
      }
      return { k: 'leave' };
    }
    case 'event': {
      const open = actionsOf(run);
      return open[Math.floor(random() * open.length)]!;
    }
    case 'camp':
      if (part < 0.55 && !run.relics.some((id) => relicDef(id).mods?.noRest))
        return { k: 'camp', what: 'rest' };
      return { k: 'camp', what: run.deck.some(canImprove) ? 'improve' : 'story' };
    case 'trader': {
      const relic = phase.stock.relics.findIndex((x) => x && x.price <= run.gold);
      if (relic >= 0) return { k: 'buyRelic', index: relic };
      if (part < 0.6 && phase.stock.soup && run.gold >= priceOf(run, SOUP.price))
        return { k: 'soup' };
      if (!phase.stock.removed && run.gold >= removePrice(run)) return { k: 'remove' };
      const card = phase.stock.cards.findIndex(
        (x) => x && x.price <= run.gold && likes(run, x.card) > 2.5,
      );
      return card >= 0 ? { k: 'buyCard', index: card } : { k: 'leave' };
    }
    case 'pick': {
      const basic = (ref: CardRef) => ({ strike: 2, cover: 1 })[ref.c] ?? 0;
      const value = (ref: CardRef) => {
        if (!mayPick(phase.why, ref)) return -99;
        if (phase.why === 'improve') return RARITY[cardDef(ref.c).rarity] + (basic(ref) ? 0 : 1);
        return (cardDef(ref.c).type === 'burden' ? 9 : 0) + basic(ref) - (ref.u ? 1 : 0);
      };
      return { k: 'pick', index: bestIndex(run.deck, value) };
    }
    default:
      return actionsOf(run)[0]!;
  }
}

/** Plays every fight well. `any` takes random cards, to compare them. */
export const goodBot =
  (picks: 'smart' | 'any' = 'smart', width = 3): Bot =>
  (run, random) => {
    if (run.phase.k === 'fight' && !run.phase.fight.over) return bestPlay(run.phase.fight, width);
    return plan(run, random, picks);
  };

/** Like somebody in the first week: hits when nothing threatens, covers otherwise, never plans. */
export const simpleBot: Bot = (run, random) => {
  if (run.phase.k !== 'fight' || run.phase.fight.over) return plan(run, random, 'any');
  const all = plays(run.phase.fight);
  return all.length ? { k: 'play', ...all[Math.floor(random() * all.length)]! } : { k: 'end' };
};

export function playRun(start: Run, bot: Bot, seed: number, watch?: (run: Run) => void): Run {
  const random = createRandom(seed);
  let run = start;
  for (let i = 0; i < 6000 && run.phase.k !== 'over'; i++) {
    run = apply(run, bot(run, random)) ?? apply(run, { k: 'leave' }) ?? run;
    watch?.(run);
  }
  return run;
}
