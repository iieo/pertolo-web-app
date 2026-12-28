import { cardName, SUIT_NAMES } from '../../kit/cards';
import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';
import { type HandValue, pointsOf, type SwimEvent } from './engine';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Sammle drei Karten, die zusammen möglichst nah an 31 Punkte kommen.',
    steps: [
      'Jeder hat drei Karten auf der Hand, drei liegen offen in der Mitte.',
      'Bist du dran, tauschst du eine Karte mit der Mitte oder gleich alle drei. Du kannst auch schieben, dann passiert nichts.',
      'Es zählen nur Karten einer Farbe zusammen. 7 bis 10 zählen ihre Zahl, Bube, Dame und König 10, das Ass 11.',
      'Bist du zufrieden, klopfst du statt zu tauschen. Die andere Person ist noch einmal dran, dann zeigt ihr eure Karten.',
      'Wer weniger Punkte hat, verliert ein Leben. Ohne Leben schwimmst du und bist noch dabei. Verlierst du noch einmal, gehst du unter.',
    ],
    win: 'Wer übrig bleibt, wenn die andere Person untergeht.',
    details: [
      {
        title: 'So wird gezählt',
        text: 'Hast du Herz 10, Herz Ass und Pik König, zählen 10 und 11 von Herz. Das sind 21 Punkte. Der König zählt nicht mit. Neben deiner Hand steht immer, was du gerade hast.',
      },
      {
        title: 'Drei Gleiche',
        text: 'Drei Karten mit dem gleichen Wert, zum Beispiel drei Achten, zählen 30,5 Punkte. Das gilt auch für drei Asse.',
      },
      {
        title: '31 Punkte',
        text: 'Ass und zwei Zehner einer Farbe ergeben 31. Dann ist die Runde sofort vorbei, auch wenn jemand sie schon beim Austeilen hat. Die andere Person ist nicht mehr dran.',
      },
      {
        title: 'Beide schieben',
        text: 'Schiebt ihr direkt nacheinander, kommen drei neue Karten in die Mitte. Nach dem Klopfen gilt das nicht mehr.',
      },
      {
        title: 'Gleich viele Punkte',
        text: 'Dann verliert niemand ein Leben. Die Runden fangt ihr abwechselnd an.',
      },
      {
        title: 'Leben',
        text: 'Mit drei Leben scheidet aus, wer vier Runden verloren hat: drei Leben und einmal beim Schwimmen.',
      },
    ],
    options: {
      lives: { label: 'Leben', values: { '1': '1', '2': '2', '3': '3' } },
    },
    errors: { alreadyKnocked: 'Es wurde schon geklopft. Das ist der letzte Zug.' },
  },
  en: {
    goal: 'Collect three cards that together get as close to 31 points as possible.',
    steps: [
      'Each of you holds three cards, and three lie open in the middle.',
      'On your turn you swap one card with the middle, or all three at once. You can also pass, then nothing happens.',
      'Only cards of one suit count together. 7 to 10 count their number, jack, queen and king 10, the ace 11.',
      'If you’re happy, you knock instead of swapping. The other person has one more turn, then you both show your cards.',
      'Whoever has fewer points loses a life. With no lives left you’re swimming and still in the game. Lose once more and you go under.',
    ],
    win: 'Whoever is left when the other person goes under.',
    details: [
      {
        title: 'How to count',
        text: 'With the 10 of hearts, the ace of hearts and the king of spades, the 10 and 11 in hearts count. That’s 21 points. The king doesn’t count. What you have right now is always shown next to your hand.',
      },
      {
        title: 'Three of a kind',
        text: 'Three cards of the same rank, for example three eights, count 30.5 points. That goes for three aces too.',
      },
      {
        title: '31 points',
        text: 'An ace and two cards worth ten in one suit make 31. The round is over at once, even if somebody is dealt it. The other person has no more turn.',
      },
      {
        title: 'Both pass',
        text: 'If you pass one right after the other, three new cards come to the middle. After a knock this no longer happens.',
      },
      {
        title: 'Same number of points',
        text: 'Then nobody loses a life. You take turns starting the rounds.',
      },
      {
        title: 'Lives',
        text: 'With three lives you’re out after losing four rounds: three lives and once while swimming.',
      },
    ],
    options: {
      lives: { label: 'Lives', values: { '1': '1', '2': '2', '3': '3' } },
    },
    errors: { alreadyKnocked: 'Somebody has knocked already. This is the last turn.' },
  },
};

export default texts;

export const boardTexts = {
  de: {
    middle: 'Mitte',
    hand: 'Deine Hand',
    handOf: (name: string) => `Karten von ${name}`,
    points: (value: string) => `${value} Punkte`,
    threeAlike: 'Drei Gleiche zählen immer 30,5',
    swap: 'Tauschen',
    swapPreview: (value: string) => `Tauschen: ${value}`,
    swapAll: (value: string) => `Alle drei: ${value}`,
    pass: 'Schieben',
    swapAllLabel: (value: string) => `Alle drei: ${value} Punkte danach`,
    hintAfter: (value: string) => `Nach dem Tausch hast du ${value} Punkte`,
    knock: 'Klopfen',
    hint: 'Tipp auf eine deiner Karten und eine aus der Mitte',
    hintMiddle: 'Jetzt noch eine Karte aus der Mitte',
    hintHand: 'Jetzt noch eine von deinen Karten',
    lastTurn: 'Dein letzter Zug. Danach zeigt ihr eure Karten.',
    renewHint: 'Schiebst du auch, kommen drei neue Karten',
    next: 'Nächste Runde',
    lives: (n: number) => (n === 1 ? '1 Leben' : `${n} Leben`),
    swimming: 'schwimmt',
    out: 'untergegangen',
    knocked: (name: string) => `${name} hat geklopft`,
    loses: (name: string) => `${name} verliert ein Leben`,
    nowSwims: (name: string) => `${name} schwimmt jetzt`,
    fire: (name: string) => `${name} hat 31!`,
    tie: 'Gleich viele Punkte, niemand verliert ein Leben',
    goesUnder: (name: string, a: string, b: string) => `${name} geht unter, ${a} gegen ${b} Punkte`,
    newRound: (name: string) => `Neue Runde. ${name} fängt an.`,
    events: {
      swap: (took: string, gave: string) => `nimmt ${took} und legt ${gave} ab`,
      swapAll: 'tauscht alle drei Karten',
      pass: 'schiebt',
      renewed: 'schiebt auch. Neue Karten in der Mitte',
      knock: 'klopft',
    },
  },
  en: {
    middle: 'Middle',
    hand: 'Your hand',
    handOf: (name: string) => `${name}’s cards`,
    points: (value: string) => `${value} points`,
    threeAlike: 'Three of a kind always counts 30.5',
    swap: 'Swap',
    swapPreview: (value: string) => `Swap: ${value}`,
    swapAll: (value: string) => `All three: ${value}`,
    pass: 'Pass',
    swapAllLabel: (value: string) => `All three: ${value} points afterwards`,
    hintAfter: (value: string) => `After the swap you have ${value} points`,
    knock: 'Knock',
    hint: 'Tap one of your cards and one from the middle',
    hintMiddle: 'Now a card from the middle',
    hintHand: 'Now one of your cards',
    lastTurn: 'Your last turn. After that you show your cards.',
    renewHint: 'If you pass too, three new cards come',
    next: 'Next round',
    lives: (n: number) => (n === 1 ? '1 life' : `${n} lives`),
    swimming: 'swimming',
    out: 'went under',
    knocked: (name: string) => `${name} has knocked`,
    loses: (name: string) => `${name} loses a life`,
    nowSwims: (name: string) => `${name} is swimming now`,
    fire: (name: string) => `${name} has 31!`,
    tie: 'Same number of points, nobody loses a life',
    goesUnder: (name: string, a: string, b: string) => `${name} goes under, ${a} to ${b} points`,
    newRound: (name: string) => `New round. ${name} goes first.`,
    events: {
      swap: (took: string, gave: string) => `takes the ${took} and leaves the ${gave}`,
      swapAll: 'swaps all three cards',
      pass: 'passes',
      renewed: 'passes too. New cards in the middle',
      knock: 'knocks',
    },
  },
};

/** 30.5 is "30,5" in German. */
export const pointsText = (value: number, locale: Locale) =>
  locale === 'de' ? String(value).replace('.', ',') : String(value);

/** Why the hand is worth that much: "Herz: 10 + 11". */
export function countText(hand: HandValue, locale: Locale): string {
  if (hand.suit === null) return boardTexts[locale].threeAlike;
  const suit = SUIT_NAMES[locale][hand.suit];
  const sum = hand.counting.map(pointsOf).join(' + ');
  return `${suit.charAt(0).toUpperCase()}${suit.slice(1)}: ${sum}`;
}

export function eventText(event: SwimEvent, name: string, locale: Locale): string {
  const t = boardTexts[locale].events;
  switch (event.type) {
    case 'swap':
      return `${name} ${t.swap(cardName(event.took, locale), cardName(event.gave, locale))}`;
    case 'pass':
      return `${name} ${event.renewed ? t.renewed : t.pass}`;
    default:
      return `${name} ${t[event.type]}`;
  }
}
