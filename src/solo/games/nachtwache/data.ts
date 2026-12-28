/** Tables of the game. Every number that decides about balance stands here. */

export const COLS = 7;
export const ROWS = 9;
export const CELLS = COLS * ROWS;
export const LAST_NIGHT = 7;

export const SIDES = ['n', 'e', 's', 'w'] as const;
export type Side = (typeof SIDES)[number];

export const PLACES = ['clearing', 'pond', 'quarry', 'moor', 'hamlet', 'orchard'] as const;
export type PlaceId = (typeof PLACES)[number];

/** `.` free, `r` rock, `w` water, `t` tree, `m` mist, `F` fire, `S` stores, `H` house. */
export type Tile = '.' | 'r' | 'w' | 't' | 'm' | 'F' | 'S' | 'H';

export const BASE_KINDS = ['lantern', 'tower', 'fence', 'trap'] as const;
export const EXTRA_KINDS = ['thorns', 'brazier', 'decoy', 'mirror'] as const;
export const BUILDING_KINDS = [...BASE_KINDS, ...EXTRA_KINDS] as const;
export type BuildingKind = (typeof BUILDING_KINDS)[number];
export type ExtraKind = (typeof EXTRA_KINDS)[number];

export interface BuildingSpec {
  /** Wood for level 1, 2 and 3. */
  cost: readonly number[];
  hp: readonly number[];
  /** Wolves walk across it. */
  open?: boolean;
}

export const BUILDINGS: Record<BuildingKind, BuildingSpec> = {
  lantern: { cost: [4, 4, 5], hp: [10, 14, 18] },
  tower: { cost: [7, 6, 8], hp: [18, 24, 32] },
  fence: { cost: [2, 2, 3], hp: [22, 42, 66] },
  trap: { cost: [3, 3, 4], hp: [1, 1, 1], open: true },
  thorns: { cost: [2, 2, 3], hp: [1, 1, 1], open: true },
  brazier: { cost: [6, 5, 6], hp: [16, 22, 30] },
  decoy: { cost: [3, 3, 4], hp: [24, 42, 64] },
  mirror: { cost: [4, 4, 4], hp: [10, 14, 18] },
};

export const TOWER = {
  range: [2.6, 3, 3.3],
  damage: [3, 4.2, 5.4],
  wait: [1.15, 1.05, 0.9],
};
export const LANTERN = {
  /** Radius in fields and oil per second. */
  radius: [1.5, 2.3, 2.3],
  oil: [0.24, 0.32, 0.32],
  /** Courage per second a wolf loses in the light. */
  burn: [0.4, 0.5, 1.3],
};
export const TRAP = { damage: [9, 14, 20], hold: [2.4, 2.8, 3.2], uses: [1, 2, 3] };
export const THORNS = { slow: [0.55, 0.45, 0.35], damage: [1, 1.8, 2.8] };
export const TORCH = {
  max: 2,
  wait: 8,
  flight: 0.45,
  damage: 7,
  reach: 1.15,
  light: 1.5,
  burns: 4,
};
export const BELL = { wait: 30, freeze: 2, damage: 3, haste: 5 };
export const DOG = { speed: 4.2, hold: 4, damage: 2.2, rest: 11 };
export const REPAIR = { wait: 2.5, wood: 1, building: 14, house: 3 };

export const START_WOOD = 21;
export const START_OIL = 14;
export const MORNING_WOOD = 10;
export const MORNING_OIL = 9;
export const HOUSE_HP = 16;

export const WOLF_KINDS = [
  'grey',
  'runner',
  'pup',
  'jumper',
  'pack',
  'shadow',
  'thief',
  'digger',
  'thick',
  'howler',
  'giant',
  'mist',
  'werewolf',
] as const;
export type WolfKind = (typeof WOLF_KINDS)[number];
export type BossKind = 'giant' | 'mist' | 'werewolf';
export const BOSSES: readonly BossKind[] = ['giant', 'mist', 'werewolf'];

export interface WolfSpec {
  courage: number;
  /** Fields per second. */
  speed: number;
  bite: number;
  /** Seconds he winds up before he bites. */
  wind: number;
  /** Extra steps he would walk to stay out of one lit field. Negative: likes light. */
  shy: number;
  /** Subtracted from every stone. */
  armor?: number;
  /** Share of the budget of a night. */
  price: number;
  /** How many come together. */
  group: number;
  /** First night he may come. */
  from: number;
}

export const WOLVES: Record<WolfKind, WolfSpec> = {
  grey: { courage: 13, speed: 0.55, bite: 2, wind: 0.8, shy: 3, price: 2, group: 1, from: 1 },
  runner: { courage: 9, speed: 1.05, bite: 1.5, wind: 0.6, shy: 4, price: 2, group: 1, from: 2 },
  pup: { courage: 5, speed: 0.85, bite: 1, wind: 0.6, shy: -0.6, price: 1, group: 2, from: 2 },
  jumper: { courage: 13, speed: 0.62, bite: 2, wind: 0.7, shy: 2.5, price: 3, group: 1, from: 2 },
  pack: { courage: 10, speed: 0.6, bite: 1.5, wind: 0.8, shy: 2, price: 1.8, group: 4, from: 3 },
  shadow: { courage: 12, speed: 0.6, bite: 2, wind: 1.3, shy: 0, price: 3, group: 1, from: 3 },
  thief: { courage: 12, speed: 0.75, bite: 1, wind: 1, shy: 3, price: 3, group: 1, from: 3 },
  digger: { courage: 15, speed: 0.5, bite: 2.5, wind: 0.9, shy: 1, price: 3.5, group: 1, from: 4 },
  thick: {
    courage: 40,
    speed: 0.34,
    bite: 4,
    wind: 1.1,
    shy: 0,
    armor: 1.4,
    price: 6,
    group: 1,
    from: 4,
  },
  howler: { courage: 18, speed: 0.5, bite: 2, wind: 1.4, shy: 6, price: 4.5, group: 1, from: 4 },
  giant: { courage: 100, speed: 0.3, bite: 6, wind: 1.8, shy: 0, price: 0, group: 1, from: 9 },
  mist: { courage: 190, speed: 0.36, bite: 5, wind: 1.7, shy: 2, price: 0, group: 1, from: 9 },
  werewolf: {
    courage: 320,
    speed: 0.55,
    bite: 7,
    wind: 1.5,
    shy: 1.5,
    price: 0,
    group: 1,
    from: 9,
  },
};

/** Budget and number of waves by night, and how many sides they come from. */
export const NIGHTS: readonly { budget: number; waves: number; sides: number }[] = [
  { budget: 5, waves: 2, sides: 1 },
  { budget: 12, waves: 3, sides: 2 },
  { budget: 13, waves: 3, sides: 2 },
  { budget: 28, waves: 3, sides: 2 },
  { budget: 42, waves: 3, sides: 3 },
  { budget: 80, waves: 4, sides: 3 },
  { budget: 80, waves: 4, sides: 3 },
];
export const WAVE_PAUSE = 15;
/** Seconds from the last wave until the sun drives everybody away. */
export const LAST_WATCH = 34;

export const STEPS = 8;
/** What every step of difficulty adds. Each one keeps the ones before. */
/** From which difficulty on a rule counts. Step 3 is the plain game. */
export const STEP_RULES = {
  braver: 4,
  lessOil: 5,
  moreSides: 6,
  weakHouses: 7,
  strongBosses: 8,
} as const;

/** The first two steps are for finding the way in: fewer wolves, smaller leaders, more wood. */
export const GENTLE: Readonly<
  Record<number, { budget: number; boss: number; wood: number; heal: number }>
> = {
  1: { budget: 0.45, boss: 0.45, wood: 5, heal: 6 },
  2: { budget: 0.62, boss: 0.7, wood: 4, heal: 5 },
};

export const HELPERS = [
  'jette',
  'falk',
  'bruno',
  'nuri',
  'veit',
  'salka',
  'ilse',
  'hanna',
] as const;
export type HelperId = (typeof HELPERS)[number];
export const HELPER_HP = 12;
export const THROW: Record<HelperId, { range: number; damage: number; wait: number }> = {
  jette: { range: 2, damage: 2, wait: 1.2 },
  falk: { range: 3.6, damage: 7, wait: 2.6 },
  bruno: { range: 1.6, damage: 2, wait: 1.3 },
  nuri: { range: 2.2, damage: 1.6, wait: 0.85 },
  veit: { range: 2.3, damage: 2.6, wait: 1.2 },
  salka: { range: 2.3, damage: 1.5, wait: 1.1 },
  ilse: { range: 0, damage: 0, wait: 1 },
  hanna: { range: 2, damage: 2, wait: 1.2 },
};

export const FINDS = [
  // Light
  'mirrorplate',
  'moonglass',
  'moths',
  'afterglow',
  'thrift',
  'fullmoon',
  'bigfire',
  'glowworms',
  'beacon',
  'firstlight',
  // Oil and wood
  'oilmill',
  'whaleoil',
  'collector',
  'timber',
  'saw',
  'markings',
  // Torches
  'fourth',
  'throwing',
  'widefire',
  'sparks',
  'ashes',
  'longburn',
  // Dog
  'seconddog',
  'bark',
  'collar',
  'broth',
  // Bell
  'bigbell',
  'clapper',
  'wakeup',
  'tremor',
  'relay',
  // Traps
  'spring',
  'glue',
  'wire',
  'scrap',
  // Fences
  'brambles',
  'willow',
  'scent',
  // Towers
  'farsight',
  'cateyes',
  'volley',
  'patience',
  // People
  'soup',
  'lullaby',
  'whistle',
  // Houses
  'shutters',
  'carpenter',
  'hearth',
  'lastlight',
  // Wolves
  'silver',
  'tracks',
  'panic',
] as const;
export type FindId = (typeof FINDS)[number];

export const EVENTS = [
  'pedlar',
  'charcoal',
  'storm',
  'wounded',
  'stranger',
  'children',
  'feast',
  'well',
  'oldtree',
  'trail',
  'smith',
  'beekeeper',
  'ravens',
  'eclipse',
  'neighbour',
  'sleepless',
] as const;
export type EventId = (typeof EVENTS)[number];

/** Opened by nights survived in all games together, in this order. */
export type Unlock =
  | { kind: 'building'; id: ExtraKind }
  | { kind: 'helper'; id: HelperId }
  | { kind: 'finds'; ids: readonly FindId[] };

export const UNLOCKS: readonly { nights: number; gives: Unlock }[] = [
  { nights: 2, gives: { kind: 'building', id: 'thorns' } },
  { nights: 5, gives: { kind: 'helper', id: 'veit' } },
  { nights: 8, gives: { kind: 'finds', ids: ['wire', 'collar', 'sparks'] } },
  { nights: 12, gives: { kind: 'building', id: 'decoy' } },
  { nights: 16, gives: { kind: 'helper', id: 'salka' } },
  { nights: 21, gives: { kind: 'finds', ids: ['tremor', 'moths', 'afterglow'] } },
  { nights: 27, gives: { kind: 'building', id: 'brazier' } },
  { nights: 33, gives: { kind: 'helper', id: 'hanna' } },
  { nights: 40, gives: { kind: 'finds', ids: ['patience', 'hearth', 'relay'] } },
  { nights: 48, gives: { kind: 'building', id: 'mirror' } },
  { nights: 57, gives: { kind: 'helper', id: 'ilse' } },
  { nights: 67, gives: { kind: 'finds', ids: ['panic', 'cateyes', 'glowworms'] } },
];

const LATER = new Set<string>(
  UNLOCKS.flatMap(({ gives }) => (gives.kind === 'finds' ? [...gives.ids] : [gives.id])),
);

export interface Opened {
  extras: ExtraKind[];
  helpers: HelperId[];
  finds: FindId[];
}

export function openedBy(nights: number): Opened {
  const open = new Set<string>(
    UNLOCKS.filter((u) => u.nights <= nights).flatMap(({ gives }) =>
      gives.kind === 'finds' ? [...gives.ids] : [gives.id],
    ),
  );
  const has = (id: string) => !LATER.has(id) || open.has(id);
  return {
    extras: EXTRA_KINDS.filter(has),
    helpers: HELPERS.filter(has),
    finds: FINDS.filter(has),
  };
}
