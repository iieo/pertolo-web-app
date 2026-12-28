import type { HairColor, Sweater } from './people';

export const FACES = {
  outline: '#221a2c',
  wall: '#a4bcc4',
  wallDark: '#87a2ae',
  white: '#fffaf0',
  mouth: '#6d2430',
  lens: '#dff0f2',
  gold: '#ffcf4a',
  scarf: '#fff3d6',
  scarfDark: '#7a4a86',
  parchment: '#f1dfb8',
  parchmentDark: '#c9a673',
  ink: '#2a1d2e',
  back: '#4a3a66',
  backLight: '#67548a',
  backDark: '#33284a',
} as const;

/** Base and shade. */
export const SKIN: readonly (readonly [string, string])[] = [
  ['#f7d3b5', '#d99a7c'],
  ['#efbf94', '#c98a62'],
  ['#d99f6c', '#ab6f45'],
  ['#b97a4b', '#86512f'],
  ['#8f5937', '#623821'],
  ['#6d4129', '#472717'],
];

export const HAIR: Record<HairColor, readonly [string, string]> = {
  black: ['#2b2433', '#4a3f58'],
  brown: ['#7a4524', '#9c6236'],
  blond: ['#efc04a', '#ffe08a'],
  red: ['#c9481f', '#ea7440'],
  grey: ['#c3c4cc', '#ecedf0'],
};

export const SWEATER: Record<Sweater, readonly [string, string]> = {
  red: ['#c23a3a', '#8f2630'],
  blue: ['#3566c2', '#24458c'],
  green: ['#3c8a4a', '#276136'],
  yellow: ['#f0c02e', '#bd8a1c'],
};

/** None of them looks like a sweater colour, so nobody mixes them up. */
export const CLOTH: readonly (readonly [string, string])[] = [
  ['#8f6bb0', '#69488a'],
  ['#6e4a3a', '#4c3029'],
  ['#e8e0d4', '#b8aa9c'],
];
