import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Finde mehr Paare von Meerestieren als die andere Person.',
    steps: [
      'Alle Karten liegen verdeckt. Jedes Tier gibt es genau zweimal.',
      'Du bist dran und deckst zwei Karten auf, eine nach der anderen.',
      'Zeigen beide das gleiche Tier, gehört das Paar dir und du bist gleich noch einmal dran.',
      'Sind es verschiedene Tiere, bleiben sie kurz offen, damit ihr sie euch beide merken könnt. Dann ist die andere Person dran. Mit ihrem ersten Tipp drehen sie sich wieder um.',
    ],
    win: 'Wer die meisten Paare hat, wenn alle Karten gefunden sind. Bei gleich vielen ist es unentschieden.',
    details: [
      {
        title: 'Offene Karten zudecken',
        text: 'Tippst du gleich auf eine verdeckte Karte, gehen die beiden falschen zu und deine neue geht auf. Tippst du auf eine der beiden offenen, gehen sie nur zu, und du kannst in Ruhe überlegen.',
      },
      {
        title: 'Gefundene Paare',
        text: 'Gefundene Karten bleiben liegen und tragen das Zeichen der Person, der sie gehören. So verrutscht nichts.',
      },
    ],
    options: {
      cards: {
        label: 'Karten',
        description: 'Mit 16 geht es schnell, 48 ist richtig schwer.',
        values: { '16': '16', '24': '24', '36': '36', '48': '48' },
      },
    },
    errors: { openCard: 'Diese Karte ist schon offen.' },
  },
  en: {
    goal: 'Find more pairs of sea animals than the other person.',
    steps: [
      'All cards lie face down. Every animal is there exactly twice.',
      'On your turn you turn over two cards, one after the other.',
      'If both show the same animal, the pair is yours and you go again right away.',
      'If they are different, they stay open for a moment so you can both remember them. Then it is the other person’s turn. With their first tap the cards turn back over.',
    ],
    win: 'Whoever has the most pairs once all cards are found. With equal pairs it is a draw.',
    details: [
      {
        title: 'Covering open cards',
        text: 'If you tap a face-down card right away, the two wrong ones close and your new one opens. If you tap one of the two open cards, they just close and you can think in peace.',
      },
      {
        title: 'Found pairs',
        text: 'Found cards stay on the table and carry the mark of the person who owns them. That way nothing moves.',
      },
    ],
    options: {
      cards: {
        label: 'Cards',
        description: '16 is quick, 48 is really hard.',
        values: { '16': '16', '24': '24', '36': '36', '48': '48' },
      },
    },
    errors: { openCard: 'This card is already open.' },
  },
};

export default texts;

/** Names in the order of ANIMALS. */
const animalsDe = [
  ...['Clownfisch', 'Oktopus', 'Seepferdchen', 'Krabbe', 'Qualle', 'Schildkröte'],
  ...['Seestern', 'Hai', 'Wal', 'Kugelfisch', 'Rochen', 'Hummer'],
  ...['Pinguin', 'Robbe', 'Delfin', 'Narwal', 'Anglerfisch', 'Schnecke'],
  ...['Muschel', 'Seeigel', 'Kalmar', 'Aal', 'Doktorfisch', 'Nautilus'],
];
const animalsEn = [
  ...['Clownfish', 'Octopus', 'Seahorse', 'Crab', 'Jellyfish', 'Turtle'],
  ...['Starfish', 'Shark', 'Whale', 'Pufferfish', 'Ray', 'Lobster'],
  ...['Penguin', 'Seal', 'Dolphin', 'Narwhal', 'Anglerfish', 'Sea snail'],
  ...['Clam', 'Sea urchin', 'Squid', 'Eel', 'Surgeonfish', 'Nautilus'],
];

export const boardTexts = {
  de: {
    animals: animalsDe,
    board: 'Karten',
    card: (row: number, col: number) => `Reihe ${row}, Karte ${col}`,
    hidden: 'verdeckt',
    foundBy: (name: string) => `gefunden von ${name}`,
    pair: (name: string, animal: string) => `${name} hat ein Paar: ${animal}. Gleich noch einmal!`,
    noPair: 'Kein Paar.',
    second: (animal: string) => `${animal}. Wo ist die zweite Karte?`,
  },
  en: {
    animals: animalsEn,
    board: 'Cards',
    card: (row: number, col: number) => `Row ${row}, card ${col}`,
    hidden: 'face down',
    foundBy: (name: string) => `found by ${name}`,
    pair: (name: string, animal: string) => `${name} has a pair: ${animal}. Go again!`,
    noPair: 'No pair.',
    second: (animal: string) => `${animal}. Where is the other one?`,
  },
};
