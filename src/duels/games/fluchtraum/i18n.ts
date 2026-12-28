import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Ihr seid zu zweit eingesperrt, aber auf zwei Seiten einer Wand. Jede Person sieht andere Dinge. Nur wenn ihr euch genau erzählt, was ihr seht, gehen die Schlösser auf.',
    steps: [
      'Tippe die Dinge in deinem Raum an und lies vor, was darauf zu sehen ist.',
      'Der Hinweis für dein Schloss ist fast immer auf der anderen Seite. Fragt einander aus!',
      'Gib die Lösung am Schloss ein. Stimmt sie, tauchen auf beiden Seiten neue Dinge auf.',
      'Kommt ihr nicht weiter, holt euch einen Hinweis. Es gibt drei Stufen, die letzte verrät die Lösung.',
    ],
    win: 'Ihr gewinnt zusammen, sobald das siebte und letzte Schloss offen ist. Verlieren könnt ihr nicht, und die Zeit läuft euch nicht davon.',
    details: [
      {
        title: 'Papier und Stift',
        text: 'Legt euch etwas zum Schreiben bereit. Manche Rätsel sind auf Papier viel leichter, vor allem, wenn ihr nur ein Handy habt.',
      },
      {
        title: 'Auf einem Handy',
        text: 'Ihr dürft das Handy jederzeit weitergeben, so oft ihr wollt. Schaut nur auf euren eigenen Raum und erzählt den Rest.',
      },
      {
        title: 'Falsche Lösung',
        text: 'Ein Schloss klemmt nach einer falschen Eingabe für ein paar Sekunden, jedes Mal etwas länger. Durchprobieren lohnt sich also nicht.',
      },
      {
        title: 'Welches Schloss zuerst?',
        text: 'Manche Schlösser siehst du schon, obwohl der Hinweis dafür noch fehlt. Unter „Hinweis“ steht immer, welches Rätsel gerade lösbar ist. Der Blick dorthin kostet nichts.',
      },
      {
        title: 'Noch einmal spielen',
        text: 'Zahlen, Zeichen und Reihenfolgen sind in jeder Runde neu. Beim nächsten Mal tauscht ihr die Seiten.',
      },
    ],
    options: {
      room: {
        label: 'Raum',
        description: 'Jeder Raum hat sieben Rätsel und dauert etwa eine Viertelstunde.',
        values: { lighthouse: 'Leuchtturm', workshop: 'Uhrmacherei', train: 'Nachtzug' },
      },
    },
    errors: { JAMMED: 'Das Schloss klemmt noch kurz.' },
  },
  en: {
    goal: 'The two of you are locked in, but on two sides of a wall. Each of you sees different things. The locks only open if you tell each other exactly what you see.',
    steps: [
      'Tap the things in your room and read out what is on them.',
      'The clue for your lock is almost always on the other side. Ask each other!',
      'Enter the solution at the lock. If it is right, new things turn up on both sides.',
      'If you are stuck, take a hint. There are three steps, the last one tells you the solution.',
    ],
    win: 'You win together as soon as the seventh and last lock is open. You cannot lose, and no time runs out.',
    details: [
      {
        title: 'Pen and paper',
        text: 'Have something to write with. Some puzzles are much easier on paper, above all if you only have one phone.',
      },
      {
        title: 'On one phone',
        text: 'You may pass the phone at any time, as often as you like. Only look at your own room and tell each other the rest.',
      },
      {
        title: 'Wrong solution',
        text: 'After a wrong answer a lock jams for a few seconds, a little longer every time. So trying everything is not worth it.',
      },
      {
        title: 'Which lock first?',
        text: 'You can already see some locks although their clue is still missing. “Hint” always shows which puzzle can be solved right now. Looking there costs nothing.',
      },
      {
        title: 'Playing again',
        text: 'Numbers, signs and orders are new in every round. Next time you swap sides.',
      },
    ],
    options: {
      room: {
        label: 'Room',
        description: 'Every room has seven puzzles and takes about a quarter of an hour.',
        values: { lighthouse: 'Lighthouse', workshop: 'Clockmaker', train: 'Night train' },
      },
    },
    errors: { JAMMED: 'The lock is still jammed.' },
  },
};

export default texts;

export interface RoomTexts {
  things: string;
  fresh: string;
  isOpen: string;
  isLocked: string;
  seal: string;
  youAre: (place: string) => string;
  entered: string;
  empty: string;
  undo: string;
  dial: (n: number) => string;
  previous: string;
  next: string;
  tryLock: string;
  jammed: (seconds: number) => string;
  hint: string;
  hints: string;
  hintIntro: string;
  takeHint: readonly [string, string, string];
  solution: string;
  close: string;
  status: {
    progress: (solved: number, total: number) => string;
    solved: (name: string) => string;
    wrong: (name: string) => string;
    hint: (name: string) => string;
  };
  result: (minutes: number, hints: number, mistakes: number) => string;
}

const de = (n: number, one: string, many: string, none: string) =>
  n === 0 ? none : n === 1 ? one : `${n} ${many}`;

export const roomTexts: Record<Locale, RoomTexts> = {
  de: {
    things: 'Dinge im Raum',
    fresh: 'Neu',
    isOpen: 'Offen',
    isLocked: 'Verschlossen',
    seal: 'Diese Ziffer steht innen.',
    youAre: (place) => `Du bist ${place}.`,
    entered: 'Eingabe',
    empty: 'leer',
    undo: 'Letzte Eingabe löschen',
    dial: (n) => `Rad ${n}`,
    previous: 'Zurück',
    next: 'Weiter',
    tryLock: 'Öffnen',
    jammed: (seconds) => `Klemmt noch ${seconds} s`,
    hint: 'Hinweis',
    hints: 'Hinweise',
    hintIntro: 'Das könnt ihr gerade lösen. Redet erst noch einmal, dann holt euch Hilfe.',
    takeHint: ['Wo müssen wir suchen?', 'Wie geht das?', 'Lösung verraten'],
    solution: 'Die Lösung:',
    close: 'Weiterspielen',
    status: {
      progress: (solved, total) => `${solved} von ${total} Schlössern offen`,
      solved: (name) => `${name}: offen!`,
      wrong: (name) => `${name}: Das war falsch.`,
      hint: (name) => `${name}: Hinweis geholt.`,
    },
    result: (minutes, hints, mistakes) =>
      `In ${de(minutes, 'einer Minute', 'Minuten', '')}, ${de(hints, 'mit einem Hinweis', 'Hinweisen', 'ohne Hinweis').replace(/^(\d)/, 'mit $1')} und ${de(mistakes, 'mit einem falschen Versuch', 'falschen Versuchen', 'ohne falschen Versuch').replace(/^(\d)/, 'mit $1')}.`,
  },
  en: {
    things: 'Things in the room',
    fresh: 'New',
    isOpen: 'Open',
    isLocked: 'Locked',
    seal: 'This digit is inside.',
    youAre: (place) => `You are ${place}.`,
    entered: 'Entered',
    empty: 'empty',
    undo: 'Delete last entry',
    dial: (n) => `Wheel ${n}`,
    previous: 'Back',
    next: 'Next',
    tryLock: 'Open',
    jammed: (seconds) => `Jammed for ${seconds} s`,
    hint: 'Hint',
    hints: 'Hints',
    hintIntro: 'This is what you can solve right now. Talk once more, then get help.',
    takeHint: ['Where do we look?', 'How does it work?', 'Tell us the solution'],
    solution: 'The solution:',
    close: 'Keep playing',
    status: {
      progress: (solved, total) => `${solved} of ${total} locks open`,
      solved: (name) => `${name}: open!`,
      wrong: (name) => `${name}: that was wrong.`,
      hint: (name) => `${name}: hint taken.`,
    },
    result: (minutes, hints, mistakes) =>
      `In ${de(minutes, 'one minute', 'minutes', '')}, with ${de(hints, 'one hint', 'hints', 'no hints')} and ${de(mistakes, 'one wrong try', 'wrong tries', 'no wrong tries')}.`,
  },
};
