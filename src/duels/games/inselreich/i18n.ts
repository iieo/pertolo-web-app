import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Erobere mit deinen Truppen möglichst viele der 16 Gebiete auf vier Inseln.',
    steps: [
      'Am Anfang deines Zugs bekommst du neue Truppen und verteilst sie auf deine Gebiete.',
      'Dann greifst du an, so oft du willst. Tipp erst auf ein eigenes Gebiet mit mindestens zwei Truppen, dann auf ein markiertes Nachbargebiet.',
      'Ein Angriff wird gewürfelt. Vorher siehst du, wie gut die Chancen stehen.',
      'Hast du ein Gebiet erobert, entscheidest du, wie viele Truppen dort einziehen.',
      'Zum Schluss darfst du einmal Truppen zwischen deinen Gebieten verschieben. Danach ist die andere Person dran.',
    ],
    win: 'Wer nach der letzten Runde mehr Gebiete hat, bei Gleichstand mehr Truppen. Wer 12 Gebiete hält oder die andere Person ganz vertreibt, gewinnt sofort.',
    details: [
      {
        title: 'Neue Truppen',
        text: 'Du bekommst die Hälfte deiner Gebiete als Truppen, abgerundet, aber mindestens 3. Für jede Insel, die ganz dir gehört, gibt es 2 dazu. In der allerersten Runde bekommt die Person, die anfängt, 4 Truppen und die andere 3.',
      },
      {
        title: 'So wird gewürfelt',
        text: 'Der Angriff würfelt mit bis zu drei Würfeln, die Verteidigung mit bis zu zwei. Ein Würfel pro Truppe, wobei beim Angriff eine Truppe zu Hause bleibt und nicht mitzählt. Dann wird der höchste Würfel mit dem höchsten verglichen und der zweithöchste mit dem zweithöchsten. Wer niedriger liegt, verliert je eine Truppe. Bei Gleichstand gewinnt die Verteidigung.',
      },
      {
        title: 'Die Chance in Prozent',
        text: 'Sie sagt, wie oft die Eroberung klappt, wenn du bis zum Ende angreifst. 75 % heißt: in drei von vier Fällen. Du kannst nach jedem Wurf aufhören oder gleich bis zum Ende würfeln.',
      },
      {
        title: 'Nachbarn',
        text: 'Gebiete sind Nachbarn, wenn sie eine Grenze teilen oder ein Holzsteg über das Meer sie verbindet.',
      },
      {
        title: 'Verschieben',
        text: 'Truppen ziehen durch dein eigenes Land, auch über mehrere Gebiete. In jedem Gebiet bleibt mindestens eine Truppe. Das Verschieben beendet deinen Zug.',
      },
      {
        title: 'Grüne Gebiete',
        text: 'Sie gehören am Anfang niemandem. Ihre Truppen verteidigen sich, greifen aber nie an.',
      },
    ],
    options: {
      rounds: {
        label: 'Runden',
        values: { '6': '6', '8': '8', '10': '10' },
        description: 'Acht Runden dauern etwa eine Viertelstunde.',
      },
    },
    errors: {
      attack: 'Von hier aus geht dieser Angriff nicht.',
      notOwn: 'Truppen kannst du nur in eigene Gebiete setzen.',
      placeAll: 'Verteil erst alle neuen Truppen.',
      path: 'Dorthin führt kein Weg durch eigenes Land.',
      count: 'Eine Truppe muss im Gebiet bleiben.',
    },
  },
  en: {
    goal: 'Use your troops to conquer as many of the 16 regions on four islands as you can.',
    steps: [
      'At the start of your turn you get new troops and place them in your regions.',
      'Then you attack as often as you like. Tap one of your regions with at least two troops, then a marked region next to it.',
      'Dice decide an attack. You see your chances before you roll.',
      'When you conquer a region, you decide how many troops move in.',
      'At the end you may move troops between your regions once. Then it’s the other person’s turn.',
    ],
    win: 'Whoever has more regions after the last round, with a tie more troops. Whoever holds 12 regions or drives the other person out completely wins at once.',
    details: [
      {
        title: 'New troops',
        text: 'You get half as many troops as you have regions, rounded down, but at least 3. For every island that is all yours you get 2 more. In the very first round the person who starts gets 4 troops and the other gets 3.',
      },
      {
        title: 'How the dice work',
        text: 'The attack rolls up to three dice, the defence up to two. One die per troop, but one attacking troop stays at home and doesn’t count. Then the highest die is compared with the highest and the second highest with the second highest. Whoever is lower loses one troop each. The defence wins ties.',
      },
      {
        title: 'The chance in percent',
        text: 'It tells you how often the conquest works out if you attack to the end. 75% means three times out of four. You can stop after every roll or roll right to the end.',
      },
      {
        title: 'Neighbours',
        text: 'Regions are neighbours when they share a border or when a wooden bridge across the sea connects them.',
      },
      {
        title: 'Moving troops',
        text: 'Troops travel through your own land, also across several regions. At least one troop stays in every region. Moving ends your turn.',
      },
      {
        title: 'Green regions',
        text: 'They belong to nobody at the start. Their troops defend themselves but never attack.',
      },
    ],
    options: {
      rounds: {
        label: 'Rounds',
        values: { '6': '6', '8': '8', '10': '10' },
        description: 'Eight rounds take about a quarter of an hour.',
      },
    },
    errors: {
      attack: 'This attack isn’t possible from here.',
      notOwn: 'You can only place troops in your own regions.',
      placeAll: 'Place all new troops first.',
      path: 'There is no way there through your own land.',
      count: 'One troop has to stay in the region.',
    },
  },
};

export default texts;

const troopsDe = (n: number) => (n === 1 ? '1 Truppe' : `${n} Truppen`);
const troopsEn = (n: number) => (n === 1 ? '1 troop' : `${n} troops`);

export const boardTexts = {
  de: {
    regions: [
      'Farnwald',
      'Eulenhain',
      'Moorbucht',
      'Pilztal',
      'Dünenkap',
      'Muschelstrand',
      'Palmenhof',
      'Salzfeld',
      'Adlerfels',
      'Grottental',
      'Kupferberg',
      'Schneepass',
      'Windmühle',
      'Bienenhof',
      'Rosenufer',
      'Fliederwiese',
    ],
    map: 'Karte',
    troops: troopsDe,
    neutral: 'niemand',
    target: 'angreifbar',
    round: (n: number, of: number) => (n === of ? 'Letzte Runde' : `Runde ${n} von ${of}`),
    place: (n: number) => `Noch ${troopsDe(n)} verteilen`,
    placeHint: 'Tipp auf eigene Gebiete, jeder Tipp setzt eine.',
    placed: 'Alle Truppen sind verteilt.',
    placing: (name: string) => `${name} verteilt neue Truppen.`,
    planning: (name: string) => `${name} plant den nächsten Angriff.`,
    reset: 'Zurück',
    done: 'Fertig',
    choose: 'Tipp auf ein eigenes Gebiet mit mindestens zwei Truppen.',
    chosen: (name: string, n: number) => `${name}, ${troopsDe(n)}`,
    chosenHint: 'Tipp auf ein markiertes Gebiet: Schwert heißt angreifen, sonst verschieben.',
    nothing: 'Kein Angriff mehr möglich.',
    versus: (from: string, a: number, to: string, b: number) => `${from} (${a}) gegen ${to} (${b})`,
    chance: (percent: string) => `Chance auf Eroberung: ${percent}`,
    percent: (value: number) =>
      value > 0.99 ? 'über 99 %' : value < 0.01 ? 'unter 1 %' : `${Math.round(value * 100)} %`,
    once: 'Ein Wurf',
    toEnd: 'Bis zum Ende',
    conquered: (to: string) => `${to} ist erobert.`,
    held: (to: string) => `${to} hält stand.`,
    losses: (a: number, b: number) => `Verluste: Angriff ${a}, Verteidigung ${b}.`,
    occupy: (to: string) => `${to} ist erobert. Wie viele Truppen ziehen ein?`,
    moveIn: 'Einziehen',
    move: (from: string, to: string) => `Von ${from} nach ${to}. Danach ist der Zug zu Ende.`,
    moveNow: 'Verschieben',
    less: 'Eine Truppe weniger',
    more: 'Eine Truppe mehr',
    cancel: 'Auswahl aufheben',
    end: 'Zug beenden',
    result: (a: string, x: number, b: string, y: number) => `Truppen am Ende: ${a} ${x}, ${b} ${y}`,
  },
  en: {
    regions: [
      'Fernwood',
      'Owl Grove',
      'Moor Bay',
      'Mushroom Vale',
      'Dune Cape',
      'Shell Beach',
      'Palm Court',
      'Salt Flats',
      'Eagle Rock',
      'Cave Valley',
      'Copper Hill',
      'Snow Pass',
      'Windmill',
      'Bee Farm',
      'Rose Shore',
      'Lilac Meadow',
    ],
    map: 'Map',
    troops: troopsEn,
    neutral: 'nobody',
    target: 'can be attacked',
    round: (n: number, of: number) => (n === of ? 'Last round' : `Round ${n} of ${of}`),
    place: (n: number) => `${troopsEn(n)} left to place`,
    placeHint: 'Tap your own regions, every tap places one.',
    placed: 'All troops are placed.',
    placing: (name: string) => `${name} is placing new troops.`,
    planning: (name: string) => `${name} is planning the next attack.`,
    reset: 'Back',
    done: 'Done',
    choose: 'Tap one of your regions with at least two troops.',
    chosen: (name: string, n: number) => `${name}, ${troopsEn(n)}`,
    chosenHint: 'Tap a marked region: a sword means attack, otherwise move.',
    nothing: 'No more attacks possible.',
    versus: (from: string, a: number, to: string, b: number) =>
      `${from} (${a}) against ${to} (${b})`,
    chance: (percent: string) => `Chance to conquer: ${percent}`,
    percent: (value: number) =>
      value > 0.99 ? 'over 99%' : value < 0.01 ? 'under 1%' : `${Math.round(value * 100)}%`,
    once: 'One roll',
    toEnd: 'To the end',
    conquered: (to: string) => `${to} is conquered.`,
    held: (to: string) => `${to} holds out.`,
    losses: (a: number, b: number) => `Losses: attack ${a}, defence ${b}.`,
    occupy: (to: string) => `${to} is conquered. How many troops move in?`,
    moveIn: 'Move in',
    move: (from: string, to: string) => `From ${from} to ${to}. Then the turn is over.`,
    moveNow: 'Move',
    less: 'One troop less',
    more: 'One troop more',
    cancel: 'Clear selection',
    end: 'End turn',
    result: (a: string, x: number, b: string, y: number) =>
      `Troops at the end: ${a} ${x}, ${b} ${y}`,
  },
};
