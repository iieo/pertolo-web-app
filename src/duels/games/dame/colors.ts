import type { DiscColors } from '../../kit/pixels';

export const OUTLINE = '#221a2c';

export const BOARD_COLORS = {
  light: ['#e2c594', '#d8b985', '#ebd2a6'],
  dark: ['#7d4d39', '#734534', '#885641'],
  frame: ['#5a3630', '#50302c', '#663f36'],
  frameLight: '#8a573c',
  frameDark: '#38222a',
  text: '#f3dfb3',
} as const;

export const PIECE: readonly [DiscColors, DiscColors] = [
  { main: '#f0a92b', light: '#ffdb7d', dark: '#a35c12', deep: '#7a430f', outline: OUTLINE },
  { main: '#4db6da', light: '#b4ecf8', dark: '#1b6488', deep: '#154a6a', outline: OUTLINE },
];

export const CROWN = '#fff4d2';

export const MARK = {
  last: '#f3dfb3',
  target: '#fff4d2',
  select: '#fff4d2',
  capture: '#ff6b57',
} as const;
