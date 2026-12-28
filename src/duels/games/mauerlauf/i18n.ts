import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';
import { SIZE, type Wall } from './engine';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Bring deine Figur vor der anderen auf die gegenüberliegende Seite des Bretts. Mit Mauern machst du der anderen Person den Weg länger.',
    steps: [
      'Eure Figuren stehen sich gegenüber. Dein Ziel ist die Reihe ganz drüben in deiner Farbe.',
      'Ihr seid abwechselnd dran. Entweder gehst du einen Schritt, oder du baust eine Mauer.',
      'Für einen Schritt tippst du auf ein Feld mit Punkt. Es geht nach vorn, zurück oder zur Seite, aber nicht schräg und nicht durch Mauern.',
      'Für eine Mauer drückst du „Mauer bauen“. Schieb die Vorschau mit dem Finger, dreh sie und setz sie dann. Eine Mauer ist zwei Felder lang und bleibt bis zum Ende stehen.',
      'Jede Person hat 10 Mauern. Wie viele noch übrig sind, steht neben dem Namen.',
    ],
    win: 'Wer zuerst irgendein Feld der Zielreihe erreicht.',
    details: [
      {
        title: 'Niemand wird eingesperrt',
        text: 'Für jede Figur muss immer mindestens ein Weg zum Ziel offen bleiben. Eine Mauer, die den letzten Weg schließt, kannst du nicht setzen. Mauern dürfen sich auch nicht kreuzen oder überdecken.',
      },
      {
        title: 'Über die andere Figur springen',
        text: 'Steht die andere Figur direkt neben dir und ist keine Mauer dazwischen, springst du gerade über sie hinweg. Ist hinter ihr eine Mauer oder der Rand, gehst du stattdessen auf ein freies Feld links oder rechts neben ihr.',
      },
      {
        title: 'Unentschieden',
        text: 'Lauft ihr nur noch hin und her und dieselbe Stellung entsteht zum dritten Mal, ist es unentschieden. Eine neue Mauer fängt die Zählung von vorn an.',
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
      noWalls: 'Du hast keine Mauern mehr.',
      wallThere: 'Hier ist schon eine Mauer im Weg.',
      wallCloses: 'Diese Mauer würde den letzten Weg zum Ziel schließen.',
      badStep: 'Dorthin kommst du nicht. Geh auf ein Feld mit Punkt.',
    },
  },
  en: {
    goal: 'Be the first to bring your piece to the other side of the board. Walls make the way longer for the other person.',
    steps: [
      'Your pieces face each other. Your goal is the row on the far side in your colour.',
      'You take turns. Either you take one step, or you build a wall.',
      'To step, tap a square with a dot. You can go forward, back or sideways, but not diagonally and not through walls.',
      'To build, press “Build a wall”. Push the preview with your finger, turn it and then place it. A wall is two squares long and stays until the end.',
      'Each person has 10 walls. The number next to the name shows how many are left.',
    ],
    win: 'Whoever reaches any square of their goal row first.',
    details: [
      {
        title: 'Nobody gets locked in',
        text: 'Every piece must always have at least one open way to its goal. You cannot place a wall that closes the last way. Walls may not cross or overlap either.',
      },
      {
        title: 'Jumping over the other piece',
        text: 'If the other piece is right next to you with no wall between, you jump straight over it. If there is a wall or the edge behind it, you go to a free square to its left or right instead.',
      },
      {
        title: 'Draw',
        text: 'If you only walk back and forth and the same position comes up for the third time, the game is a draw. A new wall starts the count again.',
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
      noWalls: 'You have no walls left.',
      wallThere: 'Another wall is in the way here.',
      wallCloses: 'This wall would close the last way to the goal.',
      badStep: 'You cannot get there. Go to a square with a dot.',
    },
  },
};

export default texts;

const letters = (col: number) => 'abcdefghi'[col] ?? '';
export const squareName = (square: number) =>
  `${letters(square % SIZE)}${Math.floor(square / SIZE) + 1}`;

export type Side = 'up' | 'down' | 'left' | 'right';

export const boardTexts = {
  de: {
    board: 'Spielbrett',
    piece: (name: string) => `Figur von ${name}`,
    goalOf: (name: string) => `Ziel von ${name}`,
    empty: 'frei',
    canGo: 'möglicher Zug',
    wallsAt: (sides: readonly Side[]) =>
      `Mauer ${sides.map((s) => ({ up: 'oben', down: 'unten', left: 'links', right: 'rechts' })[s]).join(' und ')}`,
    stepped: (name: string) => `${name} geht einen Schritt.`,
    built: (name: string) => `${name} baut eine Mauer.`,
    hint: 'Tipp auf ein Feld mit Punkt oder bau eine Mauer.',
    hintNoWalls: 'Tipp auf ein Feld mit Punkt.',
    build: (left: number) => (left === 0 ? 'Keine Mauern mehr' : `Mauer bauen (noch\u00a0${left})`),
    turn: 'Drehen',
    place: 'Setzen',
    cancel: 'Zurück',
    preview: 'Vorschau der Mauer. Pfeiltasten schieben, R dreht, Eingabe setzt.',
    wall: ({ row, col, dir }: Wall) =>
      dir === 'h'
        ? `Waagerecht zwischen Reihe ${row + 1} und ${row + 2}, bei ${letters(col)} und ${letters(col + 1)}.`
        : `Senkrecht zwischen ${letters(col)} und ${letters(col + 1)}, bei Reihe ${row + 1} und ${row + 2}.`,
    way: (name: string, before: number, after: number) =>
      before === after
        ? `Weg von ${name}: weiter ${after} ${after === 1 ? 'Schritt' : 'Schritte'}`
        : `Weg von ${name}: ${after} statt ${before} ${before === 1 ? 'Schritt' : 'Schritte'}`,
    arrived: (name: string) => `${name} ist drüben angekommen.`,
    repeated: 'Dieselbe Stellung ist zum dritten Mal entstanden.',
  },
  en: {
    board: 'Board',
    piece: (name: string) => `piece of ${name}`,
    goalOf: (name: string) => `goal of ${name}`,
    empty: 'free',
    canGo: 'possible move',
    wallsAt: (sides: readonly Side[]) =>
      `wall ${sides.map((s) => ({ up: 'above', down: 'below', left: 'on the left', right: 'on the right' })[s]).join(' and ')}`,
    stepped: (name: string) => `${name} takes a step.`,
    built: (name: string) => `${name} builds a wall.`,
    hint: 'Tap a square with a dot or build a wall.',
    hintNoWalls: 'Tap a square with a dot.',
    build: (left: number) => (left === 0 ? 'No walls left' : `Build a wall (${left}\u00a0left)`),
    turn: 'Turn',
    place: 'Place',
    cancel: 'Back',
    preview: 'Preview of the wall. Arrow keys push it, R turns it, Enter places it.',
    wall: ({ row, col, dir }: Wall) =>
      dir === 'h'
        ? `Flat between rows ${row + 1} and ${row + 2}, at ${letters(col)} and ${letters(col + 1)}.`
        : `Upright between ${letters(col)} and ${letters(col + 1)}, at rows ${row + 1} and ${row + 2}.`,
    way: (name: string, before: number, after: number) =>
      before === after
        ? `${name}’s way: still ${after} ${after === 1 ? 'step' : 'steps'}`
        : `${name}’s way: ${after} steps instead of ${before}`,
    arrived: (name: string) => `${name} has reached the other side.`,
    repeated: 'The same position came up for the third time.',
  },
};
