import type { SoloTexts } from '../../kit/define';
import type { Locale } from '../../types';
import type { BuildingKind, EventId, FindId, HelperId, PlaceId, WolfKind } from './data';
import type { Feature } from './types';

const texts: Record<Locale, SoloTexts> = {
  de: {
    goal: 'Bring das Dorf durch sieben Nächte. Solange in einem Haus noch Licht brennt, ist nichts verloren.',
    steps: [
      'Am Tag baust du in aller Ruhe Laternen, Türme, Zäune und Fallen. Die Pfoten am Rand zeigen, woher die Wölfe kommen.',
      'Im Dunkeln trifft niemand. Türme und Leute werfen nur auf Wölfe, die im Licht stehen.',
      'Nachts hilfst du selbst: Fackeln werfen, den Hund schicken, die Glocke läuten, Schäden flicken.',
      'Jede Laterne verbraucht Öl. Lösche sie, wenn sie niemand braucht.',
      'Nach jeder Nacht wählst du einen von drei Funden, der deinen Plan verändert.',
    ],
    controls:
      'Tippe auf ein Feld. Nachts schaltest du damit auch Laternen und wirfst Fackeln. Tastatur: Pfeiltasten und Enter, 1 bis 3 für Fackel, Hund und Glocke.',
    details: [
      {
        title: 'Mut statt Blut',
        text: 'Kein Wolf stirbt. Steine, Feuer und Licht kosten ihn Mut, und ohne Mut läuft er zurück in den Wald.',
      },
      {
        title: 'Rotes Ausrufezeichen',
        text: 'Ein Wolf holt aus. Eine Fackel, der Hund oder die Glocke bringt ihn davon ab. Bei den drei Großen hilft nur die Fackel.',
      },
      {
        title: 'Der Werwolf',
        text: 'Am Tag lebt er als einer von sechs Leuten im Dorf. Ab dem vierten Tag findest du jeden Tag eine Spur. Klagst du den Richtigen an, ist er in der siebten Nacht viel schwächer.',
      },
      {
        title: 'Bauen und abbauen',
        text: 'Was du heute gebaut hast, gibst du ohne Verlust zurück. Von Älterem bekommst du die Hälfte.',
      },
    ],
  },
  en: {
    goal: 'Bring the village through seven nights. As long as one house still has light, nothing is lost.',
    steps: [
      'By day you take your time and build lanterns, towers, fences and traps. Paws at the edge show where the wolves will come from.',
      'Nobody can aim in the dark. Towers and people only throw at wolves that stand in the light.',
      'At night you help yourself: throw torches, send the dog, ring the bell, mend what breaks.',
      'Every lantern burns oil. Put it out when nobody needs it.',
      'After every night you choose one of three finds that changes your plan.',
    ],
    controls:
      'Tap a field. At night this also switches lanterns and throws torches. Keyboard: arrow keys and Enter, 1 to 3 for torch, dog and bell.',
    details: [
      {
        title: 'Courage, not blood',
        text: 'No wolf dies. Stones, fire and light cost him courage, and without courage he runs back into the forest.',
      },
      {
        title: 'Red exclamation mark',
        text: 'A wolf is about to strike. A torch, the dog or the bell stops him. With the three big ones only the torch helps.',
      },
      {
        title: 'The werewolf',
        text: 'By day he lives in the village as one of six people. From the fourth day on you find one sign a day. Accuse the right one and he is much weaker in the seventh night.',
      },
      {
        title: 'Building and taking down',
        text: 'What you built today comes back in full. For older things you get half.',
      },
    ],
  },
};

export default texts;

interface Named {
  name: string;
  text: string;
}

export interface GameTexts {
  places: Record<PlaceId, Named>;
  buildings: Record<BuildingKind, Named & { levels: readonly [string, string] }>;
  wolves: Record<WolfKind, Named & { tip: string }>;
  helpers: Record<HelperId, Named>;
  finds: Record<FindId, Named>;
  events: Record<
    EventId,
    {
      title: string;
      text: string;
      options: readonly [string, string];
      done: readonly [string, string];
    }
  >;
  strangerBad: string;
  names: readonly string[];
  features: Record<Feature, readonly [string, string]>;
  lessons: readonly string[];
  steps: readonly string[];
  day: (n: number) => string;
  night: (n: number) => string;
  nightOf: (n: number, all: number) => string;
  wood: string;
  oil: string;
  woodCount: (n: number) => string;
  oilCount: (n: number) => string;
  book: string;
  startNight: string;
  tonight: string;
  wolfCount: (n: number) => string;
  choose: string;
  noWood: (n: number) => string;
  full: string;
  move: (name: string) => string;
  improve: string;
  remove: string;
  mend: string;
  done: string;
  best: string;
  level: (n: number) => string;
  gives: (n: number) => string;
  costs: (n: number) => string;
  houseIntact: string;
  houseHurt: (hp: number, max: number) => string;
  houseDark: string;
  fire: Named;
  stores: Named;
  rock: string;
  water: string;
  tree: string;
  mist: string;
  free: string;
  lit: string;
  dark: string;
  findTitle: string;
  findText: string;
  helperTitle: string;
  helperText: string;
  take: string;
  goOn: string;
  torch: string;
  dog: string;
  bell: string;
  ready: string;
  seconds: (n: number) => string;
  speed: (n: number) => string;
  oilLasts: (n: number) => string;
  oilSaved: string;
  oilOut: string;
  untilDawn: string;
  waveComes: string;
  hintTorch: string;
  hintDog: string;
  noCharge: string;
  dogAway: string;
  repaired: string;
  needWood: string;
  bossComes: Record<'giant' | 'mist' | 'werewolf', string>;
  bookWolves: string;
  bookFinds: string;
  bookPeople: string;
  bookHunt: string;
  noFinds: string;
  unknownWolf: string;
  huntText: (night: number) => string;
  huntNoClue: (day: number) => string;
  huntSigns: string;
  huntLeft: (n: number) => string;
  accuse: (name: string) => string;
  accuseSure: string;
  accuseYes: string;
  accuseNo: string;
  accused: (name: string, night: number) => string;
  cleared: string;
  suspicious: string;
  won: string;
  wonText: string;
  wonRight: (name: string) => string;
  wonWas: (name: string) => string;
  lost: string;
  lostText: (n: number) => string;
  lostEndless: (n: number) => string;
  points: (n: number) => string;
  lineNights: string;
  lineWolves: string;
  lineQuiet: string;
  lineBest: string;
  newThings: string;
  unlockBuilding: (name: string) => string;
  unlockHelper: (name: string) => string;
  unlockFinds: (names: string) => string;
  play: (n: number) => string;
  playEndless: string;
  playFirst: string;
  resume: (n: number) => string;
  setup: string;
  mode: string;
  story: string;
  endless: string;
  endlessLocked: string;
  difficulty: string;
  startHelper: string;
  extraBuildings: string;
  extraText: string;
  nextUnlock: (n: number) => string;
  allOpen: string;
  owed: (wood: number) => string;
  oilPlan: (seconds: number, night: number) => string;
  lostOil: string;
  lostBites: string;
  boardLabel: string;
}

const de: GameTexts = {
  places: {
    clearing: { name: 'Lichtung', text: 'Offenes Land mit wenigen Steinen.' },
    pond: { name: 'Dorfteich', text: 'Das Wasser lenkt die Wölfe um.' },
    quarry: { name: 'Steinbruch', text: 'Viele Felsen, enge Wege.' },
    moor: { name: 'Moor', text: 'Nebel schluckt fernes Licht.' },
    hamlet: { name: 'Weiler', text: 'Vier Häuser zwischen Felsen. Jedes hält weniger aus.' },
    orchard: { name: 'Obstgarten', text: 'Apfelbäume stehen im Weg.' },
  },
  buildings: {
    lantern: {
      name: 'Laterne',
      text: 'Macht die Felder ringsum hell. Verbraucht nachts Öl.',
      levels: ['Leuchtet weiter.', 'Ihr Licht macht Wölfen Angst.'],
    },
    tower: {
      name: 'Turm',
      text: 'Wirft Steine auf Wölfe, die im Licht stehen.',
      levels: ['Wirft weiter und härter.', 'Trifft zwei Wölfe zugleich.'],
    },
    fence: {
      name: 'Zaun',
      text: 'Hält Wölfe auf. Viele suchen lieber einen Weg außen herum.',
      levels: ['Hält doppelt so viel aus.', 'Eisenspitzen stechen zurück.'],
    },
    trap: {
      name: 'Falle',
      text: 'Schnappt einmal zu und hält den Wolf fest. Tippe nachts darauf, um sie neu zu spannen.',
      levels: ['Schnappt zweimal zu.', 'Schnappt dreimal zu.'],
    },
    thorns: {
      name: 'Dornen',
      text: 'Wer hindurchläuft, wird langsam und verliert Mut.',
      levels: ['Bremst stärker.', 'Kaum ein Wolf kommt durch.'],
    },
    brazier: {
      name: 'Feuerkorb',
      text: 'Leuchtet die ganze Nacht ohne Öl. Lässt sich nicht löschen.',
      levels: ['Leuchtet weiter.', 'Seine Glut macht Wölfen Angst.'],
    },
    decoy: {
      name: 'Vogelscheuche',
      text: 'Wölfe halten sie für leichte Beute. Steht sie näher als die Häuser, laufen sie zu ihr.',
      levels: ['Hält mehr aus.', 'Hält noch mehr aus.'],
    },
    mirror: {
      name: 'Spiegel',
      text: 'Gibt das Licht einer nahen Laterne weiter, ohne Öl.',
      levels: ['Fängt Licht aus zwei Feldern Entfernung.', 'Leuchtet weiter.'],
    },
  },
  wolves: {
    grey: {
      name: 'Grauwolf',
      text: 'Läuft zum nächsten Haus und meidet das Licht.',
      tip: 'Turm und Laterne reichen.',
    },
    runner: {
      name: 'Streuner',
      text: 'Sehr schnell. Beißt sich nie durch Zäune, wenn ein Weg frei ist.',
      tip: 'Lass genau eine Lücke und stell eine Falle hinein.',
    },
    pup: {
      name: 'Welpe',
      text: 'Neugierig. Licht zieht ihn an.',
      tip: 'Stell die Laterne neben einen Turm.',
    },
    jumper: {
      name: 'Springer',
      text: 'Duckt sich und springt dann über Zäune.',
      tip: 'Leg Fallen hinter den Zaun.',
    },
    pack: {
      name: 'Rudelwolf',
      text: 'Kommt zu viert. Nebeneinander sind sie mutig, allein sehr ängstlich.',
      tip: 'Fackeln und der Hund reißen das Rudel auseinander.',
    },
    shadow: {
      name: 'Schattenwolf',
      text: 'Sucht brennende Laternen und pustet sie aus.',
      tip: 'Lösche die Laterne, bevor er da ist, oder lock ihn vor den Turm.',
    },
    thief: {
      name: 'Öldieb',
      text: 'Stiehlt Öl vom Vorratswagen und rennt davon.',
      tip: 'Verscheuch ihn auf dem Rückweg, dann lässt er alles fallen.',
    },
    digger: {
      name: 'Gräber',
      text: 'Kommt unter der Erde. Zäune halten ihn nicht auf.',
      tip: 'Licht treibt ihn nach oben.',
    },
    thick: {
      name: 'Dickfell',
      text: 'Langsam und zäh. Kleine Steine merkt er kaum, Licht ist ihm egal.',
      tip: 'Fallen und Fackeln wirken voll.',
    },
    howler: {
      name: 'Heuler',
      text: 'Bleibt im Dunkeln und heult. Dann laufen alle schneller und fassen neuen Mut.',
      tip: 'Schick ihm den Hund.',
    },
    giant: {
      name: 'Der Alte Grimm',
      text: 'Groß wie eine Scheune. Hebt die Pranken und stampft alles um sich herum nieder.',
      tip: 'Wirf eine Fackel, sobald das rote Ausrufezeichen erscheint.',
    },
    mist: {
      name: 'Die Nebelmutter',
      text: 'Pustet Laternen aus und ruft Welpen. Im Dunkeln trifft man sie nur halb so gut.',
      tip: 'Heb dir Fackeln auf. Sie leuchten und unterbrechen sie.',
    },
    werewolf: {
      name: 'Der Werwolf',
      text: 'Lebt am Tag im Dorf. Springt weite Strecken und verschwindet zweimal im Dunkeln.',
      tip: 'Finde vorher heraus, wer er ist.',
    },
  },
  helpers: {
    jette: {
      name: 'Jette',
      text: 'Laternenmädchen. Laternen neben ihr brauchen halb so viel Öl und gehen von allein wieder an.',
    },
    falk: { name: 'Falk', text: 'Jäger. Wirft selten, aber weit und sehr hart.' },
    bruno: {
      name: 'Bruno',
      text: 'Schmied. Flickt nachts alle Bauwerke neben sich, aber keine Häuser.',
    },
    nuri: { name: 'Nuri', text: 'Hirte. Wirft schnell und auf zwei Wölfe zugleich.' },
    veit: { name: 'Veit', text: 'Nachtwächter. Sieht in der Nähe auch im Dunkeln.' },
    salka: { name: 'Salka', text: 'Kräuterfrau. Wen sie trifft, der wird langsam.' },
    ilse: {
      name: 'Ilse',
      text: 'Großmutter. Wirft nicht, aber Leute neben ihr werfen schneller und Häuser erholen sich am Morgen.',
    },
    hanna: { name: 'Hanna', text: 'Hundeführerin. Der Hund ist viel schneller wieder bereit.' },
  },
  finds: {
    mirrorplate: {
      name: 'Spiegelblech',
      text: 'Laternen leuchten weiter, brauchen aber ein Drittel mehr Öl.',
    },
    moonglass: { name: 'Mondglas', text: 'Alles Licht nimmt Wölfen zweieinhalbmal so viel Mut.' },
    moths: {
      name: 'Mottenschwarm',
      text: 'Zündest du eine Laterne an, erschrecken alle Wölfe in ihrem Licht. Alle 6 Sekunden.',
    },
    afterglow: { name: 'Nachglühen', text: 'Gelöschte Laternen leuchten noch 4 Sekunden ohne Öl.' },
    thrift: {
      name: 'Sparsamer Docht',
      text: 'Laternen ohne Wolf in der Nähe brauchen 60 Prozent weniger Öl.',
    },
    fullmoon: { name: 'Vollmond', text: 'Die ersten 20 Sekunden jeder Nacht ist es überall hell.' },
    bigfire: { name: 'Großes Dorffeuer', text: 'Das Feuer in der Mitte leuchtet viel weiter.' },
    glowworms: { name: 'Glühwürmchen', text: 'Jede Nacht leuchten sechs zufällige Felder.' },
    beacon: { name: 'Turmlichter', text: 'Jeder Turm beleuchtet die Felder direkt neben sich.' },
    firstlight: { name: 'Geblendet', text: 'Wer zum ersten Mal ins Licht tritt, erstarrt kurz.' },
    oilmill: { name: 'Ölmühle', text: 'Jeden Morgen 5 Öl mehr.' },
    whaleoil: { name: 'Volles Fass', text: 'Sofort 22 Öl.' },
    collector: { name: 'Zahnsammler', text: 'Jeder vierte vertriebene Wolf bringt 2 Öl.' },
    timber: { name: 'Bauholz', text: 'Sofort 13 Holz.' },
    saw: { name: 'Neue Säge', text: 'Jeden Morgen 3 Holz mehr.' },
    markings: {
      name: 'Dankbares Dorf',
      text: 'Nimmt nachts kein Haus Schaden, bekommst du 6 Holz.',
    },
    fourth: { name: 'Fackelbündel', text: 'Du kannst eine Fackel mehr bereithalten.' },
    throwing: { name: 'Pechtopf', text: 'Fackeln sind um 30 Prozent schneller wieder bereit.' },
    widefire: { name: 'Streufeuer', text: 'Fackeln treffen und leuchten viel weiter.' },
    sparks: {
      name: 'Funkenflug',
      text: 'Eine Fackel lässt nahe Laternen 8 Sekunden ohne Öl brennen.',
    },
    ashes: {
      name: 'Heiße Asche',
      text: 'Wo eine Fackel lag, laufen Wölfe 9 Sekunden halb so schnell.',
    },
    longburn: { name: 'Harzfackeln', text: 'Fackeln brennen 5 Sekunden länger.' },
    seconddog: { name: 'Zweiter Hund', text: 'Du hast zwei Hunde.' },
    bark: { name: 'Lautes Bellen', text: 'Kommt der Hund an, verlieren alle Wölfe um ihn Mut.' },
    collar: { name: 'Leuchthalsband', text: 'Der Hund trägt unterwegs Licht mit sich.' },
    broth: { name: 'Knochenbrühe', text: 'Der Hund ruht nur halb so lange.' },
    bigbell: { name: 'Bronzeglocke', text: 'Die Glocke nimmt allen Wölfen deutlich mehr Mut.' },
    clapper: {
      name: 'Neuer Klöppel',
      text: 'Die Glocke ist um ein Drittel schneller wieder bereit.',
    },
    wakeup: { name: 'Weckruf', text: 'Die Glocke lässt alle Laternen 7 Sekunden ohne Öl brennen.' },
    tremor: { name: 'Bebender Boden', text: 'Die Glocke spannt alle Fallen neu.' },
    relay: {
      name: 'Alle auf die Beine',
      text: 'Die Glocke bringt eine Fackel und weckt den Hund.',
    },
    spring: { name: 'Federstahl', text: 'Fallen spannen sich nach 12 Sekunden selbst.' },
    glue: { name: 'Baumharz', text: 'Fallen halten Wölfe 2 Sekunden länger.' },
    wire: { name: 'Stolperdraht', text: 'Fallen im Dunkeln treffen doppelt so hart.' },
    scrap: { name: 'Alteisen', text: 'Fallen und Dornen kosten 1 Holz weniger.' },
    brambles: { name: 'Brombeerhecke', text: 'Wer in einen Zaun beißt, verliert Mut.' },
    willow: { name: 'Weidenruten', text: 'Zäune wachsen nachts langsam nach.' },
    scent: { name: 'Fremder Geruch', text: 'Neben Zäunen schleichen Wölfe langsamer.' },
    farsight: { name: 'Adlerauge', text: 'Türme werfen weiter.' },
    cateyes: { name: 'Katzenaugen', text: 'Türme sehen direkt neben sich auch im Dunkeln.' },
    volley: { name: 'Steinhagel', text: 'Jeder vierte Wurf eines Turms trifft eine ganze Gruppe.' },
    patience: {
      name: 'Ruhige Hand',
      text: 'Nach 5 Sekunden Pause trifft ein Turm dreimal so hart.',
    },
    soup: { name: 'Warme Suppe', text: 'Deine Leute werfen um ein Drittel schneller.' },
    lullaby: {
      name: 'Heimspiel',
      text: 'Wer neben einem Haus steht, wirft weiter und hält doppelt so viel aus.',
    },
    whistle: {
      name: 'Trillerpfeife',
      text: 'Deine Leute stoppen nahe Bisse, alle 7 Sekunden einmal.',
    },
    shutters: { name: 'Dicke Läden', text: 'Alle Häuser halten 6 mehr aus.' },
    carpenter: { name: 'Zimmermann', text: 'Jeden Morgen erholen sich die Häuser um 4.' },
    hearth: { name: 'Kachelofen', text: 'Unversehrte Häuser beleuchten die Felder ringsum.' },
    lastlight: {
      name: 'Letztes Licht',
      text: 'Ein Haus in Not verjagt mit einem Blitz alles in der Nähe. Einmal pro Nacht.',
    },
    silver: { name: 'Silberstaub', text: 'Die drei Großen verlieren 30 Prozent mehr Mut.' },
    tracks: { name: 'Falsche Fährte', text: 'Es kommen weniger Wölfe.' },
    panic: { name: 'Panik', text: 'Flieht ein Wolf, verlieren alle neben ihm Mut.' },
  },
  events: {
    pedlar: {
      title: 'Eine Händlerin am Tor',
      text: 'Ihr Karren ist voller Ölkannen. Sie braucht Brennholz.',
      options: ['6 Holz gegen 13 Öl tauschen', 'Ihr einen guten Weg wünschen'],
      done: ['Die Kannen stehen schon auf dem Wagen.', 'Sie winkt und zieht weiter.'],
    },
    charcoal: {
      title: 'Die Köhler',
      text: 'Zwei Köhler haben Holz übrig, aber kein Licht für den Heimweg.',
      options: ['6 Öl gegen 9 Holz tauschen', 'Das Öl behalten'],
      done: ['Trockenes Holz, gut gestapelt.', 'Sie warten auf den Mond.'],
    },
    storm: {
      title: 'Ein Sturm zieht auf',
      text: 'Bevor es dunkel wird, bleibt Zeit für eine Sache: Laternen abdecken oder Zäune stützen.',
      options: [
        'Laternen abdecken. Alle Zäune sind halb kaputt.',
        'Zäune stützen. Laternen brauchen heute die Hälfte mehr Öl.',
      ],
      done: [
        'Es kracht im Holz, aber die Flammen sind sicher.',
        'Die Zäune stehen, die Flammen flackern.',
      ],
    },
    wounded: {
      title: 'Ein verletzter Hund',
      text: 'Er humpelt aus dem Wald und legt sich ans Feuer.',
      options: ['4 Öl für einen warmen Verband. Er hilft heute Nacht.', 'Ihn schlafen lassen'],
      done: ['Er weicht dir nicht mehr von der Seite.', 'Am Abend ist er fort.'],
    },
    stranger: {
      title: 'Jemand klopft',
      text: 'Ein Fremder bittet um ein Bett. Er sagt, er kann gut werfen.',
      options: ['Hereinlassen. Er bleibt vielleicht oder stiehlt 7 Öl.', 'Die Tür bleibt zu'],
      done: ['Er bleibt und hilft beim Wachen.', 'Schritte entfernen sich im Kies.'],
    },
    children: {
      title: 'Die Kinder wollen helfen',
      text: 'Sie haben den ganzen Nachmittag Zeit.',
      options: ['Fackeln binden. Heute 2 mehr.', 'Läden flicken. Jedes Haus erholt sich um 3.'],
      done: ['Krumm gebunden, aber sie brennen.', 'Jeder Nagel sitzt ein wenig schief.'],
    },
    feast: {
      title: 'Ein Geburtstag',
      text: 'Bäckerin Alma wird siebzig. Das Dorf möchte feiern.',
      options: ['5 Öl für ein Fest. Heute werfen alle schneller.', 'Lieber Holz sammeln. 4 Holz.'],
      done: ['Alle sind wach und gut gelaunt.', 'Alma versteht es. Sie hilft sogar tragen.'],
    },
    well: {
      title: 'Etwas glitzert im Brunnen',
      text: 'Tief unten liegt etwas. Jemand müsste mit einer Lampe hinunter.',
      options: ['5 Öl für einen zufälligen Fund', 'Es liegen lassen'],
      done: ['Nass, aber brauchbar.', 'Vielleicht war es nur der Mond.'],
    },
    oldtree: {
      title: 'Die alte Eiche',
      text: 'Sie gibt viel Holz. In ihrem Schatten schläft aber ein Rudel.',
      options: ['Fällen. 10 Holz, heute kommen vier Rudelwölfe mehr.', 'Stehen lassen'],
      done: ['Im Unterholz knurrt es.', 'Ihre Blätter rauschen zufrieden.'],
    },
    trail: {
      title: 'Frische Spuren',
      text: 'Der Hund könnte die Wölfe weit weg locken. Er wäre erst morgen zurück.',
      options: [
        'Losschicken. Er fehlt heute Nacht, dafür kommt ein Viertel weniger Wölfe.',
        'Er bleibt hier',
      ],
      done: ['Sein Bellen wird leiser und leiser.', 'Er rollt sich am Feuer zusammen.'],
    },
    smith: {
      title: 'Der reisende Schmied',
      text: 'Er bleibt genau eine Stunde.',
      options: [
        'Ein zufälliges Bauwerk kostenlos verbessern',
        'Sich Reste schenken lassen. 4 Holz.',
      ],
      done: ['Es blinkt frisch in der Sonne.', 'Brauchbare Bretter, kaum krumm.'],
    },
    beekeeper: {
      title: 'Die Imkerin',
      text: 'Ihr Wachs brennt lange, ihr Öl brennt hell.',
      options: ['Wachs. Laternen brauchen heute halb so viel Öl.', 'Öl. Sofort 6 Öl.'],
      done: ['Es riecht nach Honig.', 'Eine schöne goldene Kanne.'],
    },
    ravens: {
      title: 'Raben über dem Wald',
      text: 'Ihr Geschrei könnte alle Wölfe auf eine Seite treiben.',
      options: ['Raben füttern. Heute kommen alle von einer Seite.', 'Nicht stören'],
      done: ['Sie kreisen laut über den Bäumen.', 'Sie ziehen weiter.'],
    },
    eclipse: {
      title: 'Nasses Holz',
      text: 'Das Dorffeuer wird heute nicht von allein brennen.',
      options: ['5 trockenes Holz nachlegen', 'Heute Nacht kein Dorffeuer'],
      done: ['Es knistert wieder.', 'Die Mitte bleibt dunkel.'],
    },
    neighbour: {
      title: 'Bitte aus dem Nachbardorf',
      text: 'Ihr Zaun ist gefallen. Sie versprechen, doppelt zurückzugeben.',
      options: ['7 Holz leihen. In zwei Tagen kommen 15 zurück.', 'Selbst brauchen'],
      done: ['Sie ziehen den Karren singend davon.', 'Sie nicken und gehen.'],
    },
    sleepless: {
      title: 'Alle sind müde',
      text: 'Deine Leute haben zu lange gewacht.',
      options: ['4 Holz für Betten am Feuer', 'Heute Nacht schlafen sie und werfen nicht'],
      done: ['Ein kurzer Schlaf wirkt Wunder.', 'Leises Schnarchen aus allen Ecken.'],
    },
  },
  strangerBad: 'Am Morgen ist er fort, und 7 Öl mit ihm.',
  names: [
    'Alma',
    'Benno',
    'Clara',
    'Dorle',
    'Emil',
    'Frieda',
    'Gero',
    'Hedda',
    'Ivo',
    'Jule',
    'Knut',
    'Lotte',
    'Mats',
    'Nele',
    'Otto',
    'Paula',
    'Quirin',
    'Rosa',
    'Sven',
    'Tilda',
    'Udo',
    'Vera',
    'Willem',
    'Yara',
  ],
  features: {
    hat: ['trägt eine Mütze oder einen Hut', 'trägt nichts auf dem Kopf'],
    glasses: ['trägt eine Brille', 'trägt keine Brille'],
    beard: ['hat einen Bart', 'hat keinen Bart'],
    fair: ['hat helles Haar', 'hat dunkles Haar'],
    warm: ['trägt Rot oder Gelb', 'trägt Blau oder Grün'],
  },
  lessons: [
    '',
    'Aus dem Wald kommen heute Wölfe. Stell zuerst eine Laterne auf das markierte Feld.',
    'Die hellen Felder sind beleuchtet. Dort sieht ein Turm die Wölfe. Bau ihn auf das markierte Feld.',
    'Die Pfote am Rand zeigt, woher sie kommen. Bau noch, was du magst, und beginne dann die Nacht.',
    'Ein Wolf! Im Licht trifft ihn der Turm von allein.',
    'Hilf mit: Tippe auf einen Wolf, um eine Fackel zu werfen.',
    'Gut geworfen. Tippe auf die Laterne, um sie zu löschen, wenn sie niemand braucht. Das spart Öl.',
    'Neu in dieser Nacht: Wähle den Hund und tippe auf einen Wolf. Er hält ihn fest. Die Glocke erschreckt alle zugleich.',
  ],
  steps: [
    'Zum Ankommen: weniger Wölfe, mehr Holz',
    'Das Rudel wächst, der Wald gibt noch etwas Holz dazu',
    'Wie im Märchen: das ganze Rudel kommt',
    'Die Wölfe sind mutiger',
    'Jeden Morgen 2 Öl weniger',
    'Die Wölfe kommen von einer Seite mehr',
    'Die Häuser halten weniger aus',
    'Die drei Großen sind viel stärker',
  ],
  day: (n) => `Tag ${n}`,
  night: (n) => `Nacht ${n}`,
  nightOf: (n, all) => `Nacht ${n} von ${all}`,
  wood: 'Holz',
  oil: 'Öl',
  woodCount: (n) => `${n} Holz`,
  oilCount: (n) => `${n} Öl`,
  book: 'Dorfbuch',
  startNight: 'Nacht beginnen',
  tonight: 'Heute Nacht',
  wolfCount: (n) => (n === 1 ? '1 Wolf' : `${n} Wölfe`),
  choose: 'Wähle ein Bauwerk und tippe auf ein freies Feld.',
  noWood: (n) => `Dafür fehlen dir ${n} Holz.`,
  full: 'Hier ist kein Platz.',
  move: (name) => `Tippe auf ein freies Feld, dann geht ${name} dorthin.`,
  improve: 'Verbessern',
  remove: 'Abbauen',
  mend: 'Reparieren',
  done: 'Fertig',
  best: 'Voll ausgebaut',
  level: (n) => `Stufe ${n}`,
  gives: (n) => `gibt ${n} Holz`,
  costs: (n) => `${n} Holz`,
  houseIntact: 'Unversehrtes Haus',
  houseHurt: (hp, max) => `Haus, noch ${hp} von ${max}`,
  houseDark: 'Dunkles Haus',
  fire: { name: 'Dorffeuer', text: 'Leuchtet jede Nacht ohne Öl. Hier wartet der Hund.' },
  stores: { name: 'Vorratswagen', text: 'Dein Holz und Öl. Öldiebe haben es darauf abgesehen.' },
  rock: 'Felsen',
  water: 'Wasser',
  tree: 'Apfelbaum',
  mist: 'Nebel',
  free: 'frei',
  lit: 'hell',
  dark: 'dunkel',
  findTitle: 'Die Nacht ist vorbei',
  findText: 'Am Waldrand liegen drei Dinge. Eins kannst du tragen.',
  helperTitle: 'Zwei wollen mitwachen',
  helperText: 'Such dir jemanden aus. Die Person bleibt bis zum Ende.',
  take: 'Nehmen',
  goOn: 'Weiter',
  torch: 'Fackel',
  dog: 'Hund',
  bell: 'Glocke',
  ready: 'bereit',
  seconds: (n) => `${n} s`,
  speed: (n) => `Tempo ${n}x`,
  oilLasts: (n) => `reicht ${n} s`,
  oilSaved: 'alles gelöscht',
  oilOut: 'Kein Öl mehr. Alle Laternen sind aus.',
  untilDawn: 'Zeit bis zum Morgen',
  waveComes: 'Sie kommen aus dem Wald.',
  hintTorch: 'Tippe dorthin, wo die Fackel landen soll.',
  hintDog: 'Tippe auf den Wolf, den der Hund halten soll.',
  noCharge: 'Die nächste Fackel ist noch nicht fertig.',
  dogAway: 'Der Hund ist noch nicht wieder bereit.',
  repaired: 'Geflickt.',
  needWood: 'Zum Flicken fehlt dir Holz.',
  bossComes: {
    giant: 'Der Alte Grimm ist da. Holt er aus, wirf eine Fackel auf ihn.',
    mist: 'Die Nebelmutter ist da. Fackeln unterbrechen sie.',
    werewolf: 'Der Werwolf ist da. Eine Fackel hält ihn vom Sprung ab.',
  },
  bookWolves: 'Heute Nacht',
  bookFinds: 'Deine Funde',
  bookPeople: 'Deine Leute',
  bookHunt: 'Wer ist der Werwolf?',
  noFinds: 'Noch keine. Nach der ersten Nacht findest du etwas.',
  unknownWolf: 'neu',
  huntText: (night) =>
    `Einer von diesen sechs verwandelt sich in Nacht ${night}. Du hast genau eine Anklage.`,
  huntNoClue: (day) => `Noch keine Spur. Ab Tag ${day} kommt jeden Tag eine dazu.`,
  huntSigns: 'Der Werwolf',
  huntLeft: (n) => (n === 1 ? 'Nur noch eine Person passt.' : `${n} Personen passen noch.`),
  accuse: (name) => `${name} anklagen`,
  accuseSure:
    'Liegst du richtig, wird der Werwolf viel schwächer. Je früher, desto mehr. Liegst du falsch, wird er stärker.',
  accuseYes: 'Ja, anklagen',
  accuseNo: 'Noch warten',
  accused: (name, night) => `Du hast ${name} angeklagt. Nacht ${night} zeigt, ob es stimmt.`,
  cleared: 'entlastet',
  suspicious: 'verdächtig',
  won: 'Das Dorf ist sicher',
  wonText: 'Sieben Nächte, und noch immer brennt Licht.',
  wonRight: (name) => `Du hattest recht: Es war ${name}.`,
  wonWas: (name) => `Es war ${name}, die ganze Zeit.`,
  lost: 'Das letzte Licht ist aus',
  lostText: (n) => `Nacht ${n} war zu hart.`,
  lostEndless: (n) => `Bis Nacht ${n} hat das Dorf standgehalten.`,
  points: (n) => `${n.toLocaleString('de')} Punkte`,
  lineNights: 'Nächte überstanden',
  lineWolves: 'Wölfe vertrieben',
  lineQuiet: 'Nächte ohne Schaden',
  lineBest: 'Funde',
  newThings: 'Neu für dein nächstes Spiel',
  unlockBuilding: (name) => `Bauwerk: ${name}`,
  unlockHelper: (name) => `Wache: ${name}`,
  unlockFinds: (names) => `Funde: ${names}`,
  play: (n) => `Spielen, Stufe ${n}`,
  playEndless: 'Endlos spielen',
  playFirst: 'Erste Nacht spielen',
  resume: (n) => `Weiter bei Tag ${n}`,
  setup: 'Nächstes Spiel',
  mode: 'Länge',
  story: '7 Nächte',
  endless: 'Endlos',
  endlessLocked: 'Endlos öffnet sich nach deinem ersten Sieg.',
  difficulty: 'Schwierigkeit',
  startHelper: 'Wer wacht mit dir?',
  extraBuildings: 'Besondere Bauwerke',
  extraText: 'Zwei kannst du mitnehmen.',
  nextUnlock: (n) =>
    n === 1
      ? 'Noch 1 überstandene Nacht, dann kommt dazu:'
      : `Noch ${n} überstandene Nächte, dann kommt dazu:`,
  allOpen: 'Du hast alles freigespielt.',
  oilPlan: (n, night) => `Öl für ${n} von ${night} Sekunden Licht.`,
  lostOil: 'Das Öl war leer: Lösch unnötige Laternen.',
  lostBites: 'Fackeln unterbrechen jeden Biss.',
  owed: (wood) => `Das Nachbardorf bringt bald ${wood} Holz.`,
  boardLabel: 'Dorf, 7 mal 9 Felder',
};

const en: GameTexts = {
  places: {
    clearing: { name: 'Clearing', text: 'Open land with a few rocks.' },
    pond: { name: 'Village pond', text: 'The water leads the wolves around.' },
    quarry: { name: 'Quarry', text: 'Many rocks, narrow ways.' },
    moor: { name: 'Moor', text: 'Mist swallows light from far away.' },
    hamlet: { name: 'Hamlet', text: 'Four houses between rocks. Each can take less.' },
    orchard: { name: 'Orchard', text: 'Apple trees stand in the way.' },
  },
  buildings: {
    lantern: {
      name: 'Lantern',
      text: 'Lights the fields around it. Burns oil at night.',
      levels: ['Shines further.', 'Its light frightens wolves.'],
    },
    tower: {
      name: 'Tower',
      text: 'Throws stones at wolves that stand in the light.',
      levels: ['Throws further and harder.', 'Hits two wolves at once.'],
    },
    fence: {
      name: 'Fence',
      text: 'Holds wolves up. Many would rather look for a way around it.',
      levels: ['Takes twice as much.', 'Iron tips sting back.'],
    },
    trap: {
      name: 'Trap',
      text: 'Snaps once and holds the wolf. Tap it at night to set it again.',
      levels: ['Snaps twice.', 'Snaps three times.'],
    },
    thorns: {
      name: 'Thorns',
      text: 'Whoever walks through gets slow and loses courage.',
      levels: ['Slows more.', 'Hardly any wolf gets through.'],
    },
    brazier: {
      name: 'Fire basket',
      text: 'Shines all night without oil. It cannot be put out.',
      levels: ['Shines further.', 'Its embers frighten wolves.'],
    },
    decoy: {
      name: 'Scarecrow',
      text: 'Wolves take it for easy prey. If it stands nearer than the houses, they go there.',
      levels: ['Takes more.', 'Takes even more.'],
    },
    mirror: {
      name: 'Mirror',
      text: 'Passes on the light of a nearby lantern without oil.',
      levels: ['Catches light from two fields away.', 'Shines further.'],
    },
  },
  wolves: {
    grey: {
      name: 'Grey wolf',
      text: 'Runs to the nearest house and avoids the light.',
      tip: 'A tower and a lantern will do.',
    },
    runner: {
      name: 'Stray',
      text: 'Very fast. Never bites through a fence if there is a way around.',
      tip: 'Leave exactly one gap and put a trap in it.',
    },
    pup: {
      name: 'Pup',
      text: 'Curious. Light attracts him.',
      tip: 'Put the lantern next to a tower.',
    },
    jumper: {
      name: 'Leaper',
      text: 'Crouches and then jumps over fences.',
      tip: 'Put traps behind the fence.',
    },
    pack: {
      name: 'Pack wolf',
      text: 'Comes in fours. Side by side they are brave, alone very timid.',
      tip: 'Torches and the dog tear the pack apart.',
    },
    shadow: {
      name: 'Shadow wolf',
      text: 'Looks for burning lanterns and blows them out.',
      tip: 'Put the lantern out before he gets there, or lure him to a tower.',
    },
    thief: {
      name: 'Oil thief',
      text: 'Steals oil from the cart and runs off.',
      tip: 'Scare him on his way back and he drops it all.',
    },
    digger: {
      name: 'Digger',
      text: 'Comes below the ground. Fences do not stop him.',
      tip: 'Light drives him up.',
    },
    thick: {
      name: 'Thick fur',
      text: 'Slow and tough. Hardly notices small stones, does not mind light.',
      tip: 'Traps and torches work in full.',
    },
    howler: {
      name: 'Howler',
      text: 'Stays in the dark and howls. Then everybody runs faster and finds new courage.',
      tip: 'Send him the dog.',
    },
    giant: {
      name: 'Old Grimm',
      text: 'As big as a barn. Lifts his paws and tramples everything around him.',
      tip: 'Throw a torch as soon as the red exclamation mark appears.',
    },
    mist: {
      name: 'The Mist Mother',
      text: 'Blows out lanterns and calls pups. In the dark you hit her only half as hard.',
      tip: 'Save torches. They give light and interrupt her.',
    },
    werewolf: {
      name: 'The Werewolf',
      text: 'Lives in the village by day. Leaps far and vanishes twice into the dark.',
      tip: 'Find out who he is before.',
    },
  },
  helpers: {
    jette: {
      name: 'Jette',
      text: 'Lantern girl. Lanterns next to her need half the oil and light up again by themselves.',
    },
    falk: { name: 'Falk', text: 'Hunter. Throws rarely, but far and very hard.' },
    bruno: {
      name: 'Bruno',
      text: 'Smith. Mends all buildings next to him during the night, but no houses.',
    },
    nuri: { name: 'Nuri', text: 'Shepherd. Throws fast and at two wolves at once.' },
    veit: { name: 'Veit', text: 'Watchman. Sees nearby even in the dark.' },
    salka: { name: 'Salka', text: 'Herbalist. Whoever she hits gets slow.' },
    ilse: {
      name: 'Ilse',
      text: 'Grandmother. Does not throw, but people next to her throw faster and houses recover in the morning.',
    },
    hanna: { name: 'Hanna', text: 'Dog handler. The dog is ready again much sooner.' },
  },
  finds: {
    mirrorplate: {
      name: 'Mirror plate',
      text: 'Lanterns shine further but need a third more oil.',
    },
    moonglass: {
      name: 'Moon glass',
      text: 'All light takes two and a half times as much courage from wolves.',
    },
    moths: {
      name: 'Cloud of moths',
      text: 'When you light a lantern, all wolves in its light get a fright. Every 6 seconds.',
    },
    afterglow: {
      name: 'Afterglow',
      text: 'Lanterns you put out keep shining for 4 seconds without oil.',
    },
    thrift: {
      name: 'Thrifty wick',
      text: 'Lanterns without a wolf nearby need 60 percent less oil.',
    },
    fullmoon: {
      name: 'Full moon',
      text: 'For the first 20 seconds of every night there is light everywhere.',
    },
    bigfire: { name: 'Big village fire', text: 'The fire in the middle shines much further.' },
    glowworms: { name: 'Glow worms', text: 'Every night six random fields shine.' },
    beacon: { name: 'Tower lights', text: 'Every tower lights the fields right next to it.' },
    firstlight: {
      name: 'Dazzled',
      text: 'Whoever steps into light for the first time freezes for a moment.',
    },
    oilmill: { name: 'Oil mill', text: '5 more oil every morning.' },
    whaleoil: { name: 'Full barrel', text: '22 oil right away.' },
    collector: { name: 'Tooth collector', text: 'Every fourth wolf you drive off brings 2 oil.' },
    timber: { name: 'Timber', text: '13 wood right away.' },
    saw: { name: 'New saw', text: '3 more wood every morning.' },
    markings: {
      name: 'Grateful village',
      text: 'If no house is harmed during a night, you get 6 wood.',
    },
    fourth: { name: 'Bundle of torches', text: 'You can keep one more torch ready.' },
    throwing: { name: 'Pot of pitch', text: 'Torches are ready again 30 percent sooner.' },
    widefire: { name: 'Spreading fire', text: 'Torches hit and shine much further.' },
    sparks: {
      name: 'Flying sparks',
      text: 'A torch lets nearby lanterns burn for 8 seconds without oil.',
    },
    ashes: {
      name: 'Hot ashes',
      text: 'Where a torch lay, wolves walk at half speed for 9 seconds.',
    },
    longburn: { name: 'Resin torches', text: 'Torches burn 5 seconds longer.' },
    seconddog: { name: 'Second dog', text: 'You have two dogs.' },
    bark: { name: 'Loud bark', text: 'When the dog arrives, all wolves around him lose courage.' },
    collar: { name: 'Shining collar', text: 'The dog carries light with him on the way.' },
    broth: { name: 'Bone broth', text: 'The dog rests only half as long.' },
    bigbell: { name: 'Bronze bell', text: 'The bell takes much more courage from all wolves.' },
    clapper: { name: 'New clapper', text: 'The bell is ready again a third sooner.' },
    wakeup: {
      name: 'Wake up call',
      text: 'The bell lets all lanterns burn for 7 seconds without oil.',
    },
    tremor: { name: 'Trembling ground', text: 'The bell sets all traps again.' },
    relay: { name: 'Everybody up', text: 'The bell brings a torch and wakes the dog.' },
    spring: { name: 'Spring steel', text: 'Traps set themselves again after 12 seconds.' },
    glue: { name: 'Tree resin', text: 'Traps hold wolves 2 seconds longer.' },
    wire: { name: 'Trip wire', text: 'Traps in the dark hit twice as hard.' },
    scrap: { name: 'Scrap iron', text: 'Traps and thorns cost 1 wood less.' },
    brambles: { name: 'Bramble hedge', text: 'Whoever bites a fence loses courage.' },
    willow: { name: 'Willow rods', text: 'Fences slowly grow back at night.' },
    scent: { name: 'Strange scent', text: 'Next to fences wolves creep more slowly.' },
    farsight: { name: 'Eagle eye', text: 'Towers throw further.' },
    cateyes: { name: 'Cat eyes', text: 'Towers see right next to them even in the dark.' },
    volley: { name: 'Hail of stones', text: 'Every fourth throw of a tower hits a whole group.' },
    patience: {
      name: 'Steady hand',
      text: 'After a break of 5 seconds a tower hits three times as hard.',
    },
    soup: { name: 'Hot soup', text: 'Your people throw a third faster.' },
    lullaby: {
      name: 'Home ground',
      text: 'Whoever stands next to a house throws further and takes twice as much.',
    },
    whistle: { name: 'Whistle', text: 'Your people stop bites nearby, once every 7 seconds.' },
    shutters: { name: 'Thick shutters', text: 'All houses take 6 more.' },
    carpenter: { name: 'Carpenter', text: 'Houses recover by 4 every morning.' },
    hearth: { name: 'Tiled stove', text: 'Unharmed houses light the fields around them.' },
    lastlight: {
      name: 'Last light',
      text: 'A house in need chases away everything nearby with a flash. Once a night.',
    },
    silver: { name: 'Silver dust', text: 'The three big ones lose 30 percent more courage.' },
    tracks: { name: 'False trail', text: 'Fewer wolves come.' },
    panic: { name: 'Panic', text: 'When a wolf flees, all next to him lose courage.' },
  },
  events: {
    pedlar: {
      title: 'A pedlar at the gate',
      text: 'Her cart is full of oil cans. She needs firewood.',
      options: ['Trade 6 wood for 13 oil', 'Wish her a good journey'],
      done: ['The cans are already on the cart.', 'She waves and moves on.'],
    },
    charcoal: {
      title: 'The charcoal burners',
      text: 'Two of them have wood to spare, but no light for the way home.',
      options: ['Trade 6 oil for 9 wood', 'Keep the oil'],
      done: ['Dry wood, neatly stacked.', 'They wait for the moon.'],
    },
    storm: {
      title: 'A storm is coming',
      text: 'Before it gets dark there is time for one thing: cover the lanterns or prop up the fences.',
      options: [
        'Cover the lanterns. All fences are half broken.',
        'Prop up the fences. Lanterns need half as much oil again today.',
      ],
      done: ['Wood cracks, but the flames are safe.', 'The fences stand, the flames flicker.'],
    },
    wounded: {
      title: 'A wounded dog',
      text: 'He limps out of the forest and lies down by the fire.',
      options: ['4 oil for a warm bandage. He helps tonight.', 'Let him sleep'],
      done: ['He does not leave your side.', 'By evening he is gone.'],
    },
    stranger: {
      title: 'Somebody knocks',
      text: 'A stranger asks for a bed. He says he throws well.',
      options: ['Let him in. He may stay or steal 7 oil.', 'The door stays shut'],
      done: ['He stays and helps you watch.', 'Steps fade away on the gravel.'],
    },
    children: {
      title: 'The children want to help',
      text: 'They have the whole afternoon.',
      options: ['Tie torches. 2 more tonight.', 'Mend shutters. Every house recovers by 3.'],
      done: ['Tied crooked, but they burn.', 'Every nail sits a little askew.'],
    },
    feast: {
      title: 'A birthday',
      text: 'Alma the baker turns seventy. The village would like to celebrate.',
      options: [
        '5 oil for a feast. Everybody throws faster tonight.',
        'Rather gather wood. 4 wood.',
      ],
      done: ['Everybody is awake and in good spirits.', 'Alma understands. She even helps carry.'],
    },
    well: {
      title: 'Something glitters in the well',
      text: 'Something lies deep down. Somebody would have to climb in with a lamp.',
      options: ['5 oil for a random find', 'Leave it there'],
      done: ['Wet, but useful.', 'Perhaps it was only the moon.'],
    },
    oldtree: {
      title: 'The old oak',
      text: 'It gives a lot of wood. But a pack sleeps in its shade.',
      options: ['Cut it down. 10 wood, four more pack wolves tonight.', 'Leave it standing'],
      done: ['Something growls in the undergrowth.', 'Its leaves rustle contentedly.'],
    },
    trail: {
      title: 'Fresh tracks',
      text: 'The dog could lure the wolves far away. He would not be back until tomorrow.',
      options: ['Send him. He is away tonight, but a quarter fewer wolves come.', 'He stays here'],
      done: ['His barking gets quieter and quieter.', 'He curls up by the fire.'],
    },
    smith: {
      title: 'The travelling smith',
      text: 'He stays for exactly one hour.',
      options: ['Improve a random building for free', 'Take his leftovers. 4 wood.'],
      done: ['It gleams in the sun.', 'Useful boards, hardly bent.'],
    },
    beekeeper: {
      title: 'The beekeeper',
      text: 'Her wax burns long, her oil burns bright.',
      options: ['Wax. Lanterns need half the oil today.', 'Oil. 6 oil right away.'],
      done: ['It smells of honey.', 'A lovely golden can.'],
    },
    ravens: {
      title: 'Ravens above the forest',
      text: 'Their cries could drive all wolves to one side.',
      options: ['Feed the ravens. Tonight all come from one side.', 'Do not disturb them'],
      done: ['They circle loudly above the trees.', 'They move on.'],
    },
    eclipse: {
      title: 'Wet wood',
      text: 'The village fire will not burn by itself today.',
      options: ['Add 5 dry wood', 'No village fire tonight'],
      done: ['It crackles again.', 'The middle stays dark.'],
    },
    neighbour: {
      title: 'A plea from the next village',
      text: 'Their fence has fallen. They promise to pay back double.',
      options: ['Lend 7 wood. In two days 15 come back.', 'You need it yourself'],
      done: ['They pull the cart away singing.', 'They nod and leave.'],
    },
    sleepless: {
      title: 'Everybody is tired',
      text: 'Your people have been on watch for too long.',
      options: ['4 wood for beds by the fire', 'Tonight they sleep and do not throw'],
      done: ['A short sleep works wonders.', 'Quiet snoring from every corner.'],
    },
  },
  strangerBad: 'In the morning he is gone, and 7 oil with him.',
  names: de.names,
  features: {
    hat: ['wears a hat or cap', 'wears nothing on the head'],
    glasses: ['wears glasses', 'wears no glasses'],
    beard: ['has a beard', 'has no beard'],
    fair: ['has fair hair', 'has dark hair'],
    warm: ['wears red or yellow', 'wears blue or green'],
  },
  lessons: [
    '',
    'Wolves will come out of the forest tonight. First put a lantern on the marked field.',
    'The bright fields are lit. That is where a tower can see the wolves. Build it on the marked field.',
    'The paw at the edge shows where they come from. Build what else you like, then begin the night.',
    'A wolf! In the light the tower hits him by itself.',
    'Lend a hand: tap a wolf to throw a torch.',
    'Good throw. Tap the lantern to put it out when nobody needs it. That saves oil.',
    'New tonight: choose the dog and tap a wolf. He holds him. The bell frightens all of them at once.',
  ],
  steps: [
    'Easy start: fewer wolves, more wood',
    'The pack grows, the forest still gives some extra wood',
    'Like in a fairy tale: the whole pack comes',
    'The wolves are braver',
    '2 less oil every morning',
    'The wolves come from one more side',
    'The houses take less',
    'The three big ones are much stronger',
  ],
  day: (n) => `Day ${n}`,
  night: (n) => `Night ${n}`,
  nightOf: (n, all) => `Night ${n} of ${all}`,
  wood: 'Wood',
  oil: 'Oil',
  woodCount: (n) => `${n} wood`,
  oilCount: (n) => `${n} oil`,
  book: 'Village book',
  startNight: 'Begin the night',
  tonight: 'Tonight',
  wolfCount: (n) => (n === 1 ? '1 wolf' : `${n} wolves`),
  choose: 'Choose a building and tap a free field.',
  noWood: (n) => `You need ${n} more wood for that.`,
  full: 'There is no room here.',
  move: (name) => `Tap a free field and ${name} will go there.`,
  improve: 'Improve',
  remove: 'Take down',
  mend: 'Repair',
  done: 'Done',
  best: 'Fully improved',
  level: (n) => `Level ${n}`,
  gives: (n) => `returns ${n} wood`,
  costs: (n) => `${n} wood`,
  houseIntact: 'Unharmed house',
  houseHurt: (hp, max) => `House, ${hp} of ${max} left`,
  houseDark: 'Dark house',
  fire: { name: 'Village fire', text: 'Shines every night without oil. The dog waits here.' },
  stores: { name: 'Supply cart', text: 'Your wood and oil. Oil thieves are after it.' },
  rock: 'Rocks',
  water: 'Water',
  tree: 'Apple tree',
  mist: 'Mist',
  free: 'free',
  lit: 'lit',
  dark: 'dark',
  findTitle: 'The night is over',
  findText: 'Three things lie at the edge of the forest. You can carry one.',
  helperTitle: 'Two want to keep watch',
  helperText: 'Choose one. This person stays until the end.',
  take: 'Take it',
  goOn: 'Continue',
  torch: 'Torch',
  dog: 'Dog',
  bell: 'Bell',
  ready: 'ready',
  seconds: (n) => `${n} s`,
  speed: (n) => `Speed ${n}x`,
  oilLasts: (n) => `lasts ${n} s`,
  oilSaved: 'all put out',
  oilOut: 'No oil left. All lanterns are out.',
  untilDawn: 'Time until morning',
  waveComes: 'They are coming out of the forest.',
  hintTorch: 'Tap where the torch should land.',
  hintDog: 'Tap the wolf the dog should hold.',
  noCharge: 'The next torch is not ready yet.',
  dogAway: 'The dog is not ready yet.',
  repaired: 'Mended.',
  needWood: 'You have no wood left to mend it.',
  bossComes: {
    giant: 'Old Grimm is here. When he lifts his paws, throw a torch at him.',
    mist: 'The Mist Mother is here. Torches interrupt her.',
    werewolf: 'The Werewolf is here. A torch keeps him from leaping.',
  },
  bookWolves: 'Tonight',
  bookFinds: 'Your finds',
  bookPeople: 'Your people',
  bookHunt: 'Who is the werewolf?',
  noFinds: 'None yet. You will find something after the first night.',
  unknownWolf: 'new',
  huntText: (night) =>
    `One of these six changes in night ${night}. You have exactly one accusation.`,
  huntNoClue: (day) => `No sign yet. From day ${day} on you find one every day.`,
  huntSigns: 'The werewolf',
  huntLeft: (n) => (n === 1 ? 'Only one person still fits.' : `${n} people still fit.`),
  accuse: (name) => `Accuse ${name}`,
  accuseSure:
    'If you are right, the werewolf gets much weaker, and the earlier the more. If you are wrong, he gets stronger.',
  accuseYes: 'Yes, accuse',
  accuseNo: 'Wait',
  accused: (name, night) => `You accused ${name}. Night ${night} will show if you were right.`,
  cleared: 'cleared',
  suspicious: 'suspicious',
  won: 'The village is safe',
  wonText: 'Seven nights, and there is still light.',
  wonRight: (name) => `You were right: it was ${name}.`,
  wonWas: (name) => `It was ${name} all along.`,
  lost: 'The last light is out',
  lostText: (n) => `Night ${n} was too hard.`,
  lostEndless: (n) => `The village held out until night ${n}.`,
  points: (n) => `${n.toLocaleString('en')} points`,
  lineNights: 'Nights survived',
  lineWolves: 'Wolves driven off',
  lineQuiet: 'Nights without harm',
  lineBest: 'Finds',
  newThings: 'New for your next game',
  unlockBuilding: (name) => `Building: ${name}`,
  unlockHelper: (name) => `Watch: ${name}`,
  unlockFinds: (names) => `Finds: ${names}`,
  play: (n) => `Play, step ${n}`,
  playEndless: 'Play endless',
  playFirst: 'Play the first night',
  resume: (n) => `Continue on day ${n}`,
  setup: 'Next game',
  mode: 'Length',
  story: '7 nights',
  endless: 'Endless',
  endlessLocked: 'Endless opens after your first win.',
  difficulty: 'Difficulty',
  startHelper: 'Who keeps watch with you?',
  extraBuildings: 'Special buildings',
  extraText: 'You can take two with you.',
  nextUnlock: (n) =>
    n === 1 ? 'Survive 1 more night to add:' : `Survive ${n} more nights to add:`,
  allOpen: 'You have opened everything.',
  oilPlan: (n, night) => `Oil for ${n} of ${night} seconds of light.`,
  lostOil: 'The oil was gone: put out lanterns you do not need.',
  lostBites: 'Torches interrupt every bite.',
  owed: (wood) => `The next village will soon bring ${wood} wood.`,
  boardLabel: 'Village, 7 by 9 fields',
};

export const gameTexts: Record<Locale, GameTexts> = { de, en };
