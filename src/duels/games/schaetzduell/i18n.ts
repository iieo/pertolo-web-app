import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Kaum jemand kennt die genaue Zahl. Wer näher dran liegt, bekommt den Punkt.',
    steps: [
      'Ihr bekommt beide dieselbe Frage. Die Antwort ist immer eine Zahl.',
      'Schätz allein und tipp deine Zahl ein. Die andere Person sieht sie noch nicht.',
      'Auf einem Handy gibst du es danach weiter. Haben beide geschätzt, seht ihr zusammen die Lösung.',
      'Wer näher dran ist, bekommt einen Punkt. Triffst du die Zahl genau, sind es zwei.',
    ],
    win: 'Wer nach der letzten Frage die meisten Punkte hat.',
    details: [
      {
        title: 'Gleich weit weg',
        text: 'Liegt ihr beide gleich weit daneben, bekommt jede Person einen Punkt. Trefft ihr beide genau, sind es für beide zwei.',
      },
      {
        title: 'Kennt ihr die Frage schon?',
        text: 'Solange noch niemand geschätzt hat, könnt ihr eine andere Frage nehmen.',
      },
      {
        title: 'Endstand gleich',
        text: 'Bei gleich vielen Punkten endet das Spiel unentschieden.',
      },
    ],
    options: {
      rounds: { label: 'Fragen', values: { '5': '5', '10': '10', '15': '15' } },
    },
    errors: { noSwap: 'Jetzt geht das nicht mehr. Es hat schon jemand geschätzt.' },
  },
  en: {
    goal: 'Hardly anyone knows the exact number. Whoever gets closer takes the point.',
    steps: [
      'You both get the same question. The answer is always a number.',
      'Guess on your own and type in your number. The other person doesn’t see it yet.',
      'On one phone you then pass it on. Once you have both guessed, you see the answer together.',
      'Whoever is closer gets one point. Hit the exact number and you get two.',
    ],
    win: 'Whoever has the most points after the last question.',
    details: [
      {
        title: 'Equally far off',
        text: 'If you are both equally far off, each of you gets a point. If you both hit the exact number, you each get two.',
      },
      {
        title: 'Know the question already?',
        text: 'As long as nobody has guessed, you can take another question.',
      },
      {
        title: 'Same final score',
        text: 'If you have the same number of points, the game ends in a draw.',
      },
    ],
    options: {
      rounds: { label: 'Questions', values: { '5': '5', '10': '10', '15': '15' } },
    },
    errors: { noSwap: 'That’s no longer possible. Someone has already guessed.' },
  },
};

export default texts;

export const boardTexts = {
  de: {
    question: (n: number, of: number) => `Frage ${n} von ${of}`,
    guessLocal: (name: string, other: string) => `${name} schätzt, ${other} schaut weg`,
    guessYou: 'Was schätzt du?',
    otherDone: (name: string) => `${name} hat schon geschätzt`,
    input: 'Deine Schätzung',
    year: 'Jahr',
    confirm: 'So schätze ich',
    invalid: 'Das ist keine Zahl',
    remove: 'Letzte Ziffer löschen',
    clear: 'Alles löschen',
    swap: 'Andere Frage',
    waitTitle: 'Deine Schätzung steht',
    waitText: (name: string) => `Sobald ${name} geschätzt hat, seht ihr die Lösung.`,
    solution: 'Die Lösung',
    exact: 'Genau getroffen',
    off: (n: string, one: boolean) => (one ? '1 daneben' : `${n} daneben`),
    points: (n: number) => (n === 1 ? '1 Punkt' : `${n} Punkte`),
    next: 'Nächste Frage',
    finish: 'Zum Ergebnis',
    overview: 'Alle Fragen',
  },
  en: {
    question: (n: number, of: number) => `Question ${n} of ${of}`,
    guessLocal: (name: string, other: string) => `${name} guesses, ${other} looks away`,
    guessYou: 'What’s your guess?',
    otherDone: (name: string) => `${name} has already guessed`,
    input: 'Your guess',
    year: 'Year',
    confirm: 'That’s my guess',
    invalid: 'That isn’t a number',
    remove: 'Delete last digit',
    clear: 'Clear',
    swap: 'Other question',
    waitTitle: 'Your guess is in',
    waitText: (name: string) => `As soon as ${name} has guessed you’ll see the answer.`,
    solution: 'The answer',
    exact: 'Spot on',
    off: (n: string, one: boolean) => (one ? '1 off' : `${n} off`),
    points: (n: number) => (n === 1 ? '1 point' : `${n} points`),
    next: 'Next question',
    finish: 'See the result',
    overview: 'All questions',
  },
} satisfies Record<Locale, unknown>;
