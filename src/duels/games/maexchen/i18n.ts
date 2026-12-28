import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Würfle verdeckt und sag an, was du hast. Lügen ist erlaubt. Wer erwischt wird, verliert ein Leben.',
    steps: [
      'Du würfelst mit zwei Würfeln. Nur du siehst das Ergebnis.',
      'Die höhere Zahl steht vorn: Eine 3 und eine 5 sind 53. Zwei gleiche schlagen das alles, und ganz oben steht 21, das Mäxchen. Die ganze Reihenfolge siehst du im Spiel immer auf dem Display.',
      'Sag einen Wert an. Er muss höher sein als die letzte Ansage, auch wenn du dafür lügen musst.',
      'Die andere Person glaubt dir und würfelt selbst, oder sie zweifelt und schaut unter den Becher.',
      'War dein Wurf mindestens so hoch wie angesagt, verliert die Person, die gezweifelt hat. Sonst verlierst du. Danach fängt eine neue Runde an.',
    ],
    win: 'Wer noch Leben hat, wenn die andere Person keins mehr hat.',
    details: [
      {
        title: 'Reihenfolge von niedrig nach hoch',
        text: '31, 32, 41, 42, 43, 51, 52, 53, 54, 61, 62, 63, 64, 65. Dann die Paare 11, 22, 33, 44, 55, 66. Am höchsten ist 21.',
      },
      {
        title: 'Mäxchen angesagt',
        text: 'Höher als 21 geht nicht. Deshalb endet die Runde hier. Wer es glaubt, verliert ein Leben, und niemand schaut nach. Wer zweifelt, spielt um zwei Leben: Liegt wirklich 21 unter dem Becher, sind zwei Leben weg. War es gelogen, verliert die Person mit der Ansage zwei Leben.',
      },
      {
        title: 'Mehr als angesagt',
        text: 'Du darfst auch weniger ansagen, als du hast. Liegt mehr unter dem Becher, gilt deine Ansage als wahr.',
      },
      {
        title: 'Neue Runde',
        text: 'Wer gerade ein Leben verloren hat, würfelt zuerst und darf mit jedem Wert anfangen.',
      },
      {
        title: 'Geglaubt ist geglaubt',
        text: 'Glaubst du eine Ansage, erfährst du nicht mehr, ob sie gestimmt hat.',
      },
    ],
    options: {
      lives: { label: 'Leben', values: { '3': '3', '5': '5', '7': '7' } },
    },
    errors: { tooLow: 'Du musst höher ansagen als die letzte Ansage.' },
  },
  en: {
    goal: 'Roll in secret and announce what you have. Lying is allowed. If you get caught, you lose a life.',
    steps: [
      'You roll two dice. Only you see the result.',
      'The higher number comes first: a 3 and a 5 make 53. Doubles beat all of those, and 21, the Little Max, beats everything. The full order is always on the screen during the game.',
      'Announce a value. It has to be higher than the last one, even if you must lie for it.',
      'The other person believes you and rolls themselves, or doubts you and looks under the cup.',
      'If your roll was at least as high as announced, the person who doubted loses. Otherwise you lose. Then a new round begins.',
    ],
    win: 'Whoever still has lives when the other person has none left.',
    details: [
      {
        title: 'Order from low to high',
        text: '31, 32, 41, 42, 43, 51, 52, 53, 54, 61, 62, 63, 64, 65. Then the doubles 11, 22, 33, 44, 55, 66. The highest is 21.',
      },
      {
        title: 'Little Max announced',
        text: 'Nothing is higher than 21, so the round ends here. If you believe it, you lose one life and nobody looks. If you doubt it, two lives are at stake: if there really is a 21 under the cup, you lose two. If it was a lie, the person who announced it loses two.',
      },
      {
        title: 'More than announced',
        text: 'You may also announce less than you have. If there is more under the cup, your announcement counts as true.',
      },
      {
        title: 'New round',
        text: 'Whoever just lost a life rolls first and may start with any value.',
      },
      {
        title: 'Believed is believed',
        text: 'Once you believe an announcement, you never find out whether it was true.',
      },
    ],
    options: {
      lives: { label: 'Lives', values: { '3': '3', '5': '5', '7': '7' } },
    },
    errors: { tooLow: 'You have to announce more than the last announcement.' },
  },
};

export default texts;

const lifeDe = (n: number) => (n === 1 ? '1 Leben' : `${n} Leben`);
const lifeEn = (n: number) => (n === 1 ? '1 life' : `${n} lives`);

export const boardTexts = {
  de: {
    order: 'Von niedrig nach hoch',
    max: 'Mäxchen',
    double: 'Pasch',
    lives: (name: string, n: number) => `${name}: ${lifeDe(n)}`,
    roll: 'Würfeln',
    start: 'Neue Runde. Du darfst mit jedem Wert anfangen.',
    announceAny: (roll: string) => `Du hast ${roll}. Was sagst du an?`,
    announceOver: (roll: string, claim: string) =>
      `Du hast ${roll}. Sag mehr als ${claim} an, ehrlich oder gelogen.`,
    pick: 'Wert aussuchen',
    honest: (rank: string) => `${rank} ansagen`,
    lie: (rank: string) => `${rank} ansagen (gelogen)`,
    believe: 'Glauben und würfeln',
    believeMax: 'Glauben, 1 Leben weg',
    doubt: 'Zweifeln',
    doubtMax: 'Zweifeln um 2 Leben',
    claims: (name: string, rank: string) => `${name} sagt ${rank} an`,
    chance: (rank: string, n: number) => `${rank} oder besser fällt in ${n} von 36 Würfen.`,
    chanceMax: 'Höher geht es nicht. 21 fällt in 2 von 36 Würfen.',
    before: (rank: string) => `Davor war ${rank} angesagt.`,
    waitRoll: (name: string) => `${name} ist mit dem Becher dran`,
    waitAnnounce: (name: string) => `${name} schaut unter den Becher`,
    waitAnswer: (name: string, rank: string) => `Glaubt ${name} dir ${rank}?`,
    lost: (name: string, n: number) => `${name} verliert ${lifeDe(n)}.`,
    lied: (name: string, claim: string, roll: string) =>
      `Gelogen! ${name} hatte ${roll} statt ${claim}.`,
    told: (name: string, claim: string, roll: string) =>
      roll === claim
        ? `Das stimmte! ${name} hatte ${roll}.`
        : `Das stimmte! ${name} hatte sogar ${roll}.`,
    trusted: (name: string) => `Mäxchen geglaubt. Was ${name} hatte, bleibt geheim.`,
    yours: 'dein Wurf',
    last: 'letzte Ansage',
    tooLow: 'zu niedrig',
    cupClosed: 'Der Becher ist zu',
    under: (roll: string) => `Unter dem Becher liegt ${roll}`,
  },
  en: {
    order: 'From low to high',
    max: 'Little Max',
    double: 'double',
    lives: (name: string, n: number) => `${name}: ${lifeEn(n)}`,
    roll: 'Roll',
    start: 'New round. You may start with any value.',
    announceAny: (roll: string) => `You have ${roll}. What do you announce?`,
    announceOver: (roll: string, claim: string) =>
      `You have ${roll}. Announce more than ${claim}, honest or not.`,
    pick: 'Pick a value',
    honest: (rank: string) => `Announce ${rank}`,
    lie: (rank: string) => `Announce ${rank} (a lie)`,
    believe: 'Believe and roll',
    believeMax: 'Believe, lose 1 life',
    doubt: 'Doubt',
    doubtMax: 'Doubt for 2 lives',
    claims: (name: string, rank: string) => `${name} announces ${rank}`,
    chance: (rank: string, n: number) => `${rank} or better comes up in ${n} of 36 rolls.`,
    chanceMax: 'Nothing is higher. 21 comes up in 2 of 36 rolls.',
    before: (rank: string) => `The one before was ${rank}.`,
    waitRoll: (name: string) => `${name} has the cup`,
    waitAnnounce: (name: string) => `${name} looks under the cup`,
    waitAnswer: (name: string, rank: string) => `Will ${name} believe your ${rank}?`,
    lost: (name: string, n: number) => `${name} loses ${lifeEn(n)}.`,
    lied: (name: string, claim: string, roll: string) =>
      `A lie! ${name} had ${roll}, not ${claim}.`,
    told: (name: string, claim: string, roll: string) =>
      roll === claim
        ? `It was true! ${name} had ${roll}.`
        : `It was true! ${name} even had ${roll}.`,
    trusted: (name: string) => `Little Max believed. What ${name} had stays a secret.`,
    yours: 'your roll',
    last: 'last announcement',
    tooLow: 'too low',
    cupClosed: 'The cup is closed',
    under: (roll: string) => `Under the cup: ${roll}`,
  },
};
