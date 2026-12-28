import { cn } from '@/lib/utils';

import { duelInfo, type DuelGroup, type DuelSlug } from '../catalog';
import css from './look.module.css';

/**
 * The look of all duels in one place: surfaces, panels, buttons and fields. Games and kit components
 * take their chrome from here (or from the components built on it) and never style it themselves, so
 * the whole look can be swapped in look.module.css and in seats.tsx. The colours are the ones of
 * `@/components/pixel` and only exist below the layout of the duels.
 */

/** Night colours, one mood per group. All of them carry white and parchment coloured text. */
const SURFACES: Record<DuelGroup, string> = {
  tactics: '#1e1830',
  chance: '#2b1823',
  words: '#1a1d38',
  skill: '#14272a',
  adventure: '#122638',
};

/** Colour behind the board. Dark enough for white text. */
export function surfaceOf(slug: DuelSlug): string {
  return SURFACES[duelInfo(slug).group];
}

/** Colour behind every page that is not a game screen. */
export const NIGHT = '#151222';

/** Fonts and focus colour for everything inside. Set once by the layout. */
export const rootClass = css.root;

/** Lantern light over a surface. Goes on an element that fills the screen. */
export const lanternClass = css.lantern;

/** Pixel font for titles and big numbers. `titleOnNightClass` adds the dark outline. */
export const titleClass = css.title;
export const titleOnNightClass = cn(css.title, css.night);

/** Wooden box with light text, on top of the surface. */
export const panelClass = css.panel;

/** Parchment with dark text, for everything people should read. */
export const sheetClass = css.sheet;

/** Name plate in the turn bar. `data-active` and `--face` give the active one the seat colour. */
export const nameFieldClass = cn(
  css.plate,
  'flex min-h-11 min-w-0 items-center gap-2 px-3 text-base font-bold',
);

/** `primary` is the main action, `plain` the others. Also for links that look like buttons. */
export const buttonClass = { primary: css.primary, plain: css.plain } as const;
/** Added to a button that starts something. */
export const bigButtonClass = css.big;

/** One value of a setting (radio button). */
export const choiceClass = css.choice;

export const textButtonClass = cn(css.text, 'min-h-12');

export const textFieldClass = css.field;
