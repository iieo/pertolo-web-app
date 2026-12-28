import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Bring fünf deiner Steine in eine Reihe: waagerecht, senkrecht oder schräg.',
    steps: [
      'Legt abwechselnd einen Stein auf eine Kreuzung der Linien.',
      'Tipp auf die Stelle und schieb den Finger, bis der Stein richtig liegt. Auf kleinen Bildschirmen legst du ihn danach mit dem Knopf ab.',
      'Steine bleiben immer liegen. Es wird nichts verschoben und nichts geschlagen.',
      'Hat die andere Person drei in einer Reihe mit Platz an beiden Enden, halte sie lieber gleich auf.',
    ],
    win: 'Wer zuerst fünf in einer Reihe hat. Ist das Brett voll, endet das Spiel unentschieden.',
    details: [
      {
        title: 'Mehr als fünf',
        text: 'Auch sechs oder mehr in einer Reihe gewinnen. Verbotene Züge wie in manchen Turnieren gibt es hier nicht.',
      },
      {
        title: 'Wer anfängt',
        text: 'Anfangen ist ein kleiner Vorteil. Bei der Revanche beginnt deshalb die andere Person.',
      },
    ],
    options: {
      size: { label: 'Brett', values: { '13': '13 × 13', '15': '15 × 15' } },
    },
    errors: { occupied: 'Hier liegt schon ein Stein.' },
  },
  en: {
    goal: 'Get five of your stones in a row: across, up or diagonally.',
    steps: [
      'Take turns placing one stone where two lines cross.',
      'Tap the spot and slide your finger until the stone sits right. On small screens you then drop it with the button.',
      'Stones stay where they are. Nothing gets moved or captured.',
      'If the other person has three in a row with space at both ends, better stop them right away.',
    ],
    win: 'Whoever gets five in a row first. If the board is full, the game is a draw.',
    details: [
      {
        title: 'More than five',
        text: 'Six or more in a row win as well. There are no forbidden moves as in some tournaments.',
      },
      {
        title: 'Who goes first',
        text: 'Going first is a small advantage. That is why the other person begins the rematch.',
      },
    ],
    options: {
      size: { label: 'Board', values: { '13': '13 × 13', '15': '15 × 15' } },
    },
    errors: { occupied: 'There is already a stone here.' },
  },
};

export default texts;

export const boardTexts = {
  de: {
    board: 'Spielbrett',
    lastStone: (name: string, place: string) => `Letzter Stein: ${name} auf ${place}`,
    free: 'frei',
    place: 'Stein legen',
    choose: 'Tipp auf eine Kreuzung',
  },
  en: {
    board: 'Board',
    lastStone: (name: string, place: string) => `Last stone: ${name} on ${place}`,
    free: 'free',
    place: 'Place stone',
    choose: 'Tap a crossing',
  },
};
