import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';
import type { Category } from './questions';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Ihr bekommt beide genau dieselben Fragen. Wer mehr davon richtig beantwortet, gewinnt.',
    steps: [
      'Wer dran ist, sucht eins von drei Themen aus. Ihr wechselt euch damit ab.',
      'Dazu kommen drei Fragen mit je vier Antworten. Nur eine Antwort stimmt.',
      'Beantworte alle drei allein. Auf einem Handy gibst du es danach weiter, und die andere Person bekommt dieselben Fragen.',
      'Erst wenn ihr beide fertig seid, seht ihr zusammen die Lösungen.',
    ],
    win: 'Wer am Ende die meisten richtigen Antworten hat. Jede bringt einen Punkt.',
    details: [
      {
        title: 'Gleichstand',
        text: 'Habt ihr gleich viele richtige Antworten, endet das Spiel unentschieden.',
      },
      {
        title: 'Mit Zeit',
        text: 'Auf Wunsch habt ihr 20 Sekunden pro Frage. Die Zeit läuft erst, wenn du auf Los tippst. Ist sie um, zählt die Frage als falsch.',
      },
      {
        title: 'Neue Fragen',
        text: 'Dein Handy merkt sich, was schon dran war. In den nächsten Spielen kommen zuerst neue Fragen.',
      },
    ],
    options: {
      rounds: {
        label: 'Runden',
        description: 'Jede Runde hat drei Fragen.',
        values: { '2': '2', '4': '4', '6': '6' },
      },
      time: {
        label: 'Zeit pro Frage',
        values: { off: 'Ohne Zeit', '20': '20 Sekunden' },
      },
    },
    errors: { tooLate: 'Diese Frage ist schon vorbei.' },
  },
  en: {
    goal: 'You both get exactly the same questions. Whoever answers more of them correctly wins.',
    steps: [
      'Whoever’s turn it is picks one of three topics. You take turns with that.',
      'It comes with three questions and four answers each. Only one answer is right.',
      'Answer all three on your own. On one phone you then pass it on, and the other person gets the same questions.',
      'Only when both of you are done do you see the solutions together.',
    ],
    win: 'Whoever has the most right answers at the end. Each one is worth a point.',
    details: [
      {
        title: 'Same score',
        text: 'If you both have the same number of right answers, the game ends in a draw.',
      },
      {
        title: 'With a time limit',
        text: 'If you like, you get 20 seconds per question. The time only starts when you tap Go. When it’s up, the question counts as wrong.',
      },
      {
        title: 'New questions',
        text: 'Your phone remembers what you already had. The next games bring new questions first.',
      },
    ],
    options: {
      rounds: {
        label: 'Rounds',
        description: 'Each round has three questions.',
        values: { '2': '2', '4': '4', '6': '6' },
      },
      time: {
        label: 'Time per question',
        values: { off: 'No limit', '20': '20 seconds' },
      },
    },
    errors: { tooLate: 'This question is already over.' },
  },
};

export default texts;

export const CATEGORY_NAMES: Record<Locale, Record<Category, string>> = {
  de: {
    geography: 'Länder und Städte',
    nature: 'Tiere und Pflanzen',
    history: 'Geschichte',
    science: 'Wissenschaft',
    culture: 'Kunst und Bücher',
    stage: 'Musik und Film',
    sport: 'Sport und Spiel',
    food: 'Essen und Trinken',
  },
  en: {
    geography: 'Countries and Cities',
    nature: 'Animals and Plants',
    history: 'History',
    science: 'Science',
    culture: 'Art and Books',
    stage: 'Music and Film',
    sport: 'Sports and Games',
    food: 'Food and Drink',
  },
};

export const boardTexts = {
  de: {
    choose: (name: string) => `${name} sucht ein Thema aus`,
    chooseYou: 'Such ein Thema aus',
    chooseTitle: (round: number, rounds: number) => `Runde ${round} von ${rounds}: Welches Thema?`,
    waitChoose: (name: string) => `${name} sucht gerade ein Thema aus.`,
    answerLocal: (name: string, other: string) => `${name} antwortet, ${other} schaut weg`,
    answerYou: 'Welche Antwort stimmt?',
    otherDone: (name: string) => `${name} ist schon fertig`,
    waitTitle: 'Alle drei beantwortet',
    waitText: (name: string) => `Sobald ${name} fertig ist, seht ihr die Lösungen.`,
    question: (n: number, of: number) => `Frage ${n} von ${of}`,
    begin: 'Los',
    beginTitle: (seconds: number) => `Du hast ${seconds} Sekunden pro Frage`,
    beginText: 'Die Zeit läuft, sobald du auf Los tippst.',
    solution: 'So war es richtig',
    next: 'Weiter',
    nextRound: 'Nächste Runde',
    finish: 'Zum Ergebnis',
    right: 'richtig',
    wrong: 'falsch',
    timeUp: (name: string) => `${name}: Zeit abgelaufen`,
    pickedBy: (names: string) => `gewählt von ${names}`,
    overview: 'Alle Runden',
    lastRound: 'Die Lösungen der letzten Runde',
    ofThree: (name: string, n: number) => `${name}: ${n} von 3 richtig`,
  },
  en: {
    choose: (name: string) => `${name} picks a topic`,
    chooseYou: 'Pick a topic',
    chooseTitle: (round: number, rounds: number) => `Round ${round} of ${rounds}: Which topic?`,
    waitChoose: (name: string) => `${name} is picking a topic.`,
    answerLocal: (name: string, other: string) => `${name} answers, ${other} looks away`,
    answerYou: 'Which answer is right?',
    otherDone: (name: string) => `${name} is already done`,
    waitTitle: 'All three answered',
    waitText: (name: string) => `As soon as ${name} is done you’ll see the solutions.`,
    question: (n: number, of: number) => `Question ${n} of ${of}`,
    begin: 'Go',
    beginTitle: (seconds: number) => `You have ${seconds} seconds per question`,
    beginText: 'The time starts when you tap Go.',
    solution: 'The right answers',
    next: 'Next',
    nextRound: 'Next round',
    finish: 'See the result',
    right: 'right',
    wrong: 'wrong',
    timeUp: (name: string) => `${name}: time ran out`,
    pickedBy: (names: string) => `picked by ${names}`,
    overview: 'All rounds',
    lastRound: 'The answers of the last round',
    ofThree: (name: string, n: number) => `${name}: ${n} of 3 right`,
  },
} satisfies Record<Locale, unknown>;
