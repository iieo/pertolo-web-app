export type HairColor = 'black' | 'brown' | 'blond' | 'red' | 'grey';
export type Sweater = 'red' | 'blue' | 'green' | 'yellow';
export type Headwear = 'headscarf' | 'turban' | 'hat' | 'cap' | 'beanie';

type Trait = 'long' | 'curly' | 'glasses' | 'beard' | 'earrings' | 'scarf' | 'freckles' | 'laugh';

export interface Person {
  name: string;
  /** Index into the skin colours of the drawing. Nobody can ask about it. */
  skin: number;
  /** Null when no hair is to be seen. */
  hair: HairColor | null;
  sweater: Sweater;
  headwear?: Headwear;
  /** Lines in the face. Only drawn, not asked about. */
  old?: boolean;
  traits: readonly Trait[];
}

/** The order is part of saved games: only ever append. */
export const PEOPLE: readonly Person[] = [
  {
    name: 'Amina',
    skin: 2,
    hair: null,
    sweater: 'blue',
    headwear: 'headscarf',
    traits: ['glasses', 'freckles', 'laugh'],
  },
  {
    name: 'Bela',
    skin: 0,
    hair: 'blond',
    sweater: 'blue',
    traits: ['curly', 'glasses', 'earrings', 'freckles', 'laugh'],
  },
  { name: 'Cleo', skin: 4, hair: 'black', sweater: 'blue', traits: ['glasses', 'scarf'] },
  { name: 'Davi', skin: 3, hair: 'brown', sweater: 'red', traits: ['curly', 'glasses', 'beard'] },
  { name: 'Emre', skin: 2, hair: 'black', sweater: 'green', traits: ['beard', 'earrings'] },
  {
    name: 'Finn',
    skin: 0,
    hair: 'red',
    sweater: 'yellow',
    traits: ['long', 'curly', 'beard', 'laugh'],
  },
  {
    name: 'Greta',
    skin: 1,
    hair: 'grey',
    sweater: 'yellow',
    old: true,
    traits: ['long', 'glasses', 'scarf', 'laugh'],
  },
  {
    name: 'Harjit',
    skin: 3,
    hair: null,
    sweater: 'yellow',
    headwear: 'turban',
    traits: ['glasses', 'beard'],
  },
  {
    name: 'Ivo',
    skin: 1,
    hair: 'grey',
    sweater: 'green',
    headwear: 'hat',
    old: true,
    traits: ['beard', 'laugh'],
  },
  {
    name: 'Juna',
    skin: 1,
    hair: 'black',
    sweater: 'green',
    headwear: 'beanie',
    traits: ['long', 'earrings', 'freckles'],
  },
  {
    name: 'Kofi',
    skin: 5,
    hair: 'black',
    sweater: 'blue',
    headwear: 'cap',
    traits: ['curly', 'beard'],
  },
  {
    name: 'Lina',
    skin: 0,
    hair: 'blond',
    sweater: 'blue',
    headwear: 'hat',
    traits: ['long', 'curly', 'freckles'],
  },
  {
    name: 'Malik',
    skin: 4,
    hair: 'black',
    sweater: 'red',
    headwear: 'cap',
    traits: ['glasses', 'beard', 'earrings', 'laugh'],
  },
  {
    name: 'Nora',
    skin: 0,
    hair: 'red',
    sweater: 'yellow',
    traits: ['curly', 'earrings', 'scarf', 'laugh'],
  },
  { name: 'Omar', skin: 3, hair: null, sweater: 'yellow', traits: ['scarf', 'freckles'] },
  {
    name: 'Pia',
    skin: 2,
    hair: 'brown',
    sweater: 'red',
    traits: ['long', 'curly', 'glasses', 'earrings', 'freckles'],
  },
  { name: 'Quinn', skin: 1, hair: 'red', sweater: 'green', traits: ['long', 'glasses', 'beard'] },
  {
    name: 'Rosa',
    skin: 2,
    hair: 'brown',
    sweater: 'red',
    traits: ['long', 'scarf', 'freckles', 'laugh'],
  },
  {
    name: 'Sami',
    skin: 1,
    hair: 'blond',
    sweater: 'yellow',
    traits: ['long', 'earrings', 'laugh'],
  },
  {
    name: 'Tilda',
    skin: 0,
    hair: 'blond',
    sweater: 'red',
    headwear: 'beanie',
    traits: ['scarf', 'laugh'],
  },
  { name: 'Uma', skin: 5, hair: 'black', sweater: 'red', traits: ['curly', 'scarf'] },
  {
    name: 'Vito',
    skin: 1,
    hair: null,
    sweater: 'green',
    old: true,
    traits: ['earrings', 'freckles', 'laugh'],
  },
  { name: 'Wanda', skin: 5, hair: 'grey', sweater: 'green', old: true, traits: ['long'] },
  { name: 'Yara', skin: 4, hair: 'brown', sweater: 'blue', traits: ['long', 'earrings', 'scarf'] },
];

/** In the order in which they are listed. */
export const QUESTIONS = [
  'black',
  'brown',
  'blond',
  'red',
  'grey',
  'noHair',
  'long',
  'curly',
  'headwear',
  'glasses',
  'beard',
  'freckles',
  'laugh',
  'earrings',
  'scarf',
  'sweaterRed',
  'sweaterBlue',
  'sweaterGreen',
  'sweaterYellow',
] as const;

export type Question = (typeof QUESTIONS)[number];

export function answerFor(person: Person, question: Question): boolean {
  switch (question) {
    case 'black':
    case 'brown':
    case 'blond':
    case 'red':
    case 'grey':
      return person.hair === question;
    case 'noHair':
      return person.hair === null;
    case 'headwear':
      return person.headwear !== undefined;
    case 'sweaterRed':
      return person.sweater === 'red';
    case 'sweaterBlue':
      return person.sweater === 'blue';
    case 'sweaterGreen':
      return person.sweater === 'green';
    case 'sweaterYellow':
      return person.sweater === 'yellow';
    default:
      return person.traits.includes(question);
  }
}
