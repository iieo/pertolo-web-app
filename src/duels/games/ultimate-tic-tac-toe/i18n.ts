import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Gewinne drei kleine Bretter in einer Reihe: waagerecht, senkrecht oder schräg.',
    steps: [
      'Setzt abwechselnd euer Zeichen in ein freies Feld. Wer anfängt, darf überall hin.',
      'Dein Feld bestimmt, wo die andere Person weiterspielt. Setzt du in einem kleinen Brett oben rechts, muss sie ins Brett oben rechts.',
      'Drei Zeichen in einer Reihe gewinnen das kleine Brett.',
      'Das erlaubte Brett leuchtet. Ist das Zielbrett schon entschieden, leuchten alle offenen Bretter, und die Wahl ist frei.',
    ],
    win: 'Wer zuerst drei kleine Bretter in einer Reihe hat.',
    details: [
      {
        title: 'Volles Brett',
        text: 'Ist ein kleines Brett voll und niemand hat drei in einer Reihe, zählt es für niemanden. Es wird grau.',
      },
      {
        title: 'Unentschieden',
        text: 'Sind alle neun Bretter entschieden und niemand hat drei in einer Reihe, geht das Spiel unentschieden aus.',
      },
      {
        title: 'Tipp',
        text: 'Überleg vor jedem Zug, wohin du die andere Person schickst. Auf kleinen Bildschirmen zeigt dir der erste Tipp das Zielbrett, der Knopf setzt dann.',
      },
    ],
    errors: {
      wrongBoard: 'Hier geht es gerade nicht. Spiel im leuchtenden Brett.',
      boardDone: 'Dieses Brett ist schon entschieden.',
      occupied: 'Dieses Feld ist schon besetzt.',
    },
  },
  en: {
    goal: 'Win three small boards in a row: across, up or diagonally.',
    steps: [
      'Take turns putting your mark in a free square. Whoever starts may go anywhere.',
      'Your square decides where the other person plays next. If you mark the top right square of a small board, they must play in the top right board.',
      'Three marks in a row win the small board.',
      'The board you may play on is lit. If the target board is already decided, all open boards are lit and the choice is free.',
    ],
    win: 'Whoever has three small boards in a row first.',
    details: [
      {
        title: 'Full board',
        text: 'If a small board is full and nobody has three in a row, it counts for nobody. It turns grey.',
      },
      {
        title: 'Draw',
        text: 'If all nine boards are decided and nobody has three in a row, the game is a draw.',
      },
      {
        title: 'Tip',
        text: 'Before every move, think about where you send the other person. On small screens the first tap shows you the target board, the button then places your mark.',
      },
    ],
    errors: {
      wrongBoard: 'You can’t play here right now. Use the lit board.',
      boardDone: 'This board is already decided.',
      occupied: 'This square is already taken.',
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    places: [
      'oben links',
      'oben in der Mitte',
      'oben rechts',
      'links in der Mitte',
      'ganz in der Mitte',
      'rechts in der Mitte',
      'unten links',
      'unten in der Mitte',
      'unten rechts',
    ],
    field: 'Neun Bretter',
    lastMark: (name: string, board: string, square: string) =>
      `Zuletzt: ${name}, Brett ${board}, Feld ${square}`,
    cell: (board: string, square: string) => `Brett ${board}, Feld ${square}`,
    free: 'frei',
    blocked: 'gerade nicht erlaubt',
    won: (name: string) => `Brett gewonnen von ${name}`,
    drawn: 'Brett unentschieden',
    set: 'Setzen',
    choose: 'Tipp auf ein Feld',
    thenBoard: (name: string, board: string) => `Danach spielt ${name} im Brett ${board}.`,
    thenFree: (name: string) => `Danach hat ${name} freie Wahl.`,
    thenOver: 'Damit ist das Spiel zu Ende.',
    turnBoard: (turn: string, board: string) => `${turn}: Brett ${board}`,
    turnFree: (turn: string) => `${turn}: freie Wahl`,
  },
  en: {
    places: [
      'top left',
      'top middle',
      'top right',
      'middle left',
      'centre',
      'middle right',
      'bottom left',
      'bottom middle',
      'bottom right',
    ],
    field: 'Nine boards',
    lastMark: (name: string, board: string, square: string) =>
      `Last: ${name}, board ${board}, square ${square}`,
    cell: (board: string, square: string) => `Board ${board}, square ${square}`,
    free: 'free',
    blocked: 'not allowed right now',
    won: (name: string) => `board won by ${name}`,
    drawn: 'board drawn',
    set: 'Place mark',
    choose: 'Tap a square',
    thenBoard: (name: string, board: string) => `Then ${name} plays on the ${board} board.`,
    thenFree: (name: string) => `Then ${name} has a free choice.`,
    thenOver: 'That ends the game.',
    turnBoard: (turn: string, board: string) => `${turn}: ${board} board`,
    turnFree: (turn: string) => `${turn}: free choice`,
  },
};
