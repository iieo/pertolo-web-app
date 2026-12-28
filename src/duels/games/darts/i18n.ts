import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';
import { splitBed, type Bed } from './beds';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Du startest mit 301 Punkten. Wirf sie herunter, bis genau null übrig ist.',
    steps: [
      'Tipp auf das Feld, das du treffen willst. Unter dem Brett wählst du einfach, doppelt oder dreifach.',
      'Drück auf „Anlegen“. Deine Hand schwankt jetzt um das Ziel.',
      'Drück auf „Werfen“, wenn das Fadenkreuz über dem Ziel ist. Der Pfeil landet genau dort.',
      'Nach drei Pfeilen ist die andere Person dran. Deine Punkte werden von deinem Rest abgezogen.',
      'Wirfst du mehr, als du noch brauchst, zählt die ganze Aufnahme nicht.',
    ],
    win: 'Wer zuerst genau bei null ist.',
    details: [
      {
        title: 'So zählt das Brett',
        text: 'Die Zahl am Rand gilt für das ganze Stück. Der schmale Ring außen zählt doppelt, der schmale Ring in der Mitte dreifach. Das grüne Feld im Zentrum bringt 25, der rote Punkt 50. Neben dem äußeren Ring gibt es nichts. T20 heißt dreifach 20, D20 doppelt 20.',
      },
      {
        title: 'Die Hand',
        text: 'In den ersten zwei Sekunden wird deine Hand ruhiger, dann bleibt sie drei Sekunden lang ruhig. Danach wird der Arm müde. Es gibt keinen Zufall nach dem Tippen, und jeder Wurf bietet etwa gleich viele gute Momente.',
      },
      {
        title: 'Überworfen',
        text: 'Kommst du unter null, ist deine Aufnahme sofort vorbei. Dein Rest steht wieder da, wo er vor deinem ersten Pfeil war.',
      },
      {
        title: 'Doppel zum Schluss',
        text: 'Mit dieser Einstellung muss der letzte Pfeil ein doppeltes Feld oder den roten Punkt treffen. Null ohne Doppel und ein Rest von 1 gelten dann auch als überworfen.',
      },
      {
        title: 'Ende nach Runden',
        text: 'Nach 20 Aufnahmen pro Person (30 bei 501) gewinnt der kleinere Rest.',
      },
    ],
    options: {
      start: { label: 'Punkte', values: { '301': '301', '501': '501' } },
      out: {
        label: 'Letzter Pfeil',
        values: { single: 'Beliebig', double: 'Nur Doppel' },
      },
      hand: { label: 'Hand', values: { steady: 'Ruhig', normal: 'Normal' } },
    },
  },
  en: {
    goal: 'You start with 301 points. Throw them down until exactly zero is left.',
    steps: [
      'Tap the field you want to hit. Below the board you choose single, double or triple.',
      'Press “Take aim”. Your hand now sways around the target.',
      'Press “Throw” when the crosshair is over the target. The dart lands exactly there.',
      'After three darts it’s the other person’s turn. Your points come off what you have left.',
      'If you throw more than you still need, the whole turn counts nothing.',
    ],
    win: 'Whoever gets to exactly zero first.',
    details: [
      {
        title: 'How the board scores',
        text: 'The number at the edge counts for the whole slice. The thin outer ring counts double, the thin ring in the middle counts triple. The green field in the centre is worth 25, the red dot 50. Outside the outer ring you get nothing. T20 means triple 20, D20 means double 20.',
      },
      {
        title: 'Your hand',
        text: 'During the first two seconds your hand calms down, then it stays calm for three seconds. After that your arm gets tired. Nothing is random after your tap, and every throw offers about the same number of good moments.',
      },
      {
        title: 'Bust',
        text: 'If you drop below zero, your turn ends at once. What you have left goes back to where it was before your first dart.',
      },
      {
        title: 'Double to finish',
        text: 'With this setting the last dart has to hit a double field or the red dot. Zero without a double and 1 point left are bust as well.',
      },
      {
        title: 'End after rounds',
        text: 'After 20 turns each (30 with 501) the person with fewer points left wins.',
      },
    ],
    options: {
      start: { label: 'Points', values: { '301': '301', '501': '501' } },
      out: { label: 'Last dart', values: { single: 'Any', double: 'Double only' } },
      hand: { label: 'Hand', values: { steady: 'Steady', normal: 'Normal' } },
    },
  },
};

export default texts;

const de = {
  aim: (bed: string) => `Anlegen: ${bed}`,
  throwNow: 'Werfen',
  single: 'Einfach',
  double: 'Doppel',
  triple: 'Dreifach',
  ring: 'Ring',
  left: 'Nächstes Feld links herum',
  right: 'Nächstes Feld rechts herum',
  dartsOf: (name: string) => `Pfeile von ${name}`,
  need: (n: number) => `Noch ${n}`,
  way: (beds: string) => `Möglich: ${beds}`,
  sum: (n: number) => `${n} Punkte`,
  bustShort: 'Überworfen',
  bust: (name: string) => `${name} hat überworfen`,
  turnDone: (name: string, points: number) => `${name} wirft ${points}`,
  hit: (bed: string, points: number) =>
    points === 0
      ? 'Daneben'
      : bed === String(points)
        ? `${points === 1 ? '1 Punkt' : `${points} Punkte`}`
        : `${bed}, ${points} Punkte`,
  dart: (n: number) => (n === 1 ? 'noch 1 Pfeil' : `noch ${n} Pfeile`),
  out: 'Die Runden sind um. Der kleinere Rest gewinnt.',
  best: (names: readonly [string, string], best: readonly [number, number]) =>
    `Beste Aufnahme: ${names[0]} ${best[0]}, ${names[1]} ${best[1]}.`,
  bull: 'Bull',
  redBull: 'Roter Punkt',
  board: 'Dartscheibe',
};

export const boardTexts: Record<Locale, typeof de> = {
  de,
  en: {
    aim: (bed) => `Take aim: ${bed}`,
    throwNow: 'Throw',
    single: 'Single',
    double: 'Double',
    triple: 'Triple',
    ring: 'Ring',
    left: 'Next field to the left',
    right: 'Next field to the right',
    dartsOf: (name) => `${name}’s darts`,
    need: (n) => `${n} left`,
    way: (beds) => `Possible: ${beds}`,
    sum: (n) => `${n} points`,
    bustShort: 'Bust',
    bust: (name) => `${name} is bust`,
    turnDone: (name, points) => `${name} throws ${points}`,
    hit: (bed, points) =>
      points === 0
        ? 'Missed the board'
        : bed === String(points)
          ? `${points === 1 ? '1 point' : `${points} points`}`
          : `${bed}, ${points} points`,
    dart: (n) => (n === 1 ? '1 dart left' : `${n} darts left`),
    out: 'The rounds are over. Fewer points left wins.',
    best: (names, best) => `Best turn: ${names[0]} ${best[0]}, ${names[1]} ${best[1]}.`,
    bull: 'Bull',
    redBull: 'Red dot',
    board: 'Dartboard',
  },
};

/** "Dreifach 20", "Bull", "Daneben" only comes from `hit`. */
export function bedName(bed: Bed, locale: Locale): string {
  const t = boardTexts[locale];
  if (bed === 'M') return '0';
  if (bed === 'S25') return t.bull;
  if (bed === 'D25') return t.redBull;
  const { ring, number } = splitBed(bed);
  return ring === 'S' ? String(number) : `${ring === 'D' ? t.double : t.triple} ${number}`;
}

/** "D20" and "T20" for small places. */
export function bedShort(bed: Bed): string {
  if (bed === 'M') return '0';
  if (bed === 'S25') return '25';
  if (bed === 'D25') return '50';
  return bed[0] === 'S' ? bed.slice(1) : bed;
}
