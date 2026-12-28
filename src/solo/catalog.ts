import { PALETTE, type GameColor } from '@/components/game/palette';

import type { Locale } from './types';

/** Every game for one person. Client safe: no rules and no scenes in here. */
export interface SoloInfo {
  slug: string;
  title: Record<Locale, string>;
  description: Record<Locale, string>;
  /** Tile on the overview. */
  color: GameColor;
  /** Night colour behind the game. Dark enough for light text. */
  surface: string;
  /** Rough length of one sitting. */
  minutes: number;
  /** Unfinished games have no tile. */
  ready: boolean;
}

const ENTRIES = [
  {
    slug: 'leuchtturm',
    title: { de: 'Leuchtturm', en: 'Lighthouse' },
    description: {
      de: 'Dreh die Spiegel, bis jedes Schiff Licht hat.',
      en: 'Turn the mirrors until every ship has light.',
    },
    color: PALETTE[8]!,
    surface: '#101a38',
    minutes: 5,
    ready: true,
  },
  {
    slug: 'nachtwache',
    title: { de: 'Nachtwache', en: 'Night Watch' },
    description: {
      de: 'Bau am Tag, was nachts die Wölfe aufhält.',
      en: 'Build by day what stops the wolves at night.',
    },
    color: PALETTE[9]!,
    surface: '#1e1830',
    minutes: 15,
    ready: true,
  },
  {
    slug: 'tiefseetaucher',
    title: { de: 'Tiefseetaucher', en: 'Deep Sea Diver' },
    description: {
      de: 'Tauch so tief, wie deine Luft reicht.',
      en: 'Dive as deep as your air will take you.',
    },
    color: PALETTE[6]!,
    surface: '#0c2030',
    minutes: 10,
    ready: true,
  },
  {
    slug: 'dachlaeufer',
    title: { de: 'Dachläufer', en: 'Roof Runner' },
    description: {
      de: 'Lauf über die Dächer, so weit du kommst.',
      en: 'Run across the roofs as far as you can.',
    },
    color: PALETTE[1]!,
    surface: '#2b1823',
    minutes: 3,
    ready: true,
  },
  {
    slug: 'kartenverlies',
    title: { de: 'Kartenverlies', en: 'Card Dungeon' },
    description: {
      de: 'Stell dir ein Deck zusammen und steig hinab.',
      en: 'Build a deck and climb down into the dark.',
    },
    color: PALETTE[4]!,
    surface: '#1c1428',
    minutes: 30,
    ready: true,
  },
  {
    slug: 'schmuggler',
    title: { de: 'Schmuggler', en: 'Smuggler' },
    description: {
      de: 'Bring die Ladung an den Wachen vorbei.',
      en: 'Slip your cargo past the guards.',
    },
    color: PALETTE[3]!,
    surface: '#14272a',
    minutes: 5,
    ready: true,
  },
  {
    slug: 'inselgaertner',
    title: { de: 'Inselgärtner', en: 'Island Gardener' },
    description: {
      de: 'Leg Feld an Feld und lass die Insel blühen.',
      en: 'Lay tile by tile and let the island bloom.',
    },
    color: PALETTE[10]!,
    surface: '#152a26',
    minutes: 10,
    ready: true,
  },
  {
    slug: 'dorffall',
    title: { de: 'Der Fall im Dorf', en: 'The Village Case' },
    description: {
      de: 'Lies die Aussagen und finde, wer lügt.',
      en: 'Read the statements and find out who is lying.',
    },
    color: PALETTE[5]!,
    surface: '#2a1b1c',
    minutes: 10,
    ready: true,
  },
  {
    slug: 'tagesraetsel',
    title: { de: 'Tagesrätsel', en: 'Daily Puzzles' },
    description: {
      de: 'Wort, Sudoku und Kreuzwort, jeden Tag neu.',
      en: 'Word, sudoku and crossword, new every day.',
    },
    color: PALETTE[2]!,
    surface: '#1a1d38',
    minutes: 10,
    ready: true,
  },
  {
    slug: 'angelsee',
    title: { de: 'Angelsee', en: 'Fishing Lake' },
    description: {
      de: 'Angle bei jedem Wetter, bis dein Buch voll ist.',
      en: 'Fish in all weathers until your book is full.',
    },
    color: PALETTE[11]!,
    surface: '#122638',
    minutes: 10,
    ready: true,
  },
] as const satisfies readonly SoloInfo[];

export type SoloSlug = (typeof ENTRIES)[number]['slug'];

export const SOLOS: readonly (SoloInfo & { slug: SoloSlug })[] = ENTRIES;

export function soloInfo(slug: SoloSlug): SoloInfo & { slug: SoloSlug } {
  return SOLOS.find((solo) => solo.slug === slug)!;
}
