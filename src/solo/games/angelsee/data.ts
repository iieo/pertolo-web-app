/** Everything that can be counted: fish, places, weather, bait, equipment, letters. No texts. */

export const PLACES = ['dock', 'reeds', 'brook', 'cliff', 'isle'] as const;
export type PlaceId = (typeof PLACES)[number];
/** Kinds of fish in the notebook that open the place. */
export const OPENS: Record<PlaceId, number> = { dock: 0, reeds: 6, brook: 15, cliff: 26, isle: 37 };

export const TIMES = ['morning', 'day', 'evening', 'night'] as const;
export type Time = 0 | 1 | 2 | 3;
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = 0 | 1 | 2 | 3;
export const WEATHERS = ['clear', 'cloudy', 'rain', 'fog', 'storm', 'snow'] as const;
export type Weather = (typeof WEATHERS)[number];
/** Near the shore, in the middle, far out. */
export type Reach = 0 | 1 | 2;

/** Casts in one part of the day, and days in a season. */
export const CASTS = 3;
export const SEASON_DAYS = 4;

/** Out of 100, by season. */
export const SKY: Record<Season, Partial<Record<Weather, number>>> = {
  0: { clear: 36, cloudy: 26, rain: 26, fog: 12 },
  1: { clear: 46, cloudy: 18, rain: 18, storm: 18 },
  2: { clear: 26, cloudy: 26, rain: 24, fog: 24 },
  3: { clear: 32, cloudy: 22, fog: 12, snow: 34 },
};

export const BAITS = [
  'worm',
  'bread',
  'maggot',
  'corn',
  'fly',
  'spoon',
  'cheese',
  'dough',
] as const;
export type BaitId = (typeof BAITS)[number];
export const BAIT_PRICE: Record<BaitId, number> = {
  worm: 0,
  bread: 0,
  maggot: 50,
  corn: 130,
  fly: 280,
  spoon: 420,
  cheese: 600,
  dough: 1400,
};

export const GEAR = ['rod', 'reel', 'line', 'float'] as const;
export type GearId = (typeof GEAR)[number];
export type Levels = Record<GearId, number>;
export const PRICE: Record<GearId, readonly number[]> = {
  rod: [90, 520, 1700],
  reel: [80, 420, 1300],
  line: [60, 380, 1200],
  float: [50, 300, 950],
};
export const EFFECT = {
  /** Longest fish in cm that the rod holds. Bigger ones do not even bite. */
  rod: [45, 75, 120, 250],
  /** How fast the line comes in. */
  reel: [1, 1.25, 1.55, 1.9],
  /** How much the line bears before it slips off. The first level also reaches far out. */
  line: [1, 1.07, 1.14, 1.22],
  /** Waiting time for a bite. */
  float: [1, 0.8, 0.62, 0.48],
} as const satisfies Record<GearId, readonly number[]>;

export interface Fish {
  id: string;
  places: readonly PlaceId[];
  times: readonly Time[];
  seasons: readonly Season[];
  /** Only in this weather. Most fish do not mind. */
  sky?: readonly Weather[];
  /** Bites better in this weather. */
  likes?: readonly Weather[];
  baits: readonly BaitId[];
  reach: readonly Reach[];
  /** Small, usual and very big, in cm. */
  size: readonly [number, number, number];
  /** 1 rare to 5 everywhere. */
  often: 1 | 2 | 3 | 4 | 5;
  /** How it fights. */
  pull: 1 | 2 | 3 | 4 | 5;
  style: 'calm' | 'darts' | 'dives' | 'jumps';
  /** An invented fish of the old stories. */
  legend?: true;
}

const ALL: readonly Time[] = [0, 1, 2, 3];
const LIGHT: readonly Time[] = [0, 1, 2];
const DIM: readonly Time[] = [0, 2];
const LATE: readonly Time[] = [2, 3];
const YEAR: readonly Season[] = [0, 1, 2, 3];
const WARM: readonly Season[] = [0, 1, 2];
const COLD: readonly Season[] = [2, 3];

const fish = <const Id extends string>(
  id: Id,
  places: readonly PlaceId[],
  times: readonly Time[],
  seasons: readonly Season[],
  baits: readonly BaitId[],
  reach: readonly Reach[],
  size: Fish['size'],
  often: Fish['often'],
  pull: Fish['pull'],
  style: Fish['style'],
  more: Pick<Fish, 'sky' | 'likes' | 'legend'> = {},
) => ({ id, places, times, seasons, baits, reach, size, often, pull, style, ...more });

/** In the order of the notebook. */
export const FISH = [
  // Village jetty
  fish(
    'roach',
    ['dock', 'isle'],
    ALL,
    YEAR,
    ['bread', 'maggot'],
    [0, 1],
    [14, 21, 42],
    5,
    1,
    'calm',
  ),
  fish(
    'perch',
    ['dock', 'cliff'],
    LIGHT,
    YEAR,
    ['worm', 'spoon'],
    [0, 1],
    [13, 22, 48],
    5,
    2,
    'darts',
  ),
  fish('bleak', ['dock', 'isle'], LIGHT, WARM, ['bread', 'fly'], [0], [8, 13, 20], 5, 1, 'darts'),
  fish(
    'ruffe',
    ['dock', 'cliff'],
    ALL,
    YEAR,
    ['worm', 'maggot'],
    [1, 2],
    [8, 12, 20],
    4,
    1,
    'calm',
  ),
  fish(
    'bream',
    ['dock', 'reeds', 'isle'],
    [0, 2, 3],
    WARM,
    ['worm', 'corn'],
    [1, 2],
    [28, 42, 74],
    4,
    2,
    'calm',
  ),
  fish(
    'silverbream',
    ['dock', 'isle'],
    [1, 2],
    WARM,
    ['maggot', 'bread'],
    [0, 1],
    [14, 21, 34],
    3,
    1,
    'calm',
  ),
  fish(
    'stickleback',
    ['dock', 'brook'],
    LIGHT,
    [0, 1],
    ['worm', 'maggot'],
    [0],
    [4, 6, 9],
    4,
    1,
    'darts',
  ),
  fish(
    'chub',
    ['dock', 'brook'],
    LIGHT,
    YEAR,
    ['cheese', 'bread', 'fly'],
    [0, 1],
    [22, 36, 62],
    3,
    3,
    'dives',
  ),
  fish('eel', ['dock', 'reeds'], [3], WARM, ['worm'], [0, 1], [40, 62, 110], 3, 3, 'dives', {
    likes: ['rain', 'storm', 'cloudy'],
  }),
  fish('pumpkinseed', ['dock'], [1], [1], ['worm', 'fly'], [0], [8, 12, 21], 3, 1, 'darts', {
    likes: ['clear'],
  }),
  fish(
    'carp',
    ['dock', 'reeds'],
    LATE,
    [1, 2],
    ['corn', 'bread'],
    [1],
    [36, 54, 98],
    2,
    4,
    'dives',
  ),

  // Reed bay
  fish('rudd', ['dock', 'reeds'], LIGHT, WARM, ['bread', 'fly'], [0], [14, 22, 42], 4, 1, 'calm', {
    likes: ['clear'],
  }),
  fish('tench', ['reeds'], DIM, [0, 1], ['worm', 'corn'], [0, 1], [22, 34, 62], 3, 3, 'dives'),
  fish(
    'crucian',
    ['reeds'],
    [0, 1, 2],
    [0, 1, 2],
    ['corn', 'bread'],
    [0],
    [12, 20, 42],
    3,
    2,
    'calm',
  ),
  fish(
    'gibel',
    ['reeds'],
    ALL,
    YEAR,
    ['bread', 'corn', 'worm'],
    [0, 1],
    [12, 22, 40],
    4,
    2,
    'calm',
  ),
  fish(
    'mirrorcarp',
    ['reeds', 'isle'],
    LATE,
    [1, 2],
    ['corn', 'cheese'],
    [1, 2],
    [38, 56, 98],
    2,
    4,
    'dives',
  ),
  fish(
    'pike',
    ['reeds', 'cliff', 'isle'],
    [0, 1, 2],
    YEAR,
    ['spoon'],
    [0, 1],
    [42, 66, 125],
    3,
    4,
    'darts',
    { likes: ['cloudy', 'rain'] },
  ),
  fish('bitterling', ['reeds'], LIGHT, [0, 1], ['maggot', 'bread'], [0], [4, 6, 9], 3, 1, 'calm'),
  fish(
    'sunbleak',
    ['reeds', 'dock'],
    LIGHT,
    [0, 1],
    ['fly', 'bread'],
    [0],
    [4, 6, 10],
    3,
    1,
    'darts',
  ),
  fish('ninespine', ['reeds'], [0, 1], [0, 1], ['maggot', 'worm'], [0], [4, 5, 8], 2, 1, 'darts'),
  fish('weatherfish', ['reeds'], LATE, WARM, ['worm', 'maggot'], [0], [13, 19, 29], 2, 2, 'dives', {
    likes: ['storm', 'rain'],
  }),
  fish('bullhead', ['reeds'], LATE, WARM, ['worm', 'cheese'], [0, 1], [14, 21, 34], 3, 2, 'dives'),

  // Mill brook
  fish('trout', ['brook'], DIM, WARM, ['fly', 'worm'], [0, 1], [18, 30, 68], 4, 3, 'jumps', {
    likes: ['cloudy', 'rain'],
  }),
  fish(
    'rainbow',
    ['brook', 'cliff'],
    LIGHT,
    YEAR,
    ['fly', 'corn', 'spoon'],
    [1],
    [24, 37, 72],
    3,
    3,
    'jumps',
  ),
  fish(
    'brooktrout',
    ['brook'],
    DIM,
    [2, 3, 0],
    ['fly', 'spoon'],
    [0, 1],
    [17, 26, 44],
    2,
    3,
    'jumps',
  ),
  fish('grayling', ['brook'], [1, 2], [2, 3], ['fly', 'maggot'], [1], [22, 34, 54], 3, 3, 'darts'),
  fish('minnow', ['brook'], LIGHT, WARM, ['maggot', 'bread'], [0], [5, 7, 11], 5, 1, 'darts'),
  fish('loach', ['brook'], LATE, WARM, ['worm'], [0], [7, 10, 15], 3, 1, 'calm'),
  fish('sculpin', ['brook'], [3], YEAR, ['worm', 'maggot'], [0], [6, 10, 15], 3, 1, 'calm'),
  fish('gudgeon', ['brook'], LIGHT, WARM, ['worm', 'maggot'], [0, 1], [8, 12, 18], 4, 1, 'calm'),
  fish(
    'dace',
    ['brook'],
    LIGHT,
    YEAR,
    ['fly', 'maggot', 'bread'],
    [0, 1],
    [12, 18, 28],
    4,
    1,
    'darts',
  ),
  fish('spirlin', ['brook'], [1, 2], [0, 1], ['fly', 'maggot'], [1], [7, 10, 15], 2, 1, 'darts'),
  fish(
    'nase',
    ['brook'],
    LIGHT,
    [0, 1, 2],
    ['maggot', 'bread'],
    [1, 2],
    [22, 34, 50],
    2,
    2,
    'calm',
  ),
  fish('barbel', ['brook'], LATE, [1, 2], ['cheese', 'worm'], [1, 2], [32, 50, 86], 3, 4, 'dives'),
  fish('spinedloach', ['brook'], [3], [0, 1], ['worm', 'maggot'], [0], [6, 8, 12], 2, 1, 'calm'),
  fish('huchen', ['brook'], DIM, COLD, ['spoon'], [2], [62, 84, 128], 1, 5, 'darts', {
    likes: ['snow', 'cloudy'],
  }),

  // Rocky shore, deep and cold
  fish('char', ['cliff'], LIGHT, YEAR, ['spoon', 'maggot'], [2], [20, 32, 62], 3, 3, 'dives'),
  fish('whitefish', ['cliff'], LIGHT, WARM, ['maggot', 'fly'], [2], [25, 36, 58], 4, 2, 'calm'),
  fish('vendace', ['cliff'], LATE, YEAR, ['maggot'], [1, 2], [12, 18, 27], 3, 1, 'darts'),
  fish(
    'zander',
    ['cliff', 'isle'],
    LATE,
    WARM,
    ['spoon', 'worm'],
    [1, 2],
    [36, 56, 105],
    3,
    4,
    'dives',
    { likes: ['cloudy', 'fog'] },
  ),
  fish('burbot', ['cliff'], [3], [3], ['worm', 'cheese'], [1, 2], [26, 42, 82], 3, 2, 'dives', {
    likes: ['snow'],
  }),
  fish(
    'laketrout',
    ['cliff', 'isle'],
    DIM,
    [0, 2, 3],
    ['spoon'],
    [2],
    [42, 62, 108],
    2,
    5,
    'jumps',
  ),
  fish(
    'pearlfish',
    ['cliff'],
    [0, 1],
    [0, 1],
    ['maggot', 'bread'],
    [2],
    [30, 44, 68],
    2,
    3,
    'calm',
  ),
  fish('smelt', ['cliff'], LATE, [3, 0], ['maggot', 'worm'], [0, 1], [10, 15, 24], 3, 1, 'darts'),

  // Island in the middle of the lake
  fish('asp', ['isle'], [0, 1], [0, 1, 2], ['spoon', 'fly'], [1, 2], [38, 56, 92], 3, 4, 'jumps', {
    likes: ['clear'],
  }),
  fish(
    'ide',
    ['isle'],
    LIGHT,
    YEAR,
    ['fly', 'bread', 'cheese'],
    [0, 1],
    [26, 38, 62],
    4,
    2,
    'calm',
  ),
  fish(
    'wels',
    ['isle', 'reeds'],
    [3],
    [1],
    ['cheese', 'worm'],
    [1, 2],
    [75, 125, 228],
    1,
    5,
    'dives',
    { likes: ['storm', 'cloudy'] },
  ),
  fish('sterlet', ['isle'], LATE, WARM, ['worm', 'cheese'], [2], [36, 54, 96], 2, 3, 'dives'),
  fish('vimba', ['isle'], LIGHT, [0, 1], ['maggot', 'worm'], [1], [18, 26, 40], 3, 2, 'calm'),
  fish(
    'shemaya',
    ['isle', 'cliff'],
    LIGHT,
    [0, 1],
    ['fly', 'maggot'],
    [1, 2],
    [15, 23, 35],
    3,
    1,
    'darts',
  ),

  // Fish of the old stories
  fish('glimmer', ['dock'], [3], [2], ['dough', 'maggot'], [0, 1], [30, 38, 52], 1, 2, 'calm', {
    sky: ['fog', 'cloudy'],
    legend: true,
  }),
  fish('mossback', ['reeds'], [0, 1], [0], ['dough', 'corn'], [0, 1], [50, 64, 88], 1, 3, 'dives', {
    sky: ['rain', 'cloudy'],
    legend: true,
  }),
  fish('ghost', ['brook'], LATE, [2, 3], ['dough', 'fly'], [1], [34, 45, 66], 1, 3, 'jumps', {
    sky: ['fog', 'snow'],
    legend: true,
  }),
  fish(
    'thunder',
    ['cliff'],
    LIGHT,
    [1],
    ['dough', 'spoon'],
    [1, 2],
    [80, 100, 140],
    1,
    5,
    'darts',
    { sky: ['storm'], legend: true },
  ),
  fish('frost', ['cliff'], [0, 1, 2], [3], ['dough', 'maggot'], [2], [36, 48, 70], 1, 3, 'jumps', {
    sky: ['snow'],
    legend: true,
  }),
  fish('golden', ['isle'], [2], [1, 2], ['dough', 'corn'], [1], [46, 58, 80], 1, 4, 'dives', {
    sky: ['clear', 'cloudy'],
    legend: true,
  }),
  fish('star', ['isle'], [3], YEAR, ['dough', 'fly'], [2], [40, 55, 78], 1, 3, 'darts', {
    sky: ['clear'],
    legend: true,
  }),
  fish('elder', ['isle'], [0, 2, 3], YEAR, ['dough'], [2], [150, 180, 240], 1, 5, 'calm', {
    legend: true,
  }),
] as const satisfies readonly Fish[];
export type FishId = (typeof FISH)[number]['id'];
export const FISH_IDS = FISH.map((f) => f.id) as FishId[];
const byId = new Map<string, Fish>(FISH.map((f) => [f.id, f]));
export const fishOf = (id: FishId): Fish => byId.get(id)!;
export const LEGENDS = FISH.filter((f) => 'legend' in f && f.legend).map((f) => f.id) as FishId[];
/** The last one of the story. It only comes when all other legends are in the notebook. */
export const ELDER: FishId = 'elder';

/** Pay for a measured fish, by how often it comes. */
export const PAY = [0, 46, 28, 17, 11, 8] as const;
export const NEW_PAY = 12;
export const RECORD_PAY = 6;
export const LEGEND_PAY = 150;

export const PEOPLE = [
  'hedda',
  'pelle',
  'imke',
  'joos',
  'suna',
  'till',
  'gerde',
  'ansgar',
] as const;
export type PersonId = (typeof PEOPLE)[number];

export type Wish =
  | { what: 'fish'; fish: FishId; count?: number; size?: number; time?: Time; sky?: Weather }
  | { what: 'kinds'; place?: PlaceId; count: number }
  | { what: 'count'; place?: PlaceId; time?: Time; sky?: Weather; bait?: BaitId; count: number };

export interface Letter {
  from: PersonId;
  /** Kinds in the notebook before it arrives. */
  after: number;
  wish: Wish;
  pay: number;
  /** Comes with the thanks. */
  gift?: BaitId;
}

/** At most three are open at once, in this order. */
export const LETTERS: readonly Letter[] = [
  { from: 'hedda', after: 0, wish: { what: 'count', count: 3 }, pay: 30 },
  { from: 'pelle', after: 1, wish: { what: 'fish', fish: 'perch' }, pay: 25 },
  {
    from: 'gerde',
    after: 3,
    wish: { what: 'fish', fish: 'roach', count: 3 },
    pay: 30,
    gift: 'maggot',
  },
  { from: 'imke', after: 6, wish: { what: 'kinds', place: 'reeds', count: 3 }, pay: 45 },
  { from: 'joos', after: 7, wish: { what: 'count', time: 3, count: 3 }, pay: 45 },
  { from: 'till', after: 9, wish: { what: 'fish', fish: 'tench' }, pay: 55, gift: 'corn' },
  { from: 'suna', after: 10, wish: { what: 'count', sky: 'rain', count: 3 }, pay: 50 },
  { from: 'pelle', after: 12, wish: { what: 'fish', fish: 'eel' }, pay: 60 },
  {
    from: 'ansgar',
    after: 15,
    wish: { what: 'kinds', place: 'brook', count: 4 },
    pay: 70,
    gift: 'fly',
  },
  { from: 'hedda', after: 17, wish: { what: 'fish', fish: 'bream', size: 50 }, pay: 75 },
  { from: 'imke', after: 19, wish: { what: 'fish', fish: 'minnow', count: 3 }, pay: 60 },
  { from: 'gerde', after: 22, wish: { what: 'fish', fish: 'trout', time: 0 }, pay: 80 },
  { from: 'joos', after: 26, wish: { what: 'kinds', place: 'cliff', count: 4 }, pay: 100 },
  { from: 'suna', after: 27, wish: { what: 'count', sky: 'fog', count: 4 }, pay: 90 },
  { from: 'till', after: 29, wish: { what: 'fish', fish: 'pike', size: 70 }, pay: 120 },
  { from: 'ansgar', after: 31, wish: { what: 'fish', fish: 'barbel' }, pay: 110 },
  { from: 'pelle', after: 33, wish: { what: 'fish', fish: 'char', count: 2 }, pay: 120 },
  { from: 'joos', after: 37, wish: { what: 'kinds', place: 'isle', count: 4 }, pay: 140 },
  { from: 'gerde', after: 38, wish: { what: 'fish', fish: 'glimmer' }, pay: 180, gift: 'dough' },
  { from: 'hedda', after: 40, wish: { what: 'fish', fish: 'zander', size: 60 }, pay: 170 },
  { from: 'suna', after: 42, wish: { what: 'fish', fish: 'star' }, pay: 200 },
  { from: 'imke', after: 44, wish: { what: 'kinds', count: 45 }, pay: 220 },
  { from: 'till', after: 46, wish: { what: 'fish', fish: 'mossback' }, pay: 220 },
  { from: 'ansgar', after: 48, wish: { what: 'fish', fish: 'ghost' }, pay: 240 },
];
export const OPEN_LETTERS = 3;

/** From this size on a fish is a trophy, as a share of the way from usual to very big. */
export const TROPHY = 0.5;
export const trophySize = (id: FishId): number => {
  const [, usual, big] = fishOf(id).size;
  return Math.round(usual + (big - usual) * TROPHY);
};
