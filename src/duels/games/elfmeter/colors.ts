import type { RampName } from '@/components/pixel/art/palette';

import type { Seat } from '../../types';

/** The players wear the colour of their seat. */
export const SHIRT: Record<Seat, RampName> = { 0: 'honey', 1: 'sky' };

export const C = {
  ink: '#221a2c',
  sky: '#8db7c4',
  trees: '#2f5b4b',
  treesDark: '#24463f',
  grass: '#6ca449',
  grassDark: '#5d9442',
  chalk: '#f3ebdb',
  net: '#d6e2dd',
  skin: '#efb893',
  hair: '#573536',
  trousers: '#3b354c',
  glove: '#fffdf2',
  good: '#a8d45a',
  bad: '#ec8172',
} as const;
