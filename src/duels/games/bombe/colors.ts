import type { Color } from './modules';

export const INK = '#221a2c';
export const STEEL = '#3b3f52';
export const STEEL_DARK = '#292c3c';
export const STEEL_LIGHT = '#6d738c';
export const BRASS = '#d9a441';
export const PARCHMENT = '#f3ebdb';
export const PARCHMENT_DARK = '#d9cdb6';
export const TEXT_ON_PARCHMENT = '#2c2040';
export const LAMP_OFF = '#4a3140';
export const DANGER = '#d8484f';
export const SOLVED = '#6fbf73';
export const LCD = '#1b2a22';
export const LCD_TEXT = '#a8f0a0';

/** Fill and the text colour that is readable on it. */
export const PAINT: Record<Color, { fill: string; text: string }> = {
  red: { fill: '#b8323c', text: '#ffffff' },
  blue: { fill: '#2a62a8', text: '#ffffff' },
  yellow: { fill: '#f0c040', text: INK },
  green: { fill: '#2f7a45', text: '#ffffff' },
  white: { fill: '#f3ebdb', text: INK },
};
