import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Loch alle Kugeln deiner Sorte ein und danach die schwarze Acht. Du stößt immer nur die weiße Kugel.',
    steps: [
      'Zieh mit dem Finger über den Tisch, um zu zielen, oder tipp auf eine Kugel. Stell dann die Kraft ein und drück auf „Stoßen“.',
      'Es gibt einfarbige Kugeln, die Vollen, und weiße mit einem farbigen Streifen, die Halben. Wer nach dem Anstoß zuerst eine Kugel richtig einlocht, spielt ab da diese Sorte. Die andere Person spielt die andere.',
      'Triff mit der Weißen immer zuerst eine Kugel deiner Sorte. Fällt eine davon in eine Tasche, darfst du noch einmal.',
      'Nach einem Fehler darf die andere Person die Weiße hinlegen, wo sie will. Ein Fehler ist es, wenn die Weiße in eine Tasche fällt, keine Kugel berührt oder zuerst eine falsche.',
      'Liegt keine Kugel deiner Sorte mehr auf dem Tisch, spielst du auf die schwarze Acht.',
    ],
    win: 'Wer am Ende die schwarze Acht einlocht. Fällt sie zu früh oder bei einem Fehler, hat die andere Person gewonnen.',
    details: [
      {
        title: 'Der Anstoß',
        text: 'Die Weiße liegt hinter der Linie. Dort darfst du sie mit dem Finger verschieben. Fällt beim Anstoß eine Kugel, geht es für dich weiter, aber die Sorten sind noch offen. Fällt dabei die Acht, kommt sie zurück auf den Tisch.',
      },
      {
        title: 'Solange noch nichts verteilt ist',
        text: 'Du darfst jede Kugel zuerst treffen, nur nicht die Acht. Fallen eine Volle und eine Halbe im selben Stoß, zählt die erste. Bei einem Fehler wird nichts verteilt.',
      },
      {
        title: 'Falsche Kugel in der Tasche',
        text: 'Eingelochte Kugeln bleiben immer unten, auch die der anderen Person und auch nach einem Fehler.',
      },
      {
        title: 'Die Acht im selben Stoß',
        text: 'Die Acht zählt erst, wenn deine letzte Kugel schon vor dem Stoß weg war. Fallen beide zusammen, hast du verloren.',
      },
      {
        title: 'Tasche ansagen',
        text: 'In den Einstellungen könnt ihr festlegen, dass man die Tasche vorher ansagt: nur für die Acht oder bei jedem Stoß nach dem Anstoß. Fällt die Acht in eine andere Tasche, ist das Spiel verloren. Andere Kugeln in der falschen Tasche bleiben unten, aber du bist nicht mehr dran.',
      },
      {
        title: 'Was hier nicht gilt',
        text: 'Es ist kein Fehler, wenn nach dem Treffer keine Kugel die Bande berührt. Diese Turnierregel lassen wir weg.',
      },
      {
        title: 'Die Linie beim Zielen',
        text: 'Der gestrichelte Kreis zeigt, wo die Weiße trifft. Die kurze Linie dahinter zeigt, wohin die getroffene Kugel losrollt. Ein Kreuz heißt: Diese Kugel darfst du nicht zuerst treffen.',
      },
    ],
    options: {
      call: {
        label: 'Tasche ansagen',
        values: { off: 'Nein', eight: 'Nur Acht', all: 'Immer' },
      },
    },
    errors: {
      stillRolling: 'Die Kugeln rollen noch.',
      noDirection: 'Ziel erst in eine Richtung.',
      notInHand: 'Die Weiße darf gerade nicht verschoben werden.',
      noRoom: 'Hier ist kein Platz für die Weiße.',
      choosePocket: 'Sag erst eine Tasche an.',
    },
  },
  en: {
    goal: 'Pot all balls of your kind and then the black eight. You only ever hit the white ball.',
    steps: [
      'Drag your finger across the table to aim, or tap a ball. Then set the power and press “Shoot”.',
      'There are balls in one colour, the solids, and white ones with a coloured band, the stripes. After the break, whoever pots a ball properly first plays that kind from then on. The other person plays the other kind.',
      'Always hit a ball of your kind first. If one of them drops into a pocket, you go again.',
      'After a foul the other person may put the white ball anywhere. It is a foul if the white ball drops into a pocket, touches no ball at all or touches a wrong one first.',
      'Once none of your balls are left on the table, you play for the black eight.',
    ],
    win: 'Whoever pots the black eight at the end. If it drops too early or on a foul, the other person wins.',
    details: [
      {
        title: 'The break',
        text: 'The white ball lies behind the line. You may drag it around there. If a ball drops on the break you go on, but the kinds are still open. If the eight drops, it comes back to the table.',
      },
      {
        title: 'While the kinds are open',
        text: 'You may hit any ball first except the eight. If a solid and a stripe drop in the same shot, the first one counts. Nothing is decided on a foul.',
      },
      {
        title: 'Wrong ball in a pocket',
        text: 'Potted balls always stay down, also those of the other person and also after a foul.',
      },
      {
        title: 'The eight in the same shot',
        text: 'The eight only counts if your last ball was gone before the shot. If both drop together, you have lost.',
      },
      {
        title: 'Calling the pocket',
        text: 'In the settings you can decide to call the pocket first: only for the eight or on every shot after the break. If the eight drops into another pocket, the game is lost. Other balls in the wrong pocket stay down, but your turn is over.',
      },
      {
        title: 'What does not count here',
        text: 'It is no foul if no ball touches a cushion after the hit. We leave out this tournament rule.',
      },
      {
        title: 'The aiming line',
        text: 'The dotted circle shows where the white ball hits. The short line behind it shows where the other ball starts to roll. A cross means: you must not hit this ball first.',
      },
    ],
    options: {
      call: {
        label: 'Call the pocket',
        values: { off: 'No', eight: 'Only eight', all: 'Always' },
      },
    },
    errors: {
      stillRolling: 'The balls are still rolling.',
      noDirection: 'Aim somewhere first.',
      notInHand: 'The white ball may not be moved right now.',
      noRoom: 'There is no room for the white ball here.',
      choosePocket: 'Call a pocket first.',
    },
  },
};

export default texts;

export const boardTexts = {
  de: {
    direction: 'Richtung',
    power: 'Kraft',
    shoot: 'Stoßen',
    moreLeft: 'Etwas weiter nach links',
    moreRight: 'Etwas weiter nach rechts',
    angle: (n: number, target: string) =>
      `${n === 0 ? 'geradeaus' : `${Math.abs(n)} Grad nach ${n < 0 ? 'links' : 'rechts'}`}, ${target}`,
    aimsAt: (ball: string) => `trifft zuerst ${ball}`,
    aimsWall: 'trifft zuerst die Bande',
    ball: (n: number) =>
      n === 8 ? 'die Acht' : n < 8 ? `die Volle Nummer ${n}` : `die Halbe Nummer ${n}`,
    percent: (n: number) => `${n} Prozent`,
    skip: 'Tipp auf den Tisch, um nicht zu warten',
    wait: 'Gleich bist du wieder dran',
    move: 'Weiße verschieben',
    placeHint: 'Zieh die weiße Kugel an ihren Platz',
    placeDone: 'Hier bleibt sie',
    up: 'Weiße nach oben',
    down: 'Weiße nach unten',
    left: 'Weiße nach links',
    right: 'Weiße nach rechts',
    pocket: 'Tasche',
    pockets: [
      'oben links',
      'oben rechts',
      'Mitte links',
      'Mitte rechts',
      'unten links',
      'unten rechts',
    ],
    solid: 'Volle',
    stripe: 'Halbe',
    open: 'noch offen',
    eightNow: 'jetzt die Acht',
    rolling: (name: string) => `${name} stößt`,
    breakNow: (turn: string) => `Anstoß. ${turn}`,
    news: {
      scratch: 'Fehler: Die Weiße ist gefallen.',
      nothing: 'Fehler: Keine Kugel getroffen.',
      wrong: 'Fehler: Zuerst eine falsche Kugel getroffen.',
      eightFirst: 'Fehler: Zuerst die Acht getroffen.',
      again: 'Eingelocht!',
      missed: 'Nichts eingelocht.',
      eightBack: 'Die Acht kommt zurück auf den Tisch.',
      wrongPocket: 'Falsche Tasche.',
      groups: (name: string, group: string) => `${name} spielt die ${group}n.`,
    },
    end: {
      eight: (winner: string) => `${winner} hat die Acht versenkt.`,
      early: (_: string, loser: string) => `${loser} hat die Acht zu früh versenkt.`,
      eightFoul: (_: string, loser: string) =>
        `Die Acht ist bei einem Fehler von ${loser} gefallen.`,
      eightPocket: (_: string, loser: string) =>
        `${loser} hat die Acht in die falsche Tasche gespielt.`,
    },
  },
  en: {
    direction: 'Direction',
    power: 'Power',
    shoot: 'Shoot',
    moreLeft: 'A little more to the left',
    moreRight: 'A little more to the right',
    angle: (n: number, target: string) =>
      `${n === 0 ? 'straight ahead' : `${Math.abs(n)} degrees to the ${n < 0 ? 'left' : 'right'}`}, ${target}`,
    aimsAt: (ball: string) => `hits ${ball} first`,
    aimsWall: 'hits the cushion first',
    ball: (n: number) =>
      n === 8 ? 'the eight' : n < 8 ? `the solid number ${n}` : `the stripe number ${n}`,
    percent: (n: number) => `${n} percent`,
    skip: 'Tap the table to skip ahead',
    wait: 'Your turn is coming up',
    move: 'Move the white ball',
    placeHint: 'Drag the white ball into place',
    placeDone: 'Leave it here',
    up: 'White ball up',
    down: 'White ball down',
    left: 'White ball left',
    right: 'White ball right',
    pocket: 'Pocket',
    pockets: [
      'top left',
      'top right',
      'middle left',
      'middle right',
      'bottom left',
      'bottom right',
    ],
    solid: 'Solids',
    stripe: 'Stripes',
    open: 'still open',
    eightNow: 'now the eight',
    rolling: (name: string) => `${name} shoots`,
    breakNow: (turn: string) => `The break. ${turn}`,
    news: {
      scratch: 'Foul: the white ball dropped.',
      nothing: 'Foul: no ball was hit.',
      wrong: 'Foul: a wrong ball was hit first.',
      eightFirst: 'Foul: the eight was hit first.',
      again: 'Potted!',
      missed: 'Nothing potted.',
      eightBack: 'The eight comes back to the table.',
      wrongPocket: 'Wrong pocket.',
      groups: (name: string, group: string) => `${name} plays ${group.toLowerCase()}.`,
    },
    end: {
      eight: (winner: string) => `${winner} potted the eight.`,
      early: (_: string, loser: string) => `${loser} potted the eight too early.`,
      eightFoul: (_: string, loser: string) => `The eight dropped on a foul by ${loser}.`,
      eightPocket: (_: string, loser: string) => `${loser} played the eight into the wrong pocket.`,
    },
  },
};
