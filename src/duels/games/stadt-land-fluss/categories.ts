import type { Locale } from '../../types';

/** Names of the fields. The answers may be in any language, only the first letter counts. */
export const CATEGORIES = {
  city: { de: 'Stadt', en: 'City' },
  country: { de: 'Land', en: 'Country' },
  river: { de: 'Fluss', en: 'River' },
  animal: { de: 'Tier', en: 'Animal' },
  name: { de: 'Vorname', en: 'First name' },
  job: { de: 'Beruf', en: 'Job' },
  food: { de: 'Essen', en: 'Food' },
  plant: { de: 'Pflanze', en: 'Plant' },
  sport: { de: 'Sportart', en: 'Sport' },
  film: { de: 'Film oder Serie', en: 'Film or series' },
  music: { de: 'Band oder Musiker', en: 'Band or musician' },
  brand: { de: 'Marke', en: 'Brand' },
  body: { de: 'Am Körper', en: 'Body part' },
  clothes: { de: 'Kleidung', en: 'Clothing' },
  home: { de: 'Im Haushalt', en: 'In the house' },
  vehicle: { de: 'Fährt oder fliegt', en: 'Drives or flies' },
  airport: { de: 'Am Flughafen', en: 'At the airport' },
  suitcase: { de: 'Im Koffer', en: 'In a suitcase' },
  beach: { de: 'Am Strand', en: 'At the beach' },
  excuse: { de: 'Ausrede', en: 'Excuse' },
} as const satisfies Record<string, Record<Locale, string>>;

export type Category = keyof typeof CATEGORIES;

export const CATEGORY_IDS = Object.keys(CATEGORIES) as [Category, ...Category[]];

export const DEFAULT_CATEGORIES: readonly Category[] = [
  'city',
  'country',
  'river',
  'animal',
  'name',
  'job',
];

/** Without Q, X and Y: hardly anything starts with them, in German or in English. */
export const ROUND_LETTERS = 'ABCDEFGHIJKLMNOPRSTUVWZ';
