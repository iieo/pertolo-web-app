import type { DiscColors } from '../../kit/pixels';

export const OUTLINE = '#221a2c';

export const FELT = {
  cloth: '#3d7558',
  dark: '#376a51',
  light: '#478262',
  line: '#264a41',
  brass: '#d9a441',
} as const;

export const FRAME = {
  wood: ['#7a4a35', '#6b3f30', '#8a573c'],
  light: '#a86f47',
  dark: '#3e2529',
  text: '#f3dfb3',
} as const;

export const DISC: readonly [DiscColors, DiscColors] = [
  { main: '#f0a92b', light: '#ffdb7d', dark: '#a35c12', deep: '#7a430f', outline: OUTLINE },
  { main: '#4db6da', light: '#b4ecf8', dark: '#1b6488', deep: '#154a6a', outline: OUTLINE },
];

export const MARK = '#fff4d2';
