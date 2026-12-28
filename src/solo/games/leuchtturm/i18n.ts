import type { SoloTexts } from '../../kit/define';
import type { Locale } from '../../types';
import type { Dir, Light } from './engine';

const texts: Record<Locale, SoloTexts> = {
  de: {
    goal: 'Es ist Nacht auf See. Lenk den Strahl des Leuchtturms so, dass jedes Schiff Licht hat.',
    steps: [
      'Der Leuchtturm schickt einen geraden Strahl über das Wasser.',
      'Tippst du auf einen Spiegel, dreht er sich, und der Strahl biegt anders ab.',
      'Über Schiffe läuft das Licht hinweg. Felsen halten es auf.',
      'Sobald alle Schiffe leuchten, ist das Level geschafft.',
    ],
    controls:
      'Tippe auf Spiegel, Flöße und Türme mit Messingring. Mit der Tastatur gehst du mit den Pfeiltasten oder Tab zu ihnen und drückst die Eingabetaste.',
    details: [
      {
        title: 'Sterne',
        text: 'Drei Sterne gibt es für die wenigsten Züge. Das Ziel steht hinter deinen Zügen. Zwei Sterne gibt es, wenn du etwas mehr brauchst, einen Stern immer.',
      },
      {
        title: 'Tipp',
        text: 'Ein Tipp zeigt dir den nächsten guten Zug. In diesem Versuch sind dann höchstens zwei Sterne möglich.',
      },
      {
        title: 'Feste Spiegel',
        text: 'Spiegel auf einem Felsen lassen sich nicht drehen.',
      },
      {
        title: 'Halbspiegel',
        text: 'Er teilt das Licht: Ein Strahl läuft geradeaus weiter, einer biegt ab.',
      },
      {
        title: 'Buntes Glas',
        text: 'Weißes Licht nimmt die Farbe des Glases an. Buntes Licht kommt nur durch Glas derselben Farbe. Ein Schiff mit rotem Wimpel braucht rotes Licht, eines mit weißem Wimpel ist mit jedem Licht zufrieden.',
      },
      {
        title: 'Flöße',
        text: 'Ein Floß fährt zu den Pfosten an seinem Seil. Tippe auf den Platz, an den es soll.',
      },
      {
        title: 'Wale',
        text: 'Ein schlafender Wal darf kein Licht abbekommen, sonst wacht er auf.',
      },
      {
        title: 'Weiter ohne Lösung',
        text: 'Du darfst zwei Level offen lassen und später zurückkommen.',
      },
    ],
  },
  en: {
    goal: 'It is night at sea. Guide the beam of the lighthouse so that every ship has light.',
    steps: [
      'The lighthouse sends a straight beam across the water.',
      'Tap a mirror to turn it, and the beam bends the other way.',
      'Light passes over ships. Rocks stop it.',
      'As soon as every ship is lit, the level is solved.',
    ],
    controls:
      'Tap mirrors, rafts and towers with a brass ring. On a keyboard, reach them with the arrow keys or Tab and press Enter.',
    details: [
      {
        title: 'Stars',
        text: 'You get three stars for the fewest turns. The goal is shown behind your turns. A few more turns still give two stars, and one star is always yours.',
      },
      {
        title: 'Hint',
        text: 'A hint shows you the next good turn. This attempt can then earn two stars at most.',
      },
      { title: 'Fixed mirrors', text: 'Mirrors on a rock can’t be turned.' },
      {
        title: 'Half mirrors',
        text: 'They split the light: one beam goes straight on, the other one bends.',
      },
      {
        title: 'Coloured glass',
        text: 'White light takes on the colour of the glass. Coloured light only passes glass of the same colour. A ship with a red pennant needs red light, one with a white pennant is happy with any light.',
      },
      {
        title: 'Rafts',
        text: 'A raft moves to the posts along its rope. Tap the place where it should go.',
      },
      {
        title: 'Whales',
        text: 'A sleeping whale must not get any light, or it wakes up.',
      },
      {
        title: 'Skipping',
        text: 'You may leave two levels open and come back later.',
      },
    ],
  },
};

export default texts;

const de = {
  chapters: [
    { title: 'Erste Lichter', text: 'Spiegel drehen' },
    { title: 'Zwischen den Klippen', text: 'Felsen und Türme, die sich drehen' },
    { title: 'Geteiltes Licht', text: 'Halbspiegel machen aus einem Strahl zwei' },
    { title: 'Bunte Gläser', text: 'Jedes Schiff will seine Farbe' },
    { title: 'Flöße am Seil', text: 'Licht, das mitfährt' },
    { title: 'Die lange Nacht', text: 'Schlafende Wale und ein zweiter Turm' },
  ],
  teach: {
    1: 'Tippe auf den Spiegel, damit der Strahl zum Schiff biegt.',
    2: 'Der Strahl braucht beide Spiegel.',
    3: 'Licht läuft über ein Schiff hinweg weiter.',
    11: 'Felsen halten das Licht auf.',
    12: 'Der Spiegel auf dem Felsen sitzt fest.',
    16: 'Dieser Leuchtturm lässt sich drehen.',
    21: 'Ein Halbspiegel lässt einen Teil des Lichts durch.',
    31: 'Das Glas färbt den Strahl. Roter Wimpel, rotes Licht.',
    41: 'Tippe auf den freien Platz am Seil, dann fährt das Floß hin.',
    51: 'Pst. Der Wal schläft und will kein Licht.',
    53: 'Zwei Türme, zwei Strahlen.',
  } as Record<number, string>,
  level: (n: number) => `Level ${n}`,
  play: (n: number) => `Level ${n} spielen`,
  resume: (n: number) => `Level ${n} weiterspielen`,
  light: 'Licht',
  turns: 'Züge',
  lightLong: (n: number, of: number) => `${n} von ${of} Schiffen haben Licht`,
  turnsLong: (n: number, par: number) => `${n} Züge, Ziel ${par}`,
  undo: 'Zurück',
  reset: 'Neu',
  resetLong: 'Level von vorn',
  hint: 'Tipp',
  nudge: 'Kommst du nicht weiter? Ein Tipp zeigt dir den nächsten Zug.',
  whale: 'Der Wal ist wach. Er braucht Dunkelheit.',
  hintMirror: (at: string) => `Dreh den Spiegel bei ${at}.`,
  hintLamp: (at: string) => `Dreh den Leuchtturm bei ${at}.`,
  hintRaft: (at: string) => `Fahr das Floß zu ${at}.`,
  board: 'Seekarte',
  won: 'Alle Schiffe sind sicher',
  perfect: 'Besser geht es nicht.',
  better: (par: number) => `Mit ${par} ${par === 1 ? 'Zug' : 'Zügen'} gibt es drei Sterne.`,
  hinted: 'Ohne Tipp sind drei Sterne möglich.',
  allDone: 'Das war das letzte Level. Die See schläft ruhig.',
  turnCount: (n: number) => (n === 1 ? '1 Zug' : `${n} Züge`),
  dirs: ['nach rechts', 'nach unten', 'nach links', 'nach oben'] as Record<Dir, string>,
  colors: ['jedes', 'rotes', 'grünes', 'blaues'] as Record<Light, string>,
  glass: ['', 'Rotes', 'Grünes', 'Blaues'] as Record<Light, string>,
  mirror: (at: string, half: boolean, to: string) =>
    `${half ? 'Halbspiegel' : 'Spiegel'} ${at}, lenkt Licht von links ${to}. Drehen`,
  lamp: (at: string, to: string) => `Leuchtturm ${at}, leuchtet ${to}. Drehen`,
  cargo: {
    glass: ['', 'rotes Glas', 'grünes Glas', 'blaues Glas'] as Record<Light, string>,
    mirror: (half: boolean, to: string) =>
      `${half ? 'Halbspiegel' : 'Spiegel'}, lenkt Licht von links ${to}`,
  },
  raftHere: (at: string, cargo: string) =>
    `Floß ${at}, Ladung: ${cargo}. Wähle einen freien Platz am Seil`,
  raftGo: (at: string, cargo: string, to: string) =>
    `Floß ${at}, Ladung: ${cargo}. Nach ${to} fahren`,
  dock: (at: string, from: string) => `Freier Platz ${at}. Floß von ${from} hierher fahren`,
  raftHelp: 'Tippe auf einen freien Platz am Seil.',
  chart: {
    size: (cols: string, rows: number) => `Spalten A bis ${cols}, Zeilen 1 bis ${rows}.`,
    ship: (at: string, color: string, lit: boolean) =>
      `Schiff ${at}, braucht ${color} Licht, ${lit ? 'hat Licht' : 'liegt im Dunkeln'}.`,
    whale: (at: string, awake: boolean) => `Wal ${at}, ${awake ? 'wach' : 'schläft'}.`,
    raft: (at: string, cargo: string, free: string) =>
      `Floß ${at}, Ladung: ${cargo}. Freie Plätze: ${free}.`,
    rocks: (list: string) => `Felsen: ${list}.`,
    glass: (at: string, color: string) => `${color} Glas ${at}.`,
    fixed: (at: string, half: boolean, to: string) =>
      `Fester ${half ? 'Halbspiegel' : 'Spiegel'} ${at}, lenkt Licht von links ${to}.`,
    lamp: (at: string, to: string) => `Leuchtturm ${at} leuchtet ${to}.`,
    bend: (at: string, to: string) => `Bei ${at} biegt Licht ab ${to}.`,
    end: (at: string) => `Bei ${at} endet Licht.`,
    path: 'Weg des Lichts',
  },
};

export type GameTexts = typeof de;

const en: GameTexts = {
  chapters: [
    { title: 'First Lights', text: 'Turning mirrors' },
    { title: 'Between the Cliffs', text: 'Rocks, and towers that turn' },
    { title: 'Divided Light', text: 'Half mirrors make two beams out of one' },
    { title: 'Coloured Glass', text: 'Every ship wants its colour' },
    { title: 'Rafts on a Rope', text: 'Light that travels along' },
    { title: 'The Long Night', text: 'Sleeping whales and a second tower' },
  ],
  teach: {
    1: 'Tap the mirror so that the beam bends towards the ship.',
    2: 'The beam needs both mirrors.',
    3: 'Light passes over a ship and goes on.',
    11: 'Rocks stop the light.',
    12: 'The mirror on the rock can’t be turned.',
    16: 'This lighthouse can be turned.',
    21: 'A half mirror lets part of the light through.',
    31: 'Glass colours the beam. Red pennant, red light.',
    41: 'Tap the free place on the rope and the raft goes there.',
    51: 'Hush. The whale is asleep and wants no light.',
    53: 'Two towers, two beams.',
  },
  level: (n) => `Level ${n}`,
  play: (n) => `Play level ${n}`,
  resume: (n) => `Continue level ${n}`,
  light: 'Light',
  turns: 'Turns',
  lightLong: (n, of) => `${n} of ${of} ships have light`,
  turnsLong: (n, par) => `${n} turns, goal ${par}`,
  undo: 'Undo',
  reset: 'Reset',
  resetLong: 'Start this level again',
  hint: 'Hint',
  nudge: 'Stuck? A hint shows you the next move.',
  whale: 'The whale is awake. It needs darkness.',
  hintMirror: (at) => `Turn the mirror at ${at}.`,
  hintLamp: (at) => `Turn the lighthouse at ${at}.`,
  hintRaft: (at) => `Move the raft to ${at}.`,
  board: 'Sea chart',
  won: 'All ships are safe',
  perfect: 'It can’t be done better.',
  better: (par) => `${par} ${par === 1 ? 'turn earns' : 'turns earn'} three stars.`,
  hinted: 'Three stars are possible without a hint.',
  allDone: 'That was the last level. The sea sleeps quietly.',
  turnCount: (n) => (n === 1 ? '1 turn' : `${n} turns`),
  dirs: ['to the right', 'down', 'to the left', 'up'],
  colors: ['any', 'red', 'green', 'blue'],
  glass: ['', 'Red', 'Green', 'Blue'],
  mirror: (at, half, to) =>
    `${half ? 'Half mirror' : 'Mirror'} ${at}, sends light from the left ${to}. Turn it`,
  lamp: (at, to) => `Lighthouse ${at}, shines ${to}. Turn it`,
  cargo: {
    glass: ['', 'red glass', 'green glass', 'blue glass'],
    mirror: (half, to) => `${half ? 'half mirror' : 'mirror'}, sends light from the left ${to}`,
  },
  raftHere: (at, cargo) => `Raft ${at}, cargo: ${cargo}. Choose a free place on the rope`,
  raftGo: (at, cargo, to) => `Raft ${at}, cargo: ${cargo}. Move it to ${to}`,
  dock: (at, from) => `Free place ${at}. Move the raft from ${from} here`,
  raftHelp: 'Tap a free place on the rope.',
  chart: {
    size: (cols, rows) => `Columns A to ${cols}, rows 1 to ${rows}.`,
    ship: (at, color, lit) =>
      `Ship ${at}, needs ${color} light, ${lit ? 'has light' : 'is in the dark'}.`,
    whale: (at, awake) => `Whale ${at}, ${awake ? 'awake' : 'asleep'}.`,
    raft: (at, cargo, free) => `Raft ${at}, cargo: ${cargo}. Free places: ${free}.`,
    rocks: (list) => `Rocks: ${list}.`,
    glass: (at, color) => `${color} glass ${at}.`,
    fixed: (at, half, to) =>
      `Fixed ${half ? 'half mirror' : 'mirror'} ${at}, sends light from the left ${to}.`,
    lamp: (at, to) => `Lighthouse ${at} shines ${to}.`,
    bend: (at, to) => `At ${at} light bends ${to}.`,
    end: (at) => `At ${at} light ends.`,
    path: 'Path of the light',
  },
};

export const gameTexts: Record<Locale, GameTexts> = { de, en };
