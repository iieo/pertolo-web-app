import type { Locale } from '../../types';
import type {
  Color,
  Flag,
  ObjectId,
  ShapeId,
  Statement,
  Turn,
  ValveRule,
  CaseClue,
  DateClue,
  Way,
} from './exhibits';

/** Names and sentences for everything that can be seen on a thing. */
export interface Words {
  objects: Record<ObjectId, string>;
  /** Plural after a number, for the coloured window. */
  many: Partial<Record<ObjectId, string>>;
  colors: Record<Color, string>;
  flags: Record<Flag, string>;
  shapes: Record<ShapeId, string>;
  turns: Record<Turn, string>;
  ways: Record<Way, string>;
  weekdays: readonly string[];
  onOff: Record<'on' | 'off', string>;
  riddles: Partial<Record<ObjectId, string>>;
  acrostics: Partial<Record<ObjectId, string>>;
  rhymes: Partial<Record<ObjectId, string>>;
  statement: (s: Statement) => string;
  valveRule: (r: ValveRule) => string;
  caseClue: (c: CaseClue) => string;
  date: (d: DateClue) => string;
  leg: (way: Way, n: number) => string;
  start: string;
  empty: string;
  row: (n: number) => string;
  valve: (n: number, color: string, shape: string) => string;
  short: string;
  long: string;
  clock: (name: string, time: string) => string;
  card: (name: string) => string;
  slip: (name: string, fast: number) => string;
  gear: (id: string, teeth: number) => string;
  note: (n: number, row: number, rows: number) => string;
  bell: (name: string, size: number, of: number) => string;
  full: string;
  fresh: string;
  month: (days: number, first: string) => string;
  list: (parts: string[]) => string;
  lamp: (row: number, col: number, on: boolean) => string;
  no: string;
  from: string;
  to: string;
  leaves: string;
  arrives: string;
  trip: { after: string; before: string };
  suitcase: (id: string, color: string, sticker: string, belts: number) => string;
  passenger: (n: number) => string;
  segments: (digit: number, names: string) => string;
  segment: Record<string, string>;
  window: (n: number, lit: boolean) => string;
  place: (row: number, col: number) => string;
  teeth: (n: number) => string;
  belts: (n: number) => string;
  openShut: Record<'on' | 'off', string>;
  day: (n: number) => string;
  lampAt: (row: number, col: number) => string;
}

const en = (color: string) => color.toLowerCase();

const DE_COLORS: Words['colors'] = {
  red: 'Rot',
  blue: 'Blau',
  yellow: 'Gelb',
  green: 'Grün',
  white: 'Weiß',
  violet: 'Lila',
};
/** With an ending, as in "der rote Wagen". Lila has none. */
const DE_THE: Record<Color, string> = {
  red: 'rote',
  blue: 'blaue',
  yellow: 'gelbe',
  green: 'grüne',
  white: 'weiße',
  violet: 'lila',
};
const DE_OF: Record<Color, string> = {
  red: 'roten',
  blue: 'blauen',
  yellow: 'gelben',
  green: 'grünen',
  white: 'weißen',
  violet: 'lila',
};
const DE_OBJECTS: Words['objects'] = {
  clock: 'Uhr',
  moon: 'Mond',
  star: 'Stern',
  fish: 'Fisch',
  anchor: 'Anker',
  crown: 'Krone',
  lamp: 'Lampe',
  bird: 'Vogel',
  candle: 'Kerze',
  tree: 'Baum',
  heart: 'Herz',
  key: 'Schlüssel',
};
const DE_DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const DE_NTH = ['ersten', 'zweiten', 'dritten', 'vierten'];

const EN_COLORS: Words['colors'] = {
  red: 'Red',
  blue: 'Blue',
  yellow: 'Yellow',
  green: 'Green',
  white: 'White',
  violet: 'Violet',
};
const EN_OBJECTS: Words['objects'] = {
  clock: 'Clock',
  moon: 'Moon',
  star: 'Star',
  fish: 'Fish',
  anchor: 'Anchor',
  crown: 'Crown',
  lamp: 'Lamp',
  bird: 'Bird',
  candle: 'Candle',
  tree: 'Tree',
  heart: 'Heart',
  key: 'Key',
};
const EN_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const EN_NTH = ['first', 'second', 'third', 'fourth'];

export const words: Record<Locale, Words> = {
  de: {
    objects: DE_OBJECTS,
    many: { bird: 'Vögel', fish: 'Fische', star: 'Sterne', anchor: 'Anker' },
    colors: DE_COLORS,
    flags: {
      cross: 'Kreuz',
      stripes: 'Streifen',
      dot: 'Punkt',
      halves: 'Zwei Hälften',
      checks: 'Karos',
      frame: 'Rahmen',
    },
    shapes: { round: 'rund', square: 'eckig', pointed: 'spitz' },
    turns: { left: 'links', straight: 'geradeaus', right: 'rechts' },
    ways: { up: 'oben', right: 'rechts', down: 'unten', left: 'links' },
    weekdays: DE_DAYS,
    onOff: { on: 'an', off: 'aus' },
    riddles: {
      clock: 'Sie hat ein Gesicht und Zeiger, aber keine Augen und keine Finger.',
      moon: 'Mal ist er rund, mal eine Sichel, und einmal im Monat ist er ganz weg.',
      star: 'Bei Tag steht er am Himmel, und doch sieht ihn keiner. Niemand hat ihn je angezündet.',
      fish: 'Er schläft mit offenen Augen und wird im Regen nicht nasser.',
      anchor: 'Wird er gebraucht, wirft man ihn weg. Wird er nicht gebraucht, holt man ihn zurück.',
      crown: 'Sie hat Zacken, aber sie beißt nicht. Wer sie trägt, dem gehorchen viele.',
      candle: 'Je länger sie lebt, desto kleiner wird sie.',
      tree: 'Im Sommer trägt er ein dichtes Kleid, im Winter steht er nackt da.',
      key: 'Er hat einen Bart und muss sich nie rasieren.',
      heart: 'Es klopft den ganzen Tag, aber es steht nie vor der Tür.',
    },
    acrostics: {
      clock: 'Unser Hund rennt.',
      moon: 'Morgen ohne nassen Dackel!',
      star: 'Seltsame Tiere essen rohe Nüsse.',
      fish: 'Frau Igel sucht Cousin Heinz.',
      anchor: 'Alte Nudeln kleben einfach richtig.',
      crown: 'Kleine Raben ohne Nest erfrieren.',
      lamp: 'Lasst Anna mal pünktlich essen.',
      bird: 'Viele Onkel gehen einfach los.',
      candle: 'Kater Emil raubt zehn Eier.',
      tree: 'Bitte alles unten messen.',
      heart: 'Heute essen Riesen Zwiebeln.',
    },
    rhymes: {
      clock: 'SPUR',
      moon: 'BLOND',
      star: 'KERN',
      fish: 'TISCH',
      crown: 'ZITRONE',
      lamp: 'RAMPE',
      candle: 'SCHERZE',
      anchor: 'TANKER',
      heart: 'SCHMERZ',
    },
    statement: (s) => {
      switch (s.say) {
        case 'more':
          return `Das Rad auf Achse ${s.a} hat ${s.n} Zähne mehr als das auf Achse ${s.b}.`;
        case 'double':
          return `Das Rad auf Achse ${s.a} hat doppelt so viele Zähne wie das auf Achse ${s.b}.`;
        case 'biggest':
          return `Auf Achse ${s.a} sitzt das größte der vier Räder.`;
        case 'smallest':
          return `Auf Achse ${s.a} sitzt das kleinste der vier Räder.`;
        case 'notTeeth':
          return `Das Rad mit ${s.n} Zähnen passt nicht auf Achse ${s.a}.`;
        case 'behind':
          return `Der ${DE_THE[s.x]} Wagen hängt direkt hinter dem ${DE_OF[s.y]}.`;
        case 'after':
          return `Der ${DE_THE[s.x]} Wagen fährt irgendwo hinter dem ${DE_OF[s.y]}.`;
        case 'first':
          return `Der ${DE_THE[s.x]} Wagen fährt ganz vorn.`;
        case 'last':
          return `Der ${DE_THE[s.x]} Wagen fährt ganz hinten.`;
        case 'inside':
          return `Der ${DE_THE[s.x]} Wagen fährt weder ganz vorn noch ganz hinten.`;
        case 'apart':
          return `Genau ${s.n === 1 ? 'ein Wagen steht' : `${s.n} Wagen stehen`} zwischen dem ${DE_OF[s.x]} und dem ${DE_OF[s.y]}.`;
      }
    },
    valveRule: (r) =>
      r.say === 'open'
        ? `Zuerst alle Ventile in ${DE_COLORS[r.color]} öffnen, alle anderen schließen.`
        : r.say === 'flip'
          ? `Dann jedes ${{ round: 'runde', square: 'eckige', pointed: 'spitze' }[r.shape]} Ventil umdrehen: Was offen ist, kommt zu, was zu ist, kommt auf.`
          : `Zuletzt die ganze ${['obere', 'mittlere', 'untere'][r.row]} Reihe schließen, egal wie sie steht.`,
    caseClue: (c) => {
      switch (c.is) {
        case 'color':
          return `ist ${DE_COLORS[c.color].toLowerCase()}`;
        case 'notColor':
          return `ist nicht ${DE_COLORS[c.color].toLowerCase()}`;
        case 'sticker':
          return `hat den Aufkleber ${DE_OBJECTS[c.object]}`;
        case 'notSticker':
          return `hat nicht den Aufkleber ${DE_OBJECTS[c.object]}`;
        case 'belts':
          return c.n === 1 ? 'hat einen Riemen' : `hat ${c.n} Riemen`;
      }
    },
    date: (d) =>
      d.say === 'nth'
        ? `am ${DE_NTH[d.nth - 1]} ${DE_DAYS[d.weekday]} des Monats`
        : d.say === 'afterFull'
          ? `${d.n} Tage nach Vollmond`
          : `${d.n} Tage vor Neumond`,
    leg: (way, n) =>
      `${n} ${n === 1 ? 'Feld' : 'Felder'} nach ${{ up: 'oben', right: 'rechts', down: 'unten', left: 'links' }[way]}`,
    start: 'Leuchtturm (Start)',
    empty: 'leer',
    row: (n) => `Reihe ${n}`,
    valve: (n, color, shape) => `Ventil ${n}: ${color}, ${shape}`,
    short: 'kurz',
    long: 'lang',
    clock: (name, time) => `${name}: ${time}`,
    card: (name) => `Auf der Kundenkarte: ${name}`,
    slip: (name, fast) => `${name}: geht ${Math.abs(fast)} Minuten ${fast > 0 ? 'vor' : 'nach'}`,
    gear: (id, teeth) => `Zahnrad ${id}: ${teeth} Zähne`,
    note: (n, row, rows) => `Ton ${n}: Zeile ${row} von ${rows}, von oben gezählt`,
    bell: (name, size, of) =>
      `${name}: Größe ${size}${size === 1 ? ', die kleinste' : size === of ? ', die größte' : ''}`,
    full: 'Vollmond',
    fresh: 'Neumond',
    month: (days, first) => `Der Monat hat ${days} Tage, der 1. ist ein ${first}.`,
    list: (parts) => `${parts.slice(0, -1).join(', ')} und ${parts.at(-1)}`,
    lamp: (row, col, on) => `Reihe ${row}, Lampe ${col}: ${on ? 'an' : 'aus'}`,
    no: 'Zug',
    from: 'Von',
    to: 'Nach',
    leaves: 'Ab',
    arrives: 'An',
    trip: { after: 'Abfahrt nicht vor', before: 'Ankunft spätestens' },
    suitcase: (id, color, sticker, belts) =>
      `Koffer ${id}: ${color}, Aufkleber ${sticker}, ${belts} Riemen`,
    passenger: (n) => `Person ${n}: Mein Koffer `,
    segments: (digit, names) => `Stelle ${digit}: ${names}`,
    segment: {
      a: 'oben',
      b: 'rechts oben',
      c: 'rechts unten',
      d: 'unten',
      e: 'links unten',
      f: 'links oben',
      g: 'Mitte',
    },
    window: (n, lit) => `Wagen ${n}: ${lit ? 'Licht an' : 'dunkel'}`,
    place: (row, col) => `Reihe ${row}, Spalte ${col}`,
    teeth: (n) => `${n} Zähne`,
    belts: (n) => (n === 1 ? '1 Riemen' : `${n} Riemen`),
    openShut: { on: 'auf', off: 'zu' },
    day: (n) => `Tag ${n}`,
    lampAt: (row, col) => `Reihe ${row}, Lampe ${col}`,
  },
  en: {
    objects: EN_OBJECTS,
    many: { bird: 'birds', fish: 'fish', star: 'stars', anchor: 'anchors' },
    colors: EN_COLORS,
    flags: {
      cross: 'Cross',
      stripes: 'Stripes',
      dot: 'Dot',
      halves: 'Two halves',
      checks: 'Checks',
      frame: 'Frame',
    },
    shapes: { round: 'round', square: 'square', pointed: 'pointed' },
    turns: { left: 'left', straight: 'straight on', right: 'right' },
    ways: { up: 'up', right: 'right', down: 'down', left: 'left' },
    weekdays: EN_DAYS,
    onOff: { on: 'on', off: 'off' },
    riddles: {
      clock: 'It has a face and hands, but no eyes and no fingers.',
      moon: 'Sometimes it is round, sometimes a sickle, and once a month it is gone.',
      star: 'By day it is in the sky, yet nobody sees it. And nobody ever lit it.',
      fish: 'It sleeps with open eyes, and rain never makes it any wetter.',
      anchor: 'When you need it, you throw it away. When you do not need it, you bring it back.',
      crown: 'It has points but never bites. Many obey the one who wears it.',
      candle: 'The longer it lives, the shorter it gets.',
      tree: 'In summer it wears a thick coat, in winter it stands there bare.',
      key: 'It has teeth but never eats, and it is lost without its lock.',
      heart: 'It beats all day long and never hurts anyone.',
    },
    acrostics: {
      clock: 'Cats love odd cardboard kitchens.',
      moon: 'My oven overheats nightly.',
      star: 'Seven tigers ate rice.',
      fish: 'Foxes in socks hop.',
      anchor: 'All new cooks hate old rice.',
      crown: 'Can Rita open wine now?',
      lamp: 'Let Anna make pancakes.',
      bird: 'Bears invite rabbits daily.',
      candle: 'Clever ants never drink lemonade early.',
      tree: 'Two rats eat everything.',
      heart: 'Her elephant always reads twice.',
    },
    rhymes: {
      clock: 'SOCK',
      moon: 'SPOON',
      star: 'GUITAR',
      fish: 'DISH',
      crown: 'TOWN',
      lamp: 'STAMP',
      candle: 'HANDLE',
      anchor: 'BANKER',
      heart: 'CART',
    },
    statement: (s) => {
      switch (s.say) {
        case 'more':
          return `The gear on axle ${s.a} has ${s.n} more teeth than the one on axle ${s.b}.`;
        case 'double':
          return `The gear on axle ${s.a} has twice as many teeth as the one on axle ${s.b}.`;
        case 'biggest':
          return `Axle ${s.a} holds the biggest of the four gears.`;
        case 'smallest':
          return `Axle ${s.a} holds the smallest of the four gears.`;
        case 'notTeeth':
          return `The gear with ${s.n} teeth does not fit on axle ${s.a}.`;
        case 'behind':
          return `The ${en(EN_COLORS[s.x])} wagon is directly behind the ${en(EN_COLORS[s.y])} one.`;
        case 'after':
          return `The ${en(EN_COLORS[s.x])} wagon is somewhere behind the ${en(EN_COLORS[s.y])} one.`;
        case 'first':
          return `The ${en(EN_COLORS[s.x])} wagon is at the very front.`;
        case 'last':
          return `The ${en(EN_COLORS[s.x])} wagon is at the very back.`;
        case 'inside':
          return `The ${en(EN_COLORS[s.x])} wagon is neither at the front nor at the back.`;
        case 'apart':
          return `Exactly ${s.n === 1 ? 'one wagon stands' : `${s.n} wagons stand`} between the ${en(EN_COLORS[s.x])} and the ${en(EN_COLORS[s.y])} one.`;
      }
    },
    valveRule: (r) =>
      r.say === 'open'
        ? `First open all ${en(EN_COLORS[r.color])} valves and close all others.`
        : r.say === 'flip'
          ? `Then turn every ${r.shape} valve over: what is open closes, what is closed opens.`
          : `Finally close the whole ${['top', 'middle', 'bottom'][r.row]} row, however it stands.`,
    caseClue: (c) => {
      switch (c.is) {
        case 'color':
          return `is ${en(EN_COLORS[c.color])}`;
        case 'notColor':
          return `is not ${en(EN_COLORS[c.color])}`;
        case 'sticker':
          return `has the ${en(EN_OBJECTS[c.object])} sticker`;
        case 'notSticker':
          return `does not have the ${en(EN_OBJECTS[c.object])} sticker`;
        case 'belts':
          return c.n === 1 ? 'has one strap' : `has ${c.n} straps`;
      }
    },
    date: (d) =>
      d.say === 'nth'
        ? `on the ${EN_NTH[d.nth - 1]} ${EN_DAYS[d.weekday]} of the month`
        : d.say === 'afterFull'
          ? `${d.n} days after the full moon`
          : `${d.n} days before the new moon`,
    leg: (way, n) => `${n} ${n === 1 ? 'field' : 'fields'} ${way}`,
    start: 'Lighthouse (start)',
    empty: 'empty',
    row: (n) => `Row ${n}`,
    valve: (n, color, shape) => `Valve ${n}: ${color}, ${shape}`,
    short: 'short',
    long: 'long',
    clock: (name, time) => `${name}: ${time}`,
    card: (name) => `On the customer card: ${name}`,
    slip: (name, fast) => `${name}: runs ${Math.abs(fast)} minutes ${fast > 0 ? 'fast' : 'slow'}`,
    gear: (id, teeth) => `Gear ${id}: ${teeth} teeth`,
    note: (n, row, rows) => `Note ${n}: line ${row} of ${rows}, counted from the top`,
    bell: (name, size, of) =>
      `${name}: size ${size}${size === 1 ? ', the smallest' : size === of ? ', the biggest' : ''}`,
    full: 'Full moon',
    fresh: 'New moon',
    month: (days, first) => `The month has ${days} days, the 1st is a ${first}.`,
    list: (parts) => `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`,
    lamp: (row, col, on) => `Row ${row}, lamp ${col}: ${on ? 'on' : 'off'}`,
    no: 'Train',
    from: 'From',
    to: 'To',
    leaves: 'Dep.',
    arrives: 'Arr.',
    trip: { after: 'Departure not before', before: 'Arrival no later than' },
    suitcase: (id, color, sticker, belts) =>
      `Suitcase ${id}: ${color}, ${sticker} sticker, ${belts} ${belts === 1 ? 'strap' : 'straps'}`,
    passenger: (n) => `Person ${n}: My suitcase `,
    segments: (digit, names) => `Digit ${digit}: ${names}`,
    segment: {
      a: 'top',
      b: 'upper right',
      c: 'lower right',
      d: 'bottom',
      e: 'lower left',
      f: 'upper left',
      g: 'middle',
    },
    window: (n, lit) => `Wagon ${n}: ${lit ? 'light on' : 'dark'}`,
    place: (row, col) => `row ${row}, column ${col}`,
    teeth: (n) => `${n} teeth`,
    belts: (n) => (n === 1 ? '1 strap' : `${n} straps`),
    openShut: { on: 'open', off: 'shut' },
    day: (n) => `Day ${n}`,
    lampAt: (row, col) => `Row ${row}, lamp ${col}`,
  },
};
