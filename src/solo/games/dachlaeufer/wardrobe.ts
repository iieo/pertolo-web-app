import type { RampName } from '@/components/pixel/art/palette';

export type HatKind =
  | 'none'
  | 'cap'
  | 'beanie'
  | 'straw'
  | 'hood'
  | 'feather'
  | 'top'
  | 'goggles'
  | 'ears'
  | 'star';

export interface Outfit {
  id: string;
  coat: RampName;
  scarf: RampName;
  legs: RampName;
  hat: HatKind;
  hatColor: RampName;
  /** Index into HAIR and SKIN of the pixel kit. */
  hair: number;
  skin: number;
  /** Long coats wave behind the runner. */
  long?: boolean;
  /** How to get it: lanterns, a rank from the missions, or found cats. */
  price?: number;
  rank?: number;
  cats?: number;
}

export const OUTFITS: readonly Outfit[] = [
  {
    id: 'start',
    coat: 'tileBlue',
    scarf: 'berry',
    legs: 'plum',
    hat: 'none',
    hatColor: 'berry',
    hair: 2,
    skin: 0,
  },
  {
    id: 'baker',
    coat: 'cream',
    scarf: 'honey',
    legs: 'bark',
    hat: 'cap',
    hatColor: 'cream',
    hair: 3,
    skin: 1,
    price: 60,
  },
  {
    id: 'sailor',
    coat: 'sky',
    scarf: 'cream',
    legs: 'cream',
    hat: 'beanie',
    hatColor: 'berry',
    hair: 0,
    skin: 2,
    price: 120,
  },
  {
    id: 'gardener',
    coat: 'grass',
    scarf: 'rust',
    legs: 'timber',
    hat: 'straw',
    hatColor: 'berry',
    hair: 3,
    skin: 0,
    price: 180,
  },
  {
    id: 'sweep',
    coat: 'iron',
    scarf: 'cream',
    legs: 'iron',
    hat: 'top',
    hatColor: 'iron',
    hair: 0,
    skin: 1,
    rank: 2,
  },
  {
    id: 'forester',
    coat: 'tileMoss',
    scarf: 'honey',
    legs: 'bark',
    hat: 'feather',
    hatColor: 'berry',
    hair: 5,
    skin: 1,
    price: 260,
  },
  {
    id: 'catfriend',
    coat: 'rust',
    scarf: 'cream',
    legs: 'fur',
    hat: 'ears',
    hatColor: 'rust',
    hair: 2,
    skin: 3,
    cats: 5,
  },
  {
    id: 'dyer',
    coat: 'plum',
    scarf: 'honey',
    legs: 'tileBlue',
    hat: 'cap',
    hatColor: 'berry',
    hair: 1,
    skin: 3,
    price: 340,
  },
  {
    id: 'pilot',
    coat: 'bark',
    scarf: 'cream',
    legs: 'timber',
    hat: 'goggles',
    hatColor: 'brass',
    hair: 5,
    skin: 0,
    rank: 4,
  },
  {
    id: 'winter',
    coat: 'ice',
    scarf: 'sky',
    legs: 'sky',
    hat: 'beanie',
    hatColor: 'ice',
    hair: 4,
    skin: 1,
    price: 450,
  },
  {
    id: 'shadow',
    coat: 'fur',
    scarf: 'berry',
    legs: 'iron',
    hat: 'hood',
    hatColor: 'fur',
    hair: 0,
    skin: 2,
    long: true,
    price: 600,
  },
  {
    id: 'night',
    coat: 'fur',
    scarf: 'honey',
    legs: 'fur',
    hat: 'ears',
    hatColor: 'fur',
    hair: 1,
    skin: 0,
    long: true,
    cats: 12,
  },
  {
    id: 'captain',
    coat: 'berry',
    scarf: 'honey',
    legs: 'cream',
    hat: 'feather',
    hatColor: 'honey',
    hair: 0,
    skin: 2,
    long: true,
    rank: 7,
  },
  {
    id: 'stars',
    coat: 'sky',
    scarf: 'honey',
    legs: 'plum',
    hat: 'star',
    hatColor: 'honey',
    hair: 4,
    skin: 3,
    long: true,
    rank: 10,
  },
];

export const outfitOf = (id: string): Outfit => OUTFITS.find((one) => one.id === id) ?? OUTFITS[0]!;

export const SKILLS = [
  { id: 'double', price: 80 },
  { id: 'charm', price: 200 },
  { id: 'umbrella', price: 320 },
  { id: 'magnet', price: 420 },
] as const;
export type SkillId = (typeof SKILLS)[number]['id'];
