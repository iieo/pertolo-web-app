import type { DuelTexts } from '../../kit/define';
import { onlineText } from '../../online';
import type { Locale } from '../../types';
import type { Color, FactRule, Kind, Shape, Sign, Way, WireCut, WireRule, Word } from './modules';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Entschärft gemeinsam die Bombe, bevor die Zeit um ist. Eine Person sitzt vor der Bombe, die andere hat die Anleitung. Keine von beiden sieht, was die andere sieht.',
    steps: [
      'Die Person an der Bombe wählt ein Modul und beschreibt genau, was sie sieht.',
      'Die Person mit der Anleitung schlägt das passende Kapitel auf und fragt nach, was sie wissen muss.',
      'Sie erklärt, was zu tun ist. Gedrückt, gedreht und geschnitten wird nur an der Bombe.',
      'Stimmt es, ist das Modul entschärft. War es falsch, zählt das als Fehler.',
    ],
    win: 'Ihr gewinnt zusammen, wenn alle Module entschärft sind. Beim dritten Fehler oder wenn die Zeit abläuft, geht die Bombe hoch.',
    details: [
      {
        title: 'Ein Handy, geteilter Bildschirm',
        text: 'Setzt euch gegenüber und legt das Handy flach zwischen euch. Jede Person liest ihre Hälfte. Nicht zur anderen schielen! Sitzt ihr nebeneinander, dreht der Knopf oben in der Anleitung sie um.',
      },
      {
        title: 'Ein Handy, weitergeben',
        text: 'Das Handy zeigt immer nur eine Hälfte. Beim Weitergeben hält die Uhr an, bis die andere Person bereit ist. Dafür bekommt ihr mehr Zeit. Merkt euch gut, was ihr gesehen habt.',
      },
      {
        title: 'Jedes Mal anders',
        text: 'Bombe und Anleitung werden für jede Runde neu geschrieben. Auswendig lernen hilft nicht. Die Anleitung hat immer alle zehn Kapitel, auch für Module, die gerade nicht auf der Bombe sind.',
      },
      {
        title: 'Seriennummer und Batterien',
        text: 'Beides steht oben auf der Bombe. Manche Kapitel fragen danach.',
      },
      {
        title: 'Rollen',
        text: 'Wer beginnt, sitzt an der Bombe. Bei der Revanche tauscht ihr.',
      },
    ],
    options: {
      level: {
        label: 'Schwierigkeit',
        description: 'Leicht: 3 Module in 5 Minuten. Mittel: 5 in 7. Schwer: 8 in 9.',
        values: { easy: 'Leicht', medium: 'Mittel', hard: 'Schwer' },
      },
      sharing: {
        label: 'Auf einem Handy',
        description:
          'Geteilt: Das Handy liegt zwischen euch. Weitergeben: Eine Hälfte nach der anderen, mit mehr Zeit.' +
          onlineText('Auf zwei Handys sieht jede Person nur ihre Hälfte.'),
        values: { split: 'Geteilt', pass: 'Weitergeben' },
      },
    },
  },
  en: {
    goal: 'Defuse the bomb together before time runs out. One of you sits in front of the bomb, the other has the manual. Neither sees what the other one sees.',
    steps: [
      'The person at the bomb picks a module and describes exactly what they see.',
      'The person with the manual opens the right chapter and asks for what they need to know.',
      'They explain what to do. Only the person at the bomb presses, turns and cuts.',
      'If it is right, the module is defused. If it is wrong, it counts as a mistake.',
    ],
    win: 'You win together when all modules are defused. With the third mistake, or when time runs out, the bomb goes off.',
    details: [
      {
        title: 'One phone, split screen',
        text: 'Sit opposite each other and lay the phone flat between you. Each of you reads one half. No peeking! If you sit side by side, the button at the top of the manual turns it around.',
      },
      {
        title: 'One phone, passing it on',
        text: 'The phone only ever shows one half. While you pass it, the clock stops until the other person is ready. You get more time for that. Remember well what you saw.',
      },
      {
        title: 'Different every time',
        text: 'Bomb and manual are written anew for every round, so learning by heart does not help. The manual always has all ten chapters, even for modules that are not on this bomb.',
      },
      {
        title: 'Serial number and batteries',
        text: 'Both are at the top of the bomb. Some chapters ask for them.',
      },
      {
        title: 'Roles',
        text: 'Whoever starts sits at the bomb. In a rematch you swap.',
      },
    ],
    options: {
      level: {
        label: 'Difficulty',
        description: 'Easy: 3 modules in 5 minutes. Medium: 5 in 7. Hard: 8 in 9.',
        values: { easy: 'Easy', medium: 'Medium', hard: 'Hard' },
      },
      sharing: {
        label: 'On one phone',
        description:
          'Split: the phone lies between you. Pass on: one half after the other, with more time.' +
          onlineText('On two phones each of you only sees their half.'),
        values: { split: 'Split', pass: 'Pass on' },
      },
    },
  },
};

export default texts;

export interface BombTexts {
  kinds: Record<Kind, string>;
  colors: Record<Color, string>;
  signs: Record<Sign, string>;
  words: Record<Word, string>;
  shapes: Record<Shape, string>;
  ways: Record<Way, string>;
  bomb: string;
  manual: string;
  serial: string;
  batteries: string;
  mistakes: (count: number) => string;
  solved: string;
  open: string;
  turnAround: string;
  contents: string;
  contentsHint: string;
  back: string;
  start: string;
  roleBomb: (name: string) => string;
  roleManual: (name: string) => string;
  waitForStart: (name: string) => string;
  readySplit: string;
  readyPass: string;
  readyOnline: string;
  pass: (to: string) => string;
  paused: string;
  passTo: (name: string, part: string) => string;
  resume: string;
  status: {
    ready: string;
    running: (solved: number, total: number, mistakes: number) => string;
    paused: string;
  };
  result: {
    won: (time: string, mistakes: number) => string;
    time: (solved: number, total: number) => string;
    mistakes: (solved: number, total: number) => string;
  };
  /** Labels on the bomb. */
  on: {
    wires: string;
    wire: (n: number, color: string) => string;
    cut: string;
    signs: string;
    pressed: string;
    lamp: string;
    short: string;
    long: string;
    channel: (n: number) => string;
    button: string;
    tap: string;
    hold: string;
    release: string;
    strip: (color: string) => string;
    maze: string;
    you: string;
    goal: string;
    mark: string;
    echo: (round: number, of: number) => string;
    scale: string;
    left: string;
    weigh: string;
    valves: string;
    valve: (n: number, color: string, way: string) => string;
    check: string;
    cipher: string;
    lampColor: (color: string) => string;
    sum: string;
    clear: string;
  };
  /** Sentences of the manual. */
  book: {
    wires: string;
    if: (rule: WireRule, colors: Record<Color, string>) => string;
    otherwise: string;
    cut: (cut: WireCut, colors: Record<Color, string>) => string;
    signs: string;
    column: (n: number) => string;
    lamp: string;
    button: string;
    holdFor: string;
    releaseTitle: string;
    releaseAt: (digit: number) => string;
    maze: string;
    plan: (n: number) => string;
    echo: string;
    echoTitle: (mistakes: number) => string;
    lights: string;
    press: string;
    scale: string;
    valves: string;
    turnIf: (fact: string) => string;
    cipher: string;
    forward: (n: number) => string;
    backward: (n: number) => string;
    sum: string;
    sumSteps: (parts: {
      first: string;
      times: number;
      plus: string;
      minus: string;
      extra: number;
      fact: string;
    }) => string[];
  };
  fact: (rule: FactRule) => string;
}

const deFact = (rule: FactRule) =>
  rule.if === 'batteries'
    ? `mehr als ${rule.more === 1 ? 'eine Batterie' : `${rule.more} Batterien`} an der Bombe ${rule.more === 1 ? 'ist' : 'sind'}`
    : `die letzte Ziffer der Seriennummer ${rule.if === 'even' ? 'gerade' : 'ungerade'} ist`;
const enFact = (rule: FactRule) =>
  rule.if === 'batteries'
    ? `the bomb has more than ${rule.more === 1 ? 'one battery' : `${rule.more} batteries`}`
    : `the last digit of the serial number is ${rule.if}`;

const ORDINALS = ['first', 'second', 'third', 'fourth'];

export const bombTexts: Record<Locale, BombTexts> = {
  de: {
    kinds: {
      wires: 'Drähte',
      signs: 'Zeichen',
      lamp: 'Blinklicht',
      button: 'Großer Knopf',
      maze: 'Irrgarten',
      echo: 'Farbecho',
      scale: 'Waage',
      valves: 'Ventile',
      cipher: 'Geheimwort',
      sum: 'Rechenwerk',
    },
    colors: { red: 'Rot', blue: 'Blau', yellow: 'Gelb', green: 'Grün', white: 'Weiß' },
    signs: {
      anchor: 'Anker',
      spiral: 'Spirale',
      fish: 'Fisch',
      bone: 'Knochen',
      shell: 'Muschel',
      moon: 'Mond',
      eye: 'Auge',
      key: 'Schlüssel',
      crown: 'Krone',
      drop: 'Tropfen',
      star: 'Stern',
      hook: 'Haken',
    },
    words: { go: 'LOS', stop: 'HALT', now: 'JETZT', never: 'NIE' },
    shapes: { circle: 'Kreis', triangle: 'Dreieck', square: 'Quadrat' },
    ways: { up: 'oben', right: 'rechts', down: 'unten', left: 'links' },
    bomb: 'Bombe',
    manual: 'Anleitung',
    serial: 'Seriennummer',
    batteries: 'Batterien',
    mistakes: (count) => `${count} von 3 Fehlern`,
    solved: 'entschärft',
    open: 'scharf',
    turnAround: 'Umdrehen',
    contents: 'Inhalt',
    contentsHint: 'Welches Modul siehst du? Frag nach!',
    back: 'Zum Inhalt',
    start: 'Uhr starten',
    roleBomb: (name) => `${name} sitzt an der Bombe.`,
    roleManual: (name) => `${name} hat die Anleitung.`,
    waitForStart: (name) => `${name} startet die Uhr, sobald ihr beide bereit seid.`,
    readySplit:
      'Setzt euch gegenüber und legt das Handy flach zwischen euch. Schaut nur auf eure Hälfte.',
    readyPass: 'Ihr gebt das Handy hin und her. Dabei steht die Uhr. Zuerst kommt die Bombe.',
    readyOnline: 'Sprecht miteinander, am besten laut oder am Telefon.',
    pass: (to) => `An ${to} geben`,
    paused: 'Die Uhr steht.',
    passTo: (name, part) => `Gib das Handy an ${name}. Als Nächstes kommt: ${part}.`,
    resume: 'Bereit, Uhr weiter',
    status: {
      ready: 'Macht euch bereit',
      running: (solved, total, mistakes) =>
        `${solved} von ${total} entschärft, ${mistakes === 0 ? 'kein Fehler' : `${mistakes} von 3 Fehlern`}`,
      paused: 'Die Uhr steht',
    },
    result: {
      won: (time, mistakes) =>
        `Entschärft mit ${time} auf der Uhr und ${mistakes === 0 ? 'ohne Fehler' : mistakes === 1 ? 'einem Fehler' : `${mistakes} Fehlern`}.`,
      time: (solved, total) => `Die Zeit war um. ${solved} von ${total} Modulen waren entschärft.`,
      mistakes: (solved, total) =>
        `Das war der dritte Fehler. ${solved} von ${total} Modulen waren entschärft.`,
    },
    on: {
      wires: 'Schneide einen Draht durch.',
      wire: (n, color) => `Draht ${n}, ${color}`,
      cut: 'durchgeschnitten',
      signs: 'Drück die vier Zeichen in der richtigen Reihenfolge.',
      pressed: 'gedrückt',
      lamp: 'Kurz oder lang? Wähl den Kanal.',
      short: 'kurz',
      long: 'lang',
      channel: (n) => `Kanal ${n}`,
      button: 'Kurz drücken oder festhalten?',
      tap: 'Kurz drücken',
      hold: 'Festhalten',
      release: 'Loslassen',
      strip: (color) => `Du hältst fest. Der Streifen leuchtet: ${color}`,
      maze: 'Bring den Punkt zum Ziel. Wände siehst du nicht.',
      you: 'Punkt',
      goal: 'Ziel',
      mark: 'Markierung',
      echo: (round, of) => `Farben ansehen, dann antworten. Runde ${round} von ${of}`,
      scale: 'Rechts muss es so schwer sein wie links.',
      left: 'Links liegen',
      weigh: 'Wiegen',
      valves: 'Dreh alle Ventile richtig, dann prüfen.',
      valve: (n, color, way) => `Ventil ${n}, ${color}, zeigt nach ${way}`,
      check: 'Prüfen',
      cipher: 'Welches Wort ist gemeint?',
      lampColor: (color) => `Lampe: ${color}`,
      sum: 'Gib die richtige Zahl ein.',
      clear: 'Löschen',
    },
    book: {
      wires:
        'Geh die Regeln von oben nach unten durch. Die erste, die stimmt, gilt. Gezählt wird von links.',
      if: (rule, colors) => {
        switch (rule.if) {
          case 'none':
            return `Kein Draht ist ${colors[rule.color].toLowerCase()}:`;
          case 'one':
            return `Genau ein Draht ist ${colors[rule.color].toLowerCase()}:`;
          case 'several':
            return `Mehrere Drähte sind ${colors[rule.color].toLowerCase()}:`;
          case 'first':
            return `Der erste Draht ist ${colors[rule.color].toLowerCase()}:`;
          case 'last':
            return `Der letzte Draht ist ${colors[rule.color].toLowerCase()}:`;
          case 'length':
            return `Es sind genau ${rule.count} Drähte:`;
          default:
            return `Wenn ${deFact(rule)}:`;
        }
      },
      otherwise: 'Sonst:',
      cut: (cut, colors) =>
        cut.cut === 'nth'
          ? `Draht ${cut.n} durchschneiden.`
          : cut.cut === 'last'
            ? 'Den letzten Draht durchschneiden.'
            : `Von den Drähten in ${colors[cut.color]} den letzten durchschneiden.`,
      signs:
        'Nur in einer Spalte stehen alle vier Zeichen der Bombe. Drückt sie in der Reihenfolge dieser Spalte, von oben nach unten.',
      column: (n) => `Spalte ${n}`,
      lamp: 'Die Lampe blinkt viermal, dann kommt eine lange Pause. Sucht das Muster und wählt den Kanal.',
      button: 'Fragt nach Farbe und Wort auf dem Knopf. Kurz drücken nur bei:',
      holdFor: 'In allen anderen Fällen festhalten.',
      releaseTitle:
        'Beim Festhalten leuchtet ein Streifen. Loslassen, wenn die Uhr ganz hinten diese Ziffer zeigt:',
      releaseAt: (digit) => `Ziffer ${digit}`,
      maze: 'Zwei Felder sind mit einem Ring markiert. Sie verraten den richtigen Plan. Durch dicke Linien geht es nicht, das zählt als Fehler.',
      plan: (n) => `Plan ${n}`,
      echo: 'Für jede Farbe, die aufleuchtet, wird eine andere gedrückt. Welche, hängt davon ab, wie viele Fehler ihr schon habt.',
      echoTitle: (mistakes) =>
        mistakes === 0 ? 'Kein Fehler' : mistakes === 1 ? '1 Fehler' : '2 Fehler',
      lights: 'Leuchtet',
      press: 'Drücken',
      scale: 'So schwer sind die Steine. Rechts muss am Ende genauso viel liegen wie links.',
      valves: 'So muss jedes Ventil stehen:',
      turnIf: (fact) =>
        `Aber: Wenn ${fact}, dreht jedes Ventil noch eine Vierteldrehung im Uhrzeigersinn weiter.`,
      cipher:
        'Die Farbe der Lampe sagt, wie weit jeder Buchstabe im Alphabet verschoben wird. Nach Z kommt wieder A.',
      forward: (n) => `${n} vor`,
      backward: (n) => `${n} zurück`,
      sum: 'Auf der Bombe steht in jeder Form eine Zahl. Rechnet der Reihe nach:',
      sumSteps: ({ first, times, plus, minus, extra, fact }) => [
        `Nehmt die Zahl im ${first} mal ${times}.`,
        `Zählt die Zahl im ${plus} dazu.`,
        'Zählt 10 dazu.',
        `Zieht die Zahl im ${minus} ab.`,
        `Wenn ${fact}, zählt noch ${extra} dazu.`,
      ],
    },
    fact: deFact,
  },
  en: {
    kinds: {
      wires: 'Wires',
      signs: 'Signs',
      lamp: 'Blinking light',
      button: 'Big button',
      maze: 'Maze',
      echo: 'Colour echo',
      scale: 'Scales',
      valves: 'Valves',
      cipher: 'Secret word',
      sum: 'Calculator',
    },
    colors: { red: 'Red', blue: 'Blue', yellow: 'Yellow', green: 'Green', white: 'White' },
    signs: {
      anchor: 'Anchor',
      spiral: 'Spiral',
      fish: 'Fish',
      bone: 'Bone',
      shell: 'Shell',
      moon: 'Moon',
      eye: 'Eye',
      key: 'Key',
      crown: 'Crown',
      drop: 'Drop',
      star: 'Star',
      hook: 'Hook',
    },
    words: { go: 'GO', stop: 'STOP', now: 'NOW', never: 'NEVER' },
    shapes: { circle: 'circle', triangle: 'triangle', square: 'square' },
    ways: { up: 'up', right: 'right', down: 'down', left: 'left' },
    bomb: 'Bomb',
    manual: 'Manual',
    serial: 'Serial number',
    batteries: 'Batteries',
    mistakes: (count) => `${count} of 3 mistakes`,
    solved: 'defused',
    open: 'live',
    turnAround: 'Turn around',
    contents: 'Contents',
    contentsHint: 'Which module is it? Ask!',
    back: 'Contents',
    start: 'Start the clock',
    roleBomb: (name) => `${name} sits at the bomb.`,
    roleManual: (name) => `${name} has the manual.`,
    waitForStart: (name) => `${name} starts the clock once you are both ready.`,
    readySplit:
      'Sit opposite each other and lay the phone flat between you. Only look at your own half.',
    readyPass:
      'You pass the phone back and forth. The clock stops meanwhile. The bomb comes first.',
    readyOnline: 'Talk to each other, best aloud or on the phone.',
    pass: (to) => `Pass to ${to}`,
    paused: 'The clock has stopped.',
    passTo: (name, part) => `Pass the phone to ${name}. Next comes: ${part}.`,
    resume: 'Ready, go on',
    status: {
      ready: 'Get ready',
      running: (solved, total, mistakes) =>
        `${solved} of ${total} defused, ${mistakes === 0 ? 'no mistakes' : `${mistakes} of 3 mistakes`}`,
      paused: 'The clock has stopped',
    },
    result: {
      won: (time, mistakes) =>
        `Defused with ${time} on the clock and ${mistakes === 0 ? 'no mistakes' : mistakes === 1 ? 'one mistake' : `${mistakes} mistakes`}.`,
      time: (solved, total) => `Time ran out. ${solved} of ${total} modules were defused.`,
      mistakes: (solved, total) =>
        `That was the third mistake. ${solved} of ${total} modules were defused.`,
    },
    on: {
      wires: 'Cut one wire.',
      wire: (n, color) => `Wire ${n}, ${color}`,
      cut: 'cut',
      signs: 'Press the four signs in the right order.',
      pressed: 'pressed',
      lamp: 'Short or long? Choose the channel.',
      short: 'short',
      long: 'long',
      channel: (n) => `Channel ${n}`,
      button: 'Tap it or hold it?',
      tap: 'Tap',
      hold: 'Hold',
      release: 'Let go',
      strip: (color) => `You are holding it. The strip glows: ${color}`,
      maze: 'Take the dot to the goal. You cannot see the walls.',
      you: 'Dot',
      goal: 'Goal',
      mark: 'Mark',
      echo: (round, of) => `Watch the colours, then answer. Round ${round} of ${of}`,
      scale: 'The right must weigh as much as the left.',
      left: 'On the left',
      weigh: 'Weigh',
      valves: 'Turn all valves the right way, then check.',
      valve: (n, color, way) => `Valve ${n}, ${color}, points ${way}`,
      check: 'Check',
      cipher: 'Which word is meant?',
      lampColor: (color) => `Lamp: ${color}`,
      sum: 'Enter the right number.',
      clear: 'Clear',
    },
    book: {
      wires:
        'Go through the rules from top to bottom. The first one that is true counts. Count from the left.',
      if: (rule, colors) => {
        switch (rule.if) {
          case 'none':
            return `No wire is ${colors[rule.color].toLowerCase()}:`;
          case 'one':
            return `Exactly one wire is ${colors[rule.color].toLowerCase()}:`;
          case 'several':
            return `More than one wire is ${colors[rule.color].toLowerCase()}:`;
          case 'first':
            return `The first wire is ${colors[rule.color].toLowerCase()}:`;
          case 'last':
            return `The last wire is ${colors[rule.color].toLowerCase()}:`;
          case 'length':
            return `There are exactly ${rule.count} wires:`;
          default:
            return `If ${enFact(rule)}:`;
        }
      },
      otherwise: 'Otherwise:',
      cut: (cut, colors) =>
        cut.cut === 'nth'
          ? `Cut the ${ORDINALS[cut.n - 1]} wire.`
          : cut.cut === 'last'
            ? 'Cut the last wire.'
            : `Cut the last ${colors[cut.color].toLowerCase()} wire.`,
      signs:
        'Only one column has all four signs of the bomb. Press them in the order of that column, from top to bottom.',
      column: (n) => `Column ${n}`,
      lamp: 'The lamp blinks four times, then there is a long pause. Find the pattern and choose the channel.',
      button: 'Ask for the colour and the word on the button. Tap it only for:',
      holdFor: 'In all other cases hold it.',
      releaseTitle:
        'While it is held, a strip glows. Let go when the very last digit of the clock is:',
      releaseAt: (digit) => `Digit ${digit}`,
      maze: 'Two fields are marked with a ring. They tell you which plan is right. You cannot pass thick lines, trying counts as a mistake.',
      plan: (n) => `Plan ${n}`,
      echo: 'For every colour that lights up, another one is pressed. Which one depends on how many mistakes you have made so far.',
      echoTitle: (mistakes) =>
        mistakes === 0 ? 'No mistake' : mistakes === 1 ? '1 mistake' : '2 mistakes',
      lights: 'Lights up',
      press: 'Press',
      scale:
        'This is what the stones weigh. In the end the right side must weigh as much as the left.',
      valves: 'This is how each valve must point:',
      turnIf: (fact) => `But: if ${fact}, turn every valve one more quarter clockwise.`,
      cipher:
        'The colour of the lamp says how far each letter moves in the alphabet. After Z comes A again.',
      forward: (n) => `${n} forward`,
      backward: (n) => `${n} back`,
      sum: 'There is a number in every shape on the bomb. Calculate step by step:',
      sumSteps: ({ first, times, plus, minus, extra, fact }) => [
        `Take the number in the ${first} times ${times}.`,
        `Add the number in the ${plus}.`,
        'Add 10.',
        `Subtract the number in the ${minus}.`,
        `If ${fact}, add another ${extra}.`,
      ],
    },
    fact: enFact,
  },
};
