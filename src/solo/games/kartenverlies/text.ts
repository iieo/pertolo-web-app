import type { Locale } from '../../types';
import { cardDef } from './data/cards';
import type { Choice, Gain } from './data/events';
import { type FoeEffect, foeDef } from './data/foes';
import { relicDef, type RelicId } from './data/relics';
import {
  at,
  type CardRef,
  type Cond,
  type Effect,
  type Mod,
  type Mods,
  type Source,
  type Status,
  type Trigger,
} from './data/types';
import {
  baseOf,
  CRACK,
  type Fight,
  type Foe,
  foeHit,
  isGone,
  myGuard,
  myHit,
  stays,
} from './fight';
import { WORDS, type WordId } from './words';

/**
 * All texts of cards, keepsakes, enemies and events are made from the data the engine works with, so
 * they are always true. A text is a string with marks: `[burn]` is a word people can look up,
 * `{8:6}` a number that light or a status changed from 6 to 8.
 */
const de = {
  hit: (n: string) => `${n} Schaden.`,
  hitAll: (n: string) => `${n} Schaden an alle.`,
  hitTimes: (n: string, t: number) => `${t} Mal ${n} Schaden.`,
  hitRandom: (n: string, t: number) =>
    t > 1
      ? `${t} Mal ${n} Schaden, zufällig verteilt.`
      : `${n} Schaden an einen zufälligen Gegner.`,
  hitPlayed: (n: string, now: string) =>
    `${n} Schaden pro Karte, die du in dieser Runde spielst${now}.`,
  hitGuard: (now: string) => `Schaden in Höhe deines Schutzes${now}.`,
  hitPer: (n: string, per: string, of: string, now: string) =>
    `${n} Schaden und ${per} mehr pro ${of}${now}.`,
  now: (n: string) => ` (jetzt ${n})`,
  nowTimes: (n: number) => ` (jetzt ${n} Mal)`,
  drain: (n: number) => `Alle Gegner verlieren ${n} Leben.`,
  guard: (n: string) => `${n} [guard].`,
  giveMe: (n: number, s: string) => `${n} ${s} für dich.`,
  giveAll: (n: number, s: string) => `${n} ${s} auf alle Gegner.`,
  giveOne: (n: number, s: string) => `${n} ${s} aufs Ziel.`,
  giveRandom: (n: number, s: string) => `${n} ${s} auf einen zufälligen Gegner.`,
  light: (n: number) => (n > 0 ? `+${n} [light].` : `${-n} [light] weniger.`),
  lightTo: (n: number) => `[light] auf ${n}.`,
  draw: (n: number) => (n === 1 ? 'Zieh 1 Karte.' : `Zieh ${n} Karten.`),
  breath: (n: number) => `+${n} [breath].`,
  lose: (n: number) => `Verlier ${n} Leben.`,
  heal: (n: number) => `Heil ${n} Leben.`,
  gold: (n: number) => `+${n} Taler.`,
  doubleBurn: 'Verdopple die [burn] des Ziels.',
  doubleGuard: 'Verdopple deinen [guard].',
  burst: 'Alle Gegner verlieren sofort so viel Leben, wie sie [burn] haben.',
  calm: '[unrest] auf 0.',
  add: (n: number, card: string, to: 'discard' | 'draw' | 'hand') =>
    `${n} Mal ${card} ${{ discard: 'auf deine Ablage', draw: 'in deinen Stapel', hand: 'auf deine Hand' }[to]}.`,
  spend: (n: number) => `Verbrennt ${n} [light], wenn da:`,
  gone: '[gone].',
  keep: '[keep].',
  held: 'Am Rundenende auf der Hand:',
  unplayable: 'Nicht spielbar.',
  bright: '[bright]:',
  dark: '[dark]:',
  cracked: 'Hat das Ziel [crack]:',
  burning: 'Hat das Ziel [burn]:',
  unhurt: 'Kein Leben verloren seit deiner letzten Runde:',
  chain: (n: number) => `[chain] ${n}:`,
  per: {
    light: '[light]',
    guard: '[guard]',
    played: 'gespielter Karte',
    masonry: '[masonry]',
    might: '[might]',
    burn: '[burn]',
    gone: 'verloschener Karte',
  } satisfies Record<Source, string>,
  on: {
    fightStart: 'Kampfbeginn',
    turnStart: 'Rundenbeginn',
    turnEnd: 'Rundenende',
    attack: 'Nach jedem Angriff',
    card: 'Nach jeder Karte',
    power: 'Nach jeder Gabe',
    kill: 'Wenn ein Gegner fällt',
    hurt: 'Wenn dich ein Treffer Leben kostet',
    light: 'Wenn es heller wird',
  },
  every: {
    attack: (n: number) => `Nach jedem ${n}. Angriff`,
    card: (n: number) => `Nach jeder ${n}. Karte`,
  },
  eachTurn: ' einer Runde',
  mid: {
    bright: ' im Hellen',
    dark: ' im Dunkeln',
    unhurt: ' ohne Lebensverlust seit deiner letzten Runde',
  },
  once: 'Einmal pro Kampf. ',
  turn: (n: number) => `Zu Beginn von Runde ${n}`,
  mods: {
    breath: (n) => `Jede Runde ${n} [breath] mehr.`,
    draw: (n) => (n === 1 ? 'Jede Runde 1 Karte mehr.' : `Jede Runde ${n} Karten mehr.`),
    brightHit: (n) => `[bright]: Deine Treffer machen noch ${n} Schaden mehr.`,
    darkHit: (n) => `[dark]: Deine Treffer sind nicht schwächer, sie machen ${n} Schaden mehr.`,
    darkFree: () => '[dark]: Deine Treffer sind nicht schwächer.',
    foeBright: (n) =>
      n < 0
        ? '[bright]: Die Gegner schlagen nicht härter zu.'
        : `[bright]: Die Gegner schlagen noch ${n} härter zu.`,
    keepGuard: () => 'Dein [guard] verfällt nicht mehr.',
    noDecay: () => 'Dein [light] brennt nicht mehr herunter.',
    startLight: (n) => `Kämpfe beginnen mit ${n} [light] mehr.`,
    unrest: (n) => `[unrest] lockt Motten erst ${n} Runden später an.`,
    burnPlus: (n) => `Jedes Mal, wenn du [burn] gibst, ${n} mehr.`,
    heal: (n) => `Nach jedem Kampf ${n} Leben heilen.`,
    gold: (n) => `Nach jedem Kampf ${n} Taler mehr.`,
    noGold: () => 'Du findest keine Taler mehr.',
    choices: (n) => `Nach Kämpfen ${n} Karte mehr zur Auswahl.`,
    noRest: () => 'Du kannst am Lager nicht mehr rasten.',
    rest: (n) => `Rasten heilt ${n} Leben mehr.`,
    cheap: (n) => `Beim Händler kostet alles ${n} Prozent weniger.`,
    maxHp: (n) => `Dein Leben steigt dauerhaft um ${n}.`,
    revive: (n) =>
      `Fällst du, stehst du mit ${n} Prozent deines Lebens wieder auf. Danach ist es verbraucht.`,
    eliteRelic: (n) => `Starke Gegner hinterlassen ${n} Fundstück mehr.`,
  } satisfies Record<Mod, (n: number) => string> as Record<Mod, (n: number) => string>,
  foe: {
    hit: (n: string, t: number) => (t > 1 ? `${t} Mal ${n} Schaden` : `${n} Schaden`),
    guard: (n: number, all: boolean) => `${n} [guard] für ${all ? 'alle Gegner' : 'sich'}`,
    give: (n: number, s: string, to: 'me' | 'self' | 'allies') =>
      `${n} ${s} ${{ me: 'auf dich', self: 'für sich', allies: 'für alle Gegner' }[to]}`,
    light: (n: number) => (n > 0 ? `+${n} [light]` : `löscht ${-n} [light]`),
    devour: (n: number, guard: number) =>
      `frisst bis zu ${n} [light], jedes gibt ihm ${guard} [guard]`,
    add: (n: number, card: string, draw: boolean) =>
      `${n} Mal ${card} ${draw ? 'in deinen Stapel' : 'auf deine Ablage'}`,
    summon: (n: number, name: string) => `ruft ${n} Mal ${name}`,
    heal: (n: number) => `heilt ${n} Leben`,
    wait: 'holt weit aus und tut noch nichts',
  },
  gain: {
    lose: (n: number) => `Verlier ${n} Leben.`,
    heal: (n: number) => `Heil ${n} Leben.`,
    maxUp: (n: number) => `${n} Leben dauerhaft mehr.`,
    maxDown: (n: number) => `${n} Leben dauerhaft weniger.`,
    goldUp: (n: number) => `+${n} Taler.`,
    goldDown: (n: number) => `${n} Taler weniger.`,
    relic: 'Ein Fundstück.',
    relicOf: (name: string) => `Fundstück: ${name}.`,
    card: (name: string) => `Karte: ${name}.`,
    choose: 'Such dir eine Karte aus.',
    chooseRare: 'Such dir eine Karte aus, oft eine seltene.',
    improve: (n: number) =>
      n === 1 ? 'Verbessert eine zufällige Karte.' : `Verbessert ${n} zufällige Karten.`,
    pick: {
      improve: 'Verbessere eine Karte.',
      remove: 'Wirf eine Karte weg.',
      change: 'Verwandle eine Karte.',
    },
    fight: 'Kampf. Danach gibt es ein Fundstück.',
    chance: (n: number) => `${n} Prozent:`,
    else: 'Sonst:',
    nothing: 'Nichts passiert.',
  },
};
type Phrases = typeof de;

const en: Phrases = {
  hit: (n) => `${n} damage.`,
  hitAll: (n) => `${n} damage to all.`,
  hitTimes: (n, t) => `${n} damage ${t} times.`,
  hitRandom: (n, t) =>
    t > 1 ? `${n} damage ${t} times, spread at random.` : `${n} damage to a random enemy.`,
  hitPlayed: (n, now) => `${n} damage per card you play this turn${now}.`,
  hitGuard: (now) => `Damage equal to your guard${now}.`,
  hitPer: (n, per, of, now) => `${n} damage and ${per} more per ${of}${now}.`,
  now: (n) => ` (now ${n})`,
  nowTimes: (n) => ` (now ${n} times)`,
  drain: (n) => `All enemies lose ${n} life.`,
  guard: (n) => `${n} [guard].`,
  giveMe: (n, s) => `${n} ${s} for you.`,
  giveAll: (n, s) => `${n} ${s} on all enemies.`,
  giveOne: (n, s) => `${n} ${s} on the target.`,
  giveRandom: (n, s) => `${n} ${s} on a random enemy.`,
  light: (n) => (n > 0 ? `+${n} [light].` : `${-n} less [light].`),
  lightTo: (n) => `[light] to ${n}.`,
  draw: (n) => (n === 1 ? 'Draw 1 card.' : `Draw ${n} cards.`),
  breath: (n) => `+${n} [breath].`,
  lose: (n) => `Lose ${n} life.`,
  heal: (n) => `Heal ${n} life.`,
  gold: (n) => `+${n} coins.`,
  doubleBurn: 'Double the [burn] on the target.',
  doubleGuard: 'Double your [guard].',
  burst: 'All enemies lose as much life as they have [burn], right now.',
  calm: '[unrest] to 0.',
  add: (n, card, to) =>
    `${n} ${card} ${{ discard: 'onto your discard pile', draw: 'into your draw pile', hand: 'into your hand' }[to]}.`,
  spend: (n) => `Burns ${n} [light] if you have it:`,
  gone: '[gone].',
  keep: '[keep].',
  held: 'In your hand at the end of the turn:',
  unplayable: 'Cannot be played.',
  bright: '[bright]:',
  dark: '[dark]:',
  cracked: 'If the target has [crack]:',
  burning: 'If the target has [burn]:',
  unhurt: 'No life lost since your last turn:',
  chain: (n) => `[chain] ${n}:`,
  per: {
    light: '[light]',
    guard: '[guard]',
    played: 'card played',
    masonry: '[masonry]',
    might: '[might]',
    burn: '[burn]',
    gone: 'burnt out card',
  },
  on: {
    fightStart: 'Start of the fight',
    turnStart: 'Start of your turn',
    turnEnd: 'End of your turn',
    attack: 'After every attack',
    card: 'After every card',
    power: 'After every gift',
    kill: 'When an enemy falls',
    hurt: 'When a hit costs you life',
    light: 'When it gets brighter',
  },
  every: {
    attack: (n) => `After every ${nth(n)} attack`,
    card: (n) => `After every ${nth(n)} card`,
  },
  eachTurn: ' of a turn',
  mid: {
    bright: ' in bright light',
    dark: ' in the dark',
    unhurt: ' without losing life since your last turn',
  },
  once: 'Once per fight. ',
  turn: (n) => `Start of turn ${n}`,
  mods: {
    breath: (n) => `${n} more [breath] every turn.`,
    draw: (n) => (n === 1 ? '1 more card every turn.' : `${n} more cards every turn.`),
    brightHit: (n) => `[bright]: Your hits deal ${n} more damage on top.`,
    darkHit: (n) => `[dark]: Your hits are not weaker, they deal ${n} more damage.`,
    darkFree: () => '[dark]: Your hits are not weaker.',
    foeBright: (n) =>
      n < 0 ? '[bright]: Enemies do not hit harder.' : `[bright]: Enemies hit ${n} harder on top.`,
    keepGuard: () => 'Your [guard] no longer expires.',
    noDecay: () => 'Your [light] no longer burns down.',
    startLight: (n) => `Fights start with ${n} more [light].`,
    unrest: (n) => `[unrest] draws moths ${n} turns later.`,
    burnPlus: (n) => `Every time you give [burn], ${n} more.`,
    heal: (n) => `Heal ${n} life after every fight.`,
    gold: (n) => `${n} more coins after every fight.`,
    noGold: () => 'You find no more coins.',
    choices: (n) => `${n} more card to choose from after fights.`,
    noRest: () => 'You can no longer rest at a camp.',
    rest: (n) => `Resting heals ${n} more life.`,
    cheap: (n) => `Everything at the trader costs ${n} percent less.`,
    maxHp: (n) => `Your life goes up by ${n} for good.`,
    revive: (n) =>
      `When you fall, you get up again with ${n} percent of your life. Then it is used up.`,
    eliteRelic: (n) => `Strong enemies leave ${n} more keepsake.`,
  },
  foe: {
    hit: (n, t) => (t > 1 ? `${n} damage ${t} times` : `${n} damage`),
    guard: (n, all) => `${n} [guard] for ${all ? 'all enemies' : 'itself'}`,
    give: (n, s, to) =>
      `${n} ${s} ${{ me: 'on you', self: 'for itself', allies: 'for all enemies' }[to]}`,
    light: (n) => (n > 0 ? `+${n} [light]` : `puts out ${-n} [light]`),
    devour: (n, guard) => `eats up to ${n} [light], each one gives it ${guard} [guard]`,
    add: (n, card, draw) =>
      `${n} ${card} ${draw ? 'into your draw pile' : 'onto your discard pile'}`,
    summon: (n, name) => `calls ${n} ${name}`,
    heal: (n) => `heals ${n} life`,
    wait: 'winds up and does nothing yet',
  },
  gain: {
    lose: (n) => `Lose ${n} life.`,
    heal: (n) => `Heal ${n} life.`,
    maxUp: (n) => `${n} more life for good.`,
    maxDown: (n) => `${n} less life for good.`,
    goldUp: (n) => `+${n} coins.`,
    goldDown: (n) => `${n} coins less.`,
    relic: 'A keepsake.',
    relicOf: (name) => `Keepsake: ${name}.`,
    card: (name) => `Card: ${name}.`,
    choose: 'Choose a card.',
    chooseRare: 'Choose a card, often a rare one.',
    improve: (n) => (n === 1 ? 'Improves a random card.' : `Improves ${n} random cards.`),
    pick: { improve: 'Improve a card.', remove: 'Throw a card away.', change: 'Change a card.' },
    fight: 'Fight. Afterwards there is a keepsake.',
    chance: (n) => `${n} percent:`,
    else: 'Otherwise:',
    nothing: 'Nothing happens.',
  },
};
const P: Record<Locale, Phrases> = { de, en };

function nth(n: number): string {
  return `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
}

const num = (now: number, base: number) => (now === base ? String(now) : `{${now}:${base}}`);
const word = (s: Status) => `[${s}]`;

function condText(p: Phrases, cond: Cond): string {
  return typeof cond === 'object' ? p.chain(cond.chain) : p[cond];
}

interface Context {
  fight?: Fight;
  target?: Foe;
  /** The card lies in the hand and does not count itself yet. */
  waiting?: boolean;
}

function strikeOf(n: number, fight?: Fight, target?: Foe): number {
  if (!fight) return n;
  const mine = myHit(fight, n);
  return target?.st.crack ? Math.floor(mine * CRACK) : mine;
}

/** The most important numbers of a card for its small picture in the hand. */
export function gistOf(
  ref: CardRef,
  fight?: Fight,
  target?: Foe,
): { icon: string; text: string }[] {
  const all: { icon: string; text: string }[] = [];
  for (const e of cardDef(ref.c).do ?? []) {
    if (e.k === 'hit') {
      const n = strikeOf(fight ? baseOf(fight, e, ref.u, target) : at(e.n, ref.u), fight, target);
      const times = e.timesPlayed ? (fight?.played ?? 0) + 1 : at(e.times ?? 1, ref.u);
      all.push({ icon: 'hit', text: times > 1 ? `${times}\u00d7${n}` : String(n) });
    } else if (e.k === 'guard') {
      all.push({
        icon: 'guard',
        text: String(fight ? myGuard(fight, at(e.n, ref.u)) : at(e.n, ref.u)),
      });
    } else if (e.k === 'give' && at(e.n, ref.u)) {
      all.push({ icon: e.s, text: String(at(e.n, ref.u)) });
    } else if (e.k === 'light' || e.k === 'draw' || e.k === 'breath') {
      const n = at(e.n, ref.u);
      const icon = { light: 'light', draw: 'cards', breath: 'breath' }[e.k];
      if (n) all.push({ icon, text: n > 0 ? `+${n}` : `\u2212${-n}` });
    }
  }
  return all;
}

function effectText(e: Effect, up: boolean, locale: Locale, { fight, target }: Context): string {
  const p = P[locale];
  const inner = (list: readonly Effect[]) =>
    list
      .map((x) => effectText(x, up, locale, { fight, target }))
      .filter(Boolean)
      .join(' ');
  const strike = (n: number) => strikeOf(n, fight, target);
  switch (e.k) {
    case 'hit': {
      const base = at(e.n, up);
      const times = at(e.times ?? 1, up);
      if (e.per) {
        const total = fight ? strike(baseOf(fight, e, up, target)) : 0;
        const now = fight ? p.now(String(total)) : '';
        if (base === 0) return p.hitGuard(now);
        return p.hitPer(String(base), String(at(e.per.n, up)), p.per[e.per.of], now);
      }
      const n = num(strike(base), base);
      if (e.timesPlayed) return p.hitPlayed(n, fight ? p.nowTimes(fight.played + 1) : '');
      if (e.to === 'random') return p.hitRandom(n, times);
      if (e.to === 'all') return p.hitAll(n);
      return times > 1 ? p.hitTimes(n, times) : p.hit(n);
    }
    case 'drain':
      return p.drain(at(e.n, up));
    case 'guard': {
      const base = at(e.n, up);
      return p.guard(num(fight ? myGuard(fight, base) : base, base));
    }
    case 'give': {
      const n = at(e.n, up);
      if (n === 0) return '';
      const s = word(e.s);
      if (e.to === 'me') return p.giveMe(n, s);
      if (e.to === 'all') return p.giveAll(n, s);
      return e.to === 'random' ? p.giveRandom(n, s) : p.giveOne(n, s);
    }
    case 'light':
      return at(e.n, up) ? p.light(at(e.n, up)) : '';
    case 'lightTo':
      return p.lightTo(at(e.n, up));
    case 'draw':
      return at(e.n, up) ? p.draw(at(e.n, up)) : '';
    case 'breath':
      return p.breath(at(e.n, up));
    case 'lose':
      return p.lose(at(e.n, up));
    case 'heal':
      return p.heal(at(e.n, up));
    case 'gold':
      return p.gold(at(e.n, up));
    case 'double':
      return e.what === 'burn' ? p.doubleBurn : p.doubleGuard;
    case 'burst':
      return p.burst;
    case 'calm':
      return p.calm;
    case 'add':
      return p.add(at(e.n, up), cardDef(e.card).name[locale], e.to);
    case 'when':
      return `${condText(p, e.if)} ${inner(e.do)}`;
    case 'spend':
      return `${p.spend(at(e.light, up))} ${inner(e.do)}`;
  }
}

function triggerText(t: Trigger, up: boolean, locale: Locale): string {
  const p = P[locale];
  let when = t.turn === undefined ? p.on[t.on] : p.turn(t.turn);
  if (t.every && (t.on === 'attack' || t.on === 'card')) {
    when = p.every[t.on](t.every) + (t.eachTurn ? p.eachTurn : '');
  }
  const cond = t.if === 'bright' || t.if === 'dark' || t.if === 'unhurt' ? p.mid[t.if] : '';
  return `${t.once ? p.once : ''}${when}${cond}: ${t.do.map((e) => effectText(e, up, locale, {})).join(' ')}`;
}

const modsText = (mods: Mods | undefined, up: boolean, locale: Locale) =>
  (Object.entries(mods ?? {}) as [Mod, Mods[Mod]][]).map(([key, n]) =>
    P[locale].mods[key](at(n!, up)),
  );

export function cardText(ref: CardRef, locale: Locale, context: Context = {}): string {
  const p = P[locale];
  const def = cardDef(ref.c);
  return [
    def.cost === null && p.unplayable,
    ...(def.do ?? []).map((e) => effectText(e, ref.u, locale, context)),
    ...modsText(def.mods, ref.u, locale),
    ...(def.on ?? []).map((t) => triggerText(t, ref.u, locale)),
    def.held && `${p.held} ${def.held.map((e) => effectText(e, ref.u, locale, {})).join(' ')}`,
    stays(ref) && p.keep,
    isGone(ref) && p.gone,
  ]
    .filter(Boolean)
    .join(' ');
}

export function relicText(id: RelicId, locale: Locale): string {
  const def = relicDef(id);
  return [
    ...(def.on ?? []).map((t) => triggerText(t, false, locale)),
    ...modsText(def.mods, false, locale),
  ].join(' ');
}

/** One part of a plan. Without a fight the numbers are the plain ones. */
export function moveText(e: FoeEffect, locale: Locale, fight?: Fight, foe?: Foe): string {
  const p = P[locale].foe;
  switch (e.k) {
    case 'hit':
      return p.hit(num(fight && foe ? foeHit(fight, foe, e.n) : e.n, e.n), e.times ?? 1);
    case 'guard':
      return p.guard(e.n, e.to === 'allies');
    case 'give':
      return p.give(e.n, word(e.s), e.to);
    case 'light':
      return p.light(e.n);
    case 'devour':
      return p.devour(e.n, e.guard);
    case 'add':
      return p.add(e.n, cardDef(e.card).name[locale], e.to === 'draw');
    case 'summon':
      return p.summon(e.n, foeDef(e.id).name[locale]);
    case 'heal':
      return p.heal(e.n);
    case 'wait':
      return p.wait;
  }
}
export const planText = (moves: readonly FoeEffect[], locale: Locale, fight?: Fight, foe?: Foe) =>
  `${sentence(moves.map((e) => moveText(e, locale, fight, foe)).join(', '))}.`;
const sentence = (text: string) =>
  /^[a-zäöü]/.test(text) ? text[0]!.toUpperCase() + text.slice(1) : text;

export function gainText(gains: readonly Gain[], locale: Locale): string {
  const p = P[locale].gain;
  if (gains.length === 0) return p.nothing;
  return gains
    .map((g) => {
      switch (g.k) {
        case 'hp':
          return g.n < 0 ? p.lose(-g.n) : p.heal(g.n);
        case 'maxHp':
          return g.n < 0 ? p.maxDown(-g.n) : p.maxUp(g.n);
        case 'gold':
          return g.n < 0 ? p.goldDown(-g.n) : p.goldUp(g.n);
        case 'relic':
          return g.id ? p.relicOf(relicDef(g.id).name[locale]) : p.relic;
        case 'card':
          return p.card(cardDef(g.id).name[locale]);
        case 'choose':
          return g.rare ? p.chooseRare : p.choose;
        case 'improve':
          return p.improve(g.n);
        case 'pick':
          return p.pick[g.why];
        case 'fight':
          return p.fight;
      }
    })
    .join(' ');
}
export function choiceText(choice: Choice, locale: Locale): string {
  const p = P[locale].gain;
  if (choice.chance === undefined) return gainText(choice.do, locale);
  return `${p.chance(choice.chance)} ${gainText(choice.do, locale)} ${p.else} ${gainText(choice.lose ?? [], locale)}`;
}

export type Part = string | { word: WordId } | { now: number; base: number };
export function partsOf(text: string): Part[] {
  return text
    .split(/(\[\w+\]|\{\d+:\d+\})/)
    .filter(Boolean)
    .map((part) => {
      if (/^\[\w+\]$/.test(part)) return { word: part.slice(1, -1) as WordId };
      const n = /^\{(\d+):(\d+)\}$/.exec(part);
      return n ? { now: Number(n[1]), base: Number(n[2]) } : part;
    });
}
export const plainText = (text: string, locale: Locale) =>
  partsOf(text)
    .map((p) =>
      typeof p === 'string' ? p : 'word' in p ? WORDS[p.word].name[locale] : String(p.now),
    )
    .join('');
/** Words of a text that have an explanation, each once. */
export const wordsOf = (text: string): WordId[] => [
  ...new Set(partsOf(text).flatMap((p) => (typeof p === 'object' && 'word' in p ? [p.word] : []))),
];
export const nameOf = (ref: CardRef, locale: Locale) =>
  `${cardDef(ref.c).name[locale]}${ref.u ? '+' : ''}`;
