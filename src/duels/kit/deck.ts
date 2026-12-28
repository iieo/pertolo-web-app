/** Playing cards as plain data, safe to use in engines. The drawing is in kit/cards.tsx. */

export const SUITS = ['clubs', 'spades', 'hearts', 'diamonds'] as const;
export type Suit = (typeof SUITS)[number];

export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;
export type Rank = (typeof RANKS)[number];

/** For example `hearts-A`. A string keeps the state small and easy to compare. */
export type Card = `${Suit}-${Rank}`;

export function cardOf(suit: Suit, rank: Rank): Card {
  return `${suit}-${rank}`;
}

export function suitOf(card: Card): Suit {
  return card.slice(0, card.indexOf('-')) as Suit;
}

export function rankOf(card: Card): Rank {
  return card.slice(card.indexOf('-') + 1) as Rank;
}

/** 32 cards from 7 to ace, or 52 cards. Unshuffled: use `shuffled(ctx.random, …)`. */
export function createDeck(size: 32 | 52): Card[] {
  const ranks = size === 32 ? RANKS.slice(5) : RANKS;
  return SUITS.flatMap((suit) => ranks.map((rank) => cardOf(suit, rank)));
}

export function isCard(value: unknown): value is Card {
  if (typeof value !== 'string') return false;
  const [suit, rank, rest] = value.split('-');
  return (
    rest === undefined &&
    (SUITS as readonly string[]).includes(suit ?? '') &&
    (RANKS as readonly string[]).includes(rank ?? '')
  );
}
