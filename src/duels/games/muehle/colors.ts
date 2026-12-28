import type { DiscColors } from '../../kit/pixels';

export const OUTLINE = '#221a2c';

export const WOOD = {
  plank: ['#c68d55', '#b87f4a', '#d39c63'],
  rim: '#6f4531',
  rimLight: '#9a6440',
  rimDark: '#4a2c2a',
  groove: '#5a3630',
  grooveLight: '#e3b27a',
  text: '#4a2c2a',
} as const;

/** Lacquered wood for the circle, glazed stone for the diamond. */
export const STONE: readonly [DiscColors, DiscColors] = [
  { main: '#f0a92b', light: '#ffdb7d', dark: '#a35c12', deep: '#7a430f', outline: OUTLINE },
  { main: '#4db6da', light: '#b4ecf8', dark: '#1b6488', deep: '#154a6a', outline: OUTLINE },
];

export const MARK = {
  /** Where a stone may go. */
  target: '#fff4d2',
  select: '#fff4d2',
  /** Stones that can be taken. */
  take: '#ff6b57',
  mill: '#fff4d2',
} as const;
