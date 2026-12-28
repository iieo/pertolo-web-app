export const COLORS = {
  outline: '#221A2C',
  wood: '#9A6238',
  woodLight: '#C48A4E',
  woodGrain: '#875230',
  woodDark: '#633B26',
  hollow: '#4A2B24',
  hollowDark: '#38201F',
  paper: '#F1E0B6',
  light: '#FFF4D6',
  lantern: '#FFCB61',
} as const;

/** Glass beads: colour and shadow. */
export const STONES: readonly (readonly [string, string])[] = [
  ['#E07A4F', '#9C4334'],
  ['#8FC48A', '#4C7D5B'],
  ['#D9CBE8', '#8C78A8'],
  ['#F0D27A', '#AE8138'],
  ['#7FB7C9', '#456F8C'],
];
