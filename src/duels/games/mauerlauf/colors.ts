export const OUTLINE = '#221a2c';

export const FLOOR = {
  stone: '#cbb48d',
  light: '#dccaa3',
  dark: '#b39a76',
  joint: '#6d5648',
  jointDark: '#5c473f',
} as const;

/** Goal squares, in the colour of the person who wants to get there. */
export const GOAL = [
  { stone: '#eebb5e', light: '#f8d58a', dark: '#c98c2f', mark: '#a35c12' },
  { stone: '#86c5dc', light: '#b4e2ef', dark: '#5a9cb7', mark: '#1b6488' },
] as const;

export const PAWN = [
  { '#': OUTLINE, o: '#f0a92b', '+': '#ffdb7d', '-': '#a35c12' },
  { '#': OUTLINE, o: '#4db6da', '+': '#b4ecf8', '-': '#1b6488' },
] as const;

export const WALL = {
  built: { edge: OUTLINE, brick: '#a8483a', light: '#c96a50', mortar: '#5e2730' },
  last: { edge: '#ffe08a', brick: '#a8483a', light: '#c96a50', mortar: '#5e2730' },
  good: { edge: OUTLINE, brick: '#4fae5a', light: '#a5e89a', mortar: '#2c7040' },
  bad: { edge: OUTLINE, brick: '#ff6b57', light: '#ff6b57', mortar: '#fff4d2' },
} as const;

export const MARK = '#fff4d2';
