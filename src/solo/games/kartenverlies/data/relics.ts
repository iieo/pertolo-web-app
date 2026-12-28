import type { HeroId, Mods, Text, Trigger } from './types';

export type RelicKind = 'starter' | 'common' | 'uncommon' | 'rare' | 'boss' | 'event';
export interface RelicDef {
  name: Text;
  /** One line about where it comes from. */
  lore: Text;
  kind: RelicKind;
  on?: readonly Trigger[];
  mods?: Mods;
  hero?: HeroId;
  wave?: number;
}
export type RelicId = string;

const relic = (
  kind: RelicKind,
  de: string,
  en: string,
  loreDe: string,
  loreEn: string,
  def: Pick<RelicDef, 'on' | 'mods' | 'hero' | 'wave'>,
): RelicDef => ({ name: { de, en }, lore: { de: loreDe, en: loreEn }, kind, ...def });

export const RELICS: Record<RelicId, RelicDef> = {
  // One per hero
  grandLantern: relic(
    'starter',
    'Großmutters Laterne',
    'Grandmother’s Lantern',
    'Das Glas hat einen Sprung. Sie leuchtet trotzdem.',
    'The glass is cracked. It shines all the same.',
    { mods: { foeBright: -2, startLight: 1, heal: 4 }, hero: 'runa' },
  ),
  trowel: relic(
    'starter',
    'Vaters Kelle',
    'Father’s Trowel',
    'Mit ihr hat er das halbe Dorf gebaut.',
    'He built half the village with it.',
    {
      on: [{ on: 'fightStart', do: [{ k: 'give', s: 'masonry', n: 3, to: 'me' }] }],
      mods: { heal: 4 },
      hero: 'odo',
    },
  ),
  moonCoin: relic(
    'starter',
    'Mondmünze',
    'Moon Coin',
    'Sie glänzt nur, wenn keiner hinsieht.',
    'It only gleams when nobody is looking.',
    { mods: { darkFree: 1 }, hero: 'nela' },
  ),

  whetstone: relic(
    'common',
    'Wetzstein',
    'Whetstone',
    'Vom Bach glatt geschliffen.',
    'Worn smooth by the brook.',
    { on: [{ on: 'fightStart', do: [{ k: 'give', s: 'might', n: 1, to: 'me' }] }] },
  ),
  snailShell: relic(
    'common',
    'Schneckenhaus',
    'Snail Shell',
    'Es rauscht darin, obwohl das Meer weit weg ist.',
    'It murmurs, though the sea is far away.',
    { on: [{ on: 'fightStart', do: [{ k: 'guard', n: 9 }] }] },
  ),
  oldBoots: relic(
    'common',
    'Eingelaufene Stiefel',
    'Worn-in Boots',
    'Sie kennen den Weg besser als du.',
    'They know the way better than you do.',
    { on: [{ on: 'fightStart', do: [{ k: 'draw', n: 2 }] }] },
  ),
  matches: relic(
    'common',
    'Trockene Zündhölzer',
    'Dry Matches',
    'Hier unten sind sie mehr wert als Silber.',
    'Down here they are worth more than silver.',
    { mods: { startLight: 2 } },
  ),
  mothPowder: relic(
    'common',
    'Lavendelsäckchen',
    'Lavender Pouch',
    'Motten können den Geruch nicht leiden.',
    'Moths cannot stand the smell.',
    { mods: { unrest: 2 } },
  ),
  purse: relic(
    'common',
    'Flicken im Beutel',
    'Mended Purse',
    'Endlich fällt nichts mehr heraus.',
    'At last nothing falls out any more.',
    { mods: { gold: 8 } },
  ),
  hedgehog: relic(
    'common',
    'Igelhandschuh',
    'Hedgehog Glove',
    'Der Igel hat ihn freiwillig hergegeben.',
    'The hedgehog gave it away of his own free will.',
    { on: [{ on: 'fightStart', do: [{ k: 'give', s: 'thorns', n: 2, to: 'me' }] }] },
  ),
  herbs: relic(
    'common',
    'Kräuterbündel',
    'Bundle of Herbs',
    'Schmeckt scheußlich, hilft aber.',
    'Tastes awful, but it helps.',
    { mods: { heal: 3 } },
  ),
  smokedGlass: relic(
    'common',
    'Rauchglas',
    'Smoked Glass',
    'Wer hindurchsieht, wird müde.',
    'Whoever looks through it grows tired.',
    { on: [{ on: 'fightStart', do: [{ k: 'give', s: 'weary', n: 1, to: 'all' }] }] },
  ),
  chalk: relic(
    'common',
    'Bröselkreide',
    'Crumbly Chalk',
    'Ein Strich zeigt, wo es am leichtesten bricht.',
    'One line shows where things break most easily.',
    { on: [{ on: 'fightStart', do: [{ k: 'give', s: 'crack', n: 2, to: 'all' }] }] },
  ),
  knucklebone: relic(
    'common',
    'Klapperknochen',
    'Rattle Bone',
    'Er zählt mit.',
    'It keeps count.',
    { on: [{ on: 'attack', every: 5, do: [{ k: 'hit', n: 8, to: 'random' }] }] },
  ),
  mossCushion: relic(
    'common',
    'Mooskissen',
    'Moss Cushion',
    'Noch ein bisschen feucht.',
    'Still a little damp.',
    { mods: { rest: 12 } },
  ),

  metronome: relic('uncommon', 'Taktstab', 'Beat Stick', 'Tock, tock, tock.', 'Tock, tock, tock.', {
    on: [{ on: 'card', every: 8, do: [{ k: 'breath', n: 1 }] }],
  }),
  blackCandle: relic(
    'uncommon',
    'Schwarze Kerze',
    'Black Candle',
    'Sie macht es dunkler.',
    'It makes things darker.',
    { on: [{ on: 'turnStart', if: 'dark', do: [{ k: 'draw', n: 1 }] }] },
  ),
  brightGlass: relic(
    'uncommon',
    'Kirchenglas',
    'Church Glass',
    'Ein Stück aus dem Fenster über der Tür.',
    'A piece of the window above the door.',
    { on: [{ on: 'turnStart', if: 'bright', do: [{ k: 'guard', n: 5 }] }] },
  ),
  ashJar: relic(
    'uncommon',
    'Aschekrug',
    'Ash Jar',
    'Aus jedem Ende wird ein Anfang.',
    'Every end becomes a beginning.',
    {
      on: [
        {
          on: 'kill',
          do: [
            { k: 'breath', n: 1 },
            { k: 'draw', n: 1 },
          ],
        },
      ],
    },
  ),
  bellows: relic(
    'uncommon',
    'Kleiner Blasebalg',
    'Small Bellows',
    'Er schnauft wie ein alter Hund.',
    'It wheezes like an old dog.',
    { on: [{ on: 'light', do: [{ k: 'give', s: 'burn', n: 2, to: 'random' }] }] },
  ),
  scarf: relic(
    'uncommon',
    'Mutters Schal',
    'Mother’s Scarf',
    'Er riecht nach Zuhause.',
    'It smells of home.',
    {
      on: [
        {
          on: 'hurt',
          once: true,
          do: [
            { k: 'draw', n: 2 },
            { k: 'guard', n: 6 },
          ],
        },
      ],
    },
  ),
  thirdBell: relic(
    'uncommon',
    'Dreischlagglocke',
    'Three-stroke Bell',
    'Beim dritten Schlag stehst du wie ein Turm.',
    'At the third stroke you stand like a tower.',
    { on: [{ on: 'turnStart', turn: 3, do: [{ k: 'guard', n: 16 }] }] },
  ),
  travelBook: relic(
    'uncommon',
    'Reisetagebuch',
    'Travel Journal',
    'Jemand war vor dir hier und hat alles aufgeschrieben.',
    'Somebody was here before you and wrote it all down.',
    { mods: { choices: 1 }, wave: 1 },
  ),
  needle: relic(
    'uncommon',
    'Kompassnadel',
    'Compass Needle',
    'Sie zeigt nach unten.',
    'It points down.',
    { on: [{ on: 'power', do: [{ k: 'draw', n: 2 }] }], wave: 2 },
  ),
  haggle: relic(
    'uncommon',
    'Schuldschein',
    'Promissory Note',
    'Der Händler wird ganz blass, wenn er ihn sieht.',
    'The trader turns pale when he sees it.',
    { mods: { cheap: 30 }, wave: 3 },
  ),
  rustyNail: relic(
    'uncommon',
    'Rostiger Nagel',
    'Rusty Nail',
    'Er hält, was er verspricht.',
    'It holds what it promises.',
    {
      on: [{ on: 'turnEnd', if: 'unhurt', do: [{ k: 'give', s: 'might', n: 1, to: 'me' }] }],
      wave: 4,
    },
  ),

  deepOil: relic(
    'rare',
    'Tiefenöl',
    'Deep Oil',
    'Es brennt langsam und riecht nach Regen.',
    'It burns slowly and smells of rain.',
    { mods: { noDecay: 1, startLight: 1 } },
  ),
  heartwood: relic(
    'rare',
    'Kernholz',
    'Heartwood',
    'Aus der Linde auf dem Dorfplatz.',
    'From the lime tree on the village square.',
    { mods: { maxHp: 14 } },
  ),
  oldCrown: relic(
    'rare',
    'Verbeulte Krone',
    'Dented Crown',
    'Sie passt nur, wenn man es eilig hat.',
    'It only fits if you are in a hurry.',
    {
      on: [
        { on: 'attack', every: 3, eachTurn: true, do: [{ k: 'give', s: 'might', n: 1, to: 'me' }] },
      ],
    },
  ),
  mirrorLantern: relic(
    'rare',
    'Spiegellaterne',
    'Mirror Lantern',
    'In ihr brennen zwei Flammen.',
    'Two flames burn inside it.',
    { mods: { burnPlus: 1 }, wave: 2 },
  ),
  spareHeart: relic(
    'rare',
    'Aufziehherz',
    'Clockwork Heart',
    'Es tickt nur ein einziges Mal.',
    'It ticks only once.',
    { mods: { revive: 30 }, wave: 4 },
  ),
  quicksilver: relic(
    'rare',
    'Quecksilberkugel',
    'Quicksilver Ball',
    'Sie rollt von allein los.',
    'It starts rolling by itself.',
    { on: [{ on: 'turnStart', do: [{ k: 'drain', n: 3, to: 'all' }] }], wave: 6 },
  ),
  featherQuill: relic(
    'rare',
    'Eulenfeder',
    'Owl Feather',
    'Leise wie die Nacht.',
    'Silent as the night.',
    { mods: { draw: 1 }, wave: 7 },
  ),

  emberCrown: relic(
    'boss',
    'Glutkrone',
    'Ember Crown',
    'Alle sehen dich kommen.',
    'Everybody sees you coming.',
    { mods: { breath: 1, foeBright: 2, startLight: 2 } },
  ),
  stoneSkin: relic(
    'boss',
    'Steinhaut',
    'Stone Skin',
    'Wer aus Stein ist, schläft nicht.',
    'Those made of stone do not sleep.',
    { mods: { breath: 1, noRest: 1 } },
  ),
  greedyChest: relic(
    'boss',
    'Gierige Schatulle',
    'Greedy Casket',
    'Sie frisst jede Münze.',
    'It eats every coin.',
    { mods: { breath: 1, noGold: 1 } },
  ),
  emptyMask: relic(
    'boss',
    'Leere Maske',
    'Empty Mask',
    'Dahinter ist viel Platz für Gedanken.',
    'There is plenty of room for thought behind it.',
    { mods: { draw: 2 } },
  ),
  blackSun: relic(
    'boss',
    'Schwarze Sonne',
    'Black Sun',
    'Sie macht aus Licht und Dunkel dasselbe.',
    'It makes light and dark the same.',
    { mods: { brightHit: 2, darkHit: 2 } },
  ),
  seventhKey: relic(
    'boss',
    'Siebter Schlüssel',
    'Seventh Key',
    'Er passt zu Türen, die es nicht mehr gibt.',
    'It fits doors that no longer exist.',
    { mods: { eliteRelic: 1, maxHp: 10 } },
  ),

  wishCoin: relic(
    'event',
    'Wunschtaler',
    'Wishing Penny',
    'Du hast ihn aus dem Brunnen geholt. Macht man nicht.',
    'You took it out of the well. One does not do that.',
    { on: [{ on: 'turnStart', turn: 1, do: [{ k: 'breath', n: 1 }] }] },
  ),
  toadTear: relic(
    'event',
    'Unkenträne',
    'Toad Tear',
    'Ein Geschenk zum Abschied.',
    'A parting gift.',
    { on: [{ on: 'turnEnd', if: 'dark', do: [{ k: 'guard', n: 4 }] }] },
  ),
  villageBread: relic('event', 'Brot vom Dorf', 'Village Bread', 'Noch warm.', 'Still warm.', {
    mods: { maxHp: 7, heal: 1 },
  }),
};

export const relicDef = (id: RelicId): RelicDef => RELICS[id]!;
