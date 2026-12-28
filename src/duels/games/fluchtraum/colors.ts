import type { Color } from './exhibits';
import type { RoomId } from './rooms';

export const INK = '#221a2c';
export const PAPER = '#f3ebdb';
export const PAPER_DARK = '#d9cdb6';
export const TEXT = '#2c2040';
export const BRASS = '#d9a441';
export const STEEL = '#3b3f52';
export const STEEL_DARK = '#292c3c';
export const DARK = '#4a3140';
export const LIGHT = '#ffdf7a';
export const LCD = '#1b2a22';
export const LCD_TEXT = '#a8f0a0';
export const SOLVED = '#2f7a45';

/** Fill and the text colour that is readable on it. */
export const PAINT: Record<Color, { fill: string; text: string }> = {
  red: { fill: '#b8323c', text: '#ffffff' },
  blue: { fill: '#2a62a8', text: '#ffffff' },
  yellow: { fill: '#f0c040', text: INK },
  green: { fill: '#2f7a45', text: '#ffffff' },
  white: { fill: '#fffcf2', text: INK },
  violet: { fill: '#7a4a9c', text: '#ffffff' },
};

/** Wall, joints and shelf of each room. Dark enough for white labels. */
export const WALLS: Record<RoomId, { wall: string; joint: string; shelf: string }> = {
  lighthouse: { wall: '#2c3a54', joint: '#22304a', shelf: '#78493b' },
  workshop: { wall: '#4a2f34', joint: '#3b2529', shelf: '#a06c48' },
  train: { wall: '#2c4444', joint: '#223738', shelf: '#8a6432' },
};
