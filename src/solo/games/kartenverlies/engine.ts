import {
  createRandom,
  pick,
  randomInt,
  type SavableRandom,
  seedOf,
  shuffled,
} from '../../kit/random';
import { CARDS, cardDef } from './data/cards';
import {
  type Choice,
  type EventId,
  eventDef,
  EVENTS,
  type Gain,
  type PickWhy,
} from './data/events';
import { CHAPTERS, type FoeId } from './data/foes';
import { relicDef, type RelicId, type RelicKind, RELICS } from './data/relics';
import { at, type CardRef, type HeroId, type Mod, type Rarity } from './data/types';
import {
  copyFight,
  endTurn,
  type Fight,
  type FightKind,
  type OnFrame,
  playCard,
  startFight,
  RELAXED,
} from './fight';
import { makeMap, type Room } from './map';

export const DEPTHS = 8;
export const PRICE: Record<Rarity, number> = { basic: 20, common: 38, uncommon: 58, rare: 100 };
export const RELIC_PRICE: Partial<Record<RelicKind, number>> = {
  common: 95,
  uncommon: 130,
  rare: 175,
};
export const SOUP = { price: 25, heal: 14 };
export const REMOVE_PRICE = 40;
export const REMOVE_STEP = 20;
export const REST = 30;
export const STORY = 5;
export const START_GOLD = 50;

export interface Hero {
  hp: number;
  relic: RelicId;
  deck: readonly string[];
}
const four = (id: string) => [id, id, id, id];
export const HEROES: Record<HeroId, Hero> = {
  runa: {
    hp: 68,
    relic: 'grandLantern',
    deck: [...four('strike'), ...four('cover'), 'wick', 'spark'],
  },
  odo: {
    hp: 76,
    relic: 'trowel',
    deck: [...four('strike'), ...four('cover'), 'cornerstone', 'sledge'],
  },
  nela: {
    hp: 56,
    relic: 'moonCoin',
    deck: [...four('strike'), ...four('cover'), 'shutter', 'darkBlade'],
  },
};
export const HERO_IDS = Object.keys(HEROES) as HeroId[];

export interface Stock {
  cards: ({ card: CardRef; price: number } | null)[];
  relics: ({ id: RelicId; price: number } | null)[];
  soup: boolean;
  removed: boolean;
}

export type Todo =
  | { k: 'pick'; why: PickWhy }
  | { k: 'choose'; rare: boolean }
  | { k: 'fight'; foes: FoeId[] }
  | { k: 'trader'; stock: Stock };

export type Phase =
  | { k: 'map' }
  | { k: 'fight'; fight: Fight; bonus: boolean }
  | {
      k: 'reward';
      gold: number;
      /** Already in the bag. */
      got: RelicId[];
      /** One of these may be taken. */
      relics: RelicId[];
      cards: CardRef[];
      boss: boolean;
      healed: number;
    }
  | {
      k: 'event';
      id: EventId;
      done: { choice: number; won: boolean; got: RelicId[]; improved: string[] } | null;
    }
  | { k: 'camp' }
  | { k: 'trader'; stock: Stock }
  | { k: 'pick'; why: PickWhy; from: 'gift' | 'camp' | 'trader' }
  /** Shows what a change turned into. */
  | { k: 'changed'; from: CardRef; to: CardRef }
  | { k: 'over'; won: boolean };

export interface Run {
  seed: number;
  hero: HeroId;
  depth: number;
  /** Cards and relics up to this wave may appear. */
  wave: number;
  /** Day of the daily vault. */
  daily: string | null;
  /** The very first run explains itself. */
  lesson: boolean;
  chapter: number;
  map: Room[];
  /** Rooms of this chapter in the order of the visit. */
  path: number[];
  hp: number;
  max: number;
  gold: number;
  deck: CardRef[];
  relics: RelicId[];
  removed: number;
  events: EventId[];
  phase: Phase;
  todo: Todo[];
  stats: { rooms: number; fights: number; elites: number; bosses: number; turns: number };
  /** Enemies that ended the run. */
  by: FoeId[];
}

export type Action =
  | { k: 'go'; room: number }
  | { k: 'play'; card: number; target: number | null }
  | { k: 'end' }
  /** After a fight that is over. */
  | { k: 'claim' }
  | { k: 'takeRelic'; index: number }
  | { k: 'takeCard'; index: number }
  | { k: 'leave' }
  | { k: 'choose'; index: number }
  | { k: 'camp'; what: 'rest' | 'improve' | 'story' }
  | { k: 'buyCard'; index: number }
  | { k: 'buyRelic'; index: number }
  | { k: 'soup' }
  | { k: 'remove' }
  | { k: 'pick'; index: number };

export function relicMod(relics: readonly RelicId[], key: Mod): number {
  return relics.reduce((sum, id) => sum + at(relicDef(id).mods?.[key] ?? 0, false), 0);
}

const roomSeed = (run: Run, what: string) =>
  seedOf(run.seed, run.chapter, run.path.length, run.path.at(-1) ?? -1, what);
const chance = (run: Run, what: string) => createRandom(roomSeed(run, what));

// Pools

const FOR_SALE: readonly RelicKind[] = ['common', 'uncommon', 'rare'];

export function cardPool(run: Pick<Run, 'hero' | 'wave'>, rarity: Rarity, any = true): string[] {
  return Object.keys(CARDS).filter((id) => {
    const def = CARDS[id]!;
    return (
      def.rarity === rarity &&
      (def.owner === run.hero || (any && def.owner === 'any')) &&
      (def.wave ?? 0) <= run.wave
    );
  });
}

type Odds = readonly [common: number, uncommon: number];
const ODDS: Record<FightKind, Odds> = { fight: [0.6, 0.34], elite: [0.42, 0.43], boss: [0, 0] };

function offer(run: Run, random: SavableRandom, odds: Odds, amount: number): CardRef[] {
  const cards: CardRef[] = [];
  for (let i = 0; i < 60 && cards.length < amount; i++) {
    const n = random();
    const rarity = n < odds[0] ? 'common' : n < odds[0] + odds[1] ? 'uncommon' : 'rare';
    // Cards of the hero come twice as often as the ones for everybody
    const any = random() < 0.36;
    const pool = cardPool(run, rarity).filter((id) => (CARDS[id]!.owner === 'any') === any);
    if (pool.length === 0) continue;
    const c = pick(random, pool);
    if (cards.some((card) => card.c === c)) continue;
    cards.push({ c, u: random() < [0, 0.18, 0.34][run.chapter]! });
  }
  return cards;
}
const choices = (run: Run) => 3 + relicMod(run.relics, 'choices');

function findRelics(
  run: Run,
  random: SavableRandom,
  amount: number,
  kinds: readonly RelicKind[] = FOR_SALE,
): RelicId[] {
  const found: RelicId[] = [];
  const pool = (kind: RelicKind) =>
    Object.keys(RELICS).filter(
      (id) =>
        RELICS[id]!.kind === kind &&
        (RELICS[id]!.wave ?? 0) <= run.wave &&
        !run.relics.includes(id) &&
        !found.includes(id),
    );
  while (found.length < amount) {
    const open = kinds.filter((kind) => pool(kind).length > 0);
    if (open.length === 0) break;
    const n = random();
    const wanted = n < 0.5 ? 'common' : n < 0.84 ? 'uncommon' : 'rare';
    found.push(pick(random, pool(open.includes(wanted) ? wanted : open[0]!)));
  }
  return found;
}

// Changing the run

function gainRelic(run: Run, id: RelicId): void {
  if (run.relics.includes(id)) return;
  run.relics.push(id);
  const more = at(relicDef(id).mods?.maxHp ?? 0, false);
  run.max += more;
  run.hp += more;
}
function gainGold(run: Run, n: number): number {
  if (n > 0 && relicMod(run.relics, 'noGold')) return 0;
  const before = run.gold;
  run.gold = Math.max(0, Math.min(9999, run.gold + n));
  return run.gold - before;
}
const heal = (run: Run, n: number) => {
  const before = run.hp;
  run.hp = Math.min(run.max, run.hp + n);
  return run.hp - before;
};
export const canImprove = (ref: CardRef) => !ref.u && cardDef(ref.c).type !== 'burden';
export function mayPick(why: PickWhy, ref: CardRef): boolean {
  return why === 'improve' ? canImprove(ref) : true;
}

function improveSome(run: Run, n: number, random: SavableRandom): string[] {
  const open = shuffled(
    random,
    run.deck.flatMap((ref, i) => (canImprove(ref) ? [i] : [])),
  ).slice(0, n);
  for (const i of open) run.deck[i] = { ...run.deck[i]!, u: true };
  return open.map((i) => run.deck[i]!.c);
}

/** The next thing that waits, or the map. */
function proceed(run: Run): void {
  const todo = run.todo.shift();
  if (!todo) return void (run.phase = { k: 'map' });
  switch (todo.k) {
    case 'pick':
      if (!run.deck.some((ref) => mayPick(todo.why, ref))) return proceed(run);
      run.phase = { k: 'pick', why: todo.why, from: 'gift' };
      return;
    case 'choose':
      run.phase = {
        k: 'reward',
        gold: 0,
        got: [],
        relics: [],
        cards: offer(
          run,
          chance(run, 'choose'),
          todo.rare ? [0.1, 0.55] : [0.4, 0.45],
          choices(run),
        ),
        boss: false,
        healed: 0,
      };
      return;
    case 'fight':
      return begin(run, 'fight', todo.foes, true);
    case 'trader':
      run.phase = { k: 'trader', stock: todo.stock };
  }
}

function begin(run: Run, kind: FightKind, foes: readonly FoeId[], bonus = false): void {
  const first = run.lesson && run.stats.fights === 0 && run.hero === 'runa';
  run.phase = {
    k: 'fight',
    bonus,
    fight: startFight({
      kind,
      foes: first ? ['rat'] : foes,
      deck: run.deck,
      relics: run.relics,
      hp: run.hp,
      max: run.max,
      depth: run.depth,
      seed: roomSeed(run, 'fight'),
      order: first ? [0, 4, 1, 9, 5, 8, 2, 6, 3, 7] : undefined,
    }),
  };
}

export const bossOf = (run: Pick<Run, 'seed' | 'chapter'>): FoeId =>
  pick(createRandom(seedOf(run.seed, 'boss', run.chapter)), CHAPTERS[run.chapter]!.bosses);

function enter(run: Run, room: Room): void {
  const chapter = CHAPTERS[run.chapter]!;
  const visited = run.path.slice(0, -1).map((i) => run.map[i]!.kind);
  const nth = (kind: string) => visited.filter((k) => k === kind).length;
  const order = <T>(list: readonly T[], what: string) =>
    shuffled(createRandom(seedOf(run.seed, run.chapter, what)), list);
  switch (room.kind) {
    case 'fight': {
      const n = nth('fight');
      const easy = run.chapter === 0 ? 2 : 1;
      const list = n < easy ? order(chapter.easy, 'easy') : order(chapter.hard, 'hard');
      return begin(run, 'fight', list[(n < easy ? n : n - easy) % list.length]!);
    }
    case 'elite': {
      const list = order(chapter.elites, 'elites');
      return begin(run, 'elite', list[nth('elite') % list.length]!);
    }
    case 'boss':
      return begin(run, 'boss', [bossOf(run)]);
    case 'camp':
      run.phase = { k: 'camp' };
      return;
    case 'trader':
      run.phase = { k: 'trader', stock: makeStock(run) };
      return;
    case 'event': {
      const here = Object.keys(EVENTS).filter(
        (id) => EVENTS[id]!.chapters?.includes(run.chapter) ?? true,
      );
      const fresh = here.filter((id) => !run.events.includes(id));
      // Whoever only walks from encounter to encounter can have met them all.
      const id = pick(chance(run, 'event'), fresh.length ? fresh : here);
      run.events.push(id);
      run.phase = { k: 'event', id, done: null };
    }
  }
}

function makeStock(run: Run): Stock {
  const random = chance(run, 'trader');
  const less = 1 - relicMod(run.relics, 'cheap') / 100;
  const price = (n: number) => Math.max(1, Math.round(n * less * (0.9 + random() * 0.2)));
  return {
    cards: offer(run, random, [0.5, 0.38], 5).map((card) => ({
      card,
      price: price(PRICE[cardDef(card.c).rarity] + (card.u ? 15 : 0)),
    })),
    relics: findRelics(run, random, 3).map((id) => ({
      id,
      price: price(RELIC_PRICE[relicDef(id).kind]!),
    })),
    soup: true,
    removed: false,
  };
}
/** What makes the trader cheaper also counts for what already lies there. */
function cheaper(stock: Stock, before: number, run: Run): Stock {
  const now = relicMod(run.relics, 'cheap');
  if (now === before) return stock;
  const less = <T extends { price: number }>(x: T | null) =>
    x && { ...x, price: Math.max(1, Math.round((x.price * (100 - now)) / (100 - before))) };
  return { ...stock, cards: stock.cards.map(less), relics: stock.relics.map(less) };
}
export const priceOf = (run: Run, n: number) =>
  Math.max(1, Math.round(n * (1 - relicMod(run.relics, 'cheap') / 100)));
export const removePrice = (run: Run) => priceOf(run, REMOVE_PRICE + REMOVE_STEP * run.removed);

function claim(run: Run, fight: Fight, bonus: boolean): void {
  run.hp = fight.me.hp;
  run.stats.turns += fight.turn;
  if (fight.revived) {
    // The clockwork heart ticks once in a run
    run.relics = run.relics.filter((id) => !relicDef(id).mods?.revive);
  }
  if (fight.over === 'lost') {
    run.by = fight.foes.map((foe) => foe.id);
    run.phase = { k: 'over', won: false };
    return;
  }
  run.stats.fights++;
  if (fight.kind === 'elite') run.stats.elites++;
  if (fight.kind === 'boss') run.stats.bosses++;
  if (fight.kind === 'boss' && run.chapter === CHAPTERS.length - 1) {
    run.phase = { k: 'over', won: true };
    return;
  }
  const random = chance(run, 'reward');
  let healed = heal(run, relicMod(run.relics, 'heal'));
  const coins = { fight: [11, 17], elite: [27, 34], boss: [50, 60] }[fight.kind] as [
    number,
    number,
  ];
  const gold = gainGold(
    run,
    coins[0] +
      randomInt(random, coins[1] - coins[0] + 1) +
      relicMod(run.relics, 'gold') +
      fight.gold,
  );
  const boss = fight.kind === 'boss';
  const got =
    fight.kind === 'elite' || bonus
      ? findRelics(
          run,
          random,
          1 + (fight.kind === 'elite' ? relicMod(run.relics, 'eliteRelic') : 0),
        )
      : [];
  const relics = boss
    ? shuffled(
        random,
        Object.keys(RELICS).filter((id) => RELICS[id]!.kind === 'boss' && !run.relics.includes(id)),
      ).slice(0, 3)
    : [];
  got.forEach((id) => gainRelic(run, id));
  if (boss) healed += heal(run, Math.floor((run.max - run.hp) * (run.depth >= 6 ? 0.5 : 0.75)));
  run.phase = {
    k: 'reward',
    gold,
    got,
    relics,
    cards: offer(run, random, ODDS[fight.kind], choices(run)),
    boss,
    healed,
  };
}

function gain(run: Run, gains: readonly Gain[], random: SavableRandom) {
  const got: RelicId[] = [];
  const improved: string[] = [];
  for (const g of gains) {
    switch (g.k) {
      case 'hp':
        if (g.n > 0) heal(run, g.n);
        else run.hp = Math.max(1, run.hp + g.n);
        break;
      case 'maxHp':
        run.max = Math.max(10, run.max + g.n);
        run.hp = Math.min(run.max, g.n > 0 ? run.hp + g.n : run.hp);
        break;
      case 'gold':
        gainGold(run, g.n);
        break;
      case 'relic':
        for (const id of g.id ? [g.id] : findRelics(run, random, 1)) {
          got.push(id);
          gainRelic(run, id);
        }
        break;
      case 'card':
        run.deck.push({ c: g.id, u: false });
        break;
      case 'improve':
        improved.push(...improveSome(run, g.n, random));
        break;
      case 'choose':
        run.todo.push({ k: 'choose', rare: g.rare === true });
        break;
      case 'pick':
        run.todo.push({ k: 'pick', why: g.why });
        break;
      case 'fight':
        run.todo.push({ k: 'fight', foes: [...g.foes] });
        break;
    }
  }
  return { got, improved };
}

/** Coins that are missing make a choice impossible. Bad luck can only take life down to 1. */
export function canChoose(run: Run, choice: Choice): boolean {
  const pays = (gains: readonly Gain[]) =>
    gains.every((g) => g.k !== 'gold' || g.n >= 0 || run.gold >= -g.n);
  const lives = choice.do.every((g) => g.k !== 'hp' || g.n >= 0 || run.hp > -g.n);
  return lives && pays(choice.do) && pays(choice.lose ?? []);
}

export function restAmount(run: Run): number {
  const part = run.depth >= 3 ? REST - 8 : REST;
  return Math.floor((run.max * part) / 100) + relicMod(run.relics, 'rest');
}

export const reachable = (run: Run): number[] => {
  if (run.phase.k !== 'map') return [];
  const last = run.path.at(-1);
  return last === undefined
    ? run.map.flatMap((r, i) => (r.row === 0 ? [i] : []))
    : run.map[last]!.next;
};

const clone = (run: Run): Run => ({
  ...run,
  path: run.path.slice(),
  deck: run.deck.slice(),
  relics: run.relics.slice(),
  events: run.events.slice(),
  todo: run.todo.slice(),
  stats: { ...run.stats },
  phase: run.phase.k === 'fight' ? { ...run.phase, fight: copyFight(run.phase.fight) } : run.phase,
});

/** Next state, or null when the rules do not allow the action. */
export function apply(old: Run, action: Action, onFrame?: OnFrame): Run | null {
  const run = clone(old);
  const { phase } = run;
  switch (action.k) {
    case 'go': {
      if (!reachable(run).includes(action.room)) return null;
      run.path = [...run.path, action.room];
      run.stats.rooms++;
      enter(run, run.map[action.room]!);
      return run;
    }
    case 'play':
      if (phase.k !== 'fight' || !playCard(phase.fight, action.card, action.target)) return null;
      return run;
    case 'end':
      if (phase.k !== 'fight' || phase.fight.over) return null;
      endTurn(phase.fight, onFrame);
      return run;
    case 'claim':
      if (phase.k !== 'fight' || !phase.fight.over) return null;
      claim(run, phase.fight, phase.bonus);
      return run;
    case 'takeRelic': {
      if (phase.k !== 'reward') return null;
      const id = phase.relics[action.index];
      if (!id) return null;
      gainRelic(run, id);
      run.phase = { ...phase, relics: [], got: [...phase.got, id] };
      return run;
    }
    case 'takeCard': {
      if (phase.k !== 'reward') return null;
      const card = phase.cards[action.index];
      if (!card) return null;
      run.deck.push(card);
      run.phase = { ...phase, cards: [] };
      return run;
    }
    case 'leave':
      return leave(run) ? run : null;
    case 'choose': {
      if (phase.k !== 'event' || phase.done) return null;
      const choice = eventDef(phase.id).choices[action.index];
      if (!choice || !canChoose(run, choice)) return null;
      const random = chance(run, `choice-${action.index}`);
      const won = choice.chance === undefined || random() * 100 < choice.chance;
      const { got, improved } = gain(run, won ? choice.do : (choice.lose ?? []), random);
      run.phase = { k: 'event', id: phase.id, done: { choice: action.index, won, got, improved } };
      return run;
    }
    case 'camp':
      if (phase.k !== 'camp') return null;
      if (action.what === 'rest') {
        if (relicMod(run.relics, 'noRest')) return null;
        heal(run, restAmount(run));
      } else if (action.what === 'story') {
        run.max += STORY;
        run.hp += STORY;
      } else {
        if (!run.deck.some(canImprove)) return null;
        run.phase = { k: 'pick', why: 'improve', from: 'camp' };
        return run;
      }
      proceed(run);
      return run;
    case 'buyCard':
    case 'buyRelic':
    case 'soup':
    case 'remove':
      return phase.k === 'trader' && buy(run, phase.stock, action) ? run : null;
    case 'pick': {
      if (phase.k !== 'pick') return null;
      const ref = run.deck[action.index];
      if (!ref || !mayPick(phase.why, ref)) return null;
      if (phase.why === 'improve') run.deck[action.index] = { ...ref, u: true };
      if (phase.why === 'remove') run.deck.splice(action.index, 1);
      const back = run.todo[0];
      if (phase.from === 'trader' && back?.k === 'trader') {
        run.gold -= removePrice(run);
        run.removed++;
        run.todo[0] = { k: 'trader', stock: { ...back.stock, removed: true } };
      }
      if (phase.why === 'change') {
        const random = createRandom(seedOf(roomSeed(run, 'change'), action.index, run.todo.length));
        const owner = cardDef(ref.c).owner;
        const pool = (['common', 'uncommon', 'rare'] as const)
          .flatMap((rarity) => cardPool(run, rarity))
          .filter((c) => c !== ref.c);
        const to: CardRef = { c: pick(random, pool), u: ref.u && owner !== 'burden' };
        run.deck[action.index] = to;
        run.phase = { k: 'changed', from: ref, to };
        return run;
      }
      proceed(run);
      return run;
    }
  }
}

function buy(
  run: Run,
  stock: Stock,
  action: Extract<Action, { k: 'buyCard' | 'buyRelic' | 'soup' | 'remove' }>,
): boolean {
  const pay = (price: number) => {
    if (run.gold < price) return false;
    run.gold -= price;
    return true;
  };
  switch (action.k) {
    case 'buyCard': {
      const item = stock.cards[action.index];
      if (!item || !pay(item.price)) return false;
      run.deck.push(item.card);
      const cards = stock.cards.map((x, i) => (i === action.index ? null : x));
      run.phase = { k: 'trader', stock: { ...stock, cards } };
      return true;
    }
    case 'buyRelic': {
      const item = stock.relics[action.index];
      if (!item || !pay(item.price)) return false;
      const before = relicMod(run.relics, 'cheap');
      gainRelic(run, item.id);
      const relics = stock.relics.map((x, i) => (i === action.index ? null : x));
      run.phase = { k: 'trader', stock: cheaper({ ...stock, relics }, before, run) };
      return true;
    }
    case 'soup':
      if (!stock.soup || run.hp >= run.max || !pay(priceOf(run, SOUP.price))) return false;
      heal(run, SOUP.heal);
      run.phase = { k: 'trader', stock: { ...stock, soup: false } };
      return true;
    case 'remove':
      // Paid when the card is chosen, until then there is a way back
      if (stock.removed || run.deck.length <= 1 || run.gold < removePrice(run)) return false;
      run.todo.unshift({ k: 'trader', stock });
      run.phase = { k: 'pick', why: 'remove', from: 'trader' };
      return true;
  }
}

function leave(run: Run): boolean {
  const { phase } = run;
  switch (phase.k) {
    case 'reward':
      // Whoever wants none of the keepsakes still gets to see the cards.
      if (phase.relics.length > 0 && phase.cards.length > 0) {
        run.phase = { ...phase, relics: [] };
        return true;
      }
      if (phase.boss) {
        run.chapter++;
        run.path = [];
        run.map = makeMap(run.seed, run.chapter);
      }
      break;
    case 'event':
      if (!phase.done) return false;
      break;
    case 'pick':
      if (phase.from === 'camp') {
        run.phase = { k: 'camp' };
        return true;
      }
      break;
    case 'trader':
    case 'changed':
      break;
    default:
      return false;
  }
  proceed(run);
  return true;
}

export interface StartOptions {
  seed: number;
  hero: HeroId;
  depth: number;
  wave: number;
  lesson?: boolean;
  daily?: string | null;
}
export function startRun({
  seed,
  hero,
  depth,
  wave,
  lesson = false,
  daily = null,
}: StartOptions): Run {
  const { hp, relic, deck } = HEROES[hero];
  const run: Run = {
    seed: seed >>> 0,
    hero,
    depth,
    wave,
    daily,
    lesson,
    chapter: 0,
    map: makeMap(seed >>> 0, 0),
    path: [],
    hp,
    max: hp,
    gold: START_GOLD,
    deck: deck.map((c) => ({ c, u: false })),
    relics: [],
    removed: 0,
    events: [],
    phase: { k: 'map' },
    todo: [],
    stats: { rooms: 0, fights: 0, elites: 0, bosses: 0, turns: 0 },
    by: [],
  };
  gainRelic(run, relic);
  if (daily)
    for (const id of findRelics(run, createRandom(seedOf(seed, 'gift')), 1)) gainRelic(run, id);
  if (depth >= 6) run.deck.push({ c: 'load', u: false });
  if (depth >= 4) run.hp = Math.floor(run.max * 0.9);
  return run;
}

export function scoreOf(run: Run): number {
  const { rooms, elites, bosses } = run.stats;
  const won = run.phase.k === 'over' && run.phase.won;
  const sum = rooms * 10 + elites * 25 + bosses * 60 + (won ? 150 + run.hp : 0);
  return Math.round(sum * (run.depth === RELAXED ? 0.7 : 1 + run.depth / 10));
}
