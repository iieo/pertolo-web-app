/** Texels per tile. One tile is one step of the world, the depth gauge counts two metres for it. */
export const TILE = 8;
export const METRES = 2;
export const WIDTH = 96;
export const DEPTH = 420;
/** The boat floats above this column. */
export const BOAT_X = 48;

export const ZONES = ['reef', 'kelp', 'wreck', 'cleft', 'deep'] as const;
export type ZoneId = (typeof ZONES)[number];
export type Zone = 0 | 1 | 2 | 3 | 4;
/** First row of every zone, and the sea floor. */
export const ZONE_TOP = [0, 64, 140, 225, 315, 410] as const;

export function zoneAt(y: number): Zone {
  for (let z = 4; z > 0; z--) if (y >= ZONE_TOP[z as Zone]) return z as Zone;
  return 0;
}

// Equipment. Index 0 is what everybody starts with.

export const GEAR = [
  'tank',
  'fins',
  'net',
  'suit',
  'lamp',
  'vest',
  'flash',
  'sonar',
  'tool',
] as const;
export type GearId = (typeof GEAR)[number];
export type Levels = Record<GearId, number>;

/** What a level does: seconds of air, tiles a second, places, deepest row, tiles of light and so on. */
export const EFFECT = {
  tank: [48, 64, 84, 108, 136, 168, 205],
  fins: [6.2, 7.2, 8.2, 9.3, 10.4, 11.6],
  net: [6, 9, 13, 18, 24, 32],
  suit: [72, 146, 232, 322, 999],
  lamp: [4.5, 6.5, 8.5, 11, 14],
  vest: [1, 1.25, 1.5, 1.8],
  flash: [0, 2, 4, 6],
  sonar: [0, 20, 40],
  tool: [0, 1, 2],
} as const satisfies Record<GearId, readonly number[]>;

/** Price of the step to level 1, 2 and so on. */
export const PRICE: Record<GearId, readonly number[]> = {
  tank: [45, 210, 640, 2200, 5200, 14000],
  fins: [60, 240, 720, 2800, 9000],
  net: [55, 230, 700, 2800, 9000],
  suit: [240, 850, 3200, 5800],
  lamp: [90, 500, 1800, 5000],
  vest: [180, 1100, 6000],
  flash: [260, 900, 5000],
  sonar: [420, 2600],
  tool: [900, 3000],
};

/** Air a hit costs, by zone. A better suit softens it. */
export const HURT = [5, 7, 10, 13, 16] as const;
export const SOFTER = [1, 0.9, 0.8, 0.7, 0.6] as const;

// Things to bring home

export const TREASURES = [
  { id: 'shell', zone: 0, value: 6, often: 9 },
  { id: 'glass', zone: 0, value: 9, often: 7 },
  { id: 'silver', zone: 0, value: 14, often: 4 },
  { id: 'pearl', zone: 0, value: 30, often: 0 },
  { id: 'amber', zone: 1, value: 19, often: 9 },
  { id: 'jug', zone: 1, value: 27, often: 7 },
  { id: 'gold', zone: 1, value: 40, often: 4 },
  { id: 'ring', zone: 1, value: 75, often: 1 },
  { id: 'plate', zone: 2, value: 48, often: 9 },
  { id: 'compass', zone: 2, value: 66, often: 7 },
  { id: 'cup', zone: 2, value: 95, often: 4 },
  { id: 'chest', zone: 2, value: 330, often: 0 },
  { id: 'amethyst', zone: 3, value: 115, often: 9 },
  { id: 'crystal', zone: 3, value: 155, often: 7 },
  { id: 'urn', zone: 3, value: 220, often: 4 },
  { id: 'black', zone: 3, value: 420, often: 1 },
  { id: 'nodule', zone: 4, value: 230, often: 9 },
  { id: 'mask', zone: 4, value: 330, often: 6 },
  { id: 'seal', zone: 4, value: 470, often: 4 },
  { id: 'sapphire', zone: 4, value: 850, often: 1 },
] as const satisfies readonly { id: string; zone: Zone; value: number; often: number }[];
export type TreasureId = (typeof TREASURES)[number]['id'];
export const TREASURE = Object.fromEntries(TREASURES.map((t) => [t.id, t])) as Record<
  TreasureId,
  (typeof TREASURES)[number]
>;
/** Places in the net. */
export const sizeOf = (id: TreasureId) => (id === 'chest' ? 3 : 1);

/** One of a kind, always in the same place of this sea. They take no room in the net. */
export const RELICS = [
  { id: 'duck', zone: 0, value: 40 },
  { id: 'bottle', zone: 0, value: 60 },
  { id: 'pipe', zone: 1, value: 120 },
  { id: 'doll', zone: 1, value: 150 },
  { id: 'sextant', zone: 2, value: 320 },
  { id: 'musicbox', zone: 2, value: 400 },
  { id: 'tooth', zone: 3, value: 900 },
  { id: 'meteor', zone: 3, value: 1100 },
  { id: 'crown', zone: 4, value: 2200 },
  { id: 'clock', zone: 4, value: 2600 },
] as const satisfies readonly { id: string; zone: Zone; value: number }[];
export type RelicId = (typeof RELICS)[number]['id'];

export const HORNS = 4;
/** Reward for every horn that is brought up from the sea. */
export const HORN_PAY = [80, 300, 1000, 2600] as const;

// Animals

export type Manner =
  | 'roam'
  | 'shoal'
  | 'rest'
  | 'jelly'
  | 'puffer'
  | 'eel'
  | 'octopus'
  | 'hunter'
  | 'lure'
  | 'gulper';

export interface Kind {
  id: string;
  zone: Zone;
  manner: Manner;
  /** How many per dive. */
  count: number;
  /** Half width and half height in tiles. */
  w: number;
  h: number;
  speed: number;
  /** Shines by itself, so it can be seen without a lamp. */
  shines?: boolean;
}

export const ANIMALS = [
  { id: 'clown', zone: 0, manner: 'shoal', count: 3, w: 0.6, h: 0.4, speed: 1.6 },
  { id: 'butterfly', zone: 0, manner: 'shoal', count: 3, w: 0.6, h: 0.6, speed: 2 },
  { id: 'turtle', zone: 0, manner: 'roam', count: 1, w: 1.5, h: 0.8, speed: 1.8 },
  { id: 'jelly', zone: 0, manner: 'jelly', count: 6, w: 0.8, h: 0.9, speed: 1.3 },
  { id: 'puffer', zone: 0, manner: 'puffer', count: 3, w: 0.9, h: 0.9, speed: 1.4 },
  { id: 'seahorse', zone: 1, manner: 'rest', count: 3, w: 0.4, h: 0.7, speed: 0.3 },
  { id: 'sardine', zone: 1, manner: 'shoal', count: 4, w: 0.6, h: 0.3, speed: 3.2 },
  { id: 'ray', zone: 1, manner: 'roam', count: 2, w: 1.7, h: 0.6, speed: 2.4 },
  { id: 'moray', zone: 1, manner: 'eel', count: 7, w: 0.8, h: 0.5, speed: 12 },
  { id: 'octopus', zone: 1, manner: 'octopus', count: 4, w: 1, h: 0.9, speed: 3 },
  { id: 'grouper', zone: 2, manner: 'roam', count: 2, w: 1.6, h: 1, speed: 1.3 },
  { id: 'lobster', zone: 2, manner: 'rest', count: 3, w: 0.9, h: 0.5, speed: 0.6 },
  { id: 'sunfish', zone: 2, manner: 'roam', count: 1, w: 2, h: 2.2, speed: 1 },
  { id: 'shark', zone: 2, manner: 'hunter', count: 4, w: 2, h: 0.8, speed: 2.4 },
  { id: 'conger', zone: 2, manner: 'eel', count: 5, w: 0.9, h: 0.5, speed: 13 },
  { id: 'lantern', zone: 3, manner: 'shoal', count: 5, w: 0.5, h: 0.4, speed: 2, shines: true },
  { id: 'vampire', zone: 3, manner: 'jelly', count: 4, w: 0.9, h: 1, speed: 1.1, shines: true },
  { id: 'nautilus', zone: 3, manner: 'roam', count: 3, w: 0.9, h: 0.9, speed: 0.9 },
  { id: 'angler', zone: 3, manner: 'lure', count: 7, w: 1.4, h: 1.1, speed: 10, shines: true },
  { id: 'viper', zone: 3, manner: 'hunter', count: 4, w: 1.5, h: 0.6, speed: 2.8, shines: true },
  { id: 'dumbo', zone: 4, manner: 'jelly', count: 3, w: 0.8, h: 0.8, speed: 0.9 },
  { id: 'yeti', zone: 4, manner: 'rest', count: 4, w: 0.9, h: 0.5, speed: 0.5 },
  { id: 'isopod', zone: 4, manner: 'rest', count: 3, w: 0.8, h: 0.4, speed: 0.8 },
  { id: 'gulper', zone: 4, manner: 'gulper', count: 5, w: 1.8, h: 0.9, speed: 1.6, shines: true },
  { id: 'squid', zone: 4, manner: 'hunter', count: 2, w: 3.4, h: 1.1, speed: 2.2 },
] as const satisfies readonly Kind[];
export type AnimalId = (typeof ANIMALS)[number]['id'];
export const ANIMAL = Object.fromEntries(ANIMALS.map((a) => [a.id, a])) as Record<AnimalId, Kind>;
/** These hurt. */
export const harmful = (manner: Manner) =>
  !(manner === 'roam' || manner === 'shoal' || manner === 'rest');
/** Peaceful although their manner is that of the jellyfish. */
export const PEACEFUL: readonly AnimalId[] = ['dumbo', 'vampire'];

export type FindId = AnimalId | TreasureId | RelicId;
export const FINDS: readonly FindId[] = [
  ...ANIMALS.map((a) => a.id),
  ...TREASURES.map((t) => t.id),
  ...RELICS.map((r) => r.id),
];
/** Paid once for every animal that is new in the book. */
export const SEEN_PAY = [8, 20, 50, 110, 220] as const;

// Requests from the harbour, one after the other

export type Wish =
  | { what: 'bring'; item: TreasureId; count: number; pay: number }
  | { what: 'see'; animal: AnimalId; pay: number }
  | { what: 'depth'; row: number; pay: number }
  | { what: 'book'; count: number; pay: number };

export const WISHES: readonly Wish[] = [
  { what: 'bring', item: 'shell', count: 3, pay: 30 },
  { what: 'see', animal: 'turtle', pay: 30 },
  { what: 'bring', item: 'pearl', count: 2, pay: 60 },
  { what: 'depth', row: 70, pay: 60 },
  { what: 'bring', item: 'amber', count: 4, pay: 90 },
  { what: 'see', animal: 'seahorse', pay: 80 },
  { what: 'book', count: 15, pay: 150 },
  { what: 'bring', item: 'gold', count: 4, pay: 200 },
  { what: 'depth', row: 150, pay: 200 },
  { what: 'bring', item: 'compass', count: 3, pay: 260 },
  { what: 'see', animal: 'sunfish', pay: 240 },
  { what: 'bring', item: 'chest', count: 2, pay: 500 },
  { what: 'book', count: 30, pay: 600 },
  { what: 'depth', row: 240, pay: 500 },
  { what: 'bring', item: 'crystal', count: 5, pay: 700 },
  { what: 'see', animal: 'vampire', pay: 600 },
  { what: 'bring', item: 'black', count: 1, pay: 900 },
  { what: 'depth', row: 330, pay: 1000 },
  { what: 'bring', item: 'mask', count: 3, pay: 1300 },
  { what: 'see', animal: 'dumbo', pay: 1200 },
  { what: 'book', count: 45, pay: 2000 },
  { what: 'bring', item: 'sapphire', count: 2, pay: 2500 },
  { what: 'book', count: 55, pay: 5000 },
];

/** The harbour always has three requests open. */
export const openWishes = (done: readonly number[]): number[] =>
  WISHES.map((_, i) => i)
    .filter((i) => !done.includes(i))
    .slice(0, 3);
