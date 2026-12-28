import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';
import { CARDS, type CardId } from './cards';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Stell dir ein Deck aus Meerestieren zusammen und bring das Riff der anderen Person auf null.',
    steps: [
      'Zuerst wählt jeder sechsmal eine von drei Karten. Jede kommt zweimal in dein Deck.',
      'Bist du dran, ziehst du eine Karte und bekommst Perlen zum Bezahlen. Jede Runde ist es eine Perle mehr, bis acht.',
      'Leg Tiere in deine vier Bahnen. Das Schwert zeigt den Angriff eines Tiers, das grüne Kreuz sein Leben.',
      'Am Ende deines Zugs greifen deine Tiere an: das Tier gegenüber oder, wenn dort keins liegt, das Riff. Neue Tiere ruhen erst einen Zug.',
      'Trickkarten wirken sofort. Tipp eine Karte an, dann steht da, was sie kann.',
    ],
    win: 'Wer das Riff der anderen Person zuerst auf null bringt. Jedes Riff beginnt mit 18.',
    details: [
      {
        title: 'Angriff',
        text: 'Deine Tiere greifen von links nach rechts an. Nur wer dran ist, macht Schaden, das getroffene Tier schlägt nicht zurück. Schaden bleibt, bis das Tier geheilt oder besiegt ist. Was zu viel ist, verfällt, außer die Karte sagt etwas anderes. Die Muschel greift nie an, die Koralle gibt ihr nur Leben.',
      },
      {
        title: 'Karten auf der Hand',
        text: 'Wer anfängt, beginnt mit drei Karten, die andere Person mit fünf. Das gleicht den ersten Zug aus. Mehr als sieben Karten hast du nie, dann ziehst du nicht, und eine Welle legt dein Tier auf den Ablagestapel. Ist dein Deck leer, werden deine gespielten und besiegten Karten neu gemischt.',
      },
      {
        title: 'Perlen',
        text: 'In der ersten Runde hast du zwei Perlen. Was du nicht ausgibst, ist im nächsten Zug weg.',
      },
      {
        title: 'Sturm',
        text: 'Ab Runde 8 kommt ein Sturm. Am Anfang deines Zugs verliert dein Riff dann 1, in der nächsten Runde 2, dann 3 und so weiter. So findet jede Partie ein Ende.',
      },
      {
        title: 'Auswahl',
        text: 'Ihr bekommt beide dieselben Karten zur Wahl. Was die andere Person nimmt, seht ihr erst, wenn sie es spielt.',
      },
      {
        title: 'Betäubt und ruht',
        text: 'Ein Tier, das ruht, ist gerade erst gekommen. Ein betäubtes Tier lässt seinen nächsten Angriff aus.',
      },
    ],
    errors: {
      energy: 'Dafür reichen deine Perlen nicht.',
      laneTaken: 'Diese Bahn ist schon besetzt.',
      noTarget: 'Dafür brauchst du ein passendes Tier.',
    },
  },
  en: {
    goal: 'Put together a deck of sea creatures and bring the other person’s reef down to zero.',
    steps: [
      'First you each choose one of three cards, six times. Every card goes into your deck twice.',
      'On your turn you draw a card and get pearls to pay with. Every round it’s one pearl more, up to eight.',
      'Put animals into your four lanes. The sword shows how hard an animal attacks, the green cross shows its health.',
      'At the end of your turn your animals attack: the animal opposite or, if there is none, the reef. New animals rest for one turn first.',
      'Trick cards work right away. Tap a card and you see what it does.',
    ],
    win: 'Whoever brings the other reef down to zero first. Each reef starts at 18.',
    details: [
      {
        title: 'Attack',
        text: 'Your animals attack from left to right. Only the person whose turn it is does damage, the animal that gets hit doesn’t strike back. Damage stays until the animal is healed or defeated. Anything too much is lost, unless the card says otherwise. The clam never attacks, coral only gives it health.',
      },
      {
        title: 'Cards in hand',
        text: 'Whoever goes first starts with three cards, the other person with five. That evens out the first turn. You never hold more than seven cards, then you don’t draw, and a wave puts your animal on the discard pile. When your deck is empty, your played and defeated cards are shuffled again.',
      },
      {
        title: 'Pearls',
        text: 'In the first round you have two pearls. What you don’t spend is gone on your next turn.',
      },
      {
        title: 'Storm',
        text: 'From round 8 on there is a storm. At the start of your turn your reef loses 1, in the next round 2, then 3 and so on. That way every game comes to an end.',
      },
      {
        title: 'Choosing',
        text: 'You both get the same cards to choose from. You only see what the other person took once they play it.',
      },
      {
        title: 'Stunned and resting',
        text: 'A resting animal has only just arrived. A stunned animal misses its next attack.',
      },
    ],
    errors: {
      energy: 'You don’t have enough pearls for that.',
      laneTaken: 'This lane is taken.',
      noTarget: 'You need a fitting animal for that.',
    },
  },
};

export default texts;

interface CardText {
  name: string;
  text: string;
}

const c = CARDS;

export const CARD_TEXTS: Record<Locale, Record<CardId, CardText>> = {
  de: {
    shrimp: { name: 'Garnele', text: `Wenn sie kommt, ziehst du ${c.shrimp.arrive.draw} Karte.` },
    hermit: { name: 'Einsiedlerkrebs', text: 'Klein, aber zäh.' },
    seahorse: { name: 'Seepferdchen', text: 'Schnell: greift sofort an.' },
    puffer: {
      name: 'Kugelfisch',
      text: `Wird er besiegt, bekommt das Tier gegenüber ${c.puffer.lastHit} Schaden.`,
    },
    jelly: { name: 'Qualle', text: 'Giftig: besiegt jedes Tier, dem sie Schaden macht.' },
    starfish: { name: 'Seestern', text: 'Heilt sich am Anfang deines Zugs ganz.' },
    clam: {
      name: 'Muschel',
      text: `Greift nicht an. Heilt am Anfang deines Zugs dein Riff um ${c.clam.tend}.`,
    },
    bottle: { name: 'Flaschenpost', text: `Zieh ${c.bottle.draw} Karten.` },
    wave: { name: 'Welle', text: 'Spült ein gegnerisches Tier zurück auf die Hand.' },
    coral: {
      name: 'Koralle',
      text: `Eins deiner Tiere bekommt ${c.coral.attack} Angriff und ${c.coral.health} Leben dazu.`,
    },
    flyer: { name: 'Fliegender Fisch', text: 'Springt über Tiere und trifft immer das Riff.' },
    ray: { name: 'Rochen', text: 'Wenn er kommt, betäubt er das Tier gegenüber.' },
    dolphin: {
      name: 'Delfin',
      text: `Wenn er kommt, heilt er dein Riff um ${c.dolphin.arrive.heal}.`,
    },
    lobster: { name: 'Hummer', text: 'Panzer: jeder Treffer macht 1 Schaden weniger.' },
    swordfish: { name: 'Schwertfisch', text: 'Schaden, der übrig bleibt, trifft das Riff.' },
    otter: { name: 'Seeotter', text: 'Schnell: greift sofort an.' },
    whirl: { name: 'Strudel', text: `Macht einem gegnerischen Tier ${c.whirl.hit} Schaden.` },
    turtle: { name: 'Schildkröte', text: 'Panzer: jeder Treffer macht 1 Schaden weniger.' },
    moray: {
      name: 'Muräne',
      text: `Wenn sie kommt, macht sie dem Tier gegenüber ${c.moray.arrive.hit} Schaden.`,
    },
    angler: {
      name: 'Anglerfisch',
      text: 'Besiegt er ein Tier, bekommt er 1 Angriff und 1 Leben dazu.',
    },
    octopus: { name: 'Krake', text: 'Trifft auch die Tiere in den Bahnen daneben.' },
    shark: { name: 'Hai', text: 'Schnell: greift sofort an.' },
    flood: {
      name: 'Sturmflut',
      text: `Macht allen gegnerischen Tieren ${c.flood.hitAll} Schaden.`,
    },
    whale: { name: 'Wal', text: 'Riesig und kaum aufzuhalten.' },
  },
  en: {
    shrimp: { name: 'Shrimp', text: `When it arrives, you draw ${c.shrimp.arrive.draw} card.` },
    hermit: { name: 'Hermit crab', text: 'Small but tough.' },
    seahorse: { name: 'Seahorse', text: 'Quick: attacks right away.' },
    puffer: {
      name: 'Pufferfish',
      text: `When it’s defeated, the animal opposite takes ${c.puffer.lastHit} damage.`,
    },
    jelly: { name: 'Jellyfish', text: 'Poison: defeats every animal it damages.' },
    starfish: { name: 'Starfish', text: 'Heals completely at the start of your turn.' },
    clam: {
      name: 'Clam',
      text: `Doesn’t attack. Heals your reef by ${c.clam.tend} at the start of your turn.`,
    },
    bottle: { name: 'Message in a bottle', text: `Draw ${c.bottle.draw} cards.` },
    wave: { name: 'Wave', text: 'Washes an enemy animal back to the hand.' },
    coral: {
      name: 'Coral',
      text: `One of your animals gets ${c.coral.attack} more attack and ${c.coral.health} more health.`,
    },
    flyer: { name: 'Flying fish', text: 'Leaps over animals and always hits the reef.' },
    ray: { name: 'Ray', text: 'When it arrives, it stuns the animal opposite.' },
    dolphin: {
      name: 'Dolphin',
      text: `When it arrives, it heals your reef by ${c.dolphin.arrive.heal}.`,
    },
    lobster: { name: 'Lobster', text: 'Shell: every hit does 1 damage less.' },
    swordfish: { name: 'Swordfish', text: 'Damage that is left over hits the reef.' },
    otter: { name: 'Sea otter', text: 'Quick: attacks right away.' },
    whirl: { name: 'Whirlpool', text: `Does ${c.whirl.hit} damage to an enemy animal.` },
    turtle: { name: 'Turtle', text: 'Shell: every hit does 1 damage less.' },
    moray: {
      name: 'Moray eel',
      text: `When it arrives, it does ${c.moray.arrive.hit} damage to the animal opposite.`,
    },
    angler: {
      name: 'Anglerfish',
      text: 'When it defeats an animal, it gets 1 more attack and 1 more health.',
    },
    octopus: { name: 'Octopus', text: 'Also hits the animals in the lanes next to it.' },
    shark: { name: 'Shark', text: 'Quick: attacks right away.' },
    flood: { name: 'Storm tide', text: `Does ${c.flood.hitAll} damage to all enemy animals.` },
    whale: { name: 'Whale', text: 'Huge and hard to stop.' },
  },
};

export const boardTexts = {
  de: {
    choose: (n: number, of: number) => `Karte ${n} von ${of}: Welche nimmst du?`,
    take: (name: string) => `${name} nehmen`,
    pickFirst: 'Karte wählen',
    yourDeck: 'Dein Deck, jede Karte zweimal',
    emptyPick: 'noch frei',
    draftDone: 'Dein Deck ist fertig',
    draftWait: 'Gleich geht es los.',
    cost: (n: number) => (n === 1 ? '1 Perle' : `${n} Perlen`),
    attack: (n: number) => `Angriff ${n}`,
    health: (n: number, max?: number) =>
      max === undefined || max === n ? `Leben ${n}` : `Leben ${n} von ${max}`,
    trick: 'Trickkarte',
    reef: 'Riff',
    reefLabel: (name: string, n: number) => `Riff von ${name}: ${n}`,
    pearls: (n: number, max: number) => `Perlen: ${n} von ${max}`,
    deck: 'Deck',
    hand: 'Deine Karten',
    handCount: (n: number) => `Hand ${n}`,
    lane: (n: number) => `Bahn ${n}`,
    of: (name: string) => `bei ${name}`,
    empty: 'leer',
    resting: 'ruht',
    stunned: 'betäubt',
    defeated: (name: string) => `${name} besiegt`,
    play: 'Ausspielen',
    toLane: 'Tipp auf eine freie Bahn',
    toEnemy: 'Tipp auf ein gegnerisches Tier',
    toOwn: 'Tipp auf eins deiner Tiere',
    full: 'Alle deine Bahnen sind besetzt',
    noTarget: 'Gerade gibt es kein Tier dafür',
    tooExpensive: (cost: number, energy: number) =>
      `Kostet ${cost}, du hast noch ${energy} ${energy === 1 ? 'Perle' : 'Perlen'}`,
    attackEnd: 'Angreifen',
    end: 'Zug beenden',
    hint: 'Tipp auf eine Karte, um sie zu lesen und zu spielen.',
    round: (n: number) => `Runde ${n}`,
    storm: (n: number) => `Sturm: ${n} Schaden`,
    stormSoon: 'Nächste Runde kommt ein Sturm',
    plays: (name: string, cards: string) => `${name} spielt ${cards}.`,
    playsNothing: (name: string) => `${name} spielt keine Karte.`,
    reefHit: (name: string, n: number) => `Riff von ${name}: ${n} Schaden.`,
    beaten: (cards: string) => `Besiegt: ${cards}.`,
    stormHit: (n: number) => `Sturm: ${n} Schaden.`,
    healed: (name: string, n: number) => `Riff von ${name} heilt ${n}.`,
    decks: (name: string, cards: string) => `Deck von ${name}: ${cards}`,
  },
  en: {
    choose: (n: number, of: number) => `Card ${n} of ${of}: which one do you take?`,
    take: (name: string) => `Take ${name}`,
    pickFirst: 'Pick a card',
    yourDeck: 'Your deck, every card twice',
    emptyPick: 'still free',
    draftDone: 'Your deck is ready',
    draftWait: 'It’s about to start.',
    cost: (n: number) => (n === 1 ? '1 pearl' : `${n} pearls`),
    attack: (n: number) => `Attack ${n}`,
    health: (n: number, max?: number) =>
      max === undefined || max === n ? `Health ${n}` : `Health ${n} of ${max}`,
    trick: 'Trick card',
    reef: 'Reef',
    reefLabel: (name: string, n: number) => `${name}’s reef: ${n}`,
    pearls: (n: number, max: number) => `Pearls: ${n} of ${max}`,
    deck: 'Deck',
    hand: 'Your cards',
    handCount: (n: number) => `Hand ${n}`,
    lane: (n: number) => `Lane ${n}`,
    of: (name: string) => `of ${name}`,
    empty: 'empty',
    resting: 'resting',
    stunned: 'stunned',
    defeated: (name: string) => `${name} defeated`,
    play: 'Play it',
    toLane: 'Tap a free lane',
    toEnemy: 'Tap an enemy animal',
    toOwn: 'Tap one of your animals',
    full: 'All your lanes are taken',
    noTarget: 'There is no animal for it right now',
    tooExpensive: (cost: number, energy: number) =>
      `Costs ${cost}, you have ${energy} ${energy === 1 ? 'pearl' : 'pearls'} left`,
    attackEnd: 'Attack',
    end: 'End turn',
    hint: 'Tap a card to read it and play it.',
    round: (n: number) => `Round ${n}`,
    storm: (n: number) => `Storm: ${n} damage`,
    stormSoon: 'A storm comes next round',
    plays: (name: string, cards: string) => `${name} plays ${cards}.`,
    playsNothing: (name: string) => `${name} plays no card.`,
    reefHit: (name: string, n: number) => `${name}’s reef: ${n} damage.`,
    beaten: (cards: string) => `Defeated: ${cards}.`,
    stormHit: (n: number) => `Storm: ${n} damage.`,
    healed: (name: string, n: number) => `${name}’s reef heals ${n}.`,
    decks: (name: string, cards: string) => `${name}’s deck: ${cards}`,
  },
};
