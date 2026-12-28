import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Du erzählst zwei wahre Dinge und eine Lüge über dich. Findet die andere Person die Lüge?',
    steps: [
      'Schreib drei kurze Sätze über dich: zwei stimmen, einer ist gelogen. Fällt dir nichts ein, tipp auf Idee.',
      'Die andere Person schreibt auch drei Sätze. Auf einem Handy gebt ihr es dafür weiter.',
      'Dann liest du ihre Sätze in gemischter Reihenfolge und tippst auf den, den du für gelogen hältst.',
      'Lüge gefunden? Ein Punkt für dich. Daneben? Dann bekommt die andere Person den Punkt.',
    ],
    win: 'Wer nach der letzten Runde mehr Punkte hat.',
    details: [
      {
        title: 'Gute Lügen',
        text: 'Am besten klingt die Lüge ganz normal und eine Wahrheit verrückt. Schreib alle drei Sätze ähnlich lang.',
      },
      {
        title: 'Gleichstand',
        text: 'Habt ihr am Ende gleich viele Punkte, endet das Spiel unentschieden.',
      },
      {
        title: 'Wer sieht die Sätze?',
        text: 'Nur ihr beide. Auf einem Handy bleiben sie auf diesem Handy.',
      },
    ],
    options: { rounds: { label: 'Runden', values: { '1': '1', '2': '2', '3': '3' } } },
    errors: {
      tooShort: 'Jeder Satz braucht mindestens drei Zeichen.',
      tooLong: 'Ein Satz ist zu lang. Höchstens 120 Zeichen.',
      same: 'Zwei Sätze sind gleich. Schreib drei verschiedene.',
    },
  },
  en: {
    goal: 'You tell two true things and one lie about yourself. Will the other person find the lie?',
    steps: [
      'Write three short sentences about yourself: two are true, one is a lie. No idea? Tap Idea.',
      'The other person writes three sentences too. On one phone, pass it on for that.',
      'Then you read their sentences in mixed order and tap the one you think is the lie.',
      'Found the lie? A point for you. Wrong? Then the other person gets the point.',
    ],
    win: 'Whoever has more points after the last round.',
    details: [
      {
        title: 'Good lies',
        text: 'It works best when the lie sounds normal and one of the truths sounds crazy. Make all three sentences about the same length.',
      },
      {
        title: 'Same score',
        text: 'If you have the same number of points at the end, the game is a draw.',
      },
      {
        title: 'Who sees the sentences?',
        text: 'Only the two of you. On one phone they stay on that phone.',
      },
    ],
    options: { rounds: { label: 'Rounds', values: { '1': '1', '2': '2', '3': '3' } } },
    errors: {
      tooShort: 'Every sentence needs at least three characters.',
      tooLong: 'One sentence is too long. 120 characters at most.',
      same: 'Two sentences are the same. Write three different ones.',
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    writeLocal: (name: string, other: string) => `${name} schreibt, ${other} schaut weg`,
    writeYou: 'Schreib drei Sätze über dich',
    truth: (n: number) => `Wahrheit ${n}`,
    lie: 'Die Lüge',
    truthExample: 'Ich war schon mal …',
    lieExample: 'Klingt echt, stimmt aber nicht',
    idea: 'Idee',
    otherIdea: 'Andere Idee',
    done: 'Fertig',
    left: (n: number) => (n === 1 ? 'Noch 1 Zeichen' : `Noch ${n} Zeichen`),
    fillAll: 'Füll alle drei Felder aus',
    waitTitle: 'Deine drei Sätze',
    waitWrite: (name: string) => `Sobald ${name} fertig ist, ratet ihr.`,
    guessTitle: (name: string) => `Welcher Satz von ${name} ist gelogen?`,
    confirm: 'Das ist die Lüge',
    pickFirst: 'Tipp auf einen Satz',
    found: (name: string) => `${name} hat die Lüge gefunden`,
    fooled: (name: string) => `${name} ist reingefallen`,
    byAuthor: (name: string) => `Die Sätze von ${name}`,
    isLie: 'gelogen',
    isTrue: 'wahr',
    pickedBy: (name: string) => `gewählt von ${name}`,
    next: 'Weiter',
    nextRound: 'Nächste Runde',
    finish: 'Zum Ergebnis',
    solution: 'Auflösung',
    round: (n: number, of: number) => `Runde ${n} von ${of}`,
    otherWrote: (name: string) => `${name} ist schon fertig`,
    overview: 'Alle Lügen',
    lieOf: (name: string) => `Lüge von ${name}`,
  },
  en: {
    writeLocal: (name: string, other: string) => `${name} writes, ${other} looks away`,
    writeYou: 'Write three sentences about yourself',
    truth: (n: number) => `Truth ${n}`,
    lie: 'The lie',
    truthExample: 'I once went to …',
    lieExample: 'Sounds real but isn’t',
    idea: 'Idea',
    otherIdea: 'Other idea',
    done: 'Done',
    left: (n: number) => (n === 1 ? '1 character left' : `${n} characters left`),
    fillAll: 'Fill in all three fields',
    waitTitle: 'Your three sentences',
    waitWrite: (name: string) => `As soon as ${name} is done you’ll start guessing.`,
    guessTitle: (name: string) => `Which of ${name}’s sentences is the lie?`,
    confirm: 'That’s the lie',
    pickFirst: 'Tap a sentence',
    found: (name: string) => `${name} found the lie`,
    fooled: (name: string) => `${name} fell for it`,
    byAuthor: (name: string) => `${name}’s sentences`,
    isLie: 'a lie',
    isTrue: 'true',
    pickedBy: (name: string) => `picked by ${name}`,
    next: 'Next',
    nextRound: 'Next round',
    finish: 'See the result',
    solution: 'The answers',
    round: (n: number, of: number) => `Round ${n} of ${of}`,
    otherWrote: (name: string) => `${name} is already done`,
    overview: 'All lies',
    lieOf: (name: string) => `${name}’s lie`,
  },
} satisfies Record<Locale, unknown>;
