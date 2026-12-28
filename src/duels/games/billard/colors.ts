import type { RampName } from '@/components/pixel/art/palette';

export const COLORS = {
  night: '#221a2c',
  cloth: '#33703f',
  cushion: '#1f4d43',
  wood: '#78493b',
  woodLight: '#c69560',
  brass: '#d79f41',
  hole: '#1b1928',
  cream: '#fffdf2',
  bad: '#ec8172',
} as const;

/** Colour of the balls 1 to 7. The stripes 9 to 15 repeat them on white. */
export const BALL_HEX = [
  '#f8d26c',
  '#4672a8',
  '#cf5058',
  '#8f6d8d',
  '#dd8639',
  '#6ca449',
  '#7b322f',
] as const;
export const BALL_RAMP: readonly (readonly [RampName, number])[] = [
  ['honey', 4],
  ['sky', 2],
  ['berry', 3],
  ['plum', 2.4],
  ['rust', 3],
  ['grass', 3],
  ['rust', 1],
];
