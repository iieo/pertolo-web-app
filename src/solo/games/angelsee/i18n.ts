import type { SoloTexts } from '../../kit/define';
import type { Locale } from '../../types';
import {
  type BaitId,
  type Fish,
  fishOf,
  type FishId,
  type GearId,
  type PersonId,
  PLACES,
  type PlaceId,
  type Reach,
  type Season,
  type Time,
  type Weather,
  type Wish,
} from './data';
import { FISH_TEXTS } from './fish-texts';
import type { Hand } from './save';

const texts: Record<Locale, SoloTexts> = {
  de: {
    goal: 'Fang jeden Fisch, der im See lebt, und triff am Ende den Alten vom See.',
    steps: [
      'Tippe auf Auswerfen und warte. Taucht der Schwimmer unter, tippe auf Anschlagen.',
      'Halte den Knopf, um die Schnur einzuholen. Zieht der Fisch, lass los.',
      'Jeder Fisch wird gemessen und schwimmt wieder heim. Dafür gibt es Taler.',
      'Ort, Tageszeit und Wetter entscheiden, wer beißt. Dein Buch gibt Hinweise.',
    ],
    controls:
      'Mit einem Daumen. Mit der Tastatur: Leertaste für den großen Knopf, Escape für Pause. Mit der Einstellung Entspannt holt sich die Schnur von allein ein.',
    details: [
      {
        title: 'Nichts geht verloren',
        text: 'Entwischt ein Fisch, ist nur ein wenig Zeit am See vergangen. Köder werden nie weniger. Du kannst jederzeit gehen und später genau hier weitermachen.',
      },
      {
        title: 'Zeit und Wetter',
        text: 'Alle drei Würfe wechselt die Tageszeit. Mit Warten springst du zur nächsten, unter Orte auch zur nächsten Jahreszeit.',
      },
      {
        title: 'Erfundene Fische',
        text: 'Die acht Fische aus den alten Geschichten sind erfunden. Alle anderen gibt es wirklich.',
      },
    ],
  },
  en: {
    goal: 'Catch every fish that lives in the lake, and meet the Old One at the end.',
    steps: [
      'Tap Cast and wait. When the float goes under, tap Strike.',
      'Hold the button to reel in. When the fish pulls, let go.',
      'Every fish is measured and swims home again. You get coins for that.',
      'Place, time of day and weather decide who bites. Your notebook has hints.',
    ],
    controls:
      'With one thumb. With the keyboard: Space for the big button, Escape to pause. With the setting Relaxed the line comes in on its own.',
    details: [
      {
        title: 'Nothing gets lost',
        text: 'If a fish gets away, only a little time at the lake has passed. Bait never runs out. You can leave at any time and go on right here later.',
      },
      {
        title: 'Time and weather',
        text: 'The time of day changes after three casts. Waiting takes you to the next part, and under Places you can go on to the next season.',
      },
      {
        title: 'Invented fish',
        text: 'The eight fish from the old stories are invented. All others are real.',
      },
    ],
  },
};
export default texts;

const list = (parts: readonly string[], and: string) =>
  parts.length < 2 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} ${and} ${parts.at(-1)}`;

const deCm = (n: number) => `${n.toLocaleString('de-DE', { maximumFractionDigits: 1 })} cm`;
const enCm = (n: number) => `${n.toLocaleString('en-GB', { maximumFractionDigits: 1 })} cm`;

const dePlace: Record<PlaceId, string> = {
  dock: 'Dorfsteg',
  reeds: 'Schilfbucht',
  brook: 'Mühlbach',
  cliff: 'Felsenufer',
  isle: 'Insel',
};
const dePlaceAt: Record<PlaceId, string> = {
  dock: 'am Dorfsteg',
  reeds: 'in der Schilfbucht',
  brook: 'am Mühlbach',
  cliff: 'am Felsenufer',
  isle: 'an der Insel',
};
const deTimes = ['Morgen', 'Tag', 'Abend', 'Nacht'] as const;
const deTimesAt = ['morgens', 'tagsüber', 'abends', 'nachts'] as const;
const deSeasons = ['Frühling', 'Sommer', 'Herbst', 'Winter'] as const;
const deSky: Record<Weather, string> = {
  clear: 'klar',
  cloudy: 'bewölkt',
  rain: 'Regen',
  fog: 'Nebel',
  storm: 'Gewitter',
  snow: 'Schnee',
};
const deSkyAt: Record<Weather, string> = {
  clear: 'bei klarem Himmel',
  cloudy: 'unter Wolken',
  rain: 'im Regen',
  fog: 'im Nebel',
  storm: 'bei Gewitter',
  snow: 'bei Schnee',
};
const deBait: Record<BaitId, string> = {
  worm: 'Wurm',
  bread: 'Brot',
  maggot: 'Made',
  corn: 'Mais',
  fly: 'Fliege',
  spoon: 'Blinker',
  cheese: 'Käse',
  dough: 'Mondteig',
};
const deReach = ['Nah', 'Mitte', 'Weit'] as const;
const deReachAt = ['nah am Ufer', 'in der Mitte', 'weit draußen'] as const;

const enPlace: Record<PlaceId, string> = {
  dock: 'Village jetty',
  reeds: 'Reed bay',
  brook: 'Mill brook',
  cliff: 'Rocky shore',
  isle: 'Island',
};
const enPlaceAt: Record<PlaceId, string> = {
  dock: 'at the village jetty',
  reeds: 'in the reed bay',
  brook: 'at the mill brook',
  cliff: 'at the rocky shore',
  isle: 'at the island',
};
const enTimes = ['Morning', 'Day', 'Evening', 'Night'] as const;
const enTimesAt = ['in the morning', 'by day', 'in the evening', 'at night'] as const;
const enSeasons = ['Spring', 'Summer', 'Autumn', 'Winter'] as const;
const enSky: Record<Weather, string> = {
  clear: 'clear',
  cloudy: 'cloudy',
  rain: 'rain',
  fog: 'fog',
  storm: 'storm',
  snow: 'snow',
};
const enSkyAt: Record<Weather, string> = {
  clear: 'under a clear sky',
  cloudy: 'under clouds',
  rain: 'in the rain',
  fog: 'in the fog',
  storm: 'in a storm',
  snow: 'in the snow',
};
const enBait: Record<BaitId, string> = {
  worm: 'Worm',
  bread: 'Bread',
  maggot: 'Maggot',
  corn: 'Corn',
  fly: 'Fly',
  spoon: 'Spoon lure',
  cheese: 'Cheese',
  dough: 'Moon dough',
};
const enReach = ['Near', 'Middle', 'Far'] as const;
const enReachAt = ['close to the shore', 'in the middle', 'far out'] as const;

const big = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const de = {
  area: 'Der See',
  start: 'Zum See',
  goOn: 'Weiter angeln',
  coins: (n: number) => `${n.toLocaleString('de-DE')} Taler`,
  cm: deCm,
  fish: FISH_TEXTS.de,
  places: dePlace,
  placeAt: dePlaceAt,
  times: deTimes,
  seasons: deSeasons,
  sky: deSky,
  baits: deBait,
  baitWhat: {
    worm: 'Mag fast jeder am Grund.',
    bread: 'Für Friedfische, auch die kleinen.',
    maggot: 'Für viele kleine und vorsichtige Fische.',
    corn: 'Für Karpfen und ihre Verwandten.',
    fly: 'Tanzt auf dem Wasser. Forellen lieben sie.',
    spoon: 'Glänzt wie ein kleiner Fisch. Für Räuber.',
    cheese: 'Riecht stark. Für Barben, Döbel und Welse.',
    dough: 'Nach altem Rezept, für die Fische der Geschichten.',
  } satisfies Record<BaitId, string>,
  reach: deReach,
  reachLabel: 'Wie weit',
  baitLabel: 'Köder',
  placeLabel: 'Ort',
  now: (time: Time, sky: Weather, season: Season, day: number) =>
    `${deTimes[time]}, ${deSky[sky]}. ${deSeasons[season]}, Tag ${day}`,
  next: (time: Time, sky: Weather) => `Danach: ${deTimes[time]}, ${deSky[sky]}`,
  here: (all: number, missing: number) =>
    missing === 0
      ? `Alle ${all} Arten hier kennst du. Probier eine andere Zeit oder einen anderen Ort.`
      : `${all} Arten hier, ${missing} ${missing === 1 ? 'fehlt' : 'fehlen'} dir`,
  allKnown: 'Du kennst jeden Fisch. Jetzt locken die Prachtfische.',
  cast: 'Auswerfen',
  wait: 'Warten',
  waited: (time: Time, sky: Weather) => `Es ist ${deTimes[time]}, ${deSky[sky]}.`,
  tips: {
    reach: 'Andere Fische stehen näher oder weiter draußen. Probier eine andere Entfernung.',
    bait: 'Hier leben auch Fische, die andere Köder mögen. Probier mal einen neuen.',
  },
  waiting: 'Der Schwimmer treibt.',
  nibble: 'Da zupft etwas.',
  strike: 'Anschlagen',
  bite: 'Biss!',
  missed: 'Zu spät, der Fisch ist weitergezogen.',
  haul: 'Einholen',
  hauling: 'Holt ein',
  haulStart: 'Einholen',
  haulStop: 'Loslassen',
  rest: 'Er ruht. Hol ein.',
  warn: 'Gleich zieht er.',
  run: 'Er zieht! Lass los.',
  calmRest: 'Die Schnur kommt von allein herein.',
  calmRun: 'Er zieht. Die Schnur gibt nach.',
  tension: 'Spannung',
  near: 'Ufer',
  gone: 'Die Schnur ist abgerutscht. Er schwimmt weiter.',
  newKind: 'Neu im Buch',
  record: (old: number) => `Rekord, vorher ${deCm(old)}`,
  trophy: 'Prachtfisch',
  earned: (n: number) => `+${n.toLocaleString('de-DE')} Taler`,
  landed: 'Gefangen!',
  release: 'Freilassen',
  thanks: (name: string) => `${name} dankt dir`,
  gift: (bait: BaitId) => `Geschenk: ${deBait[bait]}`,
  boardDone: 'Der Wunsch vom Aushang ist erfüllt.',
  opened: (place: PlaceId) => `Neuer Ort: ${dePlace[place]}`,
  tabs: { places: 'Orte', book: 'Buch', letters: 'Post', shop: 'Laden' },
  lettersNew: (n: number) => (n === 1 ? '1 neuer Brief' : `${n} neue Briefe`),
  locked: (n: number) => `Öffnet sich mit ${n} Arten im Buch`,
  placeText: {
    dock: 'Ruhiges Wasser vor dem Dorf.',
    reeds: 'Warm, flach und voller Verstecke.',
    brook: 'Kalt und schnell, gleich unter der alten Mühle.',
    cliff: 'Hier fällt der Grund steil ab.',
    isle: 'Mitten im See, bei der alten Ruine.',
  } satisfies Record<PlaceId, string>,
  kindsHere: (now: number, all: number) => `${now} von ${all} Arten`,
  youAreHere: 'Du bist hier',
  go: 'Hingehen',
  season: 'Jahreszeit',
  skipSeason: (s: Season) => `Weiter zum ${deSeasons[s]}`,
  bookCount: (now: number, all: number) => `${now} von ${all}`,
  trophies: 'Prachtfische',
  unknown: 'Noch unbekannt',
  pickOne: 'Tippe auf einen Fisch. Auch zu den unbekannten gibt es Hinweise.',
  overview: 'Alle Fische',
  before: 'Fisch davor',
  after: 'Fisch danach',
  letterReady: 'Erfüllt. Der Dank kommt mit dem nächsten Fisch.',
  legend: 'Aus den alten Geschichten',
  real: 'Gut zu wissen',
  best: (cm: number, n: number) => `Größter: ${deCm(cm)}. Gefangen: ${n.toLocaleString('de-DE')}`,
  trophyAt: (cm: number) => `Prachtfisch ab ${deCm(cm)}`,
  bitesNow: 'Beißt gerade, wo du bist.',
  needRod: 'Deine Rute ist dafür noch zu schwach.',
  elderHint: 'Zeigt sich erst, wenn du alle anderen aus den Geschichten kennst.',
  letterFrom: (name: string) => `Von ${name}`,
  noLetters: 'Gerade ist keine Post da. Neue Fische bringen neue Briefe.',
  letterState: (now: number, goal: number) => `${now} von ${goal}`,
  lettersDone: (n: number, all: number) => `${n} von ${all} Bitten erfüllt`,
  board: 'Aushang von heute',
  boardText: (id: FishId) => `Gesucht: ${FISH_TEXTS.de[id].name}`,
  boardOver: 'Heute schon erfüllt. Morgen hängt etwas Neues da.',
  gear: {
    rod: { name: 'Rute', what: (l: number) => `Trägt Fische bis ${[45, 75, 120, 250][l]} cm` },
    reel: {
      name: 'Rolle',
      what: (l: number) =>
        ['Holt langsam ein', 'Holt zügig ein', 'Holt schnell ein', 'Holt sehr schnell ein'][l]!,
    },
    line: {
      name: 'Schnur',
      what: (l: number) =>
        [
          'Reicht bis zur Mitte',
          'Reicht weit hinaus',
          'Reicht weit und hält mehr aus',
          'Reicht weit und hält viel aus',
        ][l]!,
    },
    float: {
      name: 'Schwimmer',
      what: (l: number) =>
        [
          'Fische kommen gemächlich',
          'Fische kommen eher',
          'Fische kommen bald',
          'Fische kommen sofort',
        ][l]!,
    },
  } satisfies Record<GearId, { name: string; what: (l: number) => string }>,
  level: (now: number, all: number) => `Stufe ${now} von ${all}`,
  then: (what: string) => `Dann: ${what}`,
  max: 'Besser geht es nicht.',
  buy: (price: string) => price,
  buyLabel: (name: string, price: string) => `${name} kaufen für ${price}`,
  missing: (price: string) => `Es fehlen ${price}`,
  bought: (name: string) => `Gekauft: ${name}`,
  yours: 'Gehört dir und wird nie weniger.',
  hands: { hold: 'Halten', tap: 'Tippen', calm: 'Entspannt' } satisfies Record<Hand, string>,
  handLabel: 'So holst du ein',
  handWhat: {
    hold: 'Knopf halten zum Einholen, loslassen, wenn der Fisch zieht.',
    tap: 'Einmal tippen zum Einholen, noch einmal zum Loslassen.',
    calm: 'Die Schnur holt sich von allein ein. Kein Tempo, gleicher Lohn.',
  } satisfies Record<Hand, string>,
  lessons: {
    cast: 'Tippe auf Auswerfen. Dann heißt es warten.',
    strike: 'Der Schwimmer ist weg! Tippe auf Anschlagen, du hast Zeit.',
    reel: 'Einholen, solange er ruht. Loslassen, wenn er zieht.',
    letters: 'Du hast Post. Schau in die Briefe.',
    place: 'Ein neuer Ort ist offen. Du findest ihn unter Orte.',
    time: 'Nachts und bei Regen beißen andere Fische. Mit Warten vergeht die Zeit.',
    shop: 'Im Laden gibt es neue Köder und eine bessere Rute.',
  },
  needLine: 'So weit reicht erst eine bessere Schnur. Es gibt sie im Laden.',
  tryCalm: 'Zu wild? Die Schnur kann sich auch von allein einholen.',
  tryCalmGo: 'Entspannt angeln',
  baitMore: 'Mehr Köder gibt es im Laden.',
  chosen: 'Am Haken',
  back: 'Zurück zum See',
  book: 'Dein Buch',
  statKinds: 'Arten',
  statBiggest: 'Größter Fang',
  statLetters: 'Erfüllte Bitten',
  notYet: 'Noch leer. Der erste Fisch wartet schon.',
  endTitle: 'Der Alte vom See',
  endText:
    'Er liegt einen Augenblick still neben dem Steg und sieht dich an. Dann taucht er langsam ab. Im Dorf läuten sie, als hätten sie es gespürt. Der See kennt dich jetzt.',
  fullTitle: 'Das Buch ist voll',
  fullText:
    'Jeder Fisch des Sees steht darin, mit deiner Schrift. Gerde legt es im Rathaus neben das alte Dorfbuch.',
  goOnFishing: 'Weiter angeln',
  people: {
    hedda: 'Hedda, Wirtin',
    pelle: 'Pelle, acht Jahre',
    imke: 'Imke, Lehrerin',
    joos: 'Joos, Fährmann',
    suna: 'Suna, Malerin',
    till: 'Till, Gärtner',
    gerde: 'Gerde, erzählt Geschichten',
    ansgar: 'Ansgar, Müller',
  } satisfies Record<PersonId, string>,
  first: {
    hedda: 'Hedda',
    pelle: 'Pelle',
    imke: 'Imke',
    joos: 'Joos',
    suna: 'Suna',
    till: 'Till',
    gerde: 'Gerde',
    ansgar: 'Ansgar',
  } satisfies Record<PersonId, string>,
  letters: [
    [
      'Schön, dass endlich wieder jemand am Steg sitzt. Zeig mir, dass noch Fische da sind!',
      'Drei Stück, gleich am ersten Tag. Heute Abend steht eine Suppe für dich bereit.',
    ],
    [
      'Ich will wissen, ob Barsche wirklich Streifen haben wie ein Tiger. Fängst du einen?',
      'Er hat WIRKLICH Streifen! Ich habe ihn gemalt, mit Schnurrbart.',
    ],
    [
      'Als Mädchen habe ich die Rotaugen gezählt. Zähl du sie jetzt für mich.',
      'Drei, wie damals. Nimm die Maden aus meiner Dose, sie wirken Wunder.',
    ],
    [
      'Meine Klasse schreibt über die Schilfbucht. Welche Fische wohnen dort?',
      'Die Kinder haben ein Plakat gemacht. Du bist auch darauf, ganz unten.',
    ],
    [
      'Nachts höre ich es am Steg platschen. Sieh doch einmal nach, wer da wach ist.',
      'Also keine Gespenster. Fast schade. Danke, jetzt schlafe ich besser.',
    ],
    [
      'In meinem Teich lebte eine Schleie, grün wie eine Gurke. Gibt es im See noch welche?',
      'Sie ist da! Hier, Mais aus meinem Garten. Den mögen die Großen.',
    ],
    [
      'Ich male den See im Regen und brauche Fische dazu. Hältst du es draußen aus?',
      'Das Bild hängt beim Bäcker. Man wird beim Hinsehen fast nass.',
    ],
    [
      'Opa sagt, Aale sind Schlangen. Ich sage, das sind Fische. Wer hat recht?',
      'ICH hatte recht! Opa muss jetzt eine Woche abwaschen.',
    ],
    [
      'Unter meiner Mühle wimmelt es, aber ich sehe nur Schatten. Wer wohnt da?',
      'Feine Nachbarn habe ich. Die Fliegen hier hat mein Vater gebunden.',
    ],
    [
      'Früher gab es Brachsen, so groß wie ein Tablett. Heute auch noch?',
      'Fünfzig Zentimeter! Ich habe es der ganzen Gaststube erzählt.',
    ],
    [
      'Wir lernen gerade, wie ein Schwarm sich warnt. Zeigst du uns ein paar Elritzen?',
      'Jetzt pfeifen alle, wenn ich ins Klassenzimmer komme. Der Schwarm lebt.',
    ],
    [
      'Mein Mann fing immer am Morgen eine Bachforelle. Ich würde gern wieder eine sehen.',
      'Genau so hat sie geglänzt. Danke, mein Kind.',
    ],
    [
      'Am Felsen reicht kein Ruder bis zum Grund. Was schwimmt da unten?',
      'Vier Arten, und ich fahre seit dreißig Jahren darüber hinweg.',
    ],
    [
      'Nebel ist das Schwerste zum Malen. Fang mir etwas, das darin auftaucht.',
      'Fast ein leeres Blatt, sagen sie. Du und ich wissen es besser.',
    ],
    [
      'Etwas Großes frisst meine Enten an. Ich glaube, es ist ein Hecht.',
      'Was für ein Kerl! Die Enten und ich haben beschlossen, ihm aus dem Weg zu gehen.',
    ],
    [
      'Eine Barbe hat mir den Eimer umgeworfen, ich schwöre es. Findest du sie?',
      'Das ist sie. Ich erkenne den Blick. Wir haben uns vertragen.',
    ],
    [
      'Ich sammle Fische mit rotem Bauch. Bisher habe ich keinen. Hilfst du mir?',
      'Zwei! Jetzt habe ich die größte Sammlung der Welt.',
    ],
    [
      'Mein Boot bringt dich zur Insel. Erzähl mir, wer dort lebt.',
      'Ich hätte schon vor Jahren die Angel mitnehmen sollen.',
    ],
    [
      'Als ich klein war, brachte ein Licht unser Boot durch den Herbstnebel heim. Am Dorfsteg, in der Nacht.',
      'Es gibt sie also noch. Hier ist mein Rezept für Mondteig. Du wirst ihn brauchen.',
    ],
    [
      'Der Bürgermeister kommt, und ich habe mit Zandern geprahlt. Einen großen bitte, nur zum Ansehen.',
      'Er war sprachlos. Das ist ihm noch nie passiert.',
    ],
    [
      'Sterne im Wasser, bei klarem Himmel, weit draußen vor der Insel. Bin ich verrückt?',
      'Ich habe die ganze Nacht gemalt. Morgen schlafe ich. Danke.',
    ],
    [
      'Wir schreiben ein richtiges Buch über unseren See. Dafür brauchen wir fünfundvierzig Arten.',
      'Es ist gedruckt! Auf der ersten Seite steht dein Name.',
    ],
    [
      'Im Frühling, wenn es regnet, treibt eine Blume durch die Schilfbucht. Gegen den Wind.',
      'Eine Blume mit Fisch daran. Ich werde nie wieder etwas anderes pflanzen wollen.',
    ],
    [
      'Das alte Mühlrad dreht sich manchmal von allein, im Nebel oder im Schnee. Sieh bitte nach.',
      'Nur ein Fisch, der Karussell fährt. Er darf bleiben.',
    ],
  ] as readonly (readonly [string, string])[],
  wish: (w: Wish): string => {
    if (w.what === 'kinds')
      return w.place
        ? `${w.count} Arten, die ${dePlaceAt[w.place]} leben`
        : `${w.count} Arten im Buch`;
    if (w.what === 'fish')
      return [
        (w.count ?? 1) > 1
          ? `${w.count} mal ${FISH_TEXTS.de[w.fish].name}`
          : FISH_TEXTS.de[w.fish].name,
        w.size && `ab ${deCm(w.size)}`,
        w.time !== undefined && deTimesAt[w.time],
        w.sky && deSkyAt[w.sky],
      ]
        .filter(Boolean)
        .join(', ');
    return [
      `${w.count} Fische`,
      w.place && dePlaceAt[w.place],
      w.time !== undefined && deTimesAt[w.time],
      w.sky && deSkyAt[w.sky],
      w.bait && `mit ${deBait[w.bait]}`,
    ]
      .filter(Boolean)
      .join(' ');
  },
  hint: (id: FishId): string[] => {
    const f: Fish = fishOf(id);
    const when =
      f.times.length === 4
        ? 'zu jeder Tageszeit'
        : list(
            f.times.map((x) => deTimesAt[x]),
            'und',
          );
    const year =
      f.seasons.length === 4
        ? 'das ganze Jahr'
        : `im ${list(
            f.seasons.map((s) => deSeasons[s]),
            'und',
          )}`;
    const sky = f.sky
      ? ` Nur ${list(
          f.sky.map((s) => deSkyAt[s]),
          'oder',
        )}.`
      : f.likes
        ? ` Am liebsten ${list(
            f.likes.map((s) => deSkyAt[s]),
            'oder',
          )}.`
        : '';
    return [
      `Lebt ${list(
        PLACES.filter((p) => f.places.includes(p)).map((p) => dePlaceAt[p]),
        'und',
      )}, ${list(
        f.reach.map((r: Reach) => deReachAt[r]),
        'oder',
      )}.`,
      `${big(when)}, ${year}.${sky}`,
      `Köder: ${list(
        f.baits.map((b) => deBait[b]),
        'oder',
      )}.`,
    ];
  },
};
export type GameTexts = typeof de;

type Wide<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer B
    ? (...args: A) => Wide<B>
    : T extends readonly (infer U)[]
      ? readonly Wide<U>[]
      : { [K in keyof T]: Wide<T[K]> };
export type Texts = Wide<GameTexts>;

const en: Texts = {
  area: 'The lake',
  start: 'To the lake',
  goOn: 'Go on fishing',
  coins: (n) => `${n.toLocaleString('en-GB')} coins`,
  cm: enCm,
  fish: FISH_TEXTS.en,
  places: enPlace,
  placeAt: enPlaceAt,
  times: enTimes,
  seasons: enSeasons,
  sky: enSky,
  baits: enBait,
  baitWhat: {
    worm: 'Most fish at the bottom like it.',
    bread: 'For peaceful fish, even the small ones.',
    maggot: 'For many small and careful fish.',
    corn: 'For carp and their relatives.',
    fly: 'Dances on the water. Trout love it.',
    spoon: 'Shines like a little fish. For hunters.',
    cheese: 'Smells strong. For barbel, chub and wels.',
    dough: 'From an old recipe, for the fish of the stories.',
  },
  reach: enReach,
  reachLabel: 'How far',
  baitLabel: 'Bait',
  placeLabel: 'Place',
  now: (time, sky, season, day) =>
    `${enTimes[time]}, ${enSky[sky]}. ${enSeasons[season]}, day ${day}`,
  next: (time, sky) => `Then: ${enTimes[time]}, ${enSky[sky]}`,
  here: (all, missing) =>
    missing === 0
      ? `You know all ${all} kinds here. Try another time or place.`
      : `${all} kinds here, ${missing} missing`,
  allKnown: 'You know every fish. Now the trophies are waiting.',
  cast: 'Cast',
  wait: 'Wait',
  waited: (time, sky) => `It is ${enTimes[time].toLowerCase()} now, ${enSky[sky]}.`,
  tips: {
    reach: 'Other fish wait closer in or further out. Try another distance.',
    bait: 'Some fish here like other bait. Try a different one.',
  },
  waiting: 'The float drifts.',
  nibble: 'Something is nibbling.',
  strike: 'Strike',
  bite: 'A bite!',
  missed: 'Too late, the fish has moved on.',
  haul: 'Reel in',
  hauling: 'Reeling in',
  haulStart: 'Reel in',
  haulStop: 'Let go',
  rest: 'It rests. Reel in.',
  warn: 'It is about to pull.',
  run: 'It pulls! Let go.',
  calmRest: 'The line comes in on its own.',
  calmRun: 'It pulls. The line gives way.',
  tension: 'Tension',
  near: 'Shore',
  gone: 'The line slipped off. It swims on.',
  newKind: 'New in the notebook',
  record: (old) => `Record, before ${enCm(old)}`,
  trophy: 'Trophy',
  earned: (n) => `+${n.toLocaleString('en-GB')} coins`,
  landed: 'Caught!',
  release: 'Let it swim',
  thanks: (name) => `${name} thanks you`,
  gift: (bait) => `Gift: ${enBait[bait]}`,
  boardDone: 'The wish on the notice board is fulfilled.',
  opened: (place) => `New place: ${enPlace[place]}`,
  tabs: { places: 'Places', book: 'Book', letters: 'Post', shop: 'Shop' },
  lettersNew: (n) => (n === 1 ? '1 new letter' : `${n} new letters`),
  locked: (n) => `Opens with ${n} kinds in the notebook`,
  placeText: {
    dock: 'Quiet water in front of the village.',
    reeds: 'Warm, shallow and full of hiding places.',
    brook: 'Cold and quick, right below the old mill.',
    cliff: 'Here the bottom falls away steeply.',
    isle: 'In the middle of the lake, by the old ruin.',
  },
  kindsHere: (now, all) => `${now} of ${all} kinds`,
  youAreHere: 'You are here',
  go: 'Go there',
  season: 'Season',
  skipSeason: (s) => `On to ${enSeasons[s].toLowerCase()}`,
  bookCount: (now, all) => `${now} of ${all}`,
  trophies: 'Trophies',
  unknown: 'Still unknown',
  pickOne: 'Tap a fish. There are hints for the unknown ones too.',
  overview: 'All fish',
  before: 'Fish before',
  after: 'Fish after',
  letterReady: 'Fulfilled. The thanks come with the next fish.',
  legend: 'From the old stories',
  real: 'Good to know',
  best: (cm, n) => `Biggest: ${enCm(cm)}. Caught: ${n.toLocaleString('en-GB')}`,
  trophyAt: (cm) => `Trophy from ${enCm(cm)}`,
  bitesNow: 'Bites right now, where you are.',
  needRod: 'Your rod is still too weak for it.',
  elderHint: 'Shows itself only when you know all the others from the stories.',
  letterFrom: (name) => `From ${name}`,
  noLetters: 'No post right now. New fish bring new letters.',
  letterState: (now, goal) => `${now} of ${goal}`,
  lettersDone: (n, all) => `${n} of ${all} wishes fulfilled`,
  board: 'Notice of the day',
  boardText: (id) => `Wanted: ${FISH_TEXTS.en[id].name}`,
  boardOver: 'Done for today. Tomorrow there will be a new one.',
  gear: {
    rod: { name: 'Rod', what: (l) => `Holds fish up to ${[45, 75, 120, 250][l]} cm` },
    reel: {
      name: 'Reel',
      what: (l) =>
        ['Reels in slowly', 'Reels in steadily', 'Reels in fast', 'Reels in very fast'][l]!,
    },
    line: {
      name: 'Line',
      what: (l) =>
        [
          'Reaches the middle',
          'Reaches far out',
          'Reaches far and bears more',
          'Reaches far and bears a lot',
        ][l]!,
    },
    float: {
      name: 'Float',
      what: (l) =>
        ['Fish take their time', 'Fish come sooner', 'Fish come soon', 'Fish come at once'][l]!,
    },
  },
  level: (now, all) => `Level ${now} of ${all}`,
  then: (what) => `Then: ${what}`,
  max: 'It does not get better.',
  buy: (price) => price,
  buyLabel: (name, price) => `Buy ${name} for ${price}`,
  missing: (price) => `${price} missing`,
  bought: (name) => `Bought: ${name}`,
  yours: 'Yours, and it never runs out.',
  hands: { hold: 'Hold', tap: 'Tap', calm: 'Relaxed' },
  handLabel: 'How you reel in',
  handWhat: {
    hold: 'Hold the button to reel in, let go when the fish pulls.',
    tap: 'Tap once to reel in, tap again to let go.',
    calm: 'The line comes in on its own. No hurry, same reward.',
  },
  lessons: {
    cast: 'Tap Cast. Then it is time to wait.',
    strike: 'The float is gone! Tap Strike, you have time.',
    reel: 'Reel in while it rests. Let go when it pulls.',
    letters: 'You have post. Have a look at the letters.',
    place: 'A new place is open. You find it under Places.',
    time: 'Other fish bite at night and in the rain. Waiting makes time pass.',
    shop: 'The shop has new bait and a better rod.',
  },
  needLine: 'Only a better line reaches that far. You find it in the shop.',
  tryCalm: 'Too wild? The line can also come in on its own.',
  tryCalmGo: 'Fish the relaxed way',
  baitMore: 'There is more bait in the shop.',
  chosen: 'On the hook',
  back: 'Back to the lake',
  book: 'Your notebook',
  statKinds: 'Kinds',
  statBiggest: 'Biggest catch',
  statLetters: 'Wishes fulfilled',
  notYet: 'Still empty. The first fish is waiting.',
  endTitle: 'The Old One',
  endText:
    'For a moment it lies still beside the jetty and looks at you. Then it sinks slowly into the deep. In the village they ring the bells, as if they had felt it. Now the lake knows you.',
  fullTitle: 'The notebook is full',
  fullText:
    'Every fish of the lake is in it, in your handwriting. Gerde puts it in the town hall, next to the old village chronicle.',
  goOnFishing: 'Go on fishing',
  people: {
    hedda: 'Hedda, innkeeper',
    pelle: 'Pelle, eight years old',
    imke: 'Imke, teacher',
    joos: 'Joos, ferryman',
    suna: 'Suna, painter',
    till: 'Till, gardener',
    gerde: 'Gerde, tells stories',
    ansgar: 'Ansgar, miller',
  },
  first: de.first,
  letters: [
    [
      'How nice that somebody sits on the jetty again. Show me that there are still fish!',
      'Three of them on the very first day. There will be soup for you tonight.',
    ],
    [
      'I want to know if perch really have stripes like a tiger. Will you catch one?',
      'It REALLY has stripes! I drew it, with a moustache.',
    ],
    [
      'As a girl I used to count the roach. Now you count them for me.',
      'Three, just like back then. Take the maggots from my tin, they work wonders.',
    ],
    [
      'My class is writing about the reed bay. Which fish live there?',
      'The children made a poster. You are on it too, right at the bottom.',
    ],
    [
      'At night I hear splashing at the jetty. Please see who is awake out there.',
      'So no ghosts. Almost a pity. Thank you, I sleep better now.',
    ],
    [
      'A tench used to live in my pond, green as a cucumber. Are there any left in the lake?',
      'There it is! Here, corn from my garden. The big ones like it.',
    ],
    [
      'I am painting the lake in the rain and need fish for it. Can you stand it out there?',
      'The picture hangs in the bakery. You almost get wet looking at it.',
    ],
    [
      'Grandpa says eels are snakes. I say they are fish. Who is right?',
      'I was RIGHT! Grandpa has to do the dishes for a week.',
    ],
    [
      'It is teeming under my mill, but I only see shadows. Who lives there?',
      'Fine neighbours I have. My father tied these flies.',
    ],
    [
      'There used to be bream as big as a tray. Are there still?',
      'Fifty centimetres! I told the whole inn about it.',
    ],
    [
      'We are learning how a school of fish warns itself. Can you show us some minnows?',
      'Now they all whistle when I enter the classroom. The school lives.',
    ],
    [
      'My husband always caught a trout in the morning. I would love to see one again.',
      'That is exactly how it shone. Thank you, my dear.',
    ],
    [
      'At the rocks no oar reaches the bottom. What swims down there?',
      'Four kinds, and I have been rowing over them for thirty years.',
    ],
    [
      'Fog is the hardest thing to paint. Catch me something that appears in it.',
      'Almost an empty sheet, they say. You and I know better.',
    ],
    [
      'Something big is after my ducks. I think it is a pike.',
      'What a fellow! The ducks and I have decided to keep out of its way.',
    ],
    [
      'A barbel knocked over my bucket, I swear. Can you find it?',
      'That is the one. I know that look. We have made peace.',
    ],
    [
      'I collect fish with red bellies. So far I have none. Will you help me?',
      'Two! Now I have the biggest collection in the world.',
    ],
    [
      'My boat takes you to the island. Tell me who lives there.',
      'I should have brought a rod years ago.',
    ],
    [
      'When I was little, a light led our boat home through the autumn fog. At the village jetty, by night.',
      'So it is still here. This is my recipe for moon dough. You will need it.',
    ],
    [
      'The mayor is coming, and I boasted about zander. A big one please, just to look at.',
      'He was speechless. That has never happened to him before.',
    ],
    [
      'Stars in the water, under a clear sky, far out by the island. Am I mad?',
      'I painted all night. Tomorrow I sleep. Thank you.',
    ],
    [
      'We are writing a real book about our lake. We need forty-five kinds for it.',
      'It is printed! Your name is on the first page.',
    ],
    [
      'In spring, when it rains, a flower drifts through the reed bay. Against the wind.',
      'A flower with a fish on it. I never want to plant anything else again.',
    ],
    [
      'Sometimes the old mill wheel turns on its own, in fog or snow. Please have a look.',
      'Only a fish riding the carousel. It may stay.',
    ],
  ],
  wish: (w) => {
    if (w.what === 'kinds')
      return w.place
        ? `${w.count} kinds that live ${enPlaceAt[w.place]}`
        : `${w.count} kinds in the notebook`;
    if (w.what === 'fish')
      return [
        (w.count ?? 1) > 1
          ? `${w.count} times ${FISH_TEXTS.en[w.fish].name}`
          : FISH_TEXTS.en[w.fish].name,
        w.size && `from ${enCm(w.size)}`,
        w.time !== undefined && enTimesAt[w.time],
        w.sky && enSkyAt[w.sky],
      ]
        .filter(Boolean)
        .join(', ');
    return [
      `${w.count} fish`,
      w.place && enPlaceAt[w.place],
      w.time !== undefined && enTimesAt[w.time],
      w.sky && enSkyAt[w.sky],
      w.bait && `with ${enBait[w.bait].toLowerCase()}`,
    ]
      .filter(Boolean)
      .join(' ');
  },
  hint: (id) => {
    const f: Fish = fishOf(id);
    const when =
      f.times.length === 4
        ? 'at any time of day'
        : list(
            f.times.map((x) => enTimesAt[x]),
            'and',
          );
    const year =
      f.seasons.length === 4
        ? 'all year'
        : `in ${list(
            f.seasons.map((s) => enSeasons[s].toLowerCase()),
            'and',
          )}`;
    const sky = f.sky
      ? ` Only ${list(
          f.sky.map((s) => enSkyAt[s]),
          'or',
        )}.`
      : f.likes
        ? ` Best ${list(
            f.likes.map((s) => enSkyAt[s]),
            'or',
          )}.`
        : '';
    return [
      `Lives ${list(
        PLACES.filter((p) => f.places.includes(p)).map((p) => enPlaceAt[p]),
        'and',
      )}, ${list(
        f.reach.map((r) => enReachAt[r]),
        'or',
      )}.`,
      `${big(when)}, ${year}.${sky}`,
      `Bait: ${list(
        f.baits.map((b) => enBait[b].toLowerCase()),
        'or',
      )}.`,
    ];
  },
};

export const gameTexts: Record<Locale, Texts> = { de, en };
