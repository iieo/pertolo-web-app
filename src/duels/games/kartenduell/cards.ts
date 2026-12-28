/** All numbers of the cards. The texts are in i18n.ts, the pictures in sprites.ts. */

export interface Traits {
  /** Attacks in the turn it arrives. */
  quick?: true;
  /** Always hits the reef, never an animal. */
  leap?: true;
  /** Every hit on it does this much less. */
  shield?: number;
  /** Defeats every animal it hurts. */
  poison?: true;
  /** Damage an animal did not need goes on to the reef. */
  spill?: true;
  /** Also hits the lanes next to it. */
  sweep?: true;
  /** Heals completely when your turn begins. */
  regrow?: true;
  /** Heals your reef when your turn begins. */
  tend?: number;
  /** Plus this much attack and health for every animal it defeats. */
  grow?: number;
  arrive?: { draw?: number; heal?: number; hit?: number; stun?: true };
  /** Damage to the animal opposite when it is defeated. */
  lastHit?: number;
}

export type AnimalDef = {
  kind: 'animal';
  cost: number;
  attack: number;
  health: number;
} & Traits;

export type TrickDef = { kind: 'trick'; cost: number } & (
  | { target: 'none'; draw?: number; hitAll?: number }
  | { target: 'enemy'; hit?: number; back?: true }
  | { target: 'own'; attack: number; health: number }
);

export type CardDef = AnimalDef | TrickDef;

export const CARDS = {
  shrimp: { kind: 'animal', cost: 1, attack: 1, health: 1, arrive: { draw: 1 } },
  hermit: { kind: 'animal', cost: 1, attack: 1, health: 4 },
  seahorse: { kind: 'animal', cost: 1, attack: 2, health: 1, quick: true },
  puffer: { kind: 'animal', cost: 2, attack: 2, health: 3, lastHit: 3 },
  jelly: { kind: 'animal', cost: 2, attack: 1, health: 3, poison: true },
  starfish: { kind: 'animal', cost: 2, attack: 1, health: 5, regrow: true },
  clam: { kind: 'animal', cost: 2, attack: 0, health: 7, tend: 2 },
  bottle: { kind: 'trick', cost: 2, target: 'none', draw: 2 },
  wave: { kind: 'trick', cost: 3, target: 'enemy', back: true },
  coral: { kind: 'trick', cost: 2, target: 'own', attack: 1, health: 2 },

  flyer: { kind: 'animal', cost: 3, attack: 3, health: 4, leap: true },
  ray: { kind: 'animal', cost: 3, attack: 2, health: 5, arrive: { stun: true } },
  dolphin: { kind: 'animal', cost: 3, attack: 2, health: 5, arrive: { heal: 3 } },
  lobster: { kind: 'animal', cost: 3, attack: 3, health: 4, shield: 1 },
  swordfish: { kind: 'animal', cost: 3, attack: 4, health: 4, spill: true },
  otter: { kind: 'animal', cost: 3, attack: 3, health: 2, quick: true },
  whirl: { kind: 'trick', cost: 3, target: 'enemy', hit: 4 },

  turtle: { kind: 'animal', cost: 4, attack: 3, health: 6, shield: 1 },
  moray: { kind: 'animal', cost: 4, attack: 3, health: 4, arrive: { hit: 3 } },
  angler: { kind: 'animal', cost: 4, attack: 3, health: 6, grow: 1 },
  octopus: { kind: 'animal', cost: 5, attack: 2, health: 7, sweep: true },
  shark: { kind: 'animal', cost: 5, attack: 4, health: 3, quick: true },
  flood: { kind: 'trick', cost: 5, target: 'none', hitAll: 2 },
  whale: { kind: 'animal', cost: 6, attack: 5, health: 8 },
} as const satisfies Record<string, CardDef>;

export type CardId = keyof typeof CARDS;

export const CARD_IDS = Object.keys(CARDS) as CardId[];

export const cardDef = (id: CardId): CardDef => CARDS[id];

/** Every offer has one card from each group, so nobody ends up with only expensive cards. */
export const OFFER_GROUPS: readonly (readonly CardId[])[] = [
  CARD_IDS.filter((id) => CARDS[id].cost <= 2),
  CARD_IDS.filter((id) => CARDS[id].cost === 3),
  CARD_IDS.filter((id) => CARDS[id].cost >= 4),
];
