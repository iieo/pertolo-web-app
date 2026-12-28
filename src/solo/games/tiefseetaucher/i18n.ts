import type { SoloTexts } from '../../kit/define';
import type { Locale } from '../../types';
import { EFFECT, type FindId, type GearId, type TreasureId, type Wish } from './data';
import type { DiveEvent } from './engine';
import type { DayRule, Lesson } from './save';

const texts: Record<Locale, SoloTexts> = {
  de: {
    goal: 'Tauch vom Boot hinab, sammle Schätze und sei zurück, bevor dir die Luft ausgeht. Ganz unten wartet eine versunkene Glocke.',
    steps: [
      'Zieh mit dem Finger irgendwo auf dem Bild. In diese Richtung schwimmst du.',
      'Berühr einen Schatz, dann liegt er in deinem Netz.',
      'Der Balken oben zeigt deine Luft. Die Kerbe darin zeigt, wie viel du für den Rückweg brauchst.',
      'Am Boot wird dein Fund verkauft. Dafür gibt es bessere Ausrüstung, und du kommst tiefer.',
    ],
    controls:
      'Mit einem Daumen: ziehen zum Schwimmen, kurz tippen für den Blitz, sobald du einen hast. Mit der Tastatur: Pfeiltasten oder WASD, Leertaste für den Blitz, Escape für die Pause.',
    details: [
      {
        title: 'Wenn die Luft ausgeht',
        text: 'Dann holt dich das Boot hoch. Aus deinem Netz kommen nur die billigsten Stücke mit, drei bis zehn, je nach Tiefe. Alles andere bleibt dir: Geld, Ausrüstung, das Buch und was du auf der Karte entdeckt hast.',
      },
      {
        title: 'Je tiefer, desto wertvoller',
        text: 'Das Meer hat fünf Zonen. In jeder leben andere Tiere, und in jeder gibt es etwas Neues, auf das du achten musst. Dein Anzug hält nur bis zu einer bestimmten Tiefe. Darunter verbrauchst du viel mehr Luft.',
      },
      {
        title: 'Tiere',
        text: 'Gefährliche Tiere warnen dich mit einem Ausrufezeichen, bevor sie zubeißen. Schwimm dann zur Seite oder benutz den Blitz, sobald du einen hast. Quallen warnen nicht, halte Abstand. Jeder Treffer kostet Luft.',
      },
      {
        title: 'Dein eigenes Meer',
        text: 'Höhlen, Wracks und die Hörner liegen immer am selben Platz. Schätze und Tiere verteilen sich bei jedem Tauchgang neu.',
      },
    ],
  },
  en: {
    goal: 'Dive down from the boat, collect treasure and be back before your air runs out. A sunken bell waits at the very bottom.',
    steps: [
      'Drag your finger anywhere on the picture. You swim in that direction.',
      'Touch a treasure and it goes into your net.',
      'The bar at the top shows your air. The notch in it shows how much you need for the way back.',
      'At the boat your finds are sold. That buys better equipment, and you get deeper.',
    ],
    controls:
      'With one thumb: drag to swim, tap for the flash once you own one. With the keyboard: arrow keys or WASD, space for the flash, Escape to pause.',
    details: [
      {
        title: 'When the air runs out',
        text: 'The boat pulls you up. Only the cheapest pieces in your net come along, three to ten, depending on the depth. You keep everything else: money, equipment, the book and what you have found on the chart.',
      },
      {
        title: 'The deeper, the more valuable',
        text: 'The sea has five zones. Each one has its own animals and something new to watch out for. Your suit only holds down to a certain depth. Below that you use up much more air.',
      },
      {
        title: 'Animals',
        text: 'Dangerous animals warn you with an exclamation mark before they bite. Swim aside or use the flash once you own one. Jellyfish do not warn you, keep away from them. Every hit costs air.',
      },
      {
        title: 'Your own sea',
        text: 'Caves, wrecks and the horns are always in the same place. Treasure and animals are spread anew on every dive.',
      },
    ],
  },
};
export default texts;

interface Entry {
  name: string;
  text: string;
}
type Names = Record<FindId, Entry>;

const NAMES_DE: Names = {
  clown: {
    name: 'Clownfisch',
    text: 'Er wohnt zwischen den Fangarmen einer Seeanemone. Eine Schleimschicht schützt ihn vor dem Nesseln.',
  },
  butterfly: { name: 'Falterfisch', text: 'Viele Falterfische bleiben ihr Leben lang zu zweit.' },
  turtle: {
    name: 'Meeresschildkröte',
    text: 'Sie muss zum Atmen nach oben, genau wie du. Im Schlaf hält sie es aber stundenlang ohne Luft aus.',
  },
  jelly: {
    name: 'Leuchtqualle',
    text: 'Sie hat weder Gehirn noch Herz. Halte Abstand, ihre Fäden brennen auf der Haut.',
  },
  puffer: {
    name: 'Kugelfisch',
    text: 'Bei Gefahr schluckt er Wasser, bis er rund ist. Warte, bis er wieder schlank wird.',
  },
  seahorse: {
    name: 'Seepferdchen',
    text: 'Bei den Seepferdchen trägt das Männchen die Kleinen aus.',
  },
  sardine: {
    name: 'Sardine',
    text: 'Im dichten Schwarm weiß ein Räuber nicht, wen er zuerst packen soll.',
  },
  ray: {
    name: 'Adlerrochen',
    text: 'Er schlägt mit den Flossen wie ein Vogel mit den Flügeln. Mit der Schnauze wühlt er nach Muscheln.',
  },
  moray: {
    name: 'Muräne',
    text: 'Sie reißt das Maul auf, um zu atmen. Schwimmst du zu lange vor ihrem Loch, schnappt sie zu.',
  },
  octopus: {
    name: 'Krake',
    text: 'Er hat drei Herzen und blaues Blut. Erschrickt er, siehst du nur noch Tinte, und etwas aus deinem Netz fehlt.',
  },
  grouper: {
    name: 'Zackenbarsch',
    text: 'Viele Zackenbarsche werden als Weibchen erwachsen und später zu Männchen.',
  },
  lobster: {
    name: 'Hummer',
    text: 'Er wächst sein Leben lang und wirft dabei immer wieder seinen Panzer ab.',
  },
  sunfish: {
    name: 'Mondfisch',
    text: 'Er gehört zu den schwersten Knochenfischen der Welt und frisst gern Quallen.',
  },
  shark: {
    name: 'Riffhai',
    text: 'Haie spüren die schwachen elektrischen Felder anderer Tiere. Er zielt kurz und schwimmt dann schnurgerade.',
  },
  conger: {
    name: 'Meeraal',
    text: 'Er versteckt sich gern in Wracks und kann bis zu drei Meter lang werden.',
  },
  lantern: {
    name: 'Laternenfisch',
    text: 'Nachts kommen Laternenfische zum Fressen nach oben. Am Morgen sinken sie wieder in die Tiefe.',
  },
  vampire: {
    name: 'Vampirtintenfisch',
    text: 'Trotz seines Namens trinkt er kein Blut. Er frisst, was von oben herabrieselt.',
  },
  nautilus: {
    name: 'Perlboot',
    text: 'In den Kammern seiner Schale steckt Gas. Damit schwebt es fast ohne Mühe.',
  },
  angler: {
    name: 'Anglerfisch',
    text: 'Nur die Weibchen tragen die leuchtende Angel. Nicht jedes Licht im Dunkeln ist also ein Schatz.',
  },
  viper: { name: 'Viperfisch', text: 'Seine Zähne sind so lang, dass sie nicht ins Maul passen.' },
  dumbo: { name: 'Dumbo-Krake', text: 'Er schwimmt mit zwei Flossen, die wie Ohren aussehen.' },
  yeti: {
    name: 'Yeti-Krabbe',
    text: 'Auf ihren haarigen Beinen wachsen Bakterien, und die frisst sie.',
  },
  isopod: {
    name: 'Riesenassel',
    text: 'Eine Assel, länger als deine Hand. In einem Aquarium in Japan fraß eine von ihnen über fünf Jahre lang nichts.',
  },
  gulper: {
    name: 'Pelikanaal',
    text: 'Er spannt sein Maul auf wie einen Schirm und zieht damit alles heran, was in der Nähe schwimmt.',
  },
  squid: {
    name: 'Riesenkalmar',
    text: 'Seine Augen sind so groß wie Teller. In der Tiefsee wurde er erst 2012 lebend gefilmt.',
  },
  shell: { name: 'Fächermuschel', text: 'Die Kinder am Hafen legen damit Muster in den Sand.' },
  glass: { name: 'Glasflasche', text: 'Vom Meer rund geschliffen. Runa stellt Blumen hinein.' },
  silver: { name: 'Silbermünze', text: 'Das Gesicht darauf kennt niemand mehr.' },
  pearl: {
    name: 'Perle',
    text: 'Eine Muschel braucht Jahre dafür. Sie gibt sie nur her, solange sie offen ist.',
  },
  amber: { name: 'Bernstein', text: 'Uraltes Baumharz. In manchem Stück steckt noch eine Mücke.' },
  jug: { name: 'Tonkrug', text: 'Er roch nach vierhundert Jahren noch nach Olivenöl. Sagt Runa.' },
  gold: { name: 'Goldmünze', text: 'Gold rostet nicht. Sie glänzt wie am ersten Tag.' },
  ring: { name: 'Saphirring', text: 'Innen steht: Für immer deine Tilda.' },
  plate: {
    name: 'Porzellanteller',
    text: 'Blaue Schiffe auf weißem Grund, und kein einziger Sprung.',
  },
  compass: { name: 'Kompass', text: 'Er zeigt immer noch nach Norden. Meistens.' },
  cup: {
    name: 'Silberbecher',
    text: 'Damit hat ein Kapitän auf gutes Wetter angestoßen. Es hat nicht geholfen.',
  },
  chest: {
    name: 'Seekiste',
    text: 'Schwer, verriegelt und jede Mühe wert. Sie braucht drei Plätze im Netz.',
  },
  amethyst: { name: 'Amethyst', text: 'Er wächst in Höhlen, die noch nie ein Mensch gesehen hat.' },
  crystal: {
    name: 'Leuchtkristall',
    text: 'Er speichert Licht und gibt es ganz langsam wieder ab.',
  },
  urn: { name: 'Blaue Urne', text: 'Leer. Oder jemand war schneller als du.' },
  black: {
    name: 'Schwarze Perle',
    text: 'So dunkel, dass du sie erst siehst, wenn deine Lampe sie trifft.',
  },
  nodule: {
    name: 'Manganknolle',
    text: 'Sie wächst in einer Million Jahren nur ein paar Millimeter.',
  },
  mask: { name: 'Goldmaske', text: 'In der versunkenen Stadt hingen sie über jeder Tür.' },
  seal: {
    name: 'Stadtsiegel',
    text: 'Eine Welle, ein Stern, eine Glocke. Das Zeichen von Altmeer.',
  },
  sapphire: { name: 'Tiefseesaphir', text: 'Blau wie der letzte Rest Tageslicht.' },
  duck: {
    name: 'Quietscheente',
    text: 'Sie ist von einem Schiff gefallen und um die halbe Welt gereist.',
  },
  bottle: {
    name: 'Flaschenpost',
    text: '„Wer das liest: Mir geht es gut. Bitte sag Tilda Bescheid.“',
  },
  pipe: {
    name: 'Pfeife des Lotsen',
    text: 'Die Kerben am Stiel zählen Stürme. Es sind einundvierzig.',
  },
  doll: { name: 'Lumpenpuppe', text: 'Am Hafen lebt eine alte Frau, die sie sofort erkannt hat.' },
  sextant: {
    name: 'Sextant',
    text: 'Mit den Sternen und diesem Ding fand man früher jeden Hafen.',
  },
  musicbox: { name: 'Spieldose', text: 'Drei Töne gehen noch. Es sind die Töne der Glocke.' },
  tooth: {
    name: 'Riesenzahn',
    text: 'Vom Megalodon. Dieser Hai ist seit über drei Millionen Jahren ausgestorben. Zum Glück.',
  },
  meteor: { name: 'Meteorit', text: 'Er fiel vom Himmel und dann noch einmal genauso tief.' },
  crown: {
    name: 'Korallenkrone',
    text: 'Die Königin von Altmeer trug sie nur einmal im Jahr, am Tag der Glocke.',
  },
  clock: { name: 'Turmuhr', text: 'Stehen geblieben um zehn nach vier, als das Wasser kam.' },
};

const NAMES_EN: Names = {
  clown: {
    name: 'Clownfish',
    text: 'It lives among the arms of a sea anemone. A coat of slime protects it from the stings.',
  },
  butterfly: {
    name: 'Butterflyfish',
    text: 'Many butterflyfish stay together as a pair for life.',
  },
  turtle: {
    name: 'Sea turtle',
    text: 'It has to come up for air, just like you. But asleep it can go for hours without a breath.',
  },
  jelly: {
    name: 'Mauve stinger',
    text: 'It has neither brain nor heart. Keep away, its threads burn on the skin.',
  },
  puffer: {
    name: 'Pufferfish',
    text: 'In danger it swallows water until it is round. Wait until it gets slim again.',
  },
  seahorse: { name: 'Seahorse', text: 'Among seahorses it is the male that carries the young.' },
  sardine: { name: 'Sardine', text: 'In a dense shoal a hunter does not know whom to grab first.' },
  ray: {
    name: 'Eagle ray',
    text: 'It beats its fins like a bird beats its wings. With its snout it digs for shellfish.',
  },
  moray: {
    name: 'Moray eel',
    text: 'It opens its mouth to breathe. Stay in front of its hole for too long and it snaps.',
  },
  octopus: {
    name: 'Octopus',
    text: 'It has three hearts and blue blood. Scare it and you see nothing but ink, and something is missing from your net.',
  },
  grouper: { name: 'Grouper', text: 'Many groupers grow up as females and later turn into males.' },
  lobster: { name: 'Lobster', text: 'It grows all its life and sheds its shell again and again.' },
  sunfish: {
    name: 'Ocean sunfish',
    text: 'It is one of the heaviest bony fish in the world and loves to eat jellyfish.',
  },
  shark: {
    name: 'Reef shark',
    text: 'Sharks sense the weak electric fields of other animals. It aims for a moment and then swims dead straight.',
  },
  conger: {
    name: 'Conger eel',
    text: 'It likes to hide in wrecks and can grow up to three metres long.',
  },
  lantern: {
    name: 'Lanternfish',
    text: 'At night lanternfish rise to feed. In the morning they sink back into the deep.',
  },
  vampire: {
    name: 'Vampire squid',
    text: 'Despite its name it drinks no blood. It eats what trickles down from above.',
  },
  nautilus: {
    name: 'Nautilus',
    text: 'The chambers of its shell are filled with gas. That lets it float with hardly any effort.',
  },
  angler: {
    name: 'Anglerfish',
    text: 'Only the females carry the glowing rod. So not every light in the dark is a treasure.',
  },
  viper: { name: 'Viperfish', text: 'Its teeth are so long that they do not fit into its mouth.' },
  dumbo: { name: 'Dumbo octopus', text: 'It swims with two fins that look like ears.' },
  yeti: { name: 'Yeti crab', text: 'Bacteria grow on its hairy legs, and it eats them.' },
  isopod: {
    name: 'Giant isopod',
    text: 'A woodlouse longer than your hand. In an aquarium in Japan one of them ate nothing for over five years.',
  },
  gulper: {
    name: 'Pelican eel',
    text: 'It opens its mouth like an umbrella and draws in everything that swims nearby.',
  },
  squid: {
    name: 'Giant squid',
    text: 'Its eyes are as big as plates. It was first filmed alive in the deep sea in 2012.',
  },
  shell: {
    name: 'Fan shell',
    text: 'The children at the harbour lay patterns in the sand with them.',
  },
  glass: { name: 'Glass bottle', text: 'Polished smooth by the sea. Runa puts flowers in it.' },
  silver: { name: 'Silver coin', text: 'Nobody remembers the face on it.' },
  pearl: {
    name: 'Pearl',
    text: 'A clam needs years to make one. It only lets go while it is open.',
  },
  amber: { name: 'Amber', text: 'Ancient tree resin. Some pieces still hold a midge.' },
  jug: {
    name: 'Clay jug',
    text: 'After four hundred years it still smelled of olive oil. Runa says so.',
  },
  gold: { name: 'Gold coin', text: 'Gold does not rust. It shines like on its first day.' },
  ring: { name: 'Sapphire ring', text: 'Inside it says: Forever yours, Tilda.' },
  plate: { name: 'China plate', text: 'Blue ships on white, and not a single crack.' },
  compass: { name: 'Compass', text: 'It still points north. Mostly.' },
  cup: {
    name: 'Silver cup',
    text: 'A captain once drank to good weather from it. It did not help.',
  },
  chest: {
    name: 'Sea chest',
    text: 'Heavy, bolted and worth every effort. It takes three places in your net.',
  },
  amethyst: { name: 'Amethyst', text: 'It grows in caves no human has ever seen.' },
  crystal: { name: 'Glow crystal', text: 'It stores light and gives it back very slowly.' },
  urn: { name: 'Blue urn', text: 'Empty. Or somebody was faster than you.' },
  black: { name: 'Black pearl', text: 'So dark that you only see it when your lamp hits it.' },
  nodule: { name: 'Manganese nodule', text: 'In a million years it grows only a few millimetres.' },
  mask: { name: 'Golden mask', text: 'In the sunken city they hung above every door.' },
  seal: { name: 'City seal', text: 'A wave, a star, a bell. The sign of Oldmere.' },
  sapphire: { name: 'Deep sea sapphire', text: 'Blue like the last bit of daylight.' },
  duck: { name: 'Rubber duck', text: 'It fell off a ship and travelled halfway round the world.' },
  bottle: {
    name: 'Message in a bottle',
    text: '“Whoever reads this: I am fine. Please tell Tilda.”',
  },
  pipe: {
    name: 'Pipe of the pilot',
    text: 'The notches on the stem count storms. There are forty one.',
  },
  doll: { name: 'Rag doll', text: 'An old woman at the harbour recognised it at once.' },
  sextant: {
    name: 'Sextant',
    text: 'With the stars and this thing people used to find any harbour.',
  },
  musicbox: { name: 'Music box', text: 'Three notes still work. They are the notes of the bell.' },
  tooth: {
    name: 'Giant tooth',
    text: 'From a megalodon. This shark died out more than three million years ago. Luckily.',
  },
  meteor: { name: 'Meteorite', text: 'It fell from the sky and then just as far again.' },
  crown: {
    name: 'Coral crown',
    text: 'The queen of Oldmere wore it only once a year, on the day of the bell.',
  },
  clock: { name: 'Tower clock', text: 'It stopped at ten past four, when the water came.' },
};

type Hurt = Extract<DiveEvent, { kind: 'hurt' }>['by'];
const metres = (row: number) => Math.round(row * 2);

const de = {
  names: NAMES_DE,
  metres: (row: number) => `${metres(row)} m`,
  coins: (n: number) => `${n.toLocaleString('de-DE')} Taler`,
  coinWord: 'Taler',
  zones: ['Sonnenriff', 'Tangwald', 'Wrackgrund', 'Dunkle Kluft', 'Altmeer'],
  // Playing
  area: 'Tauchgang. Mit den Pfeiltasten schwimmst du.',
  air: 'Luft',
  airLeft: (s: number, need: number) => `Noch ${s} Sekunden Luft, der Rückweg braucht ${need}`,
  net: 'Netz',
  netState: (used: number, room: number) => `${used}/${room}`,
  depth: 'Tiefe',
  flash: 'Blitz',
  flashes: (n: number) => `Blitz, noch ${n}`,
  ready: ['', 'Los!', '2', '3'],
  turnBack: 'Umkehren, die Luft wird knapp!',
  lessons: {
    steer: 'Zieh nach unten, um abzutauchen.',
    collect: 'Schwimm zu etwas, das glitzert. So landet es in deinem Netz.',
    air: 'Siehst du die Kerbe im Luftbalken? Kehr um, bevor die Luft darunter fällt.',
    home: 'Schwimm zum Boot hinauf, dann ist dein Fund sicher.',
    zone1: 'Hier ziehen Strömungen. Schräg dagegen oder am Rand entlang geht es am besten.',
    zone2:
      'Wracks! Vor verschlossenen Luken brauchst du ein Brecheisen. Kisten öffnen sich, wenn du kurz daneben wartest.',
    zone3: 'Ab hier ist es dunkel. Deine Lampe zeigt, was nah ist. Trau nicht jedem Licht.',
    zone4: 'Heiße Quellen: Wenn der Boden bebt und Blasen steigen, schwimm zur Seite.',
    flash: 'Tippe kurz auf das Bild, dann vertreibt dein Blitz die Tiere.',
    pressure: 'Der Druck ist zu hoch für deinen Anzug. Du verbrauchst viel mehr Luft!',
    pocket: 'Eine Luftblase unter der Höhlendecke. Hier kannst du auftanken.',
    clam: 'In dieser Muschel liegt etwas Wertvolles. Greif zu, solange sie offen ist.',
    chest: 'Bleib kurz bei der Kiste, dann geht sie auf.',
    full: 'Dein Netz ist voll. Für Wertvolleres lässt du Billiges von selbst liegen.',
    sonar: 'Der Pfeil deines Echolots zeigt zum nächsten Schatz.',
    intro: '',
  } satisfies Record<Lesson, string>,
  steerKeys: 'Oder drück die Pfeiltasten.',
  took: (item: TreasureId) => `${NAMES_DE[item].name}`,
  swapped: (item: TreasureId) => `${NAMES_DE[item].name} statt etwas Billigerem`,
  full: 'Dein Netz ist voll.',
  newFind: (id: FindId) => `Neu im Buch: ${NAMES_DE[id].name}`,
  hornFound: (n: number) => (n === 4 ? 'Das letzte Muschelhorn!' : `Ein Muschelhorn! ${n} von 4`),
  needs: {
    bar: 'Verriegelt. Dafür brauchst du ein Brecheisen.',
    drill: 'Geröll versperrt den Weg. Dafür brauchst du einen Bohrer.',
    horns: 'Das Tor hat vier Mulden für vier Muschelhörner.',
  },
  doorOpen: 'Offen! Das bleibt so.',
  gateOpen: 'Die vier Hörner klingen, und das Tor geht auf.',
  hurt: (by: Hurt) =>
    by === 'vent' ? 'Heißes Wasser! Das kostet Luft.' : `${NAMES_DE[by].name}! Das kostet Luft.`,
  ink: 'Tinte! Der Krake hat dir etwas aus dem Netz gezogen.',
  inkOnly: 'Tinte! Gleich siehst du wieder etwas.',
  breathing: 'Du atmest auf. Deine Luft füllt sich.',
  bellNear: 'Bleib bei der Glocke.',
  bellRings: 'Die Glocke klingt durch das ganze Meer.',
  rescued: 'Das Boot zieht dich hoch.',
  zoneIn: (zone: string) => zone,
  // Boat
  boatTitle: 'Am Boot',
  tabs: { gear: 'Ausrüstung', wishes: 'Bitten', book: 'Buch', chart: 'Karte' },
  dive: 'Tauchen',
  gear: {
    tank: { name: 'Luftflasche', what: (l: number) => `${EFFECT.tank[l as 0]} Sekunden Luft` },
    fins: {
      name: 'Flossen',
      what: (l: number) => `Tempo ${Math.round((EFFECT.fins[l as 0]! / 6.2) * 100)} %`,
    },
    net: { name: 'Netz', what: (l: number) => `${EFFECT.net[l as 0]} Plätze` },
    suit: {
      name: 'Anzug',
      what: (l: number) =>
        l >= 4 ? 'Hält bis zum Grund' : `Hält bis ${metres(EFFECT.suit[l as 0]!)} m`,
    },
    lamp: { name: 'Lampe', what: (l: number) => `Leuchtet ${metres(EFFECT.lamp[l as 0]!)} m weit` },
    vest: {
      name: 'Tarierweste',
      what: (l: number) =>
        l === 0 ? 'Keine' : `Aufwärts ${Math.round((EFFECT.vest[l as 0]! - 1) * 100)} % schneller`,
    },
    flash: {
      name: 'Blitz',
      what: (l: number) => (l === 0 ? 'Keiner' : `${EFFECT.flash[l as 0]} Blitze gegen Tiere`),
    },
    sonar: {
      name: 'Echolot',
      what: (l: number) =>
        ['Keins', 'Zeigt zum nächsten Schatz', 'Zeigt weiter, auch zu Hörnern'][l]!,
    },
    tool: {
      name: 'Werkzeug',
      what: (l: number) => ['Keins', 'Brecheisen für Luken', 'Bohrer für Geröll'][l]!,
    },
  } satisfies Record<GearId, { name: string; what: (level: number) => string }>,
  level: (n: number, all: number) => `Stufe ${n} von ${all}`,
  nextLevel: (text: string) => `Dann: ${text}`,
  buy: (price: string) => price,
  buyLabel: (name: string, text: string, price: string) => `${name} kaufen: ${text}, ${price}`,
  missing: (n: string) => `Es fehlen ${n}`,
  best: 'Besser geht es nicht',
  bought: (name: string, text: string) => `${name}: ${text}`,
  // Report
  reportSafe: 'Dein Fund ist an Bord',
  reportEmpty: 'Mit leerem Netz zurück',
  reportLost: 'Das war knapp',
  lostText: (saved: number): string =>
    saved === 0
      ? 'Die Luft ging aus, das Boot hat dich hochgeholt. Dir ist nichts passiert.'
      : saved < 3
        ? 'Die Luft ging aus, das Boot hat dich hochgeholt. Dein kleiner Fund ist gerettet.'
        : `Die Luft ging aus, das Boot hat dich hochgeholt. Gerettet sind die ${saved} billigsten Stücke aus dem Netz.`,
  lostTip: 'Tipp: Kehr um, sobald die Luft die Kerbe erreicht.',
  sold: 'Verkauft',
  newBook: 'Neu im Buch',
  wishDone: 'Bitte erfüllt',
  hornUp: 'Muschelhorn geborgen',
  sum: 'Zusammen',
  // Wishes
  wishesText:
    'Die Leute am Hafen bitten dich um etwas. Mitgebrachtes wird gleich abgegeben und trotzdem bezahlt.',
  noWishes: 'Alle Bitten sind erfüllt. Der ganze Hafen grüßt dich.',
  wish: (w: Wish) => {
    switch (w.what) {
      case 'bring':
        return `Bring nach oben: ${w.count} mal ${NAMES_DE[w.item].name}`;
      case 'see':
        return `Finde dieses Tier: ${NAMES_DE[w.animal].name}`;
      case 'depth':
        return `Tauch ${metres(w.row)} m tief`;
      case 'book':
        return `Fülle ${w.count} Seiten im Buch`;
    }
  },
  wishState: (now: string, goal: string) => `${now} von ${goal}`,
  pays: (sum: string) => sum,
  storyTitle: 'Runas Geschichte',
  // Book
  bookCount: (n: number, all: number) => `${n} von ${all}`,
  bookParts: { animals: 'Tiere', treasure: 'Schätze', relics: 'Einzelstücke' },
  unknown: 'Noch nicht entdeckt',
  lives: (zone: string) => `Zu finden: ${zone}`,
  pickOne: 'Tippe auf ein Bild, um mehr zu erfahren.',
  // Chart
  chartText: 'Was du gesehen hast, bleibt auf der Karte.',
  chartLabel: (n: number, deep: string) =>
    `Karte. Du kennst ${n} Prozent des Meeres, am tiefsten warst du bei ${deep}.`,
  legend: { boat: 'Boot', horn: 'Horn', air: 'Luftblase', door: 'Verschlossen', bell: 'Glocke' },
  // Story
  story: [
    'Ich bin Runa, die Hafenmeisterin. Tief unter uns liegt Altmeer, eine versunkene Stadt mit einer Glocke. Früher rief sie jedes Schiff sicher heim. Hilfst du mir, sie wieder zu läuten? Für das Tor brauchst du vier Muschelhörner.',
    'Das erste Horn! Hör mal, es rauscht darin. Drei fehlen noch, und jedes liegt eine Zone tiefer als das letzte.',
    'Zwei Hörner. Mein Großvater hat von ihnen erzählt, und ich habe ihm nie geglaubt. Das nächste liegt in einem Wrack. Nimm ein Brecheisen mit.',
    'Drei! Das letzte liegt in der dunklen Kluft hinter Geröll. Dafür brauchst du einen Bohrer und eine gute Lampe.',
    'Alle vier Hörner! Damit öffnet sich das Tor von Altmeer. Der Turm steht ganz unten auf dem Grund. Bring genug Luft mit, und dann läute die Glocke.',
    'Die Glocke läutet wieder, und die Schiffe finden heim. Danke. Das Meer hat trotzdem noch viel für dich: Fehlt nicht noch etwas in deinem Buch?',
  ],
  hornHints: [
    (side: string, deep: string) =>
      `Erstes Horn: in einer Höhle auf der ${side} Seite, etwa ${deep} tief.`,
    (side: string, deep: string) =>
      `Zweites Horn: in einer Höhle auf der ${side} Seite, etwa ${deep} tief.`,
    (_side: string, deep: string) =>
      `Drittes Horn: in einem großen Wrack, etwa ${deep} tief, hinter einer Luke.`,
    (side: string, deep: string) =>
      `Viertes Horn: hinter Geröll auf der ${side} Seite, etwa ${deep} tief.`,
  ],
  bellHint: (deep: string) => `Die Glocke: im Turm auf dem Grund, etwa ${deep} tief.`,
  left: 'linken',
  right: 'rechten',
  // Ends
  wonTitle: 'Die Glocke läutet wieder',
  wonText:
    'Ihr Klang steigt durch das Meer, und im Hafen gehen die Fenster auf. Altmeer schläft nicht mehr.',
  wonNext: 'Weiter tauchen',
  statDives: 'Tauchgänge',
  statBook: 'Buch',
  statDeep: 'Tiefster Punkt',
  dailyTitle: 'Tauchgang des Tages',
  dailyText:
    'Ein fremdes Meer, geliehene Ausrüstung, ein Versuch nach dem anderen. Was du nach oben bringst, sind deine Punkte.',
  dailyLocked: 'Öffnet sich, wenn die Glocke läutet.',
  dailyGo: 'Meer von heute',
  dailyBest: (n: string) => `Heute am besten: ${n}`,
  dailySafe: 'Zurück am Boot',
  dailyLost: 'Die Luft ging aus',
  dailyLostText:
    'Ohne dich zählt der Fund nicht. Versuch es gleich noch einmal, das Meer ist dasselbe.',
  dayRules: {
    calm: 'Heute ist das Meer friedlich.',
    streams: 'Heute sind die Strömungen stark.',
    dark: 'Heute ist deine Lampe schwach.',
    hunters: 'Heute sind viele Jäger unterwegs, dafür liegt mehr herum.',
    light: 'Heute bist du schnell, hast aber wenig Luft.',
    rich: 'Heute liegen viele Schätze herum, aber dein Netz ist klein.',
  } satisfies Record<DayRule, string>,
  // Start screen
  start: 'Abtauchen',
  toBoat: 'Zum Boot',
  ownSea: 'Dein Meer',
  resumeDaily: 'Tauchgang des Tages fortsetzen',
  hornWord: 'Muschelhörner',
  storyGo: 'Alles klar',
  pages: (n: number) => `${n} Seiten`,
  enough: 'reicht',
  wishCount: (n: number, all: number) => `${n} von ${all} erfüllt`,
  chartUp: 'Zone darüber',
  chartDown: 'Zone darunter',
  resume: 'Weiter tauchen',
  yours: 'Dein Logbuch',
  notYet: 'Dein erster Tauchgang wartet.',
};

export type GameTexts = typeof de;

const en: GameTexts = {
  names: NAMES_EN,
  metres: (row) => `${metres(row)} m`,
  coins: (n) => `${n.toLocaleString('en-GB')} coins`,
  coinWord: 'Coins',
  zones: ['Sunny Reef', 'Kelp Forest', 'Wreck Grounds', 'Dark Cleft', 'Oldmere'],
  area: 'Dive. You swim with the arrow keys.',
  air: 'Air',
  airLeft: (s, need) => `${s} seconds of air left, the way back needs ${need}`,
  net: 'Net',
  netState: (used, room) => `${used}/${room}`,
  depth: 'Depth',
  flash: 'Flash',
  flashes: (n) => `Flash, ${n} left`,
  ready: ['', 'Go!', '2', '3'],
  turnBack: 'Turn back, your air is running low!',
  lessons: {
    steer: 'Drag down to dive.',
    collect: 'Swim to something that glitters. It goes into your net.',
    air: 'See the notch in the air bar? Turn back before your air drops below it.',
    home: 'Swim up to the boat, then your finds are safe.',
    zone1: 'There are currents here. It is easiest at an angle or along the edge.',
    zone2:
      'Wrecks! Closed hatches need a crowbar. Chests open when you wait next to them for a moment.',
    zone3: 'From here on it is dark. Your lamp shows what is close. Do not trust every light.',
    zone4: 'Hot springs: when the ground rumbles and bubbles rise, swim aside.',
    flash: 'Tap the picture and your flash scares the animals away.',
    pressure: 'The pressure is too high for your suit. You use up much more air!',
    pocket: 'A bubble of air below the roof of the cave. You can refill here.',
    clam: 'There is something valuable in this clam. Grab it while it is open.',
    chest: 'Stay with the chest for a moment and it opens.',
    full: 'Your net is full. You leave cheap things behind for better ones by yourself.',
    sonar: 'The arrow of your sonar points to the closest treasure.',
    intro: '',
  },
  steerKeys: 'Or press the arrow keys.',
  took: (item) => NAMES_EN[item].name,
  swapped: (item) => `${NAMES_EN[item].name} instead of something cheaper`,
  full: 'Your net is full.',
  newFind: (id) => `New in the book: ${NAMES_EN[id].name}`,
  hornFound: (n) => (n === 4 ? 'The last shell horn!' : `A shell horn! ${n} of 4`),
  needs: {
    bar: 'Bolted. You need a crowbar for this.',
    drill: 'Rubble blocks the way. You need a drill for this.',
    horns: 'The gate has four hollows for four shell horns.',
  },
  doorOpen: 'Open! It stays that way.',
  gateOpen: 'The four horns sound and the gate opens.',
  hurt: (by) =>
    by === 'vent' ? 'Hot water! That costs air.' : `${NAMES_EN[by].name}! That costs air.`,
  ink: 'Ink! The octopus pulled something out of your net.',
  inkOnly: 'Ink! You will see again in a moment.',
  breathing: 'You take a deep breath. Your air fills up.',
  bellNear: 'Stay with the bell.',
  bellRings: 'The bell rings through the whole sea.',
  rescued: 'The boat pulls you up.',
  zoneIn: (zone) => zone,
  boatTitle: 'On the boat',
  tabs: { gear: 'Equipment', wishes: 'Requests', book: 'Book', chart: 'Chart' },
  dive: 'Dive',
  gear: {
    tank: { name: 'Air tank', what: (l) => `${EFFECT.tank[l as 0]} seconds of air` },
    fins: {
      name: 'Fins',
      what: (l) => `Speed ${Math.round((EFFECT.fins[l as 0]! / 6.2) * 100)} %`,
    },
    net: { name: 'Net', what: (l) => `${EFFECT.net[l as 0]} places` },
    suit: {
      name: 'Suit',
      what: (l) =>
        l >= 4 ? 'Holds down to the bottom' : `Holds down to ${metres(EFFECT.suit[l as 0]!)} m`,
    },
    lamp: { name: 'Lamp', what: (l) => `Shines ${metres(EFFECT.lamp[l as 0]!)} m far` },
    vest: {
      name: 'Buoyancy vest',
      what: (l) =>
        l === 0 ? 'None' : `${Math.round((EFFECT.vest[l as 0]! - 1) * 100)} % faster upwards`,
    },
    flash: {
      name: 'Flash',
      what: (l) => (l === 0 ? 'None' : `${EFFECT.flash[l as 0]} flashes against animals`),
    },
    sonar: {
      name: 'Sonar',
      what: (l) => ['None', 'Points to the closest treasure', 'Points further, also to horns'][l]!,
    },
    tool: {
      name: 'Tool',
      what: (l) => ['None', 'Crowbar for hatches', 'Drill for rubble'][l]!,
    },
  },
  level: (n, all) => `Level ${n} of ${all}`,
  nextLevel: (text) => `Then: ${text}`,
  buy: (price) => price,
  buyLabel: (name, text, price) => `Buy ${name}: ${text}, ${price}`,
  missing: (n) => `${n} missing`,
  best: 'It does not get any better',
  bought: (name, text) => `${name}: ${text}`,
  reportSafe: 'Your finds are on board',
  reportEmpty: 'Back with an empty net',
  reportLost: 'That was close',
  lostText: (saved) =>
    saved === 0
      ? 'You ran out of air and the boat pulled you up. You are fine.'
      : saved < 3
        ? 'You ran out of air and the boat pulled you up. Your small find is saved.'
        : `You ran out of air and the boat pulled you up. The ${saved} cheapest pieces in your net are saved.`,
  lostTip: 'Tip: turn back as soon as your air reaches the notch.',
  sold: 'Sold',
  newBook: 'New in the book',
  wishDone: 'Request done',
  hornUp: 'Shell horn recovered',
  sum: 'Together',
  wishesText:
    'The people at the harbour ask you for something. What you bring is handed over at once and still paid.',
  noWishes: 'All requests are done. The whole harbour greets you.',
  wish: (w) => {
    switch (w.what) {
      case 'bring':
        return `Bring up: ${w.count} times ${NAMES_EN[w.item].name}`;
      case 'see':
        return `Find this animal: ${NAMES_EN[w.animal].name}`;
      case 'depth':
        return `Dive ${metres(w.row)} m deep`;
      case 'book':
        return `Fill ${w.count} pages of the book`;
    }
  },
  wishState: (now, goal) => `${now} of ${goal}`,
  pays: (sum) => sum,
  storyTitle: 'The story of Runa',
  bookCount: (n, all) => `${n} of ${all}`,
  bookParts: { animals: 'Animals', treasure: 'Treasure', relics: 'One of a kind' },
  unknown: 'Not discovered yet',
  lives: (zone) => `Found in: ${zone}`,
  pickOne: 'Tap a picture to learn more.',
  chartText: 'What you have seen stays on the chart.',
  chartLabel: (n, deep) =>
    `Chart. You know ${n} percent of the sea, your deepest point was ${deep}.`,
  legend: { boat: 'Boat', horn: 'Horn', air: 'Air bubble', door: 'Closed', bell: 'Bell' },
  story: [
    'I am Runa, the harbour master. Deep below us lies Oldmere, a sunken city with a bell. It used to call every ship safely home. Will you help me ring it again? You need four shell horns for the gate.',
    'The first horn! Listen, you can hear the sea in it. Three are missing, and each lies one zone deeper than the last.',
    'Two horns. My grandfather told me about them, and I never believed him. The next one lies in a wreck. Take a crowbar.',
    'Three! The last one lies in the dark cleft behind rubble. You need a drill and a good lamp.',
    'All four horns! They open the gate of Oldmere. The tower stands at the very bottom. Bring enough air, and then ring the bell.',
    'The bell rings again and the ships find their way home. Thank you. The sea still has a lot for you: is there not something missing in your book?',
  ],
  hornHints: [
    (side, deep) => `First horn: in a cave on the ${side} side, about ${deep} deep.`,
    (side, deep) => `Second horn: in a cave on the ${side} side, about ${deep} deep.`,
    (_side, deep) => `Third horn: in a large wreck, about ${deep} deep, behind a hatch.`,
    (side, deep) => `Fourth horn: behind rubble on the ${side} side, about ${deep} deep.`,
  ],
  bellHint: (deep) => `The bell: in the tower on the ground, about ${deep} deep.`,
  left: 'left',
  right: 'right',
  wonTitle: 'The bell rings again',
  wonText:
    'Its sound rises through the sea, and in the harbour the windows open. Oldmere sleeps no more.',
  wonNext: 'Keep diving',
  statDives: 'Dives',
  statBook: 'Book',
  statDeep: 'Deepest point',
  dailyTitle: 'Dive of the day',
  dailyText:
    'A strange sea, borrowed equipment, as many tries as you like. What you bring up are your points.',
  dailyLocked: 'Opens when the bell rings.',
  dailyGo: 'Today’s sea',
  dailyBest: (n) => `Best today: ${n}`,
  dailySafe: 'Back at the boat',
  dailyLost: 'You ran out of air',
  dailyLostText: 'Without you the finds do not count. Try again right away, the sea is the same.',
  dayRules: {
    calm: 'Today the sea is peaceful.',
    streams: 'Today the currents are strong.',
    dark: 'Today your lamp is weak.',
    hunters: 'Today many hunters are about, but there is more to find.',
    light: 'Today you are fast but have little air.',
    rich: 'Today there is treasure everywhere, but your net is small.',
  },
  start: 'Dive in',
  toBoat: 'To the boat',
  ownSea: 'Your sea',
  resumeDaily: 'Continue the daily dive',
  hornWord: 'Shell horns',
  storyGo: 'All right',
  pages: (n) => `${n} pages`,
  enough: 'affordable',
  wishCount: (n, all) => `${n} of ${all} done`,
  chartUp: 'Zone above',
  chartDown: 'Zone below',
  resume: 'Keep diving',
  yours: 'Your log',
  notYet: 'Your first dive is waiting.',
};

export const gameTexts: Record<Locale, GameTexts> = { de, en };
