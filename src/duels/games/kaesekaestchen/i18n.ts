import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Schließ mehr Käsekästchen als die andere Person.',
    steps: [
      'Zieht abwechselnd eine Linie zwischen zwei Nägeln, die nebeneinander oder übereinander liegen.',
      'Wer die vierte Seite eines Kästchens zieht, bekommt es. Egal, wer die anderen drei gezogen hat.',
      'Hast du ein Kästchen geschlossen, ziehst du gleich noch eine Linie.',
      'Zieh möglichst nie die dritte Seite eines Kästchens. Sonst schnappt es sich die andere Person.',
    ],
    win: 'Wer die meisten Kästchen hat, wenn alle Linien gezogen sind.',
    details: [
      {
        title: 'Zwei auf einmal',
        text: 'Eine Linie kann zwei Kästchen gleichzeitig schließen. Dann gehören dir beide, und du ziehst einmal weiter.',
      },
      {
        title: 'Unentschieden',
        text: 'Das gibt es nur auf dem kleinen Brett mit 16 Kästchen. Bei 25 und 49 hat am Ende immer jemand mehr.',
      },
    ],
    options: {
      size: { label: 'Kästchen', values: { '4': '4 × 4', '5': '5 × 5', '7': '7 × 7' } },
    },
    errors: { lineTaken: 'Diese Linie gibt es schon.' },
  },
  en: {
    goal: 'Close more boxes than the other person.',
    steps: [
      'Take turns drawing a line between two nails that sit side by side or one above the other.',
      'Whoever draws the fourth side of a box gets it. It does not matter who drew the other three.',
      'If you closed a box, you draw another line right away.',
      'Try not to draw the third side of a box. Otherwise the other person grabs it.',
    ],
    win: 'Whoever has the most boxes once all lines are drawn.',
    details: [
      {
        title: 'Two at once',
        text: 'One line can close two boxes at the same time. Both are yours, and you draw one more line.',
      },
      {
        title: 'Draw',
        text: 'Only possible on the small board with 16 boxes. With 25 or 49 somebody always ends up with more.',
      },
    ],
    options: {
      size: { label: 'Boxes', values: { '4': '4 × 4', '5': '5 × 5', '7': '7 × 7' } },
    },
    errors: { lineTaken: 'This line is already there.' },
  },
};

export default texts;

export const boardTexts = {
  de: {
    board: 'Spielbrett',
    flat: (row: number, col: number) => `Waagerechte Linie, Reihe ${row}, Platz ${col}`,
    upright: (row: number, col: number) => `Senkrechte Linie, Reihe ${row}, Platz ${col}`,
    lastLine: (line: string) => `Zuletzt gezogen: ${line}`,
    free: 'frei',
    drawn: 'gezogen',
    closes: (n: number) => (n === 1 ? 'schließt ein Kästchen' : 'schließt zwei Kästchen'),
    draw: 'Linie ziehen',
    choose: 'Tipp zwischen zwei Nägel',
    again: (name: string, n: number) =>
      `${n === 1 ? 'Ein Kästchen' : 'Zwei Kästchen'}! ${name} zieht noch einmal`,
    youAgain: (n: number) => `${n === 1 ? 'Ein Kästchen' : 'Zwei Kästchen'}! Du ziehst noch einmal`,
  },
  en: {
    board: 'Board',
    flat: (row: number, col: number) => `Flat line, row ${row}, spot ${col}`,
    upright: (row: number, col: number) => `Upright line, row ${row}, spot ${col}`,
    lastLine: (line: string) => `Drawn last: ${line}`,
    free: 'free',
    drawn: 'drawn',
    closes: (n: number) => (n === 1 ? 'closes a box' : 'closes two boxes'),
    draw: 'Draw line',
    choose: 'Tap between two nails',
    again: (name: string, n: number) => `${n === 1 ? 'A box' : 'Two boxes'}! ${name} goes again`,
    youAgain: (n: number) => `${n === 1 ? 'A box' : 'Two boxes'}! You go again`,
  },
};
