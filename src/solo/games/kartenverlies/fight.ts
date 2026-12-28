import { createRandom } from '../../kit/random';
import { cardDef } from './data/cards';
import { type FoeDef, foeDef, type FoeEffect, type FoeId, type MoveId } from './data/foes';
import { relicDef, type RelicId } from './data/relics';
import {
  at,
  type CardRef,
  type Cond,
  type Effect,
  type Mod,
  type Moment,
  type Num,
  type Source,
  type Status,
  type Trigger,
} from './data/types';

/** From this turn on the enemies grow stronger, so no fight lasts for ever. */
export const LATE = 8;
export const MAX_LIGHT = 10;
/** The depth of the easy way down. It opens everything except the depths. */
export const RELAXED = -1;
export const RELAXED_HP = 0.82;
export const RELAXED_HIT = 0.77;
/** Without an end nobody would have to attack any more. */
export const MAX_MASONRY = 10;
/** From here on it is bright. */
export const BRIGHT = 6;
/** Up to here it is dark. */
export const DARK = 2;
/** What bright and dark do to every hit. */
export const LIGHT_SHIFT = 2;
export const START_LIGHT = 4;
export const UNREST = 3;
export const BREATH = 3;
export const DRAW = 5;
export const MAX_HAND = 10;
export const MAX_FOES = 3;
export const CRACK = 1.5;
export const WEARY = 0.75;

export interface Unit {
  hp: number;
  max: number;
  guard: number;
  st: Partial<Record<Status, number>>;
}
export interface Foe extends Unit {
  id: FoeId;
  /** Stays the same for the whole fight. */
  key: number;
  move: MoveId;
  /** How often the last move came in a row. */
  same: number;
  step: number;
  half: boolean;
}
export type FightKind = 'fight' | 'elite' | 'boss';
export interface Fight {
  kind: FightKind;
  depth: number;
  turn: number;
  breath: number;
  light: number;
  unrest: number;
  me: Unit;
  foes: Foe[];
  /** All cards of this fight. The piles hold their numbers. */
  cards: CardRef[];
  draw: number[];
  hand: number[];
  discard: number[];
  gone: number[];
  powers: number[];
  relics: RelicId[];
  counts: Record<string, number>;
  /** Cards played in this turn. */
  played: number;
  /** Life was lost since the end of the last turn. */
  hurt: boolean;
  /** Coins from cards. */
  gold: number;
  revived: boolean;
  keys: number;
  rng: number;
  over: 'won' | 'lost' | null;
}

export type OnFrame = (fight: Fight, acting: number | null) => void;

const copyUnit = <T extends Unit>(u: T): T => ({ ...u, st: { ...u.st } });
export const copyFight = (f: Fight): Fight => ({
  ...f,
  me: copyUnit(f.me),
  foes: f.foes.map(copyUnit),
  cards: f.cards.slice(),
  draw: f.draw.slice(),
  hand: f.hand.slice(),
  discard: f.discard.slice(),
  gone: f.gone.slice(),
  powers: f.powers.slice(),
  counts: { ...f.counts },
});

/** Previews must not tell where chance will strike, so they leave those effects out. */
let dry = false;

function roll(f: Fight, n: number): number {
  const random = createRandom(f.rng);
  const value = Math.floor(random() * n);
  f.rng = random.state();
  return value;
}
function shuffle(f: Fight, list: number[]): number[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = roll(f, i + 1);
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

export const has = (u: Unit, s: Status): number => u.st[s] ?? 0;
function set(u: Unit, s: Status, n: number): void {
  if (n > 0) u.st[s] = Math.min(999, n);
  else delete u.st[s];
}
const add = (u: Unit, s: Status, n: number) =>
  set(u, s, s === 'masonry' ? Math.min(MAX_MASONRY, has(u, s) + n) : has(u, s) + n);

/** Sum of a rule change over all relics and powers. */
export function mod(f: Pick<Fight, 'relics' | 'powers' | 'cards'>, key: Mod): number {
  let sum = 0;
  for (const id of f.relics) sum += at(relicDef(id).mods?.[key] ?? 0, false);
  for (const i of f.powers) {
    const ref = f.cards[i]!;
    sum += at(cardDef(ref.c).mods?.[key] ?? 0, ref.u);
  }
  return sum;
}

export const isBright = (f: Fight) => f.light >= BRIGHT;
export const isDark = (f: Fight) => f.light <= DARK;
export const unrestLimit = (f: Fight) => UNREST - (f.depth >= 8 ? 1 : 0) + mod(f, 'unrest');

/** What one hit of yours does before the enemy's side counts. */
export function myHit(f: Fight, base: number): number {
  let n = base + has(f.me, 'might');
  if (isBright(f)) n += LIGHT_SHIFT + mod(f, 'brightHit');
  if (isDark(f))
    n += (mod(f, 'darkFree') || mod(f, 'darkHit') ? 0 : -LIGHT_SHIFT) + mod(f, 'darkHit');
  n = Math.max(base > 0 ? 1 : 0, n);
  return has(f.me, 'weary') ? Math.floor(n * WEARY) : n;
}
export function myGuard(f: Fight, base: number): number {
  const n = Math.max(0, base + has(f.me, 'footing'));
  return has(f.me, 'brittle') ? Math.floor(n * WEARY) : n;
}

/** Damage of one hit of an enemy, with everything that is visible right now. */
export function foeHit(f: Fight, foe: Foe, base: number): number {
  const def = foeDef(foe.id);
  let n = f.depth === RELAXED ? Math.max(1, Math.round(base * RELAXED_HIT)) : base;
  if (def.kind === 'elite' && f.depth >= 2) n = Math.round(n * 1.15);
  if (def.kind === undefined && f.depth >= 5) n = Math.round(n * 1.12);
  n += has(foe, 'might');
  if (!def.blind) {
    if (isBright(f)) n += LIGHT_SHIFT + mod(f, 'foeBright');
    if (isDark(f)) n -= LIGHT_SHIFT;
  }
  n = Math.max(1, n);
  if (has(foe, 'weary')) n *= WEARY;
  if (has(f.me, 'crack')) n *= CRACK;
  return Math.floor(n);
}

export const alive = (f: Fight, key: number | null) => f.foes.find((e) => e.key === key);

function count(f: Fight, source: Source, target: Foe | undefined): number {
  switch (source) {
    case 'light':
      return f.light;
    case 'guard':
      return f.me.guard;
    case 'played':
      return f.played;
    case 'masonry':
      return has(f.me, 'masonry');
    case 'might':
      return has(f.me, 'might');
    case 'burn':
      return target ? has(target, 'burn') : 0;
    case 'gone':
      return f.gone.length;
  }
}

/** Number of an effect before light and statuses. */
export function baseOf(
  f: Fight,
  e: { n: Num; per?: { of: Source; n: Num } },
  up: boolean,
  target?: Foe,
): number {
  return at(e.n, up) + (e.per ? at(e.per.n, up) * count(f, e.per.of, target) : 0);
}

export function holds(f: Fight, cond: Cond, target?: Foe): boolean {
  if (typeof cond === 'object') return f.played - 1 >= cond.chain;
  switch (cond) {
    case 'bright':
      return isBright(f);
    case 'dark':
      return isDark(f);
    case 'cracked':
      return target !== undefined && has(target, 'crack') > 0;
    case 'burning':
      return target !== undefined && has(target, 'burn') > 0;
    case 'unhurt':
      return !f.hurt;
  }
}

function checkOver(f: Fight): void {
  if (f.over) return;
  if (f.me.hp <= 0) {
    const revive = mod(f, 'revive');
    if (revive && !f.revived) {
      f.revived = true;
      f.me.hp = Math.max(1, Math.floor((f.me.max * revive) / 100));
    } else {
      f.me.hp = 0;
      f.over = 'lost';
    }
  } else if (f.foes.every((e) => foeDef(e.id).kind === 'moth')) f.over = 'won';
}

function loseLife(f: Fight, n: number, struck = false): void {
  if (n <= 0 || f.over) return;
  f.me.hp -= n;
  f.hurt = true;
  checkOver(f);
  if (struck && !f.over) fire(f, 'hurt');
}

function foeLoses(f: Fight, foe: Foe, n: number): void {
  if (n <= 0 || foe.hp <= 0) return;
  foe.hp -= n;
  if (foe.hp > 0) return;
  foe.hp = 0;
  f.foes = f.foes.filter((e) => e !== foe);
  checkOver(f);
  if (!f.over) fire(f, 'kill');
}

function strike(f: Fight, foe: Foe, base: number): void {
  if (f.over || foe.hp <= 0) return;
  let n = myHit(f, base);
  if (has(foe, 'crack')) n = Math.floor(n * CRACK);
  if (has(foe, 'veil')) {
    n = Math.floor(n / 2);
    add(foe, 'veil', -1);
  }
  const blocked = Math.min(foe.guard, n);
  foe.guard -= blocked;
  if (n > blocked && has(foe, 'masonry')) add(foe, 'masonry', -1);
  foeLoses(f, foe, n - blocked);
  const thorns = has(foe, 'thorns');
  if (thorns) hurtMe(f, thorns);
}

/** Damage that guard can stop. */
function hurtMe(f: Fight, n: number): number {
  const blocked = Math.min(f.me.guard, n);
  f.me.guard -= blocked;
  loseLife(f, n - blocked, true);
  return n - blocked;
}

function foeStrikes(f: Fight, foe: Foe, base: number): void {
  if (f.over || foe.hp <= 0) return;
  let n = foeHit(f, foe, base);
  if (has(foe, 'dazzle')) {
    n = Math.floor(n / 2);
    add(foe, 'dazzle', -1);
  }
  if (has(f.me, 'veil')) {
    n = Math.floor(n / 2);
    add(f.me, 'veil', -1);
  }
  if (hurtMe(f, n) > 0 && has(f.me, 'masonry')) add(f.me, 'masonry', -1);
  const thorns = has(f.me, 'thorns');
  if (thorns && !f.over) {
    const blocked = Math.min(foe.guard, thorns);
    foe.guard -= blocked;
    foeLoses(f, foe, thorns - blocked);
  }
}

function changeLight(f: Fight, n: number): void {
  const before = f.light;
  f.light = Math.max(0, Math.min(MAX_LIGHT, f.light + n));
  if (f.light > before) fire(f, 'light');
}

export function drawCards(f: Fight, n: number): void {
  for (let i = 0; i < n && f.hand.length < MAX_HAND; i++) {
    if (f.draw.length === 0) {
      if (f.discard.length === 0) return;
      f.draw = shuffle(f, f.discard);
      f.discard = [];
    }
    f.hand.push(f.draw.pop()!);
  }
}

function addCards(f: Fight, c: string, n: number, to: 'draw' | 'discard' | 'hand'): void {
  for (let i = 0; i < n && f.cards.length < 400; i++) {
    const index = f.cards.push({ c, u: false }) - 1;
    if (to === 'draw') f.draw.splice(roll(f, f.draw.length + 1), 0, index);
    else if (to === 'hand' && f.hand.length < MAX_HAND) f.hand.push(index);
    else f.discard.push(index);
  }
}

function give(f: Fight, unit: Unit, s: Status, n: number): void {
  add(unit, s, s === 'burn' && unit !== f.me ? n + mod(f, 'burnPlus') : n);
}

function run(f: Fight, effects: readonly Effect[], up: boolean, target: Foe | undefined): void {
  for (const e of effects) {
    if (f.over) return;
    const one = () => (target && target.hp > 0 ? target : undefined);
    const some = () => (dry || f.foes.length === 0 ? undefined : f.foes[roll(f, f.foes.length)]);
    const whom = (to: 'all' | 'random' | undefined): Foe[] =>
      to === 'all'
        ? f.foes.slice()
        : [to === 'random' ? some() : one()].filter((x) => x !== undefined);
    switch (e.k) {
      case 'hit': {
        const times = e.timesPlayed ? f.played : at(e.times ?? 1, up);
        for (let i = 0; i < times && !f.over; i++) {
          for (const foe of whom(e.to)) strike(f, foe, baseOf(f, e, up, foe));
        }
        break;
      }
      case 'drain':
        for (const foe of whom(e.to)) foeLoses(f, foe, at(e.n, up));
        break;
      case 'guard':
        f.me.guard = Math.min(999, f.me.guard + myGuard(f, baseOf(f, e, up)));
        break;
      case 'give':
        if (at(e.n, up) <= 0) break;
        if (e.to === 'me') give(f, f.me, e.s, at(e.n, up));
        else for (const foe of whom(e.to)) give(f, foe, e.s, at(e.n, up));
        break;
      case 'light':
        changeLight(f, at(e.n, up));
        break;
      case 'lightTo':
        changeLight(f, at(e.n, up) - f.light);
        break;
      case 'draw':
        drawCards(f, at(e.n, up));
        break;
      case 'breath':
        f.breath = Math.min(99, f.breath + at(e.n, up));
        break;
      case 'lose':
        loseLife(f, at(e.n, up));
        break;
      case 'heal':
        f.me.hp = Math.min(f.me.max, f.me.hp + at(e.n, up));
        break;
      case 'gold':
        f.gold += at(e.n, up);
        break;
      case 'double':
        if (e.what === 'guard') f.me.guard = Math.min(999, f.me.guard * 2);
        else for (const foe of whom(undefined)) add(foe, 'burn', has(foe, 'burn'));
        break;
      case 'burst':
        for (const foe of f.foes.slice()) foeLoses(f, foe, has(foe, 'burn'));
        break;
      case 'calm':
        f.unrest = 0;
        break;
      case 'add':
        addCards(f, e.card, at(e.n, up), e.to);
        break;
      case 'when':
        if (holds(f, e.if, target)) run(f, e.do, up, target);
        break;
      case 'spend':
        if (f.light >= at(e.light, up)) {
          f.light -= at(e.light, up);
          run(f, e.do, up, target);
        }
        break;
    }
  }
}

function fire(f: Fight, on: Moment, target?: Foe): void {
  const pull = (trigger: Trigger, key: string, up: boolean) => {
    if (trigger.on !== on || f.over) return;
    if (trigger.turn !== undefined && trigger.turn !== f.turn) return;
    if (trigger.if && !holds(f, trigger.if, target)) return;
    if (trigger.once || trigger.every) {
      const name = trigger.eachTurn ? `${key}.` : key;
      const n = (f.counts[name] ?? 0) + 1;
      f.counts[name] = n;
      if (trigger.once && n > 1) return;
      if (trigger.every && n % trigger.every !== 0) return;
    }
    const victim = target && target.hp > 0 ? target : undefined;
    run(f, trigger.do, up, victim);
  };
  f.relics.forEach((id) => relicDef(id).on?.forEach((t, k) => pull(t, `r:${id}:${k}`, false)));
  f.powers.slice().forEach((index, i) => {
    const ref = f.cards[index]!;
    cardDef(ref.c).on?.forEach((t, k) => pull(t, `p:${i}:${k}`, ref.u));
  });
}

// Enemies

const FIRST_LOOK = 12;

export function chooseMove(f: Fight, foe: Foe): void {
  const def = foeDef(foe.id);
  if (def.half && !foe.half && foe.hp <= foe.max / 2) {
    foe.half = true;
    foe.step = 0;
  }
  const plan = foe.half && def.half ? def.half : def.plan;
  let move = foe.move;
  for (let i = 0; i < FIRST_LOOK; i++) {
    const first = plan.first ?? [];
    if (foe.step < first.length) move = first[foe.step]!;
    else if (plan.loop) move = plan.loop[(foe.step - first.length) % plan.loop.length]!;
    else {
      const mix = Object.entries(plan.mix!).filter(([id]) => foe.same < 2 || id !== foe.move);
      let n = roll(
        f,
        mix.reduce((sum, [, w]) => sum + w, 0),
      );
      move = mix.find(([, w]) => (n -= w) < 0)![0];
    }
    foe.step++;
    const calls = def.moves[move]!.some((e) => e.k === 'summon');
    if (!calls || f.foes.length < MAX_FOES) break;
  }
  foe.same = move === foe.move ? foe.same + 1 : 1;
  foe.move = move;
}

function newFoe(f: Fight, id: FoeId): Foe {
  const def: FoeDef = foeDef(id);
  const [low, high] = def.hp;
  let hp = low + roll(f, high - low + 1);
  if (f.depth === RELAXED) hp = Math.round(hp * RELAXED_HP);
  if (f.depth >= 1) hp = Math.round(hp * 1.08);
  if (def.kind === 'boss' && f.depth >= 7) hp = Math.round(hp * 1.12);
  const foe: Foe = {
    id,
    key: f.keys++,
    hp,
    max: hp,
    guard: 0,
    st: { ...def.start },
    move: '',
    same: 0,
    step: 0,
    half: false,
  };
  if (def.start?.masonry) foe.guard = def.start.masonry;
  if (def.kind === 'boss' && f.depth >= 7) add(foe, 'might', 2);
  // Two of the same kind should not do the same thing
  const plan = def.plan;
  if (plan.loop && !plan.first && def.kind === undefined) {
    foe.step = f.foes.filter((e) => e.id === id).length;
  }
  chooseMove(f, foe);
  return foe;
}
function summon(f: Fight, id: FoeId): boolean {
  if (f.foes.length >= MAX_FOES) return false;
  f.foes.push(newFoe(f, id));
  return true;
}

export const movesOf = (foe: Foe): readonly FoeEffect[] => foeDef(foe.id).moves[foe.move] ?? [];

function act(f: Fight, foe: Foe): void {
  for (const e of movesOf(foe)) {
    if (f.over || foe.hp <= 0) return;
    switch (e.k) {
      case 'hit':
        for (let i = 0; i < (e.times ?? 1); i++) foeStrikes(f, foe, e.n);
        break;
      case 'guard':
        for (const x of e.to === 'allies' ? f.foes : [foe]) x.guard += e.n;
        break;
      case 'give':
        for (const x of e.to === 'me' ? [f.me] : e.to === 'self' ? [foe] : f.foes) add(x, e.s, e.n);
        break;
      case 'light':
        changeLight(f, e.n);
        break;
      case 'devour': {
        const eaten = Math.min(f.light, e.n);
        f.light -= eaten;
        foe.guard += eaten * e.guard;
        break;
      }
      case 'add':
        addCards(f, e.card, e.n, e.to);
        break;
      case 'summon':
        for (let i = 0; i < e.n; i++) summon(f, e.id);
        break;
      case 'heal':
        foe.hp = Math.min(foe.max, foe.hp + e.n);
        break;
      case 'wait':
        break;
    }
  }
}

// Turns

function startTurn(f: Fight): void {
  f.turn++;
  if (f.turn > 1) {
    if (has(f.me, 'firm')) add(f.me, 'firm', -1);
    else if (!mod(f, 'keepGuard')) f.me.guard = 0;
    if (!mod(f, 'noDecay')) f.light = Math.max(0, f.light - 1);
  }
  f.breath = BREATH + mod(f, 'breath');
  f.played = 0;
  for (const key of Object.keys(f.counts)) if (key.endsWith('.')) delete f.counts[key];
  drawCards(f, DRAW + mod(f, 'draw'));
  if (f.turn === 1) fire(f, 'fightStart');
  fire(f, 'turnStart');
}

export interface FightSetup {
  kind: FightKind;
  foes: readonly FoeId[];
  deck: readonly CardRef[];
  relics: readonly RelicId[];
  hp: number;
  max: number;
  depth: number;
  seed: number;
  /** Numbers of the deck in the order in which they are drawn first, for the very first fight. */
  order?: readonly number[];
}

export function startFight(s: FightSetup): Fight {
  const f: Fight = {
    kind: s.kind,
    depth: s.depth,
    turn: 0,
    breath: 0,
    light: 0,
    unrest: 0,
    me: { hp: s.hp, max: s.max, guard: 0, st: {} },
    foes: [],
    cards: s.deck.map((ref) => ({ c: ref.c, u: ref.u })),
    draw: [],
    hand: [],
    discard: [],
    gone: [],
    powers: [],
    relics: s.relics.slice(),
    counts: {},
    played: 0,
    hurt: false,
    gold: 0,
    revived: false,
    keys: 1,
    rng: s.seed >>> 0,
    over: null,
  };
  f.light = Math.min(
    MAX_LIGHT,
    Math.max(0, START_LIGHT + mod(f, 'startLight') - (s.depth >= 8 ? 1 : 0)),
  );
  for (const id of s.foes) summon(f, id);
  const all = f.cards.map((_, i) => i);
  if (s.order) {
    const rest = all.filter((i) => !s.order!.includes(i));
    f.draw = [...shuffle(f, rest), ...s.order.slice().reverse()];
  } else f.draw = shuffle(f, all);
  startTurn(f);
  return f;
}

export const costOf = (ref: CardRef): number | null => {
  const { cost } = cardDef(ref.c);
  return cost === null ? null : at(cost, ref.u);
};
export const isGone = (ref: CardRef): boolean => {
  const { gone } = cardDef(ref.c);
  return typeof gone === 'object' ? gone[ref.u ? 1 : 0] : gone === true;
};
export const stays = (ref: CardRef): boolean => {
  const { keep } = cardDef(ref.c);
  return typeof keep === 'object' ? keep[ref.u ? 1 : 0] : keep === true;
};

const aims = (effects: readonly Effect[]): boolean =>
  effects.some((e) => {
    if (e.k === 'hit' || e.k === 'give') return e.to === undefined;
    if (e.k === 'double') return e.what === 'burn';
    return (e.k === 'when' || e.k === 'spend') && aims(e.do);
  });
export const needsTarget = (ref: CardRef): boolean => aims(cardDef(ref.c).do ?? []);

export function canPlay(f: Fight, index: number): boolean {
  const cost = costOf(f.cards[index]!);
  return !f.over && f.hand.includes(index) && cost !== null && cost <= f.breath;
}

/** Changes the fight in place. False when the rules do not allow it. */
export function playCard(f: Fight, index: number, key: number | null): boolean {
  if (!canPlay(f, index)) return false;
  const ref = f.cards[index]!;
  const def = cardDef(ref.c);
  const target = needsTarget(ref) ? alive(f, key) : undefined;
  if (needsTarget(ref) && !target) return false;
  f.breath -= costOf(ref)!;
  f.hand = f.hand.filter((i) => i !== index);
  f.played++;
  let times = 1;
  if (has(f.me, 'echo')) {
    add(f.me, 'echo', -1);
    times = 2;
  }
  for (let i = 0; i < times && !f.over; i++) {
    run(f, def.do ?? [], ref.u, target);
    if (def.type === 'power') f.powers.push(index);
  }
  if (def.type !== 'power') (isGone(ref) ? f.gone : f.discard).push(index);
  if (f.over) return true;
  if (def.type === 'attack') fire(f, 'attack', target);
  if (def.type === 'power') fire(f, 'power');
  fire(f, 'card', target);
  return true;
}

function foesTurn(f: Fight, onFrame?: OnFrame): void {
  for (const foe of f.foes) foe.guard = 0;
  for (const foe of f.foes.slice()) {
    if (f.over) return;
    if (foe.hp <= 0) continue;
    const burn = has(foe, 'burn');
    if (burn) {
      add(foe, 'burn', -1);
      foeLoses(f, foe, burn);
      onFrame?.(f, null);
      if (foe.hp <= 0) continue;
    }
    if (has(foe, 'mend')) foe.hp = Math.min(foe.max, foe.hp + has(foe, 'mend'));
    const rage = has(foe, 'rage');
    act(f, foe);
    if (foe.hp > 0) {
      if (rage) add(foe, 'might', rage);
      foe.guard += has(foe, 'masonry');
      for (const s of ['crack', 'weary', 'brittle'] as const) add(foe, s, -1);
    }
    onFrame?.(f, foe.key);
  }
}

/** Your turn ends, the enemies act, the next turn begins. */
export function endTurn(f: Fight, onFrame?: OnFrame, stopBefore = false): void {
  if (f.over) return;
  fire(f, 'turnEnd');
  f.hurt = false;
  f.me.guard += has(f.me, 'masonry');
  // Before the burdens act, what they give has to last for the next turn
  add(f.me, 'weary', -1);
  add(f.me, 'brittle', -1);
  for (const i of f.hand.slice()) {
    const ref = f.cards[i]!;
    run(f, cardDef(ref.c).held ?? [], ref.u, undefined);
  }
  const kept = f.hand.filter((i) => stays(f.cards[i]!));
  f.discard.push(...f.hand.filter((i) => !kept.includes(i)));
  f.hand = kept;
  const burn = has(f.me, 'burn');
  if (burn) {
    add(f.me, 'burn', -1);
    loseLife(f, burn);
  }
  onFrame?.(f, null);
  if (f.over) return;
  const cracked = has(f.me, 'crack') > 0;
  const lure = isBright(f);
  foesTurn(f, onFrame);
  if (f.over || stopBefore) return;
  if (cracked) add(f.me, 'crack', -1);
  if (f.turn >= LATE) for (const foe of f.foes) add(foe, 'might', 1);
  for (const foe of f.foes) chooseMove(f, foe);
  if (lure && ++f.unrest >= unrestLimit(f)) {
    f.unrest = 0;
    if (!summon(f, 'moth')) for (const foe of f.foes) add(foe, 'might', 1);
  }
  startTurn(f);
}

function dryRun<T>(work: () => T): T {
  dry = true;
  try {
    return work();
  } finally {
    dry = false;
  }
}

export interface Preview {
  /** By key of the enemy: life lost, guard lost, dead. */
  foes: Record<number, { life: number; guard: number; dead: boolean }>;
  /** Life and guard of yours, before minus after. */
  life: number;
  guard: number;
  light: number;
}

/** What a card would do, without the parts that depend on chance. */
export function preview(f: Fight, index: number, key: number | null): Preview | null {
  const next = copyFight(f);
  if (!dryRun(() => playCard(next, index, key))) return null;
  const foes: Preview['foes'] = {};
  for (const foe of f.foes) {
    const after = alive(next, foe.key);
    foes[foe.key] = {
      life: foe.hp - (after?.hp ?? 0),
      guard: Math.max(0, foe.guard - (after?.guard ?? 0)),
      dead: !after,
    };
  }
  return {
    foes,
    life: f.me.hp - next.me.hp,
    guard: next.me.guard - f.me.guard,
    light: next.light - f.light,
  };
}

/** Life you would lose if you ended your turn now, and whether a keepsake has to save you. */
export function forecast(f: Fight): { life: number; saved: boolean } {
  const next = copyFight(f);
  dryRun(() => endTurn(next, undefined, true));
  const saved = next.revived && !f.revived && next.over !== 'lost';
  const left = saved || next.over === 'lost' ? 0 : next.me.hp;
  return { life: Math.max(0, f.me.hp - left), saved };
}
