import type { SoloTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, SoloTexts> = {
  de: {
    goal: 'Im Dorf ist etwas passiert. Nur eine Person war es, und nur sie lügt. Finde heraus, wer.',
    steps: [
      'Befrag alle im Dorf. Wer die Hand hebt, hat noch etwas zu sagen.',
      'Trag im Notizbuch ein, wer wann wo war.',
      'Such Aussagen, die nicht zusammenpassen, und vergleiche sie.',
      'Bist du sicher? Dann klag an. Jeder Fall geht ohne Raten auf.',
    ],
    controls:
      'Tippe auf eine Person, um sie zu befragen. Mit den Pfeilen blätterst du weiter. Alles geht auch mit Tab und Enter.',
    details: [
      {
        title: 'Was immer stimmt',
        text: 'Hinweise sind immer wahr. Zur Tatzeit war der Täter allein am Tatort. Wer unschuldig ist, sagt in allem die Wahrheit. Der Täter lügt mindestens einmal, meistens über die Tatzeit.',
      },
      {
        title: 'Sterne',
        text: 'Ohne Hilfe und ohne falsche Anklage gibt es drei Sterne. Jeder Tipp und jede falsche Anklage kostet einen, einer bleibt immer.',
      },
      {
        title: 'Fall des Tages',
        text: 'Montags ist es leicht, bis Sonntag wird es jeden Tag kniffliger. Die Fälle dieser Woche kannst du nachholen.',
      },
      {
        title: 'Nachtschicht',
        text: 'Ein Fall nach dem anderen, und sie werden schwerer. Du hast drei Dienstmarken. Eine falsche Anklage kostet eine. Pro Fall gibt es einen Tipp.',
      },
    ],
  },
  en: {
    goal: 'Something has happened in the village. Only one person did it, and only that person lies. Find out who.',
    steps: [
      'Question everybody in the village. A raised hand means there is something to tell.',
      'Write down in your notebook who was where and when.',
      'Look for statements that do not fit together and compare them.',
      'Are you sure? Then accuse. Every case can be solved without guessing.',
    ],
    controls:
      'Tap a person to question them. The arrows take you to the next one. Tab and Enter work everywhere too.',
    details: [
      {
        title: 'What is always true',
        text: 'Clues are always true. At the time of the deed the culprit was alone at the scene. Innocent people tell the truth about everything. The culprit lies at least once, usually about the time of the deed.',
      },
      {
        title: 'Stars',
        text: 'Without help and without a wrong accusation you get three stars. Every hint and every wrong accusation costs one, but one always stays.',
      },
      {
        title: 'Case of the day',
        text: 'Mondays are easy, and it gets trickier every day until Sunday. You can catch up on the cases of this week.',
      },
      {
        title: 'Night shift',
        text: 'One case after the other, and they get harder. You have three badges. A wrong accusation costs one. There is one hint per case.',
      },
    ],
  },
};

export default texts;

const list = (names: readonly string[], or: string) =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} ${or} ${names.at(-1)}`;

const de = {
  play: 'Ermitteln',
  resume: 'Weiter ermitteln',
  // Start screen
  today: 'Fall des Tages',
  todayText: (weekday: string) => `${weekday}, neu ab Mitternacht`,
  todayDone: 'Gelöst. Morgen gibt es einen neuen.',
  week: 'Diese Woche',
  weekText: 'Montag leicht, Sonntag knifflig.',
  story: 'Dein erstes Jahr als Detektiv',
  storyText: 'Zehn Fälle, die zusammengehören.',
  endless: 'Nachtschicht',
  endlessText: 'Fall um Fall, immer schwerer. Drei Dienstmarken.',
  endlessBest: (n: number) => `Beste Schicht: ${n === 1 ? '1 Fall' : `${n} Fälle`}`,
  endlessOn: (n: number) => `Läuft gerade, ${n === 1 ? '1 Fall' : `${n} Fälle`} gelöst`,
  // Case
  village: 'Dorf',
  book: 'Notizbuch',
  accuse: 'Anklagen',
  scene: 'Tatort',
  where: (at: string, when: string) => `Tatzeit: ${when}, ${at}`,
  caseNo: (n: number) => `Fall ${n}`,
  badges: (n: number) => (n === 1 ? 'Noch 1 Dienstmarke' : `Noch ${n} Dienstmarken`),
  suspects: 'Verdächtige im Dorf',
  notHeard: (name: string) => `${name}, noch nicht befragt`,
  excluded: (name: string) => `${name}, war es nicht`,
  notGuilty: 'war es nicht',
  back: 'Zurück blättern',
  next: 'Weiter blättern',
  clue: 'Hinweis',
  clues: 'Hinweise',
  done: 'Fertig',
  noClues: 'Diesmal gibt es keine Hinweise.',
  lesson: 'Gut zu wissen',
  // Notebook
  grid: 'Wer war wann wo?',
  hour: (hour: string) => `${hour} Uhr`,
  gridHelp: 'Tippe auf ein Feld in der Tabelle.',
  cell: (name: string, when: string) => `${name} ${when}`,
  cellHelp: 'Einmal tippen: war hier. Noch mal: war nicht hier.',
  was: (place: string) => `${place}, war hier`,
  not: (place: string) => `${place}, war nicht hier`,
  open: 'offen',
  crimeCell: 'Tatzeit',
  statements: 'Aussagen',
  statementsHelp: 'Wähl Aussagen aus, die dir verdächtig vorkommen, und vergleiche sie.',
  compare: (n: number) => (n < 2 ? 'Vergleichen' : `${n} vergleichen`),
  tooMany: 'Höchstens fünf auf einmal.',
  clash: (names: readonly string[]) =>
    names.length === 1
      ? `Das passt nicht zusammen! ${names[0]} lügt.`
      : `Das passt nicht zusammen! Es lügt ${list(names, 'oder')}.`,
  noClash: 'Das kann alles stimmen.',
  found: 'Gefundene Widersprüche',
  hint: 'Tipp',
  hintTitle: (name: string) => `${name} war es nicht`,
  hintNone: 'Es bleibt nur noch eine Person übrig. Klag an!',
  hintOnce: 'In der Nachtschicht gibt es nur einen Tipp pro Fall.',
  suppose: (name: string, when: string, at: string) =>
    `Wäre es ${name} gewesen, dann wäre ${name} ${when} allein ${at} gewesen, und alle anderen sagen die Wahrheit. Das geht nicht auf:`,
  broken: (when: string) => `So lässt sich nicht mehr erklären, wer ${when} wo war.`,
  gotIt: 'Alles klar',
  // Accusation
  accuseTitle: 'Wer war es?',
  accuseHelp: 'Sei dir sicher, eine falsche Anklage kostet einen Stern.',
  accuseHelpEndless: 'Sei dir sicher, eine falsche Anklage kostet eine Dienstmarke.',
  accuseName: (name: string) => `${name} anklagen`,
  pickOne: 'Wähl eine Person',
  notYet: 'Zurück',
  wrongTitle: (name: string) => `${name} ist unschuldig`,
  goOn: 'Weiter ermitteln',
  // End
  won: (name: string) => `${name} war es!`,
  lost: 'Schicht vorbei',
  lostText: (name: string) => `Alle Dienstmarken sind weg. In Wahrheit war es ${name}.`,
  solved: 'Gelöste Fälle',
  truth: 'So war der Abend wirklich',
  lie: 'Gelogen war:',
  nextStory: 'Nächster Fall',
  nextDaily: 'Fall des Tages',
  nextEndless: 'Nächster Fall',
  storyDone: 'Alle zehn Fälle gelöst. Das Dorf ist stolz auf dich.',
  casesShort: (n: number) => (n === 1 ? '1 Fall' : `${n} Fälle`),
};

export type GameTexts = typeof de;

const en: GameTexts = {
  play: 'Investigate',
  resume: 'Carry on investigating',
  today: 'Case of the day',
  todayText: (weekday) => `${weekday}, new after midnight`,
  todayDone: 'Solved. There is a new one tomorrow.',
  week: 'This week',
  weekText: 'Monday is easy, Sunday is tricky.',
  story: 'Your first year as a detective',
  storyText: 'Ten cases that belong together.',
  endless: 'Night shift',
  endlessText: 'Case after case, harder and harder. Three badges.',
  endlessBest: (n) => `Best shift: ${n === 1 ? '1 case' : `${n} cases`}`,
  endlessOn: (n) => `In progress, ${n === 1 ? '1 case' : `${n} cases`} solved`,
  village: 'Village',
  book: 'Notebook',
  accuse: 'Accuse',
  scene: 'The scene',
  where: (at, when) => `Time of the deed: ${when}, ${at}`,
  caseNo: (n) => `Case ${n}`,
  badges: (n) => (n === 1 ? '1 badge left' : `${n} badges left`),
  suspects: 'Suspects in the village',
  notHeard: (name) => `${name}, not questioned yet`,
  excluded: (name) => `${name}, did not do it`,
  notGuilty: 'did not do it',
  back: 'Previous page',
  next: 'Next page',
  clue: 'Clue',
  clues: 'Clues',
  done: 'Done',
  noClues: 'There are no clues this time.',
  lesson: 'Good to know',
  grid: 'Who was where and when?',
  hour: (hour) => `At ${hour}`,
  gridHelp: 'Tap a field in the table.',
  cell: (name, when) => `${name} ${when}`,
  cellHelp: 'Tap once: was here. Tap again: was not here.',
  was: (place) => `${place}, was here`,
  not: (place) => `${place}, was not here`,
  open: 'open',
  crimeCell: 'time of the deed',
  statements: 'Statements',
  statementsHelp: 'Pick statements that look suspicious and compare them.',
  compare: (n) => (n < 2 ? 'Compare' : `Compare ${n}`),
  tooMany: 'Five at a time at most.',
  clash: (names) =>
    names.length === 1
      ? `That does not fit together! ${names[0]} is lying.`
      : `That does not fit together! The liar is ${list(names, 'or')}.`,
  noClash: 'All of that can be true.',
  found: 'Contradictions found',
  hint: 'Hint',
  hintTitle: (name) => `It was not ${name}`,
  hintNone: 'Only one person is left. Accuse!',
  hintOnce: 'On the night shift there is only one hint per case.',
  suppose: (name, when, at) =>
    `If ${name} had done it, ${name} would have been alone ${at} ${when}, and everybody else is telling the truth. That does not work out:`,
  broken: (when) => `Then nothing explains any more who was where ${when}.`,
  gotIt: 'Got it',
  accuseTitle: 'Who did it?',
  accuseHelp: 'Be sure, a wrong accusation costs a star.',
  accuseHelpEndless: 'Be sure, a wrong accusation costs a badge.',
  accuseName: (name) => `Accuse ${name}`,
  pickOne: 'Pick a person',
  notYet: 'Back',
  wrongTitle: (name) => `${name} is innocent`,
  goOn: 'Keep investigating',
  won: (name) => `It was ${name}!`,
  lost: 'End of the shift',
  lostText: (name) => `All your badges are gone. In truth it was ${name}.`,
  solved: 'Cases solved',
  truth: 'What really happened that evening',
  lie: 'This was a lie:',
  nextStory: 'Next case',
  nextDaily: 'Case of the day',
  nextEndless: 'Next case',
  storyDone: 'All ten cases solved. The village is proud of you.',
  casesShort: (n) => (n === 1 ? '1 case' : `${n} cases`),
};

export const gameTexts: Record<Locale, GameTexts> = { de, en };
