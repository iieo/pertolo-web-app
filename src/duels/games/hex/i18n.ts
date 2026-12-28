import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Verbinde deine beiden Seiten mit einer durchgehenden Kette aus deinen Steinen.',
    steps: [
      'Schau, welche zwei Seiten des Bretts deine Farbe und dein Zeichen haben. Sie liegen sich gegenüber.',
      'Legt abwechselnd einen Stein auf ein freies Feld, egal wo. Steine bleiben liegen.',
      'Felder, die sich an einer Kante berühren, hängen zusammen. Die Kette darf Kurven machen.',
      'Tauschen: Nach dem allerersten Stein darf die andere Person einmal diesen Stein samt den Seiten übernehmen, statt selbst zu legen.',
    ],
    win: 'Wer zuerst seine beiden Seiten verbunden hat. Ein Unentschieden gibt es nicht.',
    details: [
      {
        title: 'Warum tauschen?',
        text: 'Wer anfängt, hat einen großen Vorteil, vor allem mit einem Stein in der Mitte. Weil getauscht werden darf, lohnt sich ein fairer erster Stein.',
      },
      {
        title: 'Was beim Tauschen passiert',
        text: 'Der erste Stein und die beiden Seiten wechseln die Farbe. Danach ist wieder dran, wer angefangen hat, jetzt mit den anderen beiden Seiten.',
      },
      {
        title: 'Warum kein Unentschieden?',
        text: 'Du kannst die andere Person nur aufhalten, indem du selbst eine Kette quer durchs Brett baust. Am Ende ist immer genau eine Kette fertig.',
      },
      {
        title: 'Ecken',
        text: 'Ein Eckfeld gehört zu beiden Seiten, die dort zusammenstoßen.',
      },
      {
        title: 'Tipp',
        text: 'Lass zwischen zwei Steinen eine Lücke mit zwei freien Feldern. Sperrt die andere Person das eine, nimmst du das andere.',
      },
    ],
    options: {
      size: { label: 'Brett', values: { '7': '7 × 7', '9': '9 × 9', '11': '11 × 11' } },
    },
    errors: {
      occupied: 'Hier liegt schon ein Stein.',
      noSwap: 'Tauschen geht nur direkt nach dem ersten Stein.',
    },
  },
  en: {
    goal: 'Connect your two sides with an unbroken chain of your stones.',
    steps: [
      'See which two sides of the board have your colour and your mark. They face each other.',
      'Take turns placing one stone on any free field. Stones stay where they are.',
      'Fields that touch along an edge are connected. The chain may bend.',
      'Swapping: after the very first stone the other person may take over that stone and its sides once, instead of placing a stone.',
    ],
    win: 'Whoever connects their two sides first. There is no draw.',
    details: [
      {
        title: 'Why swap?',
        text: 'Going first is a big advantage, above all with a stone in the middle. Because of the swap it pays to begin with a fair first stone.',
      },
      {
        title: 'What a swap does',
        text: 'The first stone and the two sides change colour. Then it is the turn of whoever began, now with the other two sides.',
      },
      {
        title: 'Why no draw?',
        text: 'You can only stop the other person by building a chain across the board yourself. In the end exactly one chain is complete.',
      },
      {
        title: 'Corners',
        text: 'A corner field belongs to both sides that meet there.',
      },
      {
        title: 'Tip',
        text: 'Leave a gap with two free fields between two stones. If the other person blocks one, you take the other.',
      },
    ],
    options: {
      size: { label: 'Board', values: { '7': '7 × 7', '9': '9 × 9', '11': '11 × 11' } },
    },
    errors: {
      occupied: 'There is already a stone here.',
      noSwap: 'You can only swap right after the first stone.',
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    board: 'Spielbrett',
    lastStone: (name: string, place: string) => `Letzter Stein: ${name} auf ${place}`,
    place: (row: number, col: number) => `Reihe ${row}, Feld ${col}`,
    free: 'frei',
    side: (name: string) => `an einer Seite von ${name}`,
    put: 'Stein legen',
    choose: 'Tipp auf ein Feld',
    swap: 'Tauschen',
    swapHint: (me: string, other: string) =>
      `Beim Tauschen bekommt ${me} den Stein und die Seiten von ${other}.`,
    swapHintYou: (other: string) =>
      `Beim Tauschen bekommst du den Stein und die Seiten von ${other}.`,
    orSwap: (turn: string) => `${turn}: Stein legen oder tauschen`,
    swapped: (name: string, turn: string) => `${name} hat Stein und Seiten getauscht. ${turn}`,
  },
  en: {
    board: 'Board',
    lastStone: (name: string, place: string) => `Last stone: ${name} on ${place}`,
    place: (row: number, col: number) => `Row ${row}, field ${col}`,
    free: 'free',
    side: (name: string) => `on a side of ${name}`,
    put: 'Place stone',
    choose: 'Tap a field',
    swap: 'Swap',
    swapHint: (me: string, other: string) =>
      `With a swap ${me} gets the stone and the sides of ${other}.`,
    swapHintYou: (other: string) => `With a swap you get the stone and the sides of ${other}.`,
    orSwap: (turn: string) => `${turn}: place a stone or swap`,
    swapped: (name: string, turn: string) => `${name} swapped stone and sides. ${turn}`,
  },
};
