import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';
import { QUIET_LIMIT } from './engine';

const each = QUIET_LIMIT / 2;

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Schlag alle Steine der anderen Person oder stell sie so zu, dass kein Zug mehr geht.',
    steps: [
      'Gespielt wird nur auf den dunklen Feldern. Ein Stein zieht schräg nach vorn auf das nächste freie Feld.',
      'Steht dort ein gegnerischer Stein und das Feld dahinter ist frei, springst du darüber und nimmst ihn vom Brett. Kannst du von dort weiter schlagen, geht dein Zug weiter.',
      'Schlagen ist Pflicht. Steine, die schlagen müssen, sind markiert.',
      'Erreicht ein Stein die letzte Reihe, wird er zur Dame. Sie zieht und schlägt schräg in alle Richtungen und beliebig weit.',
    ],
    win: 'Wer die andere Person ohne Steine oder ohne möglichen Zug zurücklässt.',
    details: [
      {
        title: 'Einfache Steine',
        text: 'Sie ziehen und schlagen nur nach vorn, nie zurück.',
      },
      {
        title: 'Mehrere Möglichkeiten',
        text: 'Du darfst dir aussuchen, womit und in welche Richtung du schlägst. Es muss nicht der Weg mit den meisten Steinen sein. Einen angefangenen Weg musst du aber zu Ende schlagen.',
      },
      {
        title: 'So schlägt die Dame',
        text: 'Zwischen ihr und dem gegnerischen Stein darf beliebig viel Platz sein. Danach landet sie auf irgendeinem freien Feld dahinter. Über eigene Steine oder zwei Steine direkt hintereinander kommt sie nicht.',
      },
      {
        title: 'Geschlagene Steine',
        text: 'Sie verschwinden erst am Ende des Zuges und dürfen nicht zweimal übersprungen werden.',
      },
      {
        title: 'Neue Dame',
        text: 'Wird dein Stein zur Dame, ist dein Zug vorbei, auch wenn sie gleich weiter schlagen könnte.',
      },
      {
        title: 'Unentschieden',
        text: `Steht dieselbe Stellung zum dritten Mal auf dem Brett, ist es unentschieden. Ebenso, wenn jede Person ${each} Mal nur mit Damen gezogen hat und nichts geschlagen wurde.`,
      },
      {
        title: 'Die Zahlen neben euren Namen',
        text: 'So viele Steine und Damen habt ihr noch.',
      },
    ],
    options: {
      board: {
        label: 'Brett auf einem Handy',
        description: 'Es kann sich nach jedem Zug zur nächsten Person drehen.',
        values: { fixed: 'Bleibt', turn: 'Dreht sich' },
      },
    },
    errors: {
      mustCapture: 'Du musst schlagen. Die markierten Steine können es.',
      keepCapturing: 'Du musst weiter schlagen.',
    },
  },
  en: {
    goal: 'Capture all pieces of the other person or block them so that no move is left.',
    steps: [
      'Only the dark squares are used. A man moves diagonally forward to the next free square.',
      'If an opposing piece stands there and the square behind it is free, you jump over it and take it off the board. If you can capture again from there, your move goes on.',
      'You must capture if you can. Pieces that have to capture are marked.',
      'A man that reaches the last row becomes a king. Kings move and capture diagonally in every direction and as far as they like.',
    ],
    win: 'Whoever leaves the other person without pieces or without a possible move.',
    details: [
      {
        title: 'Men',
        text: 'They move and capture forward only, never back.',
      },
      {
        title: 'More than one way',
        text: 'You may choose which piece captures and in which direction. It does not have to be the way with the most pieces. But once you start a way, you have to capture to its end.',
      },
      {
        title: 'How a king captures',
        text: 'There may be any distance between the king and the opposing piece. It then lands on any free square behind it. It cannot pass your own pieces or two pieces right behind each other.',
      },
      {
        title: 'Captured pieces',
        text: 'They leave the board at the end of the move and cannot be jumped twice.',
      },
      {
        title: 'A new king',
        text: 'When your man becomes a king, your move is over, even if it could capture again right away.',
      },
      {
        title: 'Draw',
        text: `The game is a draw when the same position is on the board for the third time, or when each person has made ${each} moves with kings only and nothing was captured.`,
      },
      {
        title: 'The numbers next to your names',
        text: 'That is how many men and kings you have left.',
      },
    ],
    options: {
      board: {
        label: 'Board on one phone',
        description: 'It can turn to the next person after every move.',
        values: { fixed: 'Stays', turn: 'Turns' },
      },
    },
    errors: {
      mustCapture: 'You have to capture. The marked pieces can do it.',
      keepCapturing: 'You have to keep capturing.',
    },
  },
};

export default texts;

export const squareName = (square: number) =>
  `${'abcdefgh'[square % 8]}${Math.floor(square / 8) + 1}`;

export const boardTexts = {
  de: {
    board: 'Damebrett',
    light: 'helles Feld',
    empty: 'frei',
    man: 'Stein',
    king: 'Dame',
    piece: (name: string, kind: string) => `${kind} von ${name}`,
    selected: 'ausgewählt',
    mustCapture: 'muss schlagen',
    canGo: 'möglicher Zug',
    captured: 'wird geschlagen',
    last: (name: string, from: string, to: string) => `${name}: ${from} nach ${to}`,
    took: (n: number) => (n === 1 ? ', ein Stein geschlagen' : `, ${n} Steine geschlagen`),
    crowned: ', neue Dame',
    capture: (who: string | null) =>
      who === null ? 'Du musst schlagen.' : `${who} muss schlagen.`,
    drawSoon: (n: number) =>
      n === 1 ? 'Unentschieden nach diesem Zug.' : `Unentschieden in ${n} Zügen.`,
    choose: 'Wähle das nächste Feld',
    undo: 'Anders schlagen',
    reason: {
      captured: (loser: string) => `${loser} hat keine Steine mehr.`,
      blocked: (loser: string) => `${loser} kann nicht mehr ziehen.`,
      repetition: () => 'Dieselbe Stellung stand zum dritten Mal auf dem Brett.',
      quiet: () => 'Zu lange wurde nur mit Damen gezogen und nichts geschlagen.',
    },
  },
  en: {
    board: 'Checkers board',
    light: 'light square',
    empty: 'free',
    man: 'man',
    king: 'king',
    piece: (name: string, kind: string) => `${kind} of ${name}`,
    selected: 'selected',
    mustCapture: 'has to capture',
    canGo: 'possible move',
    captured: 'will be captured',
    last: (name: string, from: string, to: string) => `${name}: ${from} to ${to}`,
    took: (n: number) => (n === 1 ? ', one piece captured' : `, ${n} pieces captured`),
    crowned: ', new king',
    capture: (who: string | null) => `${who === null ? 'You have' : `${who} has`} to capture.`,
    drawSoon: (n: number) => (n === 1 ? 'Draw after this move.' : `Draw in ${n} moves.`),
    choose: 'Choose the next square',
    undo: 'Capture another way',
    reason: {
      captured: (loser: string) => `${loser} has no pieces left.`,
      blocked: (loser: string) => `${loser} cannot move any more.`,
      repetition: () => 'The same position was on the board for the third time.',
      quiet: () => 'For too long there were only king moves and nothing was captured.',
    },
  },
};
