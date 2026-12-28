import type { Sign } from './signs';

export const INK = '#221a2c';

/** Light, middle and dark tone of every sign, and the ground it stands on. Text on it is white. */
export const SIGN_COLORS: Record<Sign, { tones: [string, string, string]; ground: string }> = {
  star: { tones: ['#fff0b0', '#f2c14e', '#bf812f'], ground: '#6b4214' },
  heart: { tones: ['#fbb99d', '#e0606a', '#a63148'], ground: '#74203c' },
  moon: { tones: ['#fffdf2', '#e4d8c4', '#a99bb0'], ground: '#4b3f63' },
  leaf: { tones: ['#d8ee94', '#86b84d', '#4b8543'], ground: '#24513a' },
  drop: { tones: ['#d2f1f4', '#6bb6dc', '#3a74ad'], ground: '#1f3f72' },
  flame: { tones: ['#fde392', '#ee8a3a', '#b3472e'], ground: '#7b2f22' },
};

export const PANEL = {
  ready: '#4e342b',
  readyLine: '#80573f',
  wait: '#2b2138',
} as const;
