import type { BeastType } from './beasts';

/** Dark enough for white text on top. */
export const TYPE_COLORS: Record<BeastType, string> = {
  jaw: '#8f2d40',
  shell: '#4f5b6e',
  spark: '#85580a',
  wave: '#1c6288',
  venom: '#6c3c94',
};

export const INK = '#221a2c';
export const WOOD = '#4a3140';
export const WOOD_LIGHT = '#8c6044';
export const PARCHMENT = '#f3ebdb';
export const PARCHMENT_DARK = '#ddd5c6';
export const TEXT_ON_PARCHMENT = '#2c2040';
export const LANTERN = '#f0ca66';
export const LIFE = { good: '#6fa96c', middle: '#e5ad42', low: '#cf5058' } as const;
export const SEA_DEEP = '#12304f';
export const SEA_LIGHT = '#2b7390';
