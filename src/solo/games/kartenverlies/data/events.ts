import type { FoeId } from './foes';
import type { RelicId } from './relics';
import type { CardId, Text } from './types';

/** What an event does to the run. The texts are made from these numbers. */
export type Gain =
  | { k: 'hp'; n: number }
  | { k: 'maxHp'; n: number }
  | { k: 'gold'; n: number }
  | { k: 'relic'; id?: RelicId }
  | { k: 'card'; id: CardId }
  | { k: 'choose'; rare?: true }
  | { k: 'improve'; n: number }
  | { k: 'pick'; why: PickWhy }
  | { k: 'fight'; foes: readonly FoeId[] };
export type PickWhy = 'improve' | 'remove' | 'change';

export interface Choice {
  label: Text;
  do: readonly Gain[];
  after: Text;
  /** Percent. Otherwise `lose` and `afterLose`. */
  chance?: number;
  lose?: readonly Gain[];
  afterLose?: Text;
}

export interface EventDef {
  name: Text;
  text: Text;
  /** Chapters in which it may happen, all by default. */
  chapters?: readonly number[];
  art: string;
  choices: readonly Choice[];
}
export type EventId = string;

const t = (de: string, en: string): Text => ({ de, en });
const leave = (de: string, en: string): Choice => ({
  label: t('Weitergehen', 'Walk on'),
  do: [],
  after: t(de, en),
});

export const EVENTS: Record<EventId, EventDef> = {
  well: {
    name: t('Der Brunnenschacht', 'The Well Shaft'),
    text: t(
      'Von oben fällt ein Kreis aus Mondlicht herab. Auf dem Grund glitzern Münzen, die sich jemand gewünscht hat.',
      'A circle of moonlight falls from above. Coins that somebody wished on glitter at the bottom.',
    ),
    art: 'well',
    choices: [
      {
        label: t('Einen Wunsch stehlen', 'Steal a wish'),
        do: [
          { k: 'relic', id: 'wishCoin' },
          { k: 'card', id: 'doubt' },
        ],
        after: t(
          'Eine Münze ist warm. Du steckst sie ein und schämst dich ein wenig.',
          'One coin is warm. You pocket it and feel a little ashamed.',
        ),
      },
      {
        label: t('Vom klaren Wasser trinken', 'Drink the clear water'),
        do: [{ k: 'hp', n: 14 }],
        after: t('Kalt, klar und genau richtig.', 'Cold, clear and just right.'),
      },
      {
        label: t('30 Taler hineinwerfen', 'Toss in 30 coins'),
        do: [
          { k: 'gold', n: -30 },
          { k: 'pick', why: 'remove' },
        ],
        after: t('Du wünschst dir etwas weg.', 'You wish something away.'),
      },
    ],
  },
  sleeper: {
    name: t('Der schlafende Riese', 'The Sleeping Giant'),
    text: t(
      'Er füllt den halben Gang. In seiner Faust steckt etwas, das leise klingt.',
      'He fills half the passage. Something in his fist is ringing softly.',
    ),
    art: 'giant',
    choices: [
      {
        label: t('Die Finger aufbiegen', 'Pry his fingers open'),
        do: [{ k: 'relic' }],
        chance: 60,
        after: t('Er schnarcht weiter. Glück gehabt.', 'He keeps snoring. Lucky you.'),
        lose: [{ k: 'hp', n: -12 }],
        afterLose: t(
          'Er dreht sich um. Auf dich. Dann schläft er weiter.',
          'He rolls over. Onto you. Then he goes on sleeping.',
        ),
      },
      {
        label: t('Ihm ein Schlaflied singen', 'Sing him a lullaby'),
        do: [{ k: 'improve', n: 1 }],
        after: t(
          'Beim Singen fällt dir ein, wie es besser geht.',
          'While singing you remember how to do things better.',
        ),
      },
      leave('Auf Zehenspitzen vorbei.', 'Past him on tiptoe.'),
    ],
  },
  mushrooms: {
    name: t('Pilzbeet', 'Mushroom Bed'),
    text: t(
      'Drei Sorten, keine kennst du. Eine leuchtet, eine duftet nach Suppe, eine sieht dich an.',
      'Three kinds, and you know none of them. One glows, one smells of soup, one is looking at you.',
    ),
    chapters: [0, 1],
    art: 'mushroom',
    choices: [
      {
        label: t('Den leuchtenden essen', 'Eat the glowing one'),
        do: [
          { k: 'hp', n: -8 },
          { k: 'improve', n: 2 },
        ],
        after: t(
          'Dir wird übel. Dann wird dir einiges klar.',
          'You feel sick. Then a few things become clear.',
        ),
      },
      {
        label: t('Den duftenden essen', 'Eat the fragrant one'),
        do: [{ k: 'hp', n: 10 }],
        after: t('Schmeckt wirklich nach Suppe.', 'It really does taste of soup.'),
      },
      {
        label: t('Den dritten fragen', 'Ask the third one'),
        do: [{ k: 'pick', why: 'change' }],
        after: t('Er flüstert dir einen Tausch zu.', 'It whispers a trade to you.'),
      },
    ],
  },
  tollgate: {
    name: t('Zoll', 'Toll'),
    text: t(
      'Zwei Ratten sitzen auf einem Brett quer im Gang. Eine hält einen Hut hin.',
      'Two rats sit on a plank across the passage. One is holding out a hat.',
    ),
    chapters: [0],
    art: 'rat',
    choices: [
      {
        label: t('Bezahlen', 'Pay'),
        do: [{ k: 'gold', n: -25 }, { k: 'choose' }],
        after: t(
          'Sie nicken und zeigen dir einen Kniff.',
          'They nod and show you a trick of the trade.',
        ),
      },
      {
        label: t('Das Brett wegziehen', 'Pull the plank away'),
        do: [{ k: 'fight', foes: ['rat', 'rat', 'rat'] }],
        after: t('Es waren doch drei.', 'There were three of them after all.'),
      },
      {
        label: t('Durch das kalte Wasser waten', 'Wade through the cold water'),
        do: [{ k: 'hp', n: -6 }],
        after: t('Nass, aber frei.', 'Wet, but free.'),
      },
    ],
  },
  altar: {
    name: t('Der Tisch aus Stein', 'The Stone Table'),
    text: t(
      'In der Mitte eine Schale, am Rand eingetrocknetes Wachs. Es riecht nach alten Versprechen.',
      'A bowl in the middle, dried wax around the edge. It smells of old promises.',
    ),
    art: 'altar',
    choices: [
      {
        label: t('Blut geben', 'Give blood'),
        do: [{ k: 'maxHp', n: -6 }, { k: 'relic' }],
        after: t(
          'Die Schale leert sich. Etwas liegt darin.',
          'The bowl drains. Something is lying in it.',
        ),
      },
      {
        label: t('Eine Karte opfern', 'Offer a card'),
        do: [
          { k: 'hp', n: -5 },
          { k: 'pick', why: 'remove' },
        ],
        after: t('Sie brennt ohne Rauch.', 'It burns without smoke.'),
      },
      {
        label: t('Die Kerzen anzünden', 'Light the candles'),
        do: [{ k: 'maxHp', n: 5 }],
        after: t('Es wird warm um dein Herz.', 'Your heart grows warm.'),
      },
    ],
  },
  dice: {
    name: t('Der Würfelspieler', 'The Dice Player'),
    text: t(
      'Ein Mann ohne Gesicht schiebt dir einen Becher hin. „Eine Runde. Nur eine.“',
      'A man without a face pushes a cup towards you. “One round. Just one.”',
    ),
    art: 'dice',
    choices: [
      {
        label: t('Um Taler spielen', 'Play for coins'),
        do: [{ k: 'gold', n: 60 }],
        chance: 50,
        after: t('Er lacht. Zumindest klingt es so.', 'He laughs. At least it sounds like it.'),
        lose: [{ k: 'gold', n: -35 }],
        afterLose: t('Er streicht das Geld ein.', 'He rakes in the money.'),
      },
      {
        label: t('Um eine Erinnerung spielen', 'Play for a memory'),
        do: [{ k: 'choose', rare: true }],
        chance: 50,
        after: t(
          'Er gibt dir eine Erinnerung, die nicht deine ist.',
          'He gives you a memory that is not yours.',
        ),
        lose: [{ k: 'card', id: 'grudge' }],
        afterLose: t(
          'Du weißt nicht mehr, warum du wütend bist.',
          'You no longer know why you are angry.',
        ),
      },
      leave('Er mischt schon für den Nächsten.', 'He is already shaking the cup for the next one.'),
    ],
  },
  library: {
    name: t('Die nasse Bibliothek', 'The Soaked Library'),
    text: t(
      'Die Regale stehen im Wasser. Ein Buch liegt trocken auf einem Pult.',
      'The shelves are standing in water. One book lies dry on a lectern.',
    ),
    chapters: [1, 2],
    art: 'book',
    choices: [
      {
        label: t('Das Buch lesen', 'Read the book'),
        do: [
          { k: 'choose', rare: true },
          { k: 'card', id: 'doubt' },
        ],
        after: t(
          'Das letzte Kapitel hättest du auslassen sollen.',
          'You should have skipped the last chapter.',
        ),
      },
      {
        label: t('In den eigenen Notizen blättern', 'Leaf through your own notes'),
        do: [{ k: 'pick', why: 'improve' }],
        after: t('Da stand die Antwort ja schon.', 'The answer was there all along.'),
      },
      {
        label: t('Auf dem Pult schlafen', 'Sleep on the lectern'),
        do: [{ k: 'hp', n: 12 }],
        after: t('Hart, aber trocken.', 'Hard, but dry.'),
      },
    ],
  },
  toadling: {
    name: t('Die kleine Unke', 'The Little Toad'),
    text: t(
      'Sie sitzt auf einer Laterne, die schon lange aus ist, und quakt so traurig, dass die Steine schwitzen.',
      'It sits on a lantern that went out long ago and croaks so sadly that the stones are sweating.',
    ),
    chapters: [1],
    art: 'toad',
    choices: [
      {
        label: t('Von deinem Öl abgeben', 'Share your oil'),
        do: [
          { k: 'hp', n: -9 },
          { k: 'relic', id: 'toadTear' },
        ],
        after: t(
          'Du tappst im Dunkeln und stößt dich. Sie schenkt dir etwas.',
          'You stumble through the dark and hurt yourself. It gives you something.',
        ),
      },
      {
        label: t('Mitsingen', 'Sing along'),
        do: [{ k: 'maxHp', n: 4 }],
        after: t('Zu zweit klingt es fast fröhlich.', 'With two voices it almost sounds cheerful.'),
      },
      {
        label: t('Die Laterne mitnehmen', 'Take the lantern'),
        do: [
          { k: 'gold', n: 45 },
          { k: 'card', id: 'grudge' },
        ],
        after: t('Das Quaken folgt dir noch lange.', 'The croaking follows you for a long time.'),
      },
    ],
  },
  collapse: {
    name: t('Einsturz', 'Cave-in'),
    text: t(
      'Es knirscht. Du hast noch genau einen Atemzug, um dich zu entscheiden.',
      'There is a crunch. You have exactly one breath left to decide.',
    ),
    art: 'rocks',
    choices: [
      {
        label: t('Springen', 'Jump'),
        do: [],
        chance: 55,
        after: t('Hinter dir kracht es. Du bist heil.', 'It crashes behind you. You are unharmed.'),
        lose: [{ k: 'hp', n: -16 }],
        afterLose: t('Fast weit genug.', 'Almost far enough.'),
      },
      {
        label: t('Den Rucksack opfern', 'Sacrifice the backpack'),
        do: [{ k: 'gold', n: -40 }],
        after: t('Er bremst die Steine. Gerade so.', 'It slows the stones down. Just about.'),
      },
      {
        label: t('Die Decke stemmen', 'Hold up the ceiling'),
        do: [
          { k: 'hp', n: -7 },
          { k: 'improve', n: 1 },
        ],
        after: t('Danach fühlt sich alles leichter an.', 'Afterwards everything feels lighter.'),
      },
    ],
  },
  letters: {
    name: t('Briefe von oben', 'Letters from Above'),
    text: t(
      'Ein Rohr aus dem Dorf. Jemand schickt Körbe hinunter, seit Jahren. Heute liegt dein Name darauf.',
      'A pipe from the village. Somebody has been sending baskets down for years. Today your name is on one.',
    ),
    art: 'letter',
    choices: [
      {
        label: t('Das Brot essen', 'Eat the bread'),
        do: [{ k: 'relic', id: 'villageBread' }],
        after: t('Es ist noch warm. Du auch.', 'It is still warm. So are you.'),
      },
      {
        label: t('Den Brief beantworten', 'Answer the letter'),
        do: [{ k: 'pick', why: 'remove' }],
        after: t('Beim Schreiben lässt du etwas los.', 'While writing you let go of something.'),
      },
      {
        label: t('Das Geld nehmen', 'Take the money'),
        do: [{ k: 'gold', n: 55 }],
        after: t('„Für den Heimweg“, steht dabei.', '“For the way home”, the note says.'),
      },
    ],
  },
  mirrorHall: {
    name: t('Spiegelsaal', 'Hall of Mirrors'),
    text: t(
      'In jedem Spiegel hältst du die Laterne ein wenig anders. Einer von euch macht es richtig.',
      'In every mirror you hold the lantern a little differently. One of you is doing it right.',
    ),
    chapters: [1, 2],
    art: 'mirror',
    choices: [
      {
        label: t('Mit dem Spiegelbild tauschen', 'Trade places with the reflection'),
        do: [
          { k: 'pick', why: 'change' },
          { k: 'pick', why: 'change' },
        ],
        after: t('Du bist fast noch dieselbe Person.', 'You are almost the same person.'),
      },
      {
        label: t('Genau hinsehen', 'Look closely'),
        do: [
          { k: 'hp', n: -6 },
          { k: 'pick', why: 'improve' },
        ],
        after: t('Es tut weh, aber es stimmt.', 'It hurts, but it is true.'),
      },
      {
        label: t('Einen Spiegel zerschlagen', 'Smash a mirror'),
        do: [
          { k: 'card', id: 'mirrorShard' },
          { k: 'card', id: 'load' },
        ],
        after: t('Eine Scherbe steckst du ein.', 'You pocket one of the shards.'),
      },
    ],
  },
  furnace: {
    name: t('Der kalte Ofen', 'The Cold Furnace'),
    text: t(
      'Groß wie ein Haus. In der Asche glimmt noch ein einziger Punkt.',
      'As big as a house. A single speck still glows in the ashes.',
    ),
    chapters: [2],
    art: 'furnace',
    choices: [
      {
        label: t('Hineingreifen', 'Reach in'),
        do: [{ k: 'hp', n: -12 }, { k: 'relic' }],
        after: t('Heiß. Aber es hat sich gelohnt.', 'Hot. But it was worth it.'),
      },
      {
        label: t('Karten in die Glut halten', 'Hold cards into the embers'),
        do: [
          { k: 'improve', n: 2 },
          { k: 'card', id: 'load' },
        ],
        after: t(
          'Zwei werden schöner. Etwas Schweres bleibt.',
          'Two of them improve. Something heavy stays.',
        ),
      },
      {
        label: t('Dich wärmen', 'Warm yourself'),
        do: [{ k: 'hp', n: 16 }],
        after: t(
          'Zum ersten Mal seit Stunden ist dir nicht kalt.',
          'For the first time in hours you are not cold.',
        ),
      },
    ],
  },
  guard: {
    name: t('Die Schatzkammer', 'The Treasury'),
    text: t(
      'Eine offene Tür, ein voller Tisch, und niemand passt auf. Natürlich nicht.',
      'An open door, a full table, and nobody on guard. Of course not.',
    ),
    chapters: [1, 2],
    art: 'treasure',
    choices: [
      {
        label: t('Zugreifen', 'Help yourself'),
        do: [{ k: 'fight', foes: ['armour'] }],
        after: t(
          'Die Rüstung an der Wand dreht den Kopf.',
          'The armour by the wall turns its head.',
        ),
      },
      {
        label: t('Nur eine Handvoll', 'Just a handful'),
        do: [
          { k: 'gold', n: 40 },
          { k: 'hp', n: -7 },
        ],
        after: t('Die Tür erwischt dich an der Schulter.', 'The door catches your shoulder.'),
      },
      leave('Zu schön, um wahr zu sein.', 'Too good to be true.'),
    ],
  },
  oldKeeper: {
    name: t('Der alte Laternenwart', 'The Old Lantern Keeper'),
    text: t(
      'Er sitzt auf einer Kiste und putzt Glas. „Du bist spät dran“, sagt er, „aber besser als ich damals.“',
      'He sits on a crate polishing glass. “You are late,” he says, “but better than I was.”',
    ),
    art: 'keeper',
    choices: [
      {
        label: t('Nach dem Weg fragen', 'Ask for the way'),
        do: [
          { k: 'choose', rare: true },
          { k: 'hp', n: -8 },
        ],
        after: t(
          'Sein Rat ist gut. Seine Abkürzung nicht.',
          'His advice is good. His shortcut is not.',
        ),
      },
      {
        label: t('Mit ihm Tee trinken', 'Have tea with him'),
        do: [
          { k: 'hp', n: 10 },
          { k: 'maxHp', n: 2 },
        ],
        after: t(
          'Er erzählt vom Dorf, wie es früher war.',
          'He talks about how the village used to be.',
        ),
      },
      {
        label: t('Ihm die Last abkaufen', 'Buy his burden'),
        do: [
          { k: 'card', id: 'load' },
          { k: 'gold', n: 75 },
        ],
        after: t('Er wirkt gleich zehn Jahre jünger.', 'He looks ten years younger at once.'),
      },
    ],
  },
};
export const eventDef = (id: EventId): EventDef => EVENTS[id]!;
