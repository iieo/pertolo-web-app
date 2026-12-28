import type { RampName } from '@/components/pixel/art/palette';

import type { Seat } from '../../types';

/** Every block has the colour of the person who dropped it. */
export const BLOCK_RAMP: Record<Seat, RampName> = { 0: 'honey', 1: 'tileBlue' };

export const C = {
  ink: '#221a2c',
  sky: ['#4e6f93', '#7fa3b4', '#b9c9b4', '#ecd6a4'],
  hill: '#3f6b56',
  hillDark: '#2b4b48',
  grass: '#6ca449',
  grassDark: '#4b8543',
  stone: '#8892a0',
  stoneDark: '#626c80',
  wood: '#a06c48',
  woodDark: '#78493b',
  rope: '#e3bc86',
  steel: '#bab8bc',
  block: { 0: ['#f8d26c', '#e5ad42', '#8c552c'], 1: ['#84abb3', '#40647f', '#1d2846'] },
  mass: '#fff0ad',
  good: '#a8d45a',
  bad: '#ec5f58',
} as const;
