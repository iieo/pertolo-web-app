/** Face, light edge and shaded edge of every gem, by index. */
export const GEM_COLORS: readonly (readonly [string, string, string])[] = [
  ['#cf4a44', '#f28f78', '#842c40'],
  ['#4a86c5', '#8ec8ea', '#2c4c86'],
  ['#5c9a4e', '#a3cf78', '#33604a'],
  ['#eab54a', '#ffe59a', '#a86c30'],
  ['#a463b8', '#d9a0dc', '#63397f'],
  ['#e9824a', '#ffbd86', '#99482f'],
  ['#efe4d0', '#ffffff', '#a99aa6'],
  ['#4fb3a5', '#a0e3cd', '#2b6a72'],
];

export const BOARD = {
  outline: '#221a2c',
  wood: '#7a4a35',
  woodLight: '#a26a45',
  woodDark: '#523030',
  row: '#5f3a30',
  rowNow: '#96603f',
  hole: '#33222f',
  holeEdge: '#8d5a41',
  text: '#fff0cd',
  exact: '#ffd873',
  exactDark: '#a86c30',
  partial: '#fff3d6',
} as const;
