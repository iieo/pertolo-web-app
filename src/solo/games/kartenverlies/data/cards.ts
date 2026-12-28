import type { CardDef, CardId, CardOwner, Rarity } from './types';

type Def = Omit<CardDef, 'name' | 'owner' | 'type' | 'rarity' | 'cost'>;
type Kind = CardDef['type'];

const make =
  (owner: CardOwner, rarity: Rarity) =>
  (type: Kind, cost: CardDef['cost'], de: string, en: string, def: Def): CardDef => ({
    name: { de, en },
    owner,
    type,
    rarity,
    cost,
    ...def,
  });

const basic = make('any', 'basic');
const runaB = make('runa', 'basic');
const runaC = make('runa', 'common');
const runaU = make('runa', 'uncommon');
const runaR = make('runa', 'rare');
const odoB = make('odo', 'basic');
const odoC = make('odo', 'common');
const odoU = make('odo', 'uncommon');
const odoR = make('odo', 'rare');
const nelaB = make('nela', 'basic');
const nelaC = make('nela', 'common');
const nelaU = make('nela', 'uncommon');
const nelaR = make('nela', 'rare');
const anyC = make('any', 'common');
const anyU = make('any', 'uncommon');
const anyR = make('any', 'rare');
const burden = make('burden', 'common');

export const CARDS: Record<CardId, CardDef> = {
  strike: basic('attack', 1, 'Hieb', 'Strike', { do: [{ k: 'hit', n: [6, 9] }] }),
  cover: basic('skill', 1, 'Deckung', 'Cover', { do: [{ k: 'guard', n: [5, 8] }] }),

  // Runa: light and embers
  wick: runaB('skill', 0, 'Docht hoch', 'Raise the Wick', {
    do: [
      { k: 'light', n: [2, 3] },
      { k: 'draw', n: 1 },
    ],
  }),
  spark: runaB('attack', 1, 'Funkenwurf', 'Spark Throw', {
    do: [
      { k: 'hit', n: [4, 5] },
      { k: 'give', s: 'burn', n: [3, 5] },
    ],
  }),
  emberRain: runaC('attack', 1, 'Glutregen', 'Ember Rain', {
    do: [
      { k: 'hit', n: 3, to: 'all' },
      { k: 'give', s: 'burn', n: [2, 4], to: 'all' },
    ],
  }),
  flare: runaC('attack', 1, 'Aufflammen', 'Flare Up', {
    do: [
      { k: 'light', n: 2 },
      { k: 'hit', n: [8, 11] },
    ],
  }),
  singe: runaC('skill', 1, 'Versengen', 'Singe', { do: [{ k: 'give', s: 'burn', n: [5, 7] }] }),
  warmGlow: runaC('skill', 1, 'Warmer Schein', 'Warm Glow', {
    do: [
      { k: 'guard', n: [6, 8] },
      { k: 'when', if: 'bright', do: [{ k: 'guard', n: [4, 5] }] },
    ],
  }),
  beam: runaC('attack', 1, 'Blendstrahl', 'Dazzling Beam', {
    do: [
      { k: 'hit', n: [6, 9] },
      { k: 'give', s: 'dazzle', n: 1 },
    ],
  }),
  oilSplash: runaC('skill', 0, 'Ölspritzer', 'Oil Splash', {
    do: [
      { k: 'give', s: 'burn', n: [2, 3] },
      { k: 'give', s: 'crack', n: 1 },
    ],
  }),
  lampOil: runaC('skill', 0, 'Lampenöl', 'Lamp Oil', {
    do: [
      { k: 'light', n: [3, 4] },
      { k: 'guard', n: [3, 5] },
    ],
  }),
  candles: runaC('attack', 1, 'Kerzenwurf', 'Candle Toss', {
    do: [{ k: 'hit', n: 3, times: [3, 4], to: 'random' }],
  }),
  torchSweep: runaU('attack', 2, 'Fackelschwung', 'Torch Sweep', {
    do: [
      { k: 'hit', n: [9, 12], to: 'all' },
      { k: 'when', if: 'bright', do: [{ k: 'give', s: 'burn', n: [3, 4], to: 'all' }] },
    ],
  }),
  beacon: runaU('attack', 2, 'Leuchtfeuer', 'Beacon', {
    do: [{ k: 'hit', n: [8, 10], per: { of: 'light', n: [2, 3] } }],
  }),
  jet: runaU('attack', 1, 'Stichflamme', 'Jet of Flame', {
    do: [
      { k: 'hit', n: [7, 9] },
      { k: 'spend', light: 3, do: [{ k: 'hit', n: [10, 14] }] },
    ],
  }),
  stoke: runaU('skill', [1, 0], 'Schüren', 'Stoke', {
    do: [{ k: 'double', what: 'burn' }],
    gone: true,
  }),
  hearth: runaU('power', 1, 'Herdfeuer', 'Hearth', {
    on: [
      {
        on: 'turnStart',
        do: [
          { k: 'light', n: 1 },
          { k: 'guard', n: [4, 6] },
        ],
      },
    ],
  }),
  trail: runaU('power', 1, 'Glutspur', 'Ember Trail', {
    on: [{ on: 'attack', do: [{ k: 'give', s: 'burn', n: [2, 3] }] }],
  }),
  ashCloak: runaU('skill', 1, 'Aschemantel', 'Ash Cloak', {
    do: [
      { k: 'guard', n: [6, 9] },
      { k: 'give', s: 'weary', n: 1, to: 'all' },
    ],
    wave: 1,
  }),
  fireflies: runaU('skill', 0, 'Glühwurmglas', 'Firefly Jar', {
    do: [
      { k: 'light', n: [1, 2] },
      { k: 'breath', n: 1 },
      { k: 'draw', n: [0, 1] },
    ],
    gone: true,
    wave: 3,
  }),
  firestorm: runaR('attack', 2, 'Feuersturm', 'Firestorm', {
    do: [
      { k: 'hit', n: [6, 8], to: 'all' },
      { k: 'give', s: 'burn', n: [6, 9], to: 'all' },
    ],
  }),
  littleSun: runaR('power', [2, 1], 'Kleine Sonne', 'Little Sun', { mods: { brightHit: 3 } }),
  burnOut: runaR('skill', [1, 0], 'Ausbrennen', 'Burn Out', { do: [{ k: 'burst' }], wave: 5 }),
  daybreak: runaR('skill', [2, 1], 'Morgenrot', 'Daybreak', {
    do: [
      { k: 'lightTo', n: 10 },
      { k: 'heal', n: 6 },
      { k: 'give', s: 'dazzle', n: 1, to: 'all' },
    ],
    gone: true,
    wave: 7,
  }),

  // Odo: guard and heavy blows
  cornerstone: odoB('skill', 1, 'Grundstein', 'Cornerstone', {
    do: [
      { k: 'guard', n: [4, 6] },
      { k: 'give', s: 'masonry', n: [2, 3], to: 'me' },
    ],
  }),
  sledge: odoB('attack', 2, 'Vorschlaghammer', 'Sledgehammer', {
    do: [
      { k: 'hit', n: [12, 16] },
      { k: 'give', s: 'crack', n: [2, 3] },
    ],
  }),
  brick: odoC('attack', 1, 'Ziegelwurf', 'Brick Throw', {
    do: [
      { k: 'hit', n: [6, 8] },
      { k: 'guard', n: [5, 7] },
    ],
  }),
  ram: odoC('attack', [1, 0], 'Schulterstoß', 'Shoulder Ram', {
    do: [{ k: 'hit', n: 0, per: { of: 'guard', n: 1 } }],
  }),
  mortar: odoC('skill', 1, 'Mörtel', 'Mortar', {
    do: [
      { k: 'guard', n: [8, 11] },
      { k: 'when', if: 'unhurt', do: [{ k: 'draw', n: 1 }] },
    ],
  }),
  rubble: odoC('attack', 1, 'Geröll', 'Rubble', {
    do: [
      { k: 'hit', n: [6, 8], to: 'all' },
      { k: 'guard', n: [2, 4] },
    ],
  }),
  brace: odoC('skill', 1, 'Abstützen', 'Brace', {
    do: [
      { k: 'guard', n: [6, 8] },
      { k: 'give', s: 'thorns', n: [1, 2], to: 'me' },
    ],
  }),
  knock: odoC('attack', 0, 'Klopfzeichen', 'Knock', {
    do: [
      { k: 'hit', n: [3, 5] },
      { k: 'give', s: 'crack', n: 1 },
    ],
  }),
  ashlar: odoC('skill', 2, 'Quaderstein', 'Ashlar', { do: [{ k: 'guard', n: [14, 19] }] }),
  chisel: odoC('attack', 1, 'Meißel', 'Chisel', { do: [{ k: 'hit', n: [3, 4], times: 3 }] }),
  buttress: odoU('skill', 1, 'Stützpfeiler', 'Buttress', {
    do: [
      { k: 'guard', n: [7, 10] },
      { k: 'give', s: 'firm', n: 1, to: 'me' },
    ],
  }),
  tremor: odoU('attack', 2, 'Erdstoß', 'Tremor', {
    do: [
      { k: 'hit', n: [10, 13], to: 'all' },
      { k: 'give', s: 'crack', n: [1, 2], to: 'all' },
    ],
  }),
  caveIn: odoU('attack', 3, 'Einsturz', 'Cave In', { do: [{ k: 'hit', n: [30, 40] }] }),
  ironThorns: odoU('power', 1, 'Eisendornen', 'Iron Thorns', {
    do: [{ k: 'give', s: 'thorns', n: [3, 5], to: 'me' }],
  }),
  minersLamp: odoU('skill', 1, 'Grubenlampe', 'Miner’s Lamp', {
    do: [
      { k: 'light', n: 2 },
      { k: 'guard', n: [6, 9] },
      { k: 'draw', n: 1 },
    ],
  }),
  sweat: odoU('skill', 0, 'Letzte Kraft', 'Last Strength', {
    do: [
      { k: 'lose', n: [3, 2] },
      { k: 'breath', n: [1, 2] },
    ],
    wave: 1,
  }),
  grit: odoU('power', 1, 'Zähne zusammen', 'Grit', {
    do: [{ k: 'give', s: 'might', n: [2, 3], to: 'me' }],
  }),
  wallbreaker: odoU('attack', 2, 'Mauerbrecher', 'Wallbreaker', {
    do: [
      { k: 'hit', n: [12, 15] },
      {
        k: 'when',
        if: 'cracked',
        do: [
          { k: 'breath', n: 1 },
          { k: 'draw', n: [1, 2] },
        ],
      },
    ],
    wave: 3,
  }),
  bastion: odoR('power', [3, 2], 'Bollwerk', 'Bastion', { mods: { keepGuard: 1 } }),
  cathedral: odoR('power', 2, 'Dombau', 'Cathedral', {
    on: [{ on: 'turnStart', do: [{ k: 'give', s: 'masonry', n: [1, 2], to: 'me' }] }],
    wave: 5,
  }),
  lastWall: odoR('skill', 2, 'Letzte Mauer', 'Last Wall', {
    do: [{ k: 'guard', n: [28, 38] }],
    gone: true,
  }),
  giantHammer: odoR('attack', 2, 'Riesenhammer', 'Giant’s Hammer', {
    do: [{ k: 'hit', n: [12, 14], per: { of: 'masonry', n: [2, 3] } }],
    wave: 7,
  }),

  // Nela: darkness and many small cards
  shutter: nelaB('skill', 0, 'Abblenden', 'Shutter', {
    do: [
      { k: 'light', n: -3 },
      { k: 'give', s: 'veil', n: 1, to: 'me' },
      { k: 'draw', n: [0, 1] },
    ],
  }),
  darkBlade: nelaB('attack', 1, 'Schattenklinge', 'Shadow Blade', {
    do: [
      { k: 'hit', n: [5, 7] },
      { k: 'when', if: 'dark', do: [{ k: 'hit', n: [4, 6] }] },
    ],
  }),
  dagger: nelaC('attack', 0, 'Dolchstich', 'Dagger', { do: [{ k: 'hit', n: [4, 7] }] }),
  twinStab: nelaC('attack', 1, 'Doppelstich', 'Twin Stab', {
    do: [{ k: 'hit', n: [4, 6], times: 2 }],
  }),
  duck: nelaC('skill', 1, 'Wegducken', 'Duck Away', {
    do: [
      { k: 'guard', n: [7, 10] },
      { k: 'when', if: 'dark', do: [{ k: 'draw', n: 1 }] },
    ],
  }),
  feint: nelaC('skill', 0, 'Finte', 'Feint', {
    do: [
      { k: 'give', s: 'weary', n: 1 },
      { k: 'guard', n: [2, 5] },
    ],
  }),
  smoke: nelaC('skill', 1, 'Rauchkugel', 'Smoke Ball', {
    do: [
      { k: 'light', n: -2 },
      { k: 'give', s: 'veil', n: 1, to: 'me' },
      { k: 'guard', n: [5, 8] },
    ],
  }),
  pickpocket: nelaC('attack', 1, 'Taschendieb', 'Pickpocket', {
    do: [
      { k: 'hit', n: [8, 11] },
      { k: 'gold', n: [4, 7] },
    ],
    gone: true,
  }),
  scurry: nelaC('skill', 1, 'Huschen', 'Scurry', { do: [{ k: 'draw', n: [2, 3] }] }),
  pincer: nelaC('attack', 1, 'In die Zange', 'Pincer', {
    do: [
      { k: 'hit', n: [6, 8] },
      { k: 'when', if: { chain: 2 }, do: [{ k: 'hit', n: [6, 8] }] },
    ],
  }),
  shadowStep: nelaU('skill', 1, 'Schattenschritt', 'Shadow Step', {
    do: [
      { k: 'give', s: 'veil', n: [1, 2], to: 'me' },
      { k: 'when', if: 'dark', do: [{ k: 'breath', n: 1 }] },
    ],
  }),
  flurry: nelaU('attack', 1, 'Klingenwirbel', 'Flurry of Blades', {
    do: [{ k: 'hit', n: [3, 4], timesPlayed: true }],
  }),
  ambush: nelaU('attack', 2, 'Hinterhalt', 'Ambush', {
    do: [
      { k: 'hit', n: [12, 16] },
      {
        k: 'when',
        if: 'dark',
        do: [
          { k: 'give', s: 'crack', n: 1 },
          { k: 'give', s: 'weary', n: 1 },
        ],
      },
    ],
  }),
  coolHead: nelaU('skill', 0, 'Kühler Kopf', 'Cool Head', {
    do: [
      { k: 'breath', n: 1 },
      { k: 'draw', n: [1, 2] },
    ],
    gone: true,
    wave: 1,
  }),
  nightCloak: nelaU('power', 1, 'Nachtmantel', 'Night Cloak', {
    on: [{ on: 'turnEnd', if: 'dark', do: [{ k: 'guard', n: [4, 6] }] }],
  }),
  rhythm: nelaU('power', 1, 'Im Takt', 'In Rhythm', {
    on: [{ on: 'card', every: 3, eachTurn: true, do: [{ k: 'guard', n: [4, 6] }] }],
  }),
  candleThief: nelaU('attack', 1, 'Kerzendieb', 'Candle Thief', {
    do: [
      { k: 'hit', n: [4, 6], per: { of: 'light', n: [2, 3] } },
      { k: 'lightTo', n: 0 },
    ],
    wave: 3,
  }),
  newMoon: nelaR('power', [2, 1], 'Neumond', 'New Moon', { mods: { darkHit: 3 } }),
  thousandCuts: nelaR('power', [2, 1], 'Tausend Stiche', 'Thousand Cuts', {
    on: [{ on: 'card', do: [{ k: 'drain', n: 1, to: 'all' }] }],
  }),
  vanish: nelaR('skill', 1, 'Verschwinden', 'Vanish', {
    do: [
      { k: 'lightTo', n: 0 },
      { k: 'give', s: 'veil', n: [2, 4], to: 'me' },
    ],
    gone: true,
    wave: 5,
  }),
  masterstroke: nelaR('attack', 3, 'Meisterstreich', 'Masterstroke', {
    do: [
      { k: 'hit', n: [22, 28] },
      { k: 'when', if: { chain: 3 }, do: [{ k: 'breath', n: 2 }] },
    ],
    wave: 7,
  }),

  // For everybody
  torch: anyC('skill', 0, 'Fackel', 'Torch', {
    do: [
      { k: 'light', n: [2, 3] },
      { k: 'guard', n: [2, 4] },
    ],
  }),
  stoneThrow: anyC('attack', 0, 'Steinwurf', 'Stone Throw', { do: [{ k: 'hit', n: [4, 6] }] }),
  rope: anyC('skill', 1, 'Seil', 'Rope', {
    do: [
      { k: 'guard', n: [5, 7] },
      { k: 'draw', n: 1 },
    ],
  }),
  bandage: anyC('skill', 1, 'Verband', 'Bandage', {
    do: [
      { k: 'heal', n: [3, 5] },
      { k: 'guard', n: [3, 5] },
    ],
    gone: true,
  }),
  warCry: anyC('skill', 0, 'Kampfruf', 'War Cry', {
    do: [
      { k: 'give', s: 'weary', n: 1, to: 'all' },
      { k: 'draw', n: [0, 1] },
    ],
    gone: true,
  }),
  secondWind: anyU('skill', 0, 'Durchatmen', 'Second Wind', {
    do: [{ k: 'breath', n: [1, 2] }],
    gone: true,
  }),
  net: anyU('skill', 1, 'Fangnetz', 'Net', {
    do: [
      { k: 'give', s: 'weary', n: [2, 3] },
      { k: 'give', s: 'crack', n: [1, 2] },
    ],
  }),
  oldMap: anyU('skill', [1, 0], 'Alte Karte', 'Old Map', { do: [{ k: 'draw', n: 3 }], gone: true }),
  mirrorShard: anyU('skill', 1, 'Spiegelscherbe', 'Mirror Shard', {
    do: [
      { k: 'guard', n: [6, 9] },
      { k: 'give', s: 'dazzle', n: 1, to: 'all' },
    ],
    wave: 2,
  }),
  hush: anyU('skill', 0, 'Kein Laut', 'Hush', {
    do: [{ k: 'calm' }, { k: 'guard', n: [4, 7] }],
    keep: true,
    wave: 2,
  }),
  braveHeart: anyR('power', 1, 'Mutiges Herz', 'Brave Heart', {
    do: [
      { k: 'give', s: 'footing', n: [1, 2], to: 'me' },
      { k: 'give', s: 'might', n: [1, 2], to: 'me' },
    ],
  }),
  lastOil: anyR('skill', 0, 'Letztes Öl', 'Last Oil', {
    do: [
      { k: 'lightTo', n: 10 },
      { k: 'breath', n: [1, 2] },
      { k: 'draw', n: 1 },
    ],
    gone: true,
    wave: 4,
  }),
  allIn: anyR('attack', 2, 'Alles oder nichts', 'All or Nothing', {
    do: [
      { k: 'hit', n: [20, 27] },
      { k: 'add', card: 'soot', n: 1, to: 'discard' },
    ],
    wave: 6,
  }),
  echoCave: anyR('skill', [1, 0], 'Echohöhle', 'Echo Cave', {
    do: [{ k: 'give', s: 'echo', n: 1, to: 'me' }],
    wave: 6,
  }),

  // Only in the way
  soot: burden('burden', null, 'Ruß', 'Soot', {}),
  splinter: burden('burden', null, 'Splitter', 'Splinter', { held: [{ k: 'lose', n: 2 }] }),
  doubt: burden('burden', null, 'Zweifel', 'Doubt', {
    held: [{ k: 'give', s: 'weary', n: 1, to: 'me' }],
  }),
  load: burden('burden', null, 'Alte Last', 'Old Load', {}),
  grudge: burden('burden', null, 'Groll', 'Grudge', { held: [{ k: 'lose', n: 1 }] }),
};

export const cardDef = (id: CardId): CardDef => CARDS[id]!;
/** Burdens that only last for one fight and never belong to the deck. */
export const FLEETING: readonly CardId[] = ['soot', 'splinter'];
