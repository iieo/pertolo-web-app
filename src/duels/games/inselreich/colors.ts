/** Islands in the evening sea. The land takes the colour of whoever holds it. */
export const COLORS = {
  outline: '#221a2c',
  sea: '#27466a',
  seaLight: '#33587f',
  foam: '#5f8fb0',
  cliff: '#8a5f43',
  plank: '#d9b06c',
  brass: '#efb850',
  attack: '#ff9a78',
  selected: '#fffbef',
  parchment: '#f3e3bd',
  ink: '#241a30',
} as const;

/** Ground and light top edge for seat 0, seat 1 and nobody. */
export const LAND = {
  0: { base: '#d6993a', light: '#ecb85a' },
  1: { base: '#4a8dbb', light: '#6cadd6' },
  none: { base: '#74905c', light: '#93ad73' },
} as const;

/** Colours of the small things on the islands. */
export const PROPS: Record<string, string> = {
  o: '#221a2c',
  g: '#4a7a4c',
  l: '#6f9f58',
  t: '#5a3a33',
  y: '#f0d487',
  s: '#d9b06c',
  k: '#6b6a80',
  w: '#cfd0dc',
  p: '#b684c0',
  r: '#d8637a',
};
