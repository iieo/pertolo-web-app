import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Ein Buchstabe, mehrere Felder, wenig Zeit: Finde zu jedem Feld ein Wort, das mit diesem Buchstaben anfängt.',
    steps: [
      'Eine Person sucht die Felder für das ganze Spiel aus, zum Beispiel Stadt, Land, Fluss und Tier.',
      'Drück auf Start. Dann erscheint der Buchstabe und deine Zeit läuft. Beide bekommen denselben Buchstaben und gleich viel Zeit.',
      'Schreib so viele Antworten, wie du schaffst. Auf einem Handy schreibt ihr nacheinander, also verrate den Buchstaben nicht.',
      'Danach seht ihr alle Antworten und bewertet sie. Tipp auf eine Antwort, die nicht gelten soll.',
      'Es gibt 20 Punkte, wenn nur du eine Antwort hast, 10 für verschiedene Antworten und 5 für die gleiche.',
    ],
    win: 'Wer nach allen Runden mehr Punkte hat. Bei gleich vielen Punkten ist es unentschieden.',
    details: [
      {
        title: 'Wenn ihr euch nicht einig seid',
        text: 'Beide stimmen über jede Antwort ab. Lehnt ihr sie beide ab, gibt es 0 Punkte. Lehnt nur eine Person sie ab, bleibt sie strittig und bringt genau 5 Punkte. Für die Antwort der anderen Person zählt sie dann trotzdem als vorhanden.',
      },
      {
        title: 'Der Buchstabe',
        text: 'Q, X und Y kommen nicht vor, und kein Buchstabe kommt in einem Spiel zweimal. Ä zählt als A, Ö als O und Ü als U. Fängt eine Antwort falsch an, gibt es automatisch 0 Punkte. Lass den Artikel weg: Rhein, nicht der Rhein.',
      },
      {
        title: 'Gleiche Antworten',
        text: 'Groß und klein, Akzente, Leerzeichen und Satzzeichen sind egal. Köln und koln sind also gleich. Lehnst du eine gleiche Antwort ab, gilt das für beide.',
      },
      {
        title: 'Zeit',
        text: 'Ist die Zeit um, zählt alles, was bis dahin dasteht. Wer früher fertig ist, drückt auf Fertig.',
      },
    ],
    options: {
      rounds: { label: 'Runden', values: { '3': '3', '5': '5', '7': '7' } },
      seconds: {
        label: 'Sekunden pro Runde',
        values: { '60': '60', '90': '90', '120': '120', '180': '180' },
      },
    },
  },
  en: {
    goal: 'One letter, several fields, little time: find a word for every field that starts with this letter.',
    steps: [
      'One person picks the fields for the whole game, for example city, country, river and animal.',
      'Press Start. The letter appears and your time runs. Both of you get the same letter and the same time.',
      'Write as many answers as you can. On one phone you write one after the other, so don’t give the letter away.',
      'Then you see all the answers and judge them. Tap an answer that shouldn’t count.',
      'You get 20 points if only you have an answer, 10 for different answers and 5 for the same one.',
    ],
    win: 'Whoever has more points after all rounds. The same number of points is a draw.',
    details: [
      {
        title: 'If you don’t agree',
        text: 'Both of you vote on every answer. If both say no, it gets 0 points. If only one says no, it stays disputed and gets exactly 5 points. For the other person’s answer it still counts as being there.',
      },
      {
        title: 'The letter',
        text: 'Q, X and Y never come up, and no letter comes up twice in a game. Ä counts as A, Ö as O and Ü as U. An answer with the wrong first letter gets 0 points automatically. Leave out the article: Thames, not the Thames.',
      },
      {
        title: 'The same answer',
        text: 'Capitals, accents, spaces and punctuation don’t matter, so Zürich and zurich are the same. If you turn down an answer you both have, it goes for both.',
      },
      {
        title: 'Time',
        text: 'When the time is up, everything written so far counts. If you finish early, press Done.',
      },
    ],
    options: {
      rounds: { label: 'Rounds', values: { '3': '3', '5': '5', '7': '7' } },
      seconds: {
        label: 'Seconds per round',
        values: { '60': '60', '90': '90', '120': '120', '180': '180' },
      },
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    choose: 'Welche Felder wollt ihr?',
    chooseCount: (n: number) => `${n} ausgewählt, 3 bis 8 sind möglich`,
    chooseDone: 'Mit diesen Feldern spielen',
    round: (n: number, all: number) => `Runde ${n} von ${all}`,
    ready: (seconds: number) =>
      `Der Buchstabe erscheint, sobald du startest. Dann hast du ${seconds} Sekunden.`,
    start: 'Start',
    letter: (letter: string) => `Buchstabe ${letter}`,
    done: 'Fertig',
    wrongLetter: (letter: string) => `Muss mit ${letter} anfangen`,
    sent: 'Deine Antworten sind abgegeben',
    judge: 'Tipp auf Antworten, die nicht gelten sollen',
    judgeDone: 'So bewerten',
    counts: 'zählt',
    notCounts: 'zählt nicht',
    doubts: (name: string) => `${name} sagt nein`,
    empty: 'leer',
    badLetter: 'falscher Buchstabe',
    rejected: 'abgelehnt',
    disputed: 'strittig',
    lastRound: (letter: string) => `Ergebnis mit ${letter}`,
    category: 'Feld',
    points: (n: number) => `${n} Punkte`,
    statusChoose: 'Such die Felder aus',
    statusChoosing: (name: string) => `${name} sucht die Felder aus`,
    statusReady: 'Bereit? Dann drück auf Start',
    statusWrite: 'Schreib los',
    statusWaitWrite: (name: string) => `${name} schreibt noch`,
    statusJudge: 'Was zählt, was nicht?',
    statusWaitJudge: (name: string) => `${name} bewertet noch`,
  },
  en: {
    choose: 'Which fields do you want?',
    chooseCount: (n: number) => `${n} selected, 3 to 8 are possible`,
    chooseDone: 'Play with these fields',
    round: (n: number, all: number) => `Round ${n} of ${all}`,
    ready: (seconds: number) =>
      `The letter appears as soon as you start. Then you have ${seconds} seconds.`,
    start: 'Start',
    letter: (letter: string) => `Letter ${letter}`,
    done: 'Done',
    wrongLetter: (letter: string) => `Has to start with ${letter}`,
    sent: 'Your answers are in',
    judge: 'Tap answers that shouldn’t count',
    judgeDone: 'Judge like this',
    counts: 'counts',
    notCounts: 'doesn’t count',
    doubts: (name: string) => `${name} says no`,
    empty: 'empty',
    badLetter: 'wrong letter',
    rejected: 'turned down',
    disputed: 'disputed',
    lastRound: (letter: string) => `Result with ${letter}`,
    category: 'Field',
    points: (n: number) => `${n} points`,
    statusChoose: 'Pick the fields',
    statusChoosing: (name: string) => `${name} is picking the fields`,
    statusReady: 'Ready? Then press Start',
    statusWrite: 'Start writing',
    statusWaitWrite: (name: string) => `${name} is still writing`,
    statusJudge: 'What counts, what doesn’t?',
    statusWaitJudge: (name: string) => `${name} is still judging`,
  },
};
