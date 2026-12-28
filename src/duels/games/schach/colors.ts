export const OUTLINE = '#221a2c';

export const BOARD_COLORS = {
  light: ['#ead4a6', '#e2c996', '#f2dfb6'],
  dark: ['#a4714f', '#99684a', '#ae7b57'],
  onLight: '#7a4a35',
  onDark: '#fff4d2',
  frame: '#5a3630',
} as const;

/** By letter in the drawings: outline, main colour, light, shade. */
export const PIECES = {
  w: { '#': OUTLINE, o: '#f8ebc9', '+': '#ffffff', '-': '#cfae7c' },
  b: { '#': '#17101f', o: '#51446c', '+': '#9a88bd', '-': '#382d4e' },
} as const;

export const MARK = {
  last: '#ffd166',
  target: '#fff4d2',
  select: '#fff4d2',
  capture: '#ff6b57',
  check: '#e5484d',
} as const;
