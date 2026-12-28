import type { Locale } from '../../types';
import type { FishId } from './data';

interface Entry {
  name: string;
  /** Real fish: something that is true. Legends: what people tell. */
  text: string;
}

const de: Record<FishId, Entry> = {
  roach: {
    name: 'Rotauge',
    text: 'Den Namen hat es von der roten Iris. Es lebt in fast jedem See.',
  },
  perch: {
    name: 'Flussbarsch',
    text: 'Junge Barsche jagen im Rudel. Die Eier hängen als langes Band an Pflanzen.',
  },
  bleak: {
    name: 'Ukelei',
    text: 'Aus ihren Schuppen machte man früher den Glanz für künstliche Perlen.',
  },
  ruffe: {
    name: 'Kaulbarsch',
    text: 'Stachlige und weiche Rückenflosse sind bei ihm zu einer verwachsen.',
  },
  bream: {
    name: 'Brachse',
    text: 'Ihr Maul wird zum Rüssel. Damit saugt sie Futter aus dem Schlamm.',
  },
  silverbream: {
    name: 'Güster',
    text: 'Sieht aus wie eine junge Brachse, hat aber größere Augen.',
  },
  stickleback: {
    name: 'Dreistachliger Stichling',
    text: 'Das Männchen baut ein Nest und bewacht darin die Eier.',
  },
  chub: { name: 'Döbel', text: 'Frisst fast alles, sogar Kirschen, die ins Wasser fallen.' },
  eel: {
    name: 'Europäischer Aal',
    text: 'Zum Laichen schwimmt er durch den Atlantik bis in die Sargassosee.',
  },
  pumpkinseed: {
    name: 'Sonnenbarsch',
    text: 'Kommt aus Nordamerika und wurde in Europa ausgesetzt.',
  },
  carp: {
    name: 'Schuppenkarpfen',
    text: 'Vier Barteln am Maul helfen ihm, im Schlamm Futter zu finden.',
  },
  rudd: {
    name: 'Rotfeder',
    text: 'Ihr Maul zeigt nach oben. Sie frisst gern direkt an der Oberfläche.',
  },
  tench: {
    name: 'Schleie',
    text: 'Ihre winzigen Schuppen stecken unter einer dicken Schleimschicht.',
  },
  crucian: {
    name: 'Karausche',
    text: 'Kann im Winter monatelang fast ohne Sauerstoff unter dem Eis leben.',
  },
  gibel: {
    name: 'Giebel',
    text: 'Ein naher Verwandter des Goldfischs. Manche Bestände sind fast nur Weibchen.',
  },
  mirrorcarp: {
    name: 'Spiegelkarpfen',
    text: 'Eine Zuchtform des Karpfens mit wenigen, sehr großen Schuppen.',
  },
  pike: {
    name: 'Hecht',
    text: 'Steht still zwischen Pflanzen und schießt dann auf seine Beute los.',
  },
  bitterling: { name: 'Bitterling', text: 'Das Weibchen legt seine Eier in lebende Muscheln.' },
  sunbleak: {
    name: 'Moderlieschen',
    text: 'Das Männchen bewacht die Eier, die an Pflanzenstängeln kleben.',
  },
  ninespine: {
    name: 'Neunstachliger Stichling',
    text: 'Auf dem Rücken stehen sieben bis zwölf Stacheln, nicht immer neun.',
  },
  weatherfish: {
    name: 'Schlammpeitzger',
    text: 'Kann Luft über den Darm atmen. Vor Gewittern wird er unruhig.',
  },
  bullhead: { name: 'Zwergwels', text: 'Kommt aus Nordamerika und trägt acht Barteln am Maul.' },
  trout: { name: 'Bachforelle', text: 'Ihre roten Punkte haben oft einen hellen Rand.' },
  rainbow: {
    name: 'Regenbogenforelle',
    text: 'Stammt von der Pazifikküste und kam im 19. Jahrhundert nach Europa.',
  },
  brooktrout: {
    name: 'Bachsaibling',
    text: 'Zu erkennen an den weißen Kanten seiner Flossen. Er stammt aus Nordamerika.',
  },
  grayling: {
    name: 'Äsche',
    text: 'Die große Rückenflosse heißt Fahne. Frisch gefangen riecht sie nach Thymian.',
  },
  minnow: {
    name: 'Elritze',
    text: 'Verletzte Elritzen geben einen Stoff ab, der den Schwarm warnt.',
  },
  loach: {
    name: 'Bachschmerle',
    text: 'Versteckt sich am Tag unter Steinen. Sechs Barteln sitzen am Maul.',
  },
  sculpin: {
    name: 'Mühlkoppe',
    text: 'Hat keine Schwimmblase und hüpft deshalb eher über den Grund.',
  },
  gudgeon: { name: 'Gründling', text: 'Sucht in kleinen Gruppen am sandigen Grund nach Futter.' },
  dace: {
    name: 'Hasel',
    text: 'Sieht dem Döbel ähnlich, seine Afterflosse ist aber nach innen gebogen.',
  },
  spirlin: {
    name: 'Schneider',
    text: 'Die Seitenlinie ist dunkel gesäumt und sieht aus wie eine Naht.',
  },
  nase: { name: 'Nase', text: 'Schabt mit harten Lippen Algen von den Steinen.' },
  barbel: { name: 'Barbe', text: 'Lebt in kräftiger Strömung am Grund. Ihr Rogen ist giftig.' },
  spinedloach: {
    name: 'Steinbeißer',
    text: 'Gräbt sich am Tag in den Sand ein. Unter jedem Auge sitzt ein kleiner Dorn.',
  },
  huchen: {
    name: 'Huchen',
    text: 'Ein großer Lachsfisch, der von Natur aus nur im Gebiet der Donau lebt.',
  },
  char: {
    name: 'Seesaibling',
    text: 'Liebt kalte, tiefe Seen. Zur Laichzeit wird sein Bauch leuchtend rot.',
  },
  whitefish: {
    name: 'Renke',
    text: 'Heißt je nach Gegend auch Felchen oder Maräne und frisst vor allem Plankton.',
  },
  vendace: {
    name: 'Kleine Maräne',
    text: 'Lebt im Schwarm in tiefen, klaren Seen. Ihr Unterkiefer steht vor.',
  },
  zander: {
    name: 'Zander',
    text: 'Seine Augen werfen Licht zurück, darum sieht er auch in trübem Wasser gut.',
  },
  burbot: {
    name: 'Quappe',
    text: 'Die einzige Verwandte des Dorschs, die im Süßwasser lebt. Sie laicht im Winter.',
  },
  laketrout: {
    name: 'Seeforelle',
    text: 'Schlüpft im Bach, wächst im See heran und kehrt zum Laichen zurück.',
  },
  pearlfish: {
    name: 'Perlfisch',
    text: 'Lebt fast nur in wenigen Seen am Alpenrand. Männchen tragen zur Laichzeit perlenartige Knötchen.',
  },
  smelt: { name: 'Stint', text: 'Frische Stinte riechen nach Gurke.' },
  asp: {
    name: 'Rapfen',
    text: 'Jagt andere Fische, obwohl er wie alle Karpfenfische keine Zähne im Kiefer hat.',
  },
  ide: {
    name: 'Aland',
    text: 'Seine goldene Zuchtform schwimmt als Goldorfe in vielen Gartenteichen.',
  },
  wels: { name: 'Wels', text: 'Einer der größten Süßwasserfische Europas, mit sechs Barteln.' },
  sterlet: {
    name: 'Sterlet',
    text: 'Der kleinste Stör der Donau. Knochenplatten laufen in Reihen über den Körper.',
  },
  vimba: {
    name: 'Zährte',
    text: 'Zieht zum Laichen flussaufwärts. Das Männchen bekommt dann einen orangen Bauch.',
  },
  shemaya: {
    name: 'Mairenke',
    text: 'Früher fing man sie im Mai, wenn sie über Kies laicht. Daher der Name.',
  },
  glimmer: {
    name: 'Laternenflosse',
    text: 'Man sagt, sie habe schon Boote durch den Nebel nach Hause geführt.',
  },
  mossback: {
    name: 'Moosrücken',
    text: 'Auf seinem Rücken blüht jeden Frühling eine einzige Blume.',
  },
  ghost: {
    name: 'Mühlgeist',
    text: 'So blass, dass man durch ihn hindurch das alte Mühlrad sieht.',
  },
  thunder: { name: 'Donnerhecht', text: 'Wenn er springt, zählt man die Sekunden bis zum Donner.' },
  frost: { name: 'Eisfeder', text: 'Wo sie schwimmt, wachsen Eisblumen auf dem Wasser.' },
  golden: {
    name: 'Goldmuhme',
    text: 'Trägt das Abendlicht in den Schuppen und gibt es nie ganz zurück.',
  },
  star: {
    name: 'Sternkarpfen',
    text: 'Auf seinen Seiten leuchtet jede Nacht ein anderes Sternbild.',
  },
  elder: {
    name: 'Der Alte vom See',
    text: 'Älter als das Dorf. Wer ihn trifft, soll leise Danke sagen.',
  },
};

const en: Record<FishId, Entry> = {
  roach: { name: 'Roach', text: 'Known for its red iris. It lives in almost every lake.' },
  perch: {
    name: 'Perch',
    text: 'Young perch hunt in packs. Their eggs hang on plants in a long ribbon.',
  },
  bleak: { name: 'Bleak', text: 'Its scales once gave artificial pearls their shine.' },
  ruffe: { name: 'Ruffe', text: 'Its spiny and its soft back fin have grown into one.' },
  bream: { name: 'Bream', text: 'Its mouth turns into a tube that sucks food out of the mud.' },
  silverbream: { name: 'Silver bream', text: 'Looks like a young bream, but its eyes are bigger.' },
  stickleback: {
    name: 'Three-spined stickleback',
    text: 'The male builds a nest and guards the eggs inside.',
  },
  chub: { name: 'Chub', text: 'Eats almost anything, even cherries that fall into the water.' },
  eel: { name: 'European eel', text: 'To spawn it swims across the Atlantic to the Sargasso Sea.' },
  pumpkinseed: {
    name: 'Pumpkinseed',
    text: 'Comes from North America and was released in Europe.',
  },
  carp: { name: 'Common carp', text: 'Four barbels at the mouth help it to find food in the mud.' },
  rudd: { name: 'Rudd', text: 'Its mouth points up. It likes to feed right at the surface.' },
  tench: { name: 'Tench', text: 'Its tiny scales lie under a thick coat of slime.' },
  crucian: {
    name: 'Crucian carp',
    text: 'Can live for months under winter ice with almost no oxygen.',
  },
  gibel: {
    name: 'Gibel carp',
    text: 'A close relative of the goldfish. Some populations are almost all female.',
  },
  mirrorcarp: { name: 'Mirror carp', text: 'A bred form of the carp with few, very large scales.' },
  pike: { name: 'Pike', text: 'Waits motionless between plants, then shoots at its prey.' },
  bitterling: { name: 'Bitterling', text: 'The female lays her eggs inside living mussels.' },
  sunbleak: {
    name: 'Sunbleak',
    text: 'The male guards the eggs, which stick to the stems of plants.',
  },
  ninespine: {
    name: 'Nine-spined stickleback',
    text: 'It has seven to twelve spines on its back, not always nine.',
  },
  weatherfish: {
    name: 'Weatherfish',
    text: 'Can breathe air through its gut. It grows restless before storms.',
  },
  bullhead: {
    name: 'Brown bullhead',
    text: 'Comes from North America and has eight barbels at its mouth.',
  },
  trout: { name: 'Brown trout', text: 'Its red spots often have a pale ring.' },
  rainbow: {
    name: 'Rainbow trout',
    text: 'From the Pacific coast. It came to Europe in the 19th century.',
  },
  brooktrout: {
    name: 'Brook trout',
    text: 'You know it by the white edges of its fins. It comes from North America.',
  },
  grayling: {
    name: 'Grayling',
    text: 'Its big back fin looks like a flag. Freshly caught it smells of thyme.',
  },
  minnow: { name: 'Minnow', text: 'An injured minnow releases a substance that warns the school.' },
  loach: {
    name: 'Stone loach',
    text: 'Hides under stones by day. It has six barbels at its mouth.',
  },
  sculpin: { name: 'Bullhead sculpin', text: 'Has no swim bladder, so it hops along the bottom.' },
  gudgeon: { name: 'Gudgeon', text: 'Looks for food in small groups on sandy ground.' },
  dace: { name: 'Dace', text: 'Looks like a chub, but its anal fin curves inwards.' },
  spirlin: {
    name: 'Spirlin',
    text: 'The line along its side has dark edges and looks like a seam.',
  },
  nase: { name: 'Nase', text: 'Scrapes algae off the stones with its hard lips.' },
  barbel: { name: 'Barbel', text: 'Lives on the bottom of strong currents. Its roe is poisonous.' },
  spinedloach: {
    name: 'Spined loach',
    text: 'Digs itself into the sand by day. A small spine sits below each eye.',
  },
  huchen: {
    name: 'Huchen',
    text: 'A large salmon relative that is native only to the Danube basin.',
  },
  char: {
    name: 'Arctic char',
    text: 'Loves cold, deep lakes. In the spawning season its belly glows red.',
  },
  whitefish: {
    name: 'Whitefish',
    text: 'Has many names in the Alps and feeds mostly on plankton.',
  },
  vendace: {
    name: 'Vendace',
    text: 'Lives in schools in deep, clear lakes. Its lower jaw sticks out.',
  },
  zander: { name: 'Zander', text: 'Its eyes reflect light, so it sees well even in murky water.' },
  burbot: {
    name: 'Burbot',
    text: 'The only relative of the cod that lives in fresh water. It spawns in winter.',
  },
  laketrout: {
    name: 'Lake brown trout',
    text: 'Hatches in a brook, grows up in the lake and returns to spawn.',
  },
  pearlfish: {
    name: 'Pearlfish',
    text: 'Found almost only in a few lakes near the Alps. Spawning males carry small bumps like pearls.',
  },
  smelt: { name: 'Smelt', text: 'Fresh smelt smell of cucumber.' },
  asp: {
    name: 'Asp',
    text: 'Hunts other fish, though like all its carp relatives it has no teeth in its jaws.',
  },
  ide: { name: 'Ide', text: 'Its golden form, the golden orfe, swims in many garden ponds.' },
  wels: {
    name: 'Wels catfish',
    text: 'One of the largest freshwater fish in Europe, with six barbels.',
  },
  sterlet: {
    name: 'Sterlet',
    text: 'The smallest sturgeon of the Danube. Rows of bony plates run along its body.',
  },
  vimba: {
    name: 'Vimba',
    text: 'Travels upstream to spawn. The belly of the male then turns orange.',
  },
  shemaya: { name: 'Danube bleak', text: 'Spawns over gravel in May and June.' },
  glimmer: { name: 'Lanternfin', text: 'They say it has led boats home through the fog.' },
  mossback: { name: 'Mossback', text: 'Every spring a single flower blooms on its back.' },
  ghost: { name: 'Mill Ghost', text: 'So pale that you can see the old mill wheel through it.' },
  thunder: {
    name: 'Thunder Pike',
    text: 'When it leaps, you count the seconds until the thunder.',
  },
  frost: { name: 'Frostfeather', text: 'Where it swims, flowers of ice grow on the water.' },
  golden: {
    name: 'Golden Aunt',
    text: 'Carries the evening light in its scales and never quite gives it back.',
  },
  star: { name: 'Star Carp', text: 'A different constellation glows on its sides every night.' },
  elder: {
    name: 'The Old One',
    text: 'Older than the village. Whoever meets it should quietly say thank you.',
  },
};

export const FISH_TEXTS: Record<Locale, Record<FishId, Entry>> = { de, en };
