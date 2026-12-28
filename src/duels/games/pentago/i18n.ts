import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Bring fünf deiner Kugeln in eine Reihe: waagerecht, senkrecht oder schräg.',
    steps: [
      'Leg eine Kugel in eine freie Mulde, egal wo.',
      'Dreh danach eines der vier Viertel um eine Vierteldrehung. Tipp das Viertel an und wähl die Richtung.',
      'Alle Kugeln in diesem Viertel drehen sich mit, auch die der anderen Person.',
      'Dann ist die andere Person dran. Jeder Zug besteht aus Kugel und Drehung.',
    ],
    win: 'Wer zuerst fünf in einer Reihe hat, egal ob durch die Kugel oder durch die Drehung.',
    details: [
      {
        title: 'Fünf schon vor dem Drehen',
        text: 'Liegen gleich nach deiner Kugel fünf in einer Reihe, hast du sofort gewonnen. Gedreht wird dann nicht mehr.',
      },
      {
        title: 'Für die andere Person gedreht',
        text: 'Entsteht durch deine Drehung nur eine Reihe der anderen Person, gewinnt sie. Schau also vorher genau hin.',
      },
      {
        title: 'Beide gleichzeitig',
        text: 'Haben nach einer Drehung beide fünf in einer Reihe, ist es unentschieden. Auch ein volles Brett ohne Reihe endet unentschieden.',
      },
      {
        title: 'Drehen ist Pflicht',
        text: 'Eine Drehung gehört immer dazu. Am Anfang kannst du ein leeres Viertel drehen, dann ändert sich nichts.',
      },
    ],
    errors: {
      occupied: 'In dieser Mulde liegt schon eine Kugel.',
      turnFirst: 'Dreh erst noch ein Viertel.',
      placeFirst: 'Leg zuerst eine Kugel.',
    },
  },
  en: {
    goal: 'Get five of your marbles in a row: across, up or diagonally.',
    steps: [
      'Put a marble in any free hollow.',
      'Then give one of the four quarters a quarter turn. Tap the quarter and choose the direction.',
      'All marbles in that quarter move along, those of the other person too.',
      'Now it is the other person’s turn. Every turn is a marble plus a twist.',
    ],
    win: 'Whoever has five in a row first, no matter if by the marble or by the twist.',
    details: [
      {
        title: 'Five before the twist',
        text: 'If five are in a row right after your marble, you win at once. There is no twist any more.',
      },
      {
        title: 'Twisted for the other person',
        text: 'If your twist only completes a row of the other person, they win. So look closely first.',
      },
      {
        title: 'Both at once',
        text: 'If both have five in a row after a twist, it is a draw. A full board without a row is a draw too.',
      },
      {
        title: 'You have to twist',
        text: 'A twist is always part of the turn. Early on you can twist an empty quarter, then nothing changes.',
      },
    ],
    errors: {
      occupied: 'There is already a marble in this hollow.',
      turnFirst: 'Twist a quarter first.',
      placeFirst: 'Place a marble first.',
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    quarters: ['oben links', 'oben rechts', 'unten links', 'unten rechts'],
    board: 'Spielbrett',
    lastMarble: (name: string, place: string) => `Letzte Kugel: ${name}, ${place}`,
    place: (row: number, col: number) => `Reihe ${row}, Spalte ${col}`,
    free: 'frei',
    quarter: (name: string) => `Viertel ${name}`,
    stepPlace: '1. Kugel legen',
    stepTurn: '2. Viertel drehen',
    leftShort: 'Links',
    rightShort: 'Rechts',
    left: 'Links herum',
    right: 'Rechts herum',
    statusPlace: (turn: string) => `${turn}: Kugel legen`,
    statusTurn: (turn: string) => `${turn}: Viertel antippen und drehen`,
    gift: (mover: string, winner: string) =>
      `Die Drehung von ${mover} hat die Reihe von ${winner} fertig gemacht.`,
    bothFive: 'Nach der Drehung hatten beide fünf in einer Reihe.',
    full: 'Das Brett ist voll.',
  },
  en: {
    quarters: ['top left', 'top right', 'bottom left', 'bottom right'],
    board: 'Board',
    lastMarble: (name: string, place: string) => `Last marble: ${name}, ${place}`,
    place: (row: number, col: number) => `Row ${row}, column ${col}`,
    free: 'free',
    quarter: (name: string) => `${name} quarter`,
    stepPlace: '1. Place a marble',
    stepTurn: '2. Twist a quarter',
    leftShort: 'Left',
    rightShort: 'Right',
    left: 'Left turn',
    right: 'Right turn',
    statusPlace: (turn: string) => `${turn}: place a marble`,
    statusTurn: (turn: string) => `${turn}: tap a quarter and twist it`,
    gift: (mover: string, winner: string) =>
      `The twist by ${mover} completed the row of ${winner}.`,
    bothFive: 'After the twist both had five in a row.',
    full: 'The board is full.',
  },
};
