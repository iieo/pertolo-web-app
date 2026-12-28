import type { Locale } from '../../../types';

export type Text = Record<Locale, string>;
/** A number, or the number of the normal and of the improved card. */
export type Num = number | readonly [number, number];
export const at = (n: Num, up: boolean): number => (typeof n === 'number' ? n : n[up ? 1 : 0]);

export const STATUSES = [
  'might',
  'footing',
  'masonry',
  'thorns',
  'veil',
  'firm',
  'echo',
  'mend',
  'rage',
  'burn',
  'crack',
  'weary',
  'brittle',
  'dazzle',
] as const;
export type Status = (typeof STATUSES)[number];

/** Something a card may count. */
export type Source = 'light' | 'guard' | 'played' | 'masonry' | 'might' | 'burn' | 'gone';
export type Cond = 'bright' | 'dark' | 'cracked' | 'burning' | 'unhurt' | { chain: number };

export type Effect =
  | {
      k: 'hit';
      n: Num;
      times?: Num;
      /** Once for every card played before in this turn, and once for the card itself. */
      timesPlayed?: true;
      to?: 'all' | 'random';
      per?: { of: Source; n: Num };
    }
  | { k: 'drain'; n: Num; to: 'all' | 'random' }
  | { k: 'guard'; n: Num; per?: { of: Source; n: Num } }
  | { k: 'give'; s: Status; n: Num; to?: 'me' | 'all' | 'random' }
  | { k: 'light'; n: Num }
  | { k: 'lightTo'; n: Num }
  | { k: 'draw'; n: Num }
  | { k: 'breath'; n: Num }
  | { k: 'lose'; n: Num }
  | { k: 'heal'; n: Num }
  | { k: 'gold'; n: Num }
  | { k: 'double'; what: 'burn' | 'guard' }
  | { k: 'burst' }
  | { k: 'calm' }
  | { k: 'add'; card: CardId; n: Num; to: 'discard' | 'draw' | 'hand' }
  | { k: 'when'; if: Cond; do: readonly Effect[] }
  | { k: 'spend'; light: Num; do: readonly Effect[] };

export type Moment =
  | 'fightStart'
  | 'turnStart'
  | 'turnEnd'
  | 'attack'
  | 'card'
  | 'power'
  | 'kill'
  | 'hurt'
  | 'light';

export interface Trigger {
  on: Moment;
  /** Only every nth time, counted over the whole fight. */
  every?: number;
  /** Counts anew in every turn. */
  eachTurn?: true;
  once?: true;
  turn?: number;
  if?: Cond;
  do: readonly Effect[];
}

/** Permanent changes of the rules, from relics and powers. */
export interface Mods {
  breath?: Num;
  draw?: Num;
  /** Extra damage of your hits in bright light and in the dark. */
  brightHit?: Num;
  darkHit?: Num;
  /** Your hits are not weaker in the dark. */
  darkFree?: Num;
  /** Hits of the enemies are stronger in bright light by this much more. */
  foeBright?: Num;
  keepGuard?: Num;
  noDecay?: Num;
  startLight?: Num;
  unrest?: Num;
  burnPlus?: Num;
  heal?: Num;
  gold?: Num;
  noGold?: Num;
  choices?: Num;
  noRest?: Num;
  rest?: Num;
  cheap?: Num;
  maxHp?: Num;
  revive?: Num;
  eliteRelic?: Num;
}
export type Mod = keyof Mods;

export type HeroId = 'runa' | 'odo' | 'nela';
export type CardOwner = HeroId | 'any' | 'burden';
export type CardType = 'attack' | 'skill' | 'power' | 'burden';
export type Rarity = 'basic' | 'common' | 'uncommon' | 'rare';

export interface CardDef {
  name: Text;
  owner: CardOwner;
  type: CardType;
  rarity: Rarity;
  /** Breath, null for cards that cannot be played. */
  cost: Num | null;
  do?: readonly Effect[];
  /** Powers stay for the whole fight. */
  on?: readonly Trigger[];
  mods?: Mods;
  /** Leaves the deck until the fight is over. */
  gone?: boolean | readonly [boolean, boolean];
  /** Stays in the hand at the end of the turn. */
  keep?: boolean | readonly [boolean, boolean];
  /** Happens at the end of the turn while the card is in the hand. */
  held?: readonly Effect[];
  /** Wave in which the card joins the pool, 0 from the start. */
  wave?: number;
}
export type CardId = string;

export interface CardRef {
  c: CardId;
  u: boolean;
}
