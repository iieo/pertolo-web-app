import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';
import { PLACES, QUIET_LIMIT } from './engine';

const each = QUIET_LIMIT / 2;

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Bring drei deiner Steine auf einer Linie nebeneinander. Das ist eine Mühle, und dafür nimmst du einen Stein der anderen Person vom Brett.',
    steps: [
      'Zuerst setzt ihr abwechselnd eure neun Steine auf freie Punkte.',
      'Sind alle gesetzt, schiebst du pro Zug einen Stein entlang einer Linie auf den nächsten freien Punkt.',
      'Bei jeder neuen Mühle nimmst du einen gegnerischen Stein weg. Steine, die selbst in einer Mühle stehen, sind geschützt.',
      'Mit nur noch drei Steinen darfst du springen: auf jeden freien Punkt.',
    ],
    win: 'Wer die andere Person auf zwei Steine bringt oder so einsperrt, dass sie nicht mehr ziehen kann.',
    details: [
      {
        title: 'Zwei Mühlen auf einmal',
        text: 'Auch wenn du mit einem Zug zwei Mühlen schließt, nimmst du nur einen Stein weg.',
      },
      {
        title: 'Nur noch Mühlen',
        text: 'Stehen alle gegnerischen Steine in Mühlen, darfst du doch einen davon nehmen.',
      },
      {
        title: 'Auf und zu',
        text: 'Du darfst eine Mühle öffnen und später wieder schließen. Sie zählt dann jedes Mal neu.',
      },
      {
        title: 'Unentschieden',
        text: `Das Spiel endet unentschieden, wenn dieselbe Stellung zum dritten Mal auf dem Brett steht oder wenn nach dem Setzen jede Person ${each} Mal gezogen hat, ohne dass ein Stein geschlagen wurde.`,
      },
      {
        title: 'Die Reihe neben dem Brett',
        text: 'Sie zeigt eure neun Steine: volle hast du noch zum Setzen, leere Plätze sind schon auf dem Brett, durchgestrichene sind verloren.',
      },
    ],
    errors: {
      takeFirst: 'Nimm zuerst einen gegnerischen Stein weg.',
      notTheirStone: 'Wähle einen Stein der anderen Person.',
      inMill: 'Dieser Stein steht in einer Mühle und ist geschützt.',
      occupied: 'Dieser Punkt ist besetzt.',
      placeFirst: 'Setz zuerst alle deine Steine.',
      tooFar: 'Du kannst nur auf den nächsten Punkt der Linie ziehen.',
    },
  },
  en: {
    goal: 'Get three of your stones next to each other on one line. That is a mill, and it lets you take one of the other person’s stones off the board.',
    steps: [
      'First you take turns placing your nine stones on free points.',
      'Once all are placed, you slide one stone per turn along a line to the next free point.',
      'For every new mill you take away one opposing stone. Stones that stand in a mill themselves are safe.',
      'With only three stones left you may jump to any free point.',
    ],
    win: 'Whoever brings the other person down to two stones, or shuts them in so that they cannot move.',
    details: [
      {
        title: 'Two mills at once',
        text: 'Even if one move closes two mills, you take only one stone.',
      },
      {
        title: 'Nothing but mills',
        text: 'If all opposing stones stand in mills, you may take one of them after all.',
      },
      {
        title: 'Open and close',
        text: 'You may open a mill and close it again later. It counts anew every time.',
      },
      {
        title: 'Draw',
        text: `The game is a draw when the same position is on the board for the third time, or when after placing each person has moved ${each} times without a stone being taken.`,
      },
      {
        title: 'The row next to the board',
        text: 'It shows your nine stones: full ones are still to be placed, empty spots are already on the board, crossed out ones are lost.',
      },
    ],
    errors: {
      takeFirst: 'Take an opposing stone first.',
      notTheirStone: 'Choose a stone of the other person.',
      inMill: 'This stone stands in a mill and is safe.',
      occupied: 'This point is taken.',
      placeFirst: 'Place all your stones first.',
      tooFar: 'You can only move to the next point on the line.',
    },
  },
};

export default texts;

export function pointName(at: number): string {
  const [col, row] = PLACES[at]!;
  return `${'abcdefg'[col]}${7 - row}`;
}

/** `who` is null for "you". */
type Who = string | null;

export const boardTexts = {
  de: {
    board: 'Mühlebrett',
    empty: 'frei',
    selected: 'ausgewählt',
    canTake: 'kann geschlagen werden',
    canGo: 'möglicher Zug',
    tray: (name: string, hand: number, onBoard: number, lost: number) =>
      `${name}: ${hand} zum Setzen, ${onBoard} auf dem Brett, ${lost} verloren`,
    placed: (name: string, to: string) => `${name}: ${to}`,
    moved: (name: string, from: string, to: string) => `${name}: ${from} nach ${to}`,
    took: (at: string) => `, ${at} geschlagen`,
    take: (who: Who) =>
      who === null
        ? 'Mühle! Nimm einen markierten Stein weg.'
        : `Mühle! ${who} nimmt einen markierten Stein weg.`,
    place: (who: Who, left: number) =>
      who === null ? `Setz einen Stein, noch ${left}.` : `${who} setzt, noch ${left}.`,
    move: (who: Who) => (who === null ? 'Du ziehst.' : `${who} zieht.`),
    jump: (who: Who) => (who === null ? 'Du darfst springen.' : `${who} darf springen.`),
    drawSoon: (n: number) =>
      n === 1 ? 'Unentschieden nach diesem Zug.' : `Unentschieden in ${n} Zügen.`,
    reason: {
      few: (loser: string) => `${loser} hat nur noch zwei Steine.`,
      blocked: (loser: string) => `${loser} kann keinen Stein mehr bewegen.`,
      repetition: () => 'Dieselbe Stellung stand zum dritten Mal auf dem Brett.',
      quiet: () => 'Zu lange wurde kein Stein geschlagen.',
    },
  },
  en: {
    board: 'Morris board',
    empty: 'free',
    selected: 'selected',
    canTake: 'can be taken',
    canGo: 'possible move',
    tray: (name: string, hand: number, onBoard: number, lost: number) =>
      `${name}: ${hand} to place, ${onBoard} on the board, ${lost} lost`,
    placed: (name: string, to: string) => `${name}: ${to}`,
    moved: (name: string, from: string, to: string) => `${name}: ${from} to ${to}`,
    took: (at: string) => `, took ${at}`,
    take: (who: Who) =>
      who === null
        ? 'Mill! Take one of the marked stones.'
        : `Mill! ${who} takes one of the marked stones.`,
    place: (who: Who, left: number) =>
      who === null ? `Place a stone, ${left} left.` : `${who} places, ${left} left.`,
    move: (who: Who) => (who === null ? 'Your move.' : `${who} moves.`),
    jump: (who: Who) => (who === null ? 'You may jump.' : `${who} may jump.`),
    drawSoon: (n: number) => (n === 1 ? 'Draw after this move.' : `Draw in ${n} moves.`),
    reason: {
      few: (loser: string) => `${loser} has only two stones left.`,
      blocked: (loser: string) => `${loser} cannot move any stone.`,
      repetition: () => 'The same position was on the board for the third time.',
      quiet: () => 'No stone was taken for too long.',
    },
  },
};
