export * from '../../kit/paper/colors';

/** Colour of the sheet, also what the eraser paints. */
export const SHEET_COLOR = '#f8edcf';

/** Inks in the order of `Stroke.c`. The last one is the eraser. */
export const INKS = [
  '#2a1d33',
  '#c03a3a',
  '#eba52c',
  '#4c8a3f',
  '#3277b8',
  '#85512f',
  SHEET_COLOR,
] as const;
