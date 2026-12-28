import { cardName, SUIT_NAMES } from '../../kit/cards';
import type { Card, Suit } from '../../kit/deck';
import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';
import type { MauEvent } from './engine';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Werde als Erstes alle deine Karten los.',
    steps: [
      'Leg eine Karte auf den Stapel. Sie muss die gleiche Farbe oder den gleichen Wert haben wie die Karte, die oben liegt.',
      'Passt nichts, ziehst du eine Karte. Passt die gezogene Karte, darfst du sie gleich legen.',
      'Sieben: Die andere Person zieht zwei Karten oder legt selbst eine Sieben. Dann werden es vier, sechs oder acht.',
      'Acht: Die andere Person setzt aus und du bist noch einmal dran.',
      'Bube: Er passt auf alles außer auf einen Buben. Du wünschst dir eine Farbe, die als Nächstes kommen muss.',
    ],
    win: 'Wer die letzte Karte ablegt, gewinnt die Runde. Wer zuerst genug Runden hat, gewinnt das Spiel.',
    details: [
      {
        title: 'Farben und Werte',
        text: 'Mit Farbe ist Kreuz, Herz, Pik oder Karo gemeint. Gespielt wird mit 32 Karten: 7, 8, 9, 10, Bube, Dame, König und Ass in jeder Farbe.',
      },
      {
        title: 'Mau sagen',
        text: 'Das übernimmt das Spiel für euch. Hat jemand nur noch eine Karte, steht dort Mau. Vergessen geht nicht.',
      },
      {
        title: 'Freiwillig ziehen',
        text: 'Du darfst auch ziehen, wenn du legen könntest. Danach darfst du nur die gezogene Karte legen oder sie behalten.',
      },
      {
        title: 'Nach einer Sieben',
        text: 'Vor dem Start stellt ihr ein, was nach dem Ziehen passiert. Entweder bist du danach ganz normal dran, oder du setzt aus.',
      },
      {
        title: 'Sieben und Bube',
        text: 'Gegen eine Sieben hilft nur eine Sieben, ein Bube nicht.',
      },
      {
        title: 'Letzte Karte',
        text: 'Du darfst mit jeder Karte gewinnen, auch mit Sieben, Acht oder Bube. Die andere Person zieht dann nichts mehr.',
      },
      {
        title: 'Anfang und leerer Stapel',
        text: 'Die erste offene Karte ist nie eine Sieben, eine Acht oder ein Bube. Ist der Stapel zum Ziehen leer, werden die abgelegten Karten neu gemischt, nur die oberste bleibt liegen. Wer die Runde verloren hat, fängt die nächste an.',
      },
    ],
    options: {
      target: { label: 'Gewonnene Runden zum Sieg', values: { '1': '1', '2': '2', '3': '3' } },
      cards: { label: 'Karten am Anfang', values: { '5': '5', '7': '7' } },
      afterSeven: {
        label: 'Nach dem Ziehen wegen einer Sieben',
        values: { play: 'Normal dran', skip: 'Aussetzen' },
      },
    },
    errors: {
      noFit: 'Diese Karte passt nicht. Es zählt die gleiche Farbe oder der gleiche Wert.',
      needSeven: 'Jetzt hilft nur eine Sieben. Sonst musst du ziehen.',
      jackOnJack: 'Ein Bube darf nicht auf einen Buben.',
      wishMissing: 'Wünsch dir erst eine Farbe.',
      onlyDrawn: 'Du darfst jetzt nur die gezogene Karte legen.',
      nothingToDraw: 'Es gibt keine Karten mehr zum Ziehen. Leg eine Karte.',
    },
  },
  en: {
    goal: 'Be the first to get rid of all your cards.',
    steps: [
      'Put a card on the pile. It needs the same suit or the same rank as the card on top.',
      'If nothing fits, you draw a card. If the card you drew fits, you may play it right away.',
      'Seven: the other person draws two cards or plays a seven as well. Then it’s four, six or eight.',
      'Eight: the other person misses a turn and you go again.',
      'Jack: it fits on anything except another jack. You wish for a suit that has to come next.',
    ],
    win: 'Whoever plays their last card wins the round. Whoever has enough rounds first wins the game.',
    details: [
      {
        title: 'Suits and ranks',
        text: 'The suits are clubs, hearts, spades and diamonds. You play with 32 cards: 7, 8, 9, 10, jack, queen, king and ace of each suit.',
      },
      {
        title: 'Saying Mau',
        text: 'The game does that for you. If somebody has only one card left, it says Mau there. Nobody can forget it.',
      },
      {
        title: 'Drawing by choice',
        text: 'You may also draw if you could play. After that you may only play the card you drew, or keep it.',
      },
      {
        title: 'After a seven',
        text: 'Before the start you choose what happens after drawing. Either you take your normal turn, or you miss it.',
      },
      {
        title: 'Seven and jack',
        text: 'Only a seven helps against a seven, a jack does not.',
      },
      {
        title: 'Last card',
        text: 'You may win with any card, also with a seven, an eight or a jack. The other person draws nothing then.',
      },
      {
        title: 'Start and empty stock',
        text: 'The first open card is never a seven, an eight or a jack. When there are no cards left to draw, the played cards are shuffled again and only the top one stays. Whoever lost the round begins the next one.',
      },
    ],
    options: {
      target: { label: 'Rounds needed to win', values: { '1': '1', '2': '2', '3': '3' } },
      cards: { label: 'Cards at the start', values: { '5': '5', '7': '7' } },
      afterSeven: {
        label: 'After drawing because of a seven',
        values: { play: 'Normal turn', skip: 'Miss the turn' },
      },
    },
    errors: {
      noFit: 'This card doesn’t fit. It needs the same suit or the same rank.',
      needSeven: 'Only a seven helps now. Otherwise you have to draw.',
      jackOnJack: 'A jack may not go on a jack.',
      wishMissing: 'Wish for a suit first.',
      onlyDrawn: 'You may only play the card you drew now.',
      nothingToDraw: 'There are no cards left to draw. Play a card.',
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    cards: (n: number) => (n === 1 ? 'Mau! Noch 1 Karte' : `${n} Karten`),
    hand: 'Deine Karten',
    stock: (n: number) => `Stapel zum Ziehen, ${n} Karten`,
    pile: (card: string) => `Oben liegt ${card}`,
    wish: (suit: string) => `Gewünscht ist ${suit}`,
    wished: 'Wunsch',
    fresh: 'neu',
    draw: 'Karte ziehen',
    drawMany: (n: number) => `${n} Karten ziehen`,
    pass: 'Aussetzen',
    keep: 'Behalten',
    play: (card: string) => `${card} legen`,
    choose: 'Karte wählen',
    chooseHint: 'Tipp auf eine Karte, die passt',
    noneHint: 'Nichts passt. Zieh eine Karte.',
    stuckHint: 'Nichts passt und der Stapel ist leer.',
    sevenHint: (n: number) => `Leg eine Sieben oder zieh ${n} Karten`,
    sevenOnlyDraw: (n: number) => `Du hast keine Sieben. Zieh ${n} Karten.`,
    drawnHint: (card: string) => `${card} gezogen. Die passt!`,
    wishHint: 'Welche Farbe wünschst du dir?',
    wishFor: (suit: string) => `${suit} wünschen`,
    nextRound: 'Nächste Runde',
    roundWon: (name: string) => `${name} gewinnt die Runde`,
    newRound: (name: string) => `Neue Runde. ${name} fängt an.`,
    leftOver: (n: number) => (n === 1 ? '1 Karte war übrig' : `${n} Karten waren übrig`),
    drewKept: 'Gezogen und behalten. Die neuen Karten stehen etwas höher.',
    events: {
      play: (card: string) => `legt ${card}`,
      wish: (suit: string) => `wünscht sich ${suit}`,
      draw: (n: number) => (n === 1 ? 'zieht 1 Karte' : `zieht ${n} Karten`),
      pass: 'setzt aus',
    },
  },
  en: {
    cards: (n: number) => (n === 1 ? 'Mau! 1 card left' : `${n} cards`),
    hand: 'Your cards',
    stock: (n: number) => `Cards to draw, ${n} left`,
    pile: (card: string) => `On top: ${card}`,
    wish: (suit: string) => `The wish is ${suit}`,
    wished: 'Wish',
    fresh: 'new',
    draw: 'Draw a card',
    drawMany: (n: number) => `Draw ${n} cards`,
    pass: 'Miss a turn',
    keep: 'Keep it',
    play: (card: string) => `Play ${card}`,
    choose: 'Pick a card',
    chooseHint: 'Tap a card that fits',
    noneHint: 'Nothing fits. Draw a card.',
    stuckHint: 'Nothing fits and there are no cards to draw.',
    sevenHint: (n: number) => `Play a seven or draw ${n} cards`,
    sevenOnlyDraw: (n: number) => `You have no seven. Draw ${n} cards.`,
    drawnHint: (card: string) => `You drew the ${card}. It fits!`,
    wishHint: 'Which suit do you wish for?',
    wishFor: (suit: string) => `Wish for ${suit}`,
    nextRound: 'Next round',
    roundWon: (name: string) => `${name} wins the round`,
    newRound: (name: string) => `New round. ${name} goes first.`,
    leftOver: (n: number) => (n === 1 ? '1 card was left' : `${n} cards were left`),
    drewKept: 'Drawn and kept. The new cards stand a little higher.',
    events: {
      play: (card: string) => `plays ${card}`,
      wish: (suit: string) => `wishes for ${suit}`,
      draw: (n: number) => (n === 1 ? 'draws 1 card' : `draws ${n} cards`),
      pass: 'misses a turn',
    },
  },
};

export const suitName = (suit: Suit, locale: Locale) => SUIT_NAMES[locale][suit];

/** "Mia zieht 1 Karte, legt Pik 8". */
export function turnText(name: string, events: readonly MauEvent[], locale: Locale): string {
  const t = boardTexts[locale].events;
  const parts = events.flatMap((event) => {
    if (event.type === 'draw') return [t.draw(event.count)];
    if (event.type === 'pass') return [t.pass];
    const played = t.play(cardName(event.card as Card, locale));
    return event.wish ? [played, t.wish(suitName(event.wish, locale))] : [played];
  });
  return `${name} ${parts.join(', ')}`;
}
