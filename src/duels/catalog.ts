import { PALETTE, type GameColor } from '@/components/game/palette';

import type { Locale } from './types';

/** Every game for two. Client safe: no engines and no boards in here. */

export type DuelGroup = 'tactics' | 'chance' | 'words' | 'skill' | 'adventure';

export const DUEL_GROUPS: readonly { key: DuelGroup; title: Record<Locale, string> }[] = [
  { key: 'tactics', title: { de: 'Taktik', en: 'Tactics' } },
  { key: 'chance', title: { de: 'Würfel und Karten', en: 'Dice and cards' } },
  { key: 'words', title: { de: 'Wörter und Wissen', en: 'Words and wits' } },
  { key: 'skill', title: { de: 'Geschick', en: 'Skill' } },
  { key: 'adventure', title: { de: 'Abenteuer', en: 'Adventure' } },
];

export interface DuelInfo {
  slug: string;
  group: DuelGroup;
  title: Record<Locale, string>;
  /** Title with soft hyphens for long words in very large type. */
  shyTitle?: Partial<Record<Locale, string>>;
  description: Record<Locale, string>;
  color: GameColor;
  /** Rough length of one game. */
  minutes: number;
  /**
   * `handover`: the two see different things, so on one phone a cover screen comes before the other
   * person looks. `open`: nothing is secret.
   */
  privacy: 'open' | 'handover';
  /** Both play at the same time on one screen. The board gets both views and names the seat. */
  sharedScreen: boolean;
  /** Both may act all the time and pass the phone whenever they like (with cover screen). */
  passAnytime: boolean;
  online: boolean;
  /** Unfinished games have no tile. */
  ready: boolean;
}

type Entry = Omit<DuelInfo, 'color' | 'privacy' | 'sharedScreen' | 'passAnytime' | 'online'> & {
  /** Index in PALETTE. Even entries are dark, odd ones light, so neighbours alternate. */
  color: number;
} & Partial<Pick<DuelInfo, 'privacy' | 'sharedScreen' | 'passAnytime' | 'online'>>;

const SHY = '\u00AD';

const ENTRIES = [
  {
    slug: 'schiffe-versenken',
    group: 'tactics',
    title: { de: 'Schiffe versenken', en: 'Battleships' },
    description: {
      de: 'Versteckt eure Flotte und findet die andere.',
      en: 'Hide your fleet and hunt down the other one.',
    },
    color: 8,
    minutes: 10,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'vier-gewinnt',
    group: 'tactics',
    title: { de: 'Vier gewinnt', en: 'Four in a Row' },
    description: {
      de: 'Lasst Steine fallen, bis vier in einer Reihe liegen.',
      en: 'Drop discs until four of them line up.',
    },
    color: 1,
    minutes: 5,
    ready: true,
  },
  {
    slug: 'kaesekaestchen',
    group: 'tactics',
    title: { de: 'Käsekästchen', en: 'Dots and Boxes' },
    shyTitle: { de: `Käse${SHY}kästchen` },
    description: {
      de: 'Zieht Linien und schnappt euch die Kästchen.',
      en: 'Draw lines and grab the boxes.',
    },
    color: 0,
    minutes: 10,
    ready: true,
  },
  {
    slug: 'ultimate-tic-tac-toe',
    group: 'tactics',
    title: { de: 'Ultimate Tic-Tac-Toe', en: 'Ultimate Tic-Tac-Toe' },
    description: {
      de: 'Neun Bretter in einem. Dein Feld bestimmt das nächste Brett.',
      en: 'Nine boards in one. Your square picks the next board.',
    },
    color: 3,
    minutes: 10,
    ready: true,
  },
  {
    slug: 'muehle',
    group: 'tactics',
    title: { de: 'Mühle', en: 'Nine Men’s Morris' },
    description: {
      de: 'Drei in einer Reihe, und ein Stein fliegt raus.',
      en: 'Three in a row removes a piece.',
    },
    color: 4,
    minutes: 15,
    ready: true,
  },
  {
    slug: 'dame',
    group: 'tactics',
    title: { de: 'Dame', en: 'Checkers' },
    description: {
      de: 'Schräg ziehen, überspringen, Dame werden.',
      en: 'Move diagonally, jump over and get crowned.',
    },
    color: 5,
    minutes: 15,
    ready: true,
  },
  {
    slug: 'schach',
    group: 'tactics',
    title: { de: 'Schach', en: 'Chess' },
    description: {
      de: 'Der Klassiker mit allen Regeln, auf Wunsch mit Uhr.',
      en: 'The classic with all rules, with a clock if you like.',
    },
    color: 10,
    minutes: 30,
    ready: true,
  },
  {
    slug: 'reversi',
    group: 'tactics',
    title: { de: 'Reversi', en: 'Reversi' },
    description: {
      de: 'Schließt Steine ein und dreht sie um.',
      en: 'Trap discs and flip them over.',
    },
    color: 11,
    minutes: 15,
    ready: true,
  },
  {
    slug: 'mauerlauf',
    group: 'tactics',
    title: { de: 'Mauerlauf', en: 'Wall Race' },
    description: {
      de: 'Lauf auf die andere Seite und bau Mauern in den Weg.',
      en: 'Run to the other side and put walls in the way.',
    },
    color: 2,
    minutes: 15,
    ready: true,
  },
  {
    slug: 'gomoku',
    group: 'tactics',
    title: { de: 'Gomoku', en: 'Gomoku' },
    description: {
      de: 'Fünf in einer Reihe auf einem großen Brett.',
      en: 'Five in a row on a big board.',
    },
    color: 7,
    minutes: 10,
    ready: true,
  },
  {
    slug: 'hex',
    group: 'tactics',
    title: { de: 'Hex', en: 'Hex' },
    description: {
      de: 'Verbinde deine beiden Seiten, bevor es die andere Person schafft.',
      en: 'Connect your two sides before the other person does.',
    },
    color: 6,
    minutes: 15,
    ready: true,
  },
  {
    slug: 'mancala',
    group: 'tactics',
    title: { de: 'Mancala', en: 'Mancala' },
    description: {
      de: 'Verteilt Steine und sammelt die meisten ein.',
      en: 'Sow the stones and collect the most.',
    },
    color: 9,
    minutes: 10,
    ready: true,
  },
  {
    slug: 'pentago',
    group: 'tactics',
    title: { de: 'Pentago', en: 'Pentago' },
    description: {
      de: 'Kugel setzen, Viertel drehen, fünf in eine Reihe bringen.',
      en: 'Place a marble, twist a quarter, line up five.',
    },
    color: 0,
    minutes: 10,
    ready: true,
  },
  {
    slug: 'isola',
    group: 'tactics',
    title: { de: 'Isola', en: 'Isola' },
    description: {
      de: 'Zieh weiter und nimm der anderen Person den Boden weg.',
      en: 'Move on and take the floor away from the other person.',
    },
    color: 1,
    minutes: 10,
    ready: true,
  },
  {
    slug: 'inselreich',
    group: 'tactics',
    title: { de: 'Inselreich', en: 'Island Empire' },
    description: {
      de: 'Erobert eine Inselwelt, Gebiet für Gebiet.',
      en: 'Conquer a world of islands, one region at a time.',
    },
    color: 8,
    minutes: 15,
    ready: true,
  },
  {
    slug: 'kniffel',
    group: 'chance',
    title: { de: 'Kniffel', en: 'Five Dice' },
    description: {
      de: 'Fünf Würfel, drei Würfe, dreizehn Runden.',
      en: 'Five dice, three rolls, thirteen rounds.',
    },
    color: 5,
    minutes: 15,
    ready: true,
  },
  {
    slug: 'maexchen',
    group: 'chance',
    title: { de: 'Mäxchen', en: 'Little Max' },
    description: {
      de: 'Verdeckt würfeln, frech lügen, rechtzeitig zweifeln.',
      en: 'Roll in secret, bluff boldly and doubt in time.',
    },
    color: 0,
    minutes: 10,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'backgammon',
    group: 'chance',
    title: { de: 'Backgammon', en: 'Backgammon' },
    description: {
      de: 'Bring alle deine Steine zuerst nach Hause.',
      en: 'Bring all your checkers home first.',
    },
    color: 3,
    minutes: 20,
    ready: true,
  },
  {
    slug: 'mau-mau',
    group: 'chance',
    title: { de: 'Mau-Mau', en: 'Mau-Mau' },
    description: {
      de: 'Farbe oder Wert passt? Dann weg mit der Karte.',
      en: 'Match the suit or the rank and get rid of your cards.',
    },
    color: 10,
    minutes: 10,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'schwimmen',
    group: 'chance',
    title: { de: 'Schwimmen', en: 'Thirty-One' },
    description: {
      de: 'Tauscht Karten und kommt so nah wie möglich an 31.',
      en: 'Swap cards and get as close to 31 as you can.',
    },
    color: 11,
    minutes: 10,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'kartenduell',
    group: 'chance',
    title: { de: 'Kartenduell', en: 'Card Clash' },
    description: {
      de: 'Stellt euch ein Deck aus Meerestieren zusammen und greift an.',
      en: 'Draft a deck of sea creatures and attack.',
    },
    color: 4,
    minutes: 15,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'memory-duell',
    group: 'chance',
    title: { de: 'Memory-Duell', en: 'Memory Duel' },
    description: {
      de: 'Wer merkt sich mehr Tierpaare?',
      en: 'Who remembers more pairs of animals?',
    },
    color: 7,
    minutes: 10,
    ready: true,
  },
  {
    slug: 'wortduell',
    group: 'words',
    title: { de: 'Wortduell', en: 'Word Duel' },
    description: {
      de: 'Errate das geheime Wort, bevor deins erraten wird.',
      en: 'Crack the secret word before yours is cracked.',
    },
    color: 10,
    minutes: 10,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'galgenmaennchen',
    group: 'words',
    title: { de: 'Galgenmännchen', en: 'Hangman' },
    shyTitle: { de: `Galgen${SHY}männchen` },
    description: {
      de: 'Eine Person denkt sich ein Wort aus, die andere rät Buchstaben.',
      en: 'One person picks a word, the other guesses letters.',
    },
    color: 1,
    minutes: 10,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'mastermind',
    group: 'words',
    title: { de: 'Mastermind', en: 'Mastermind' },
    description: {
      de: 'Knack den geheimen Farbcode.',
      en: 'Crack the secret colour code.',
    },
    color: 4,
    minutes: 10,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'stadt-land-fluss',
    group: 'words',
    title: { de: 'Stadt, Land, Fluss', en: 'Categories' },
    description: {
      de: 'Ein Buchstabe, viele Felder, wenig Zeit.',
      en: 'One letter, many fields, little time.',
    },
    color: 11,
    minutes: 15,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'quizduell',
    group: 'words',
    title: { de: 'Quizduell', en: 'Quiz Duel' },
    description: {
      de: 'Dieselben Fragen für beide. Wer weiß mehr?',
      en: 'The same questions for both of you. Who knows more?',
    },
    color: 0,
    minutes: 10,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'wer-bin-ich',
    group: 'words',
    title: { de: 'Wer bin ich?', en: 'Guess Who' },
    description: {
      de: 'Frag dich durch, bis nur noch ein Gesicht übrig ist.',
      en: 'Ask questions until only one face is left.',
    },
    color: 5,
    minutes: 10,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'schaetzduell',
    group: 'words',
    title: { de: 'Schätzduell', en: 'Estimation Duel' },
    description: {
      de: 'Niemand weiß es genau. Wer liegt näher dran?',
      en: 'Nobody knows exactly. Who gets closer?',
    },
    color: 8,
    minutes: 10,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'zwei-wahrheiten',
    group: 'words',
    title: { de: 'Zwei Wahrheiten, eine Lüge', en: 'Two Truths and a Lie' },
    shyTitle: { de: `Zwei Wahr${SHY}heiten, eine Lüge` },
    description: {
      de: 'Schreib drei Sätze auf. Welcher ist gelogen?',
      en: 'Write three sentences. Which one is the lie?',
    },
    color: 7,
    minutes: 10,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'montagsmaler',
    group: 'words',
    title: { de: 'Montagsmaler', en: 'Sketch Duel' },
    shyTitle: { de: `Montags${SHY}maler` },
    description: {
      de: 'Eine Person malt, die andere rät gegen die Zeit.',
      en: 'One person draws, the other guesses against the clock.',
    },
    color: 6,
    minutes: 10,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'kennst-du-mich',
    group: 'words',
    title: { de: 'Wie gut kennst du mich?', en: 'How Well Do You Know Me?' },
    description: {
      de: 'Beantworte Fragen so, wie es die andere Person tun würde.',
      en: 'Answer questions the way the other person would.',
    },
    color: 3,
    minutes: 10,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'minigolf',
    group: 'skill',
    title: { de: 'Minigolf', en: 'Mini Golf' },
    description: {
      de: 'Ziehen, zielen, einlochen. Neun Bahnen mit Hindernissen.',
      en: 'Pull, aim and putt. Nine holes with obstacles.',
    },
    color: 10,
    minutes: 15,
    ready: true,
  },
  {
    slug: 'billard',
    group: 'skill',
    title: { de: 'Billard', en: 'Pool' },
    description: {
      de: 'Volle gegen halbe, und die Acht zum Schluss.',
      en: 'Solids against stripes, and the eight comes last.',
    },
    color: 3,
    minutes: 15,
    ready: true,
  },
  {
    slug: 'curling',
    group: 'skill',
    title: { de: 'Curling', en: 'Curling' },
    description: {
      de: 'Schieb deine Steine ins Haus und die anderen hinaus.',
      en: 'Slide your stones into the house and knock the others out.',
    },
    color: 8,
    minutes: 10,
    ready: true,
  },
  {
    slug: 'bowling',
    group: 'skill',
    title: { de: 'Bowling', en: 'Bowling' },
    description: {
      de: 'Fünf Runden, zehn Pins, hoffentlich viele Strikes.',
      en: 'Five frames, ten pins and hopefully many strikes.',
    },
    color: 5,
    minutes: 10,
    ready: true,
  },
  {
    slug: 'artillerie',
    group: 'skill',
    title: { de: 'Artillerie', en: 'Artillery' },
    description: {
      de: 'Zwei U-Boote, ein Hügel dazwischen. Winkel und Kraft entscheiden.',
      en: 'Two submarines with a hill in between. Angle and power decide.',
    },
    color: 2,
    minutes: 10,
    ready: true,
  },
  {
    slug: 'darts',
    group: 'skill',
    title: { de: 'Darts', en: 'Darts' },
    description: {
      de: 'Von 301 genau auf null.',
      en: 'From 301 down to exactly zero.',
    },
    color: 1,
    minutes: 10,
    ready: true,
  },
  {
    slug: 'elfmeter',
    group: 'skill',
    title: { de: 'Elfmeterschießen', en: 'Penalty Shootout' },
    shyTitle: { de: `Elfmeter${SHY}schießen` },
    description: {
      de: 'Schießen, halten, zittern. Beide entscheiden verdeckt.',
      en: 'Shoot, save and tremble. Both of you choose in secret.',
    },
    color: 0,
    minutes: 5,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'turmbau',
    group: 'skill',
    title: { de: 'Turmbau', en: 'Tower Building' },
    description: {
      de: 'Stapelt abwechselnd. Wer den Turm umwirft, verliert.',
      en: 'Take turns stacking. Whoever topples the tower loses.',
    },
    color: 11,
    minutes: 5,
    ready: true,
  },
  {
    slug: 'reaktionsduell',
    group: 'skill',
    title: { de: 'Reaktionsduell', en: 'Reaction Duel' },
    shyTitle: { de: `Reaktions${SHY}duell` },
    description: {
      de: 'Warten, warten, tippen. Wer zu früh drückt, verliert.',
      en: 'Wait, wait, tap. Too early loses the round.',
    },
    color: 4,
    minutes: 5,
    sharedScreen: true,
    ready: true,
  },
  {
    slug: 'air-hockey',
    group: 'skill',
    title: { de: 'Air Hockey', en: 'Air Hockey' },
    description: {
      de: 'Handy in die Mitte, jede Person nimmt eine Hälfte.',
      en: 'Phone in the middle, one half for each of you.',
    },
    color: 9,
    minutes: 5,
    sharedScreen: true,
    online: false,
    ready: true,
  },
  {
    slug: 'seeschlacht',
    group: 'adventure',
    title: { de: 'Seeschlacht der Tiere', en: 'Sea Beast Battle' },
    description: {
      de: 'Wählt drei Meerestiere und lasst sie kämpfen.',
      en: 'Pick three sea animals and let them fight.',
    },
    color: 8,
    minutes: 15,
    privacy: 'handover',
    ready: true,
  },
  {
    slug: 'bombe',
    group: 'adventure',
    title: { de: 'Bombe entschärfen', en: 'Defuse the Bomb' },
    description: {
      de: 'Gemeinsam: Eine Person sieht die Bombe, die andere die Anleitung.',
      en: 'Together: one of you sees the bomb, the other the manual.',
    },
    color: 5,
    minutes: 10,
    sharedScreen: true,
    ready: true,
  },
  {
    slug: 'fluchtraum',
    group: 'adventure',
    title: { de: 'Fluchtraum', en: 'Escape Room' },
    description: {
      de: 'Gemeinsam: Jede Person sieht andere Hinweise. Findet ihr raus?',
      en: 'Together: each of you sees different clues. Can you get out?',
    },
    color: 6,
    minutes: 20,
    privacy: 'handover',
    passAnytime: true,
    ready: true,
  },
] as const satisfies readonly Entry[];

export type DuelSlug = (typeof ENTRIES)[number]['slug'];

export const DUELS: readonly (DuelInfo & { slug: DuelSlug })[] = ENTRIES.map((entry) => ({
  privacy: 'open',
  sharedScreen: false,
  passAnytime: false,
  online: true,
  ...entry,
  color: PALETTE[entry.color]!,
}));

export function isDuelSlug(value: string): value is DuelSlug {
  return DUELS.some((duel) => duel.slug === value);
}

export function duelInfo(slug: DuelSlug): DuelInfo & { slug: DuelSlug } {
  return DUELS.find((duel) => duel.slug === slug)!;
}
