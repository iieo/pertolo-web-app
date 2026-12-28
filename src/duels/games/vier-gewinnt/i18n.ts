import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Bring vier deiner Steine in eine Reihe: waagerecht, senkrecht oder schräg.',
    steps: [
      'Tippt abwechselnd auf eine Spalte. Dein Stein fällt nach unten auf den nächsten freien Platz.',
      'Bau an deiner Reihe und achte darauf, was die andere Person vorhat.',
      'Ist eine Spalte voll, passt dort nichts mehr hinein.',
    ],
    win: 'Wer zuerst vier in einer Reihe hat. Ist das Brett voll, endet die Runde unentschieden.',
    details: [
      {
        title: 'Mehrere Runden',
        text: 'Bei drei oder fünf Runden fangt ihr abwechselnd an. Sobald niemand mehr aufholen kann, ist Schluss.',
      },
    ],
    options: {
      bestOf: { label: 'Runden', values: { '1': '1', '3': '3', '5': '5' } },
    },
    errors: { columnFull: 'Diese Spalte ist schon voll.' },
  },
  en: {
    goal: 'Get four of your discs in a row: across, up or diagonally.',
    steps: [
      'Take turns tapping a column. Your disc drops down to the next free spot.',
      'Build your row and keep an eye on what the other person is up to.',
      'Once a column is full, nothing else fits in there.',
    ],
    win: 'Whoever gets four in a row first. If the board is full, the round is a draw.',
    details: [
      {
        title: 'More than one round',
        text: 'With three or five rounds you take turns going first. The game ends as soon as nobody can catch up.',
      },
    ],
    options: {
      bestOf: { label: 'Rounds', values: { '1': '1', '3': '3', '5': '5' } },
    },
    errors: { columnFull: 'This column is already full.' },
  },
};

export default texts;

export const boardTexts = {
  de: {
    column: (n: number) => `Spalte ${n}`,
    free: (n: number) => (n === 0 ? 'voll' : `${n} frei`),
    contents: (names: string) => `Von unten: ${names}`,
    nextRound: 'Nächste Runde',
    roundWon: (name: string) => `Runde für ${name}`,
    roundDraw: 'Diese Runde ist unentschieden',
    hint: 'Tipp auf eine Spalte',
    lastMove: (name: string, col: number, status: string) => `${name}: Spalte ${col}. ${status}`,
  },
  en: {
    column: (n: number) => `Column ${n}`,
    free: (n: number) => (n === 0 ? 'full' : `${n} free`),
    contents: (names: string) => `From the bottom: ${names}`,
    nextRound: 'Next round',
    roundWon: (name: string) => `${name} takes this round`,
    roundDraw: 'This round is a draw',
    hint: 'Tap a column',
    lastMove: (name: string, col: number, status: string) => `${name}: column ${col}. ${status}`,
  },
};
