import type { SoloTexts } from '../../kit/define';
import type { Locale } from '../../types';
import type { Kind, Wish } from './engine';
import type { Goal } from './save';

const texts: Record<Locale, SoloTexts> = {
  de: {
    goal: 'Bepflanze eine kleine Insel. Jedes Teil gibt Punkte für das, was daneben liegt.',
    steps: [
      'Wähl eines der drei Teile. Darüber steht, was es mag.',
      'Tippe auf ein freies Feld. Du siehst vorher, wie viele Punkte es dort gibt.',
      'Tippe noch mal, und es wächst dort an.',
      'Nach jeder Jahreszeit steigt neues Land aus dem Meer, und das Dorf hat neue Wünsche.',
    ],
    controls:
      'Tippe oder klicke auf Felder. Mit der Tastatur: 1 bis 3 wählt das Teil, die Pfeiltasten gehen über die Insel, Enter pflanzt, Z nimmt zurück.',
    details: [
      {
        title: 'Punkte',
        text: 'Es zählt immer die ganze Insel. Pflanzt du etwas daneben, das ein altes Teil mag, bekommt auch das alte Teil Punkte dazu. Manches stört sich auch.',
      },
      {
        title: 'Wünsche',
        text: 'In jeder Jahreszeit gibt es zwei Wünsche. Jeder erfüllte bringt 6 Punkte, aber nur bis zum Ende der Jahreszeit.',
      },
      {
        title: 'Zurück und Tauschen',
        text: 'Den letzten Schritt kannst du zurücknehmen. Einmal in jeder Jahreszeit darfst du alle drei Teile tauschen.',
      },
      {
        title: 'Verlieren',
        text: 'Geht nicht. Hier darfst du in Ruhe nachdenken.',
      },
    ],
  },
  en: {
    goal: 'Plant a garden on a small island. Every tile scores for what lies next to it.',
    steps: [
      'Pick one of the three tiles. The line above says what it likes.',
      'Tap a free field. You can see how many points it gives there.',
      'Tap again and it takes root.',
      'After every season new land rises from the sea, and the village has new wishes.',
    ],
    controls:
      'Tap or click the fields. With the keyboard: 1 to 3 picks a tile, the arrow keys walk across the island, Enter plants, Z takes back.',
    details: [
      {
        title: 'Points',
        text: 'The whole island always counts. If you plant something that an older tile likes, the older tile scores more as well. Some things do not get along.',
      },
      {
        title: 'Wishes',
        text: 'There are two wishes in every season. Each one is worth 6 points, but only until the season ends.',
      },
      {
        title: 'Back and swap',
        text: 'You can take back your last step. Once in every season you may swap all three tiles.',
      },
      {
        title: 'Losing',
        text: 'You cannot. Take your time to think.',
      },
    ],
  },
};

export default texts;

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

const NAMES: Record<Locale, Record<Kind, { one: string; many: string; rule: string }>> = {
  de: {
    tree: { one: 'Baum', many: 'Bäume', rule: '1 Punkt für jeden Baum daneben.' },
    flowers: {
      one: 'Blumenbeet',
      many: 'Blumenbeete',
      rule: '1 Punkt für jede andere Art daneben.',
    },
    hive: {
      one: 'Bienenstock',
      many: 'Bienenstöcke',
      rule: '2 Punkte für jedes Blumenbeet daneben, 2 weniger für jeden Bienenstock.',
    },
    house: {
      one: 'Haus',
      many: 'Häuser',
      rule: 'Je 3 Punkte, wenn Baum, Blumenbeet und Teich daneben sind. 2 weniger für jedes Haus.',
    },
    pond: {
      one: 'Teich',
      many: 'Teiche',
      rule: '2 Punkte für jeden Felsen und jede Quelle daneben, 1 für jeden Teich.',
    },
    field: {
      one: 'Kornfeld',
      many: 'Kornfelder',
      rule: '1 Punkt für jedes Kornfeld daneben, 3 extra in der Mitte einer geraden Reihe.',
    },
    mill: {
      one: 'Windmühle',
      many: 'Windmühlen',
      rule: '2 Punkte für jedes Kornfeld daneben, 1 weniger für jeden Baum.',
    },
    lantern: {
      one: 'Laterne',
      many: 'Laternen',
      rule: '1 Punkt für jedes Teil daneben, 4 extra, wenn alle sechs Seiten voll sind.',
    },
  },
  en: {
    tree: { one: 'tree', many: 'trees', rule: '1 point for every tree next to it.' },
    flowers: {
      one: 'flower bed',
      many: 'flower beds',
      rule: '1 point for every other kind next to it.',
    },
    hive: {
      one: 'beehive',
      many: 'beehives',
      rule: '2 points for every flower bed next to it, 2 less for every beehive.',
    },
    house: {
      one: 'house',
      many: 'houses',
      rule: '3 points each for a tree, a flower bed and a pond next to it. 2 less for every house.',
    },
    pond: {
      one: 'pond',
      many: 'ponds',
      rule: '2 points for every rock and spring next to it, 1 for every pond.',
    },
    field: {
      one: 'cornfield',
      many: 'cornfields',
      rule: '1 point for every cornfield next to it, 3 extra in the middle of a straight row.',
    },
    mill: {
      one: 'windmill',
      many: 'windmills',
      rule: '2 points for every cornfield next to it, 1 less for every tree.',
    },
    lantern: {
      one: 'lantern',
      many: 'lanterns',
      rule: '1 point for every tile next to it, 4 extra if all six sides are full.',
    },
  },
};

export const nameOf = (kind: Kind, locale: Locale): string => {
  const { one } = NAMES[locale][kind];
  return one.charAt(0).toUpperCase() + one.slice(1);
};
export const ruleOf = (kind: Kind, locale: Locale): string => NAMES[locale][kind].rule;

/** German needs the case and the gender, so every combination has its own words. */
const BESIDE: Record<Kind, { de: string; en: string }> = {
  tree: { de: 'an einem Baum', en: 'next to a tree' },
  flowers: { de: 'an einem Blumenbeet', en: 'next to a flower bed' },
  hive: { de: 'an einem Bienenstock', en: 'next to a beehive' },
  house: { de: 'an einem Haus', en: 'next to a house' },
  pond: { de: 'an einem Teich', en: 'next to a pond' },
  field: { de: 'an einem Kornfeld', en: 'next to a cornfield' },
  mill: { de: 'an einer Windmühle', en: 'next to a windmill' },
  lantern: { de: 'an einer Laterne', en: 'next to a lantern' },
};

export function wishText(wish: Wish, locale: Locale): string {
  const { one, many } = NAMES[locale][wish.kind];
  const der = wish.kind === 'mill' || wish.kind === 'lantern' ? 'Eine' : 'Ein';
  const an = locale === 'en' && /^[aeiou]/.test(one) ? 'An' : 'A';
  switch (wish.type) {
    case 'group':
      return locale === 'de'
        ? `${wish.n} ${many} in einer Gruppe`
        : `${wish.n} ${many} in one group`;
    case 'beside':
      return `${wish.n} ${many} ${BESIDE[wish.beside][locale]}`;
    case 'closed':
      return locale === 'de'
        ? `${der} ${one}, ringsum alles voll`
        : `${an} ${one} with no gap around it`;
    case 'worth':
      return locale === 'de'
        ? `${der} ${one} mit ${wish.n} Punkten`
        : `${an} ${one} worth ${wish.n} points`;
  }
}

const de = {
  play: 'Gärtnern',
  resume: 'Weiter gärtnern',
  signed,
  seasons: ['Frühling', 'Sommer', 'Herbst', 'Winter', 'Neuer Frühling'],
  left: (n: number) => (n === 1 ? 'noch 1 Teil' : `noch ${n} Teile`),
  points: (n: number) => (n === 1 ? '1 Punkt' : `${n} Punkte`),
  wishes: 'Wünsche',
  wishDone: 'erfüllt',
  hand: 'Deine Teile',
  island: 'Insel',
  undo: 'Zurück',
  swap: 'Tausch',
  swapped: 'Drei neue Teile.',
  undone: 'Zurückgenommen.',
  goal: (score: number, goal: number) => `${score} von ${goal}`,
  allStars: (score: number) => `${score} Punkte`,
  cell: (row: number, field: number, what: string) => `Reihe ${row}, Feld ${field}: ${what}`,
  worth: (name: string, n: number) => `${name}: ${n === 1 ? '1 Punkt' : `${n} Punkte`}`,
  bare: {
    rock: 'Felsen. Hier wächst nichts, aber Teiche mögen ihn.',
    spring: 'Quelle. Hier wächst nichts, aber Teiche mögen sie.',
  },
  plant: 'Pflanzen',
  pick: 'Wähl ein Feld auf der Insel.',
  here: (n: number) => `Hier: ${signed(n)}`,
  free: 'frei',
  newField: (n: number) => `frei, ${signed(n)} Punkte`,
  gained: (name: string, n: number) => `${name}: ${signed(n)}.`,
  granted: 'Wunsch erfüllt, 6 Punkte!',
  newSeason: (name: string) => `${name}! Neues Land, neue Wünsche.`,
  // End
  done: 'Die Insel blüht',
  toNext: (n: number) => `Für den nächsten Stern fehlen ${n} Punkte.`,
  toNextOne: 'Für den nächsten Stern fehlt 1 Punkt.',
  tiles: 'Teile',
  fromWishes: 'Wünsche',
  visitor: (name: string) => `Neuer Besuch: ${name}`,
  next: (name: string) => `Weiter: ${name}`,
  again: 'Noch mal',
  // Start screen
  daily: 'Insel des Tages',
  dailyOpen: 'Heute für alle die gleiche Insel.',
  dailyDone: (n: number) => `Heute ${n} Punkte. Noch mal versuchen?`,
  freeIsle: 'Freie Insel',
  freeText: 'Jedes Mal eine neue Insel.',
  freeBest: (n: number) => `Bestwert: ${n} Punkte`,
  freeLocked: (n: number) => `Ab ${n} Sternen`,
  islands: 'Inseln',
  islandsText: 'Sterne öffnen die nächste Insel. Auf vielen wächst etwas Neues.',
  guests: 'Besuch auf der Insel',
  guestsText: 'Wer ein Ziel schafft, bekommt Besuch, der bleibt.',
  guestHere: 'ist da',
};
export type GameTexts = typeof de;

const en: GameTexts = {
  play: 'Start gardening',
  resume: 'Keep gardening',
  signed,
  seasons: ['Spring', 'Summer', 'Autumn', 'Winter', 'Spring again'],
  left: (n) => (n === 1 ? '1 tile left' : `${n} tiles left`),
  points: (n) => (n === 1 ? '1 point' : `${n} points`),
  wishes: 'Wishes',
  wishDone: 'done',
  hand: 'Your tiles',
  island: 'Island',
  undo: 'Back',
  swap: 'Swap',
  swapped: 'Three new tiles.',
  undone: 'Taken back.',
  goal: (score, goal) => `${score} of ${goal}`,
  allStars: (score) => `${score} points`,
  cell: (row, field, what) => `Row ${row}, field ${field}: ${what}`,
  worth: (name, n) => `${name}: ${n === 1 ? '1 point' : `${n} points`}`,
  bare: {
    rock: 'Rock. Nothing grows here, but ponds like it.',
    spring: 'Spring. Nothing grows here, but ponds like it.',
  },
  plant: 'Plant',
  pick: 'Pick a field on the island.',
  here: (n) => `Here: ${signed(n)}`,
  free: 'free',
  newField: (n) => `free, ${signed(n)} points`,
  gained: (name, n) => `${name}: ${signed(n)}.`,
  granted: 'Wish granted, 6 points!',
  newSeason: (name) => `${name}! New land, new wishes.`,
  done: 'The island is in bloom',
  toNext: (n) => `${n} points short of the next star.`,
  toNextOne: '1 point short of the next star.',
  tiles: 'Tiles',
  fromWishes: 'Wishes',
  visitor: (name) => `New visitor: ${name}`,
  next: (name) => `Next: ${name}`,
  again: 'Play again',
  daily: 'Island of the day',
  dailyOpen: 'The same island for everybody today.',
  dailyDone: (n) => `${n} points today. Try again?`,
  freeIsle: 'Free island',
  freeText: 'A new island every time.',
  freeBest: (n) => `Best: ${n} points`,
  freeLocked: (n) => `From ${n} stars`,
  islands: 'Islands',
  islandsText: 'Stars open the next island. Many of them grow something new.',
  guests: 'Visitors on the island',
  guestsText: 'Reach a goal and somebody comes to stay.',
  guestHere: 'is here',
};

export const gameTexts: Record<Locale, GameTexts> = { de, en };

export const GUESTS: Record<Goal, Record<Locale, { name: string; goal: string }>> = {
  forest: {
    de: { name: 'Eule', goal: 'Ein Wald aus 8 Bäumen' },
    en: { name: 'Owl', goal: 'A forest of 8 trees' },
  },
  home: {
    de: { name: 'Katze', goal: 'Ein Haus mit 9 Punkten' },
    en: { name: 'Cat', goal: 'A house worth 9 points' },
  },
  honey: {
    de: { name: 'Bär', goal: 'Ein Bienenstock mit 8 Punkten' },
    en: { name: 'Bear', goal: 'A beehive worth 8 points' },
  },
  lamp: {
    de: { name: 'Igel', goal: 'Eine Laterne mit 10 Punkten' },
    en: { name: 'Hedgehog', goal: 'A lantern worth 10 points' },
  },
  wishes: {
    de: { name: 'Hase', goal: 'Alle Wünsche auf einer Insel' },
    en: { name: 'Hare', goal: 'Every wish on one island' },
  },
  week: {
    de: { name: 'Ente', goal: '7 Tage in Folge die Insel des Tages' },
    en: { name: 'Duck', goal: 'The island of the day 7 days in a row' },
  },
};
