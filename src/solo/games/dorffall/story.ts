import type { Locale } from '../../types';
import { type Claim, Solver } from './engine';

type Both = Readonly<Record<Locale, string>>;

export interface StoryCase {
  title: Both;
  what: Both;
  /** The one new thing this case teaches. */
  lesson: Both;
  confession: Both;
  /** Positions in PEOPLE and PLACES. */
  cast: readonly number[];
  scenes: readonly number[];
  hours: number;
  from: number;
  place: number;
  hour: number;
  /** Every claim with its own words. They have to say exactly what the claim says. */
  said: readonly (readonly [claim: Claim, de: string, en: string])[];
}

const at = (by: number, hour: number, place: number): Claim => ({ by, kind: 'at', hour, place });
const alone = (by: number, hour: number, place: number): Claim => ({
  by,
  kind: 'alone',
  hour,
  place,
});
const withOne = (by: number, hour: number, place: number, who: number): Claim => ({
  by,
  kind: 'with',
  hour,
  place,
  who,
});
const lacks = (by: number, hour: number, place: number, who: number): Claim => ({
  by,
  kind: 'without',
  hour,
  place,
  who,
});
const together = (by: number, hour: number, who: number): Claim => ({
  by,
  kind: 'together',
  hour,
  who,
});
const never = (by: number, place: number): Claim => ({ by, kind: 'never', place });
const count = (hour: number, place: number, n: number): Claim => ({
  by: null,
  kind: 'count',
  hour,
  place,
  count: n,
});
const seen = (hour: number, place: number, who: number): Claim => ({
  by: null,
  kind: 'seen',
  hour,
  place,
  who,
});
const trace = (place: number): Claim => ({ by: null, kind: 'trace', place });

export const STORY: readonly StoryCase[] = [
  {
    title: { de: 'Der Kuchen ist weg', en: 'The Cake Is Gone' },
    what: {
      de: 'Dein erster Tag als Dorfdetektiv, und schon gibt es Arbeit: Um acht ist auf dem Marktplatz ein ganzer Kirschkuchen verschwunden.',
      en: 'Your first day as village detective, and there is work already: at eight, a whole cherry cake disappeared on the market square.',
    },
    lesson: {
      de: 'Hinweise stimmen immer. Passt eine Aussage nicht zu einem Hinweis, dann lügt jemand.',
      en: 'Clues are always true. If a statement does not match a clue, somebody is lying.',
    },
    confession: {
      de: 'Schon gut, ich war es. Aber ich habe ihn nicht gegessen! Er steht kühl und sicher. Für Samstag. Mehr sage ich nicht.',
      en: 'All right, it was me. But I did not eat it! It is somewhere cool and safe. For Saturday. That is all I am saying.',
    },
    cast: [0, 13, 9],
    scenes: [5, 1, 7],
    hours: 1,
    from: 8,
    place: 0,
    hour: 0,
    said: [
      [
        count(0, 2, 0),
        'Die kleine Mia lag um acht in der Scheune im Heu. Von den Verdächtigen war niemand dort.',
        'Little Mia was lying in the hay in the barn at eight. None of the suspects were there.',
      ],
      [
        withOne(0, 0, 1, 1),
        'Um acht saß ich mit Theo im Wirtshaus. Der Kuchen war mein Meisterwerk!',
        'At eight I was sitting at the inn with Theo. That cake was my masterpiece!',
      ],
      [
        withOne(1, 0, 1, 0),
        'Ich habe um acht im Wirtshaus Geige gespielt. Berta saß direkt vor mir und hat mitgesummt.',
        'I was playing the fiddle at the inn at eight. Berta sat right in front of me and hummed along.',
      ],
      [
        at(2, 0, 2),
        'Um acht? Da war ich in der Scheune und habe die Schafe gezählt. Fragen Sie die Schafe.',
        'At eight? I was in the barn counting sheep. Ask the sheep.',
      ],
    ],
  },
  {
    title: { de: 'Laterne auf Wanderschaft', en: 'The Wandering Lantern' },
    what: {
      de: 'Um sieben hat jemand an der Kapelle die große Festlaterne abgehängt. Der Haken schaukelt noch.',
      en: 'At seven, somebody took down the big festival lantern by the chapel. The hook is still swinging.',
    },
    lesson: {
      de: 'Nur der Täter lügt. Bestätigt jemand anderes ein Alibi, dann kannst du ihm trauen, außer er war es selbst.',
      en: 'Only the culprit lies. If somebody else confirms an alibi, you can trust it, unless that person did it.',
    },
    confession: {
      de: 'Ich habe sie zugestellt. Das ist mein Beruf! Den Empfänger verrate ich nicht, das ist das Briefgeheimnis.',
      en: 'I delivered it. That is my job! I cannot tell you to whom, that is confidential.',
    },
    cast: [4, 7, 8],
    scenes: [9, 2, 6],
    hours: 2,
    from: 7,
    place: 0,
    hour: 0,
    said: [
      [
        seen(1, 0, 1),
        'Oma Rabe hat Paul um acht an der Kapelle gesehen. Er pfiff ein Lied.',
        'Granny Raven saw Paul by the chapel at eight. He was whistling.',
      ],
      [
        withOne(0, 0, 2, 2),
        'Um sieben war ich mit Hilde im Pfarrgarten. Wir haben Hummeln bestimmt, elf Stück.',
        'At seven I was in the vicarage garden with Hilde. We identified bumblebees, eleven of them.',
      ],
      [
        withOne(0, 1, 2, 2),
        'Um acht waren Hilde und ich immer noch im Pfarrgarten. Es kam eine zwölfte Hummel.',
        'At eight Hilde and I were still in the garden. A twelfth bumblebee had turned up.',
      ],
      [
        at(1, 0, 1),
        'Um sieben habe ich am Brunnen meine Füße gekühlt. Postboten haben viel Fuß.',
        'At seven I was cooling my feet at the well. Postmen have a lot of foot.',
      ],
      [
        at(1, 1, 0),
        'Um acht war ich an der Kapelle, das stimmt. Da hing die Laterne schon nicht mehr.',
        'At eight I was by the chapel, that is true. The lantern was already gone by then.',
      ],
      [
        withOne(2, 0, 2, 0),
        'Elsa und ich waren um sieben im Pfarrgarten. Sie wollte jeder Hummel eine Note geben.',
        'Elsa and I were in the vicarage garden at seven. She wanted to grade every bumblebee.',
      ],
    ],
  },
  {
    title: { de: 'Wer hat das Akkordeon?', en: 'Who Has the Accordion?' },
    what: {
      de: 'Um sieben ist in der Schule das Akkordeon der Blaskapelle verschwunden. Die Nachbarn haben sich noch nicht beschwert.',
      en: 'At seven, the band’s accordion disappeared at the school. The neighbours have not complained so far.',
    },
    lesson: {
      de: 'Trag ins Notizbuch ein, wer wann wo war. Was übrig bleibt, verrät dir den Rest.',
      en: 'Write down who was where and when. What is left over tells you the rest.',
    },
    confession: {
      de: 'Eine Taste hat geklemmt, die habe ich geradegebogen. Am Samstag muss es ja klingen. Vergessen Sie, dass ich Samstag gesagt habe.',
      en: 'One key was stuck, so I fixed it. It has to sound right on Saturday. Forget I said Saturday.',
    },
    cast: [1, 2, 10, 3],
    scenes: [0, 3, 8],
    hours: 2,
    from: 6,
    place: 2,
    hour: 1,
    said: [
      [
        count(1, 0, 0),
        'Der alte Kutscher fuhr um sieben an der Mühle vorbei. Dort war niemand von den Verdächtigen.',
        'The old coachman passed the mill at seven. None of the suspects were there.',
      ],
      [
        withOne(0, 0, 0, 3),
        'Um sechs hat mir Konrad in der Mühle ein Zahnrad geflickt. Gute Arbeit, das muss man ihm lassen.',
        'At six Konrad mended a cogwheel for me at the mill. Good work, I will give him that.',
      ],
      [
        withOne(1, 0, 2, 2),
        'Lotte und ich waren um sechs in der Schule. Sie hat meine Netze geflickt, da ist mehr Platz.',
        'Lotte and I were at the school at six. She was mending my nets, there is more room there.',
      ],
      [
        withOne(2, 1, 1, 0),
        'Um sieben war ich am Teich. Anton auch, er hat Steine springen lassen. Einer sprang viermal.',
        'At seven I was by the pond. So was Anton, he was skipping stones. One of them skipped four times.',
      ],
      [
        at(3, 0, 0),
        'Um sechs war ich in der Mühle. Das Zahnrad hatte einen Zahn zu wenig.',
        'At six I was at the mill. The cogwheel was missing a tooth.',
      ],
      [
        at(3, 1, 0),
        'Um sieben war ich immer noch in der Mühle. Gute Arbeit braucht Zeit.',
        'At seven I was still at the mill. Good work takes time.',
      ],
    ],
  },
  {
    title: { de: 'Rosen auf Reisen', en: 'Roses on the Road' },
    what: {
      de: 'Um acht hat jemand im Pfarrgarten die schönsten Rosen geschnitten. Sehr ordentlich, wie der Pfarrer zugeben muss.',
      en: 'At eight, somebody cut the finest roses in the vicarage garden. Very neatly, as the vicar has to admit.',
    },
    lesson: {
      de: 'Zählen hilft: Waren drei von vier an einem Ort, dann fehlt genau eine Person.',
      en: 'Counting helps: if three out of four were in one place, exactly one person is missing.',
    },
    confession: {
      de: 'Rosen muss man schneiden, sonst werden sie beleidigt. Und ja, sie stehen in einer Vase. In sehr vielen Vasen.',
      en: 'You have to cut roses or they start to sulk. And yes, they are in a vase. In very many vases.',
    },
    cast: [6, 5, 14, 11],
    scenes: [1, 6, 2],
    hours: 2,
    from: 8,
    place: 1,
    hour: 0,
    said: [
      [
        count(0, 0, 3),
        'Der Wanderer am Fenster hat gezählt: Um acht waren genau drei der Verdächtigen im Wirtshaus.',
        'The hiker by the window counted: at eight, exactly three of the suspects were at the inn.',
      ],
      [
        at(0, 0, 2),
        'Um acht habe ich am Brunnen meine Gießkanne gefüllt. Die große.',
        'At eight I was filling my watering can at the well. The big one.',
      ],
      [
        at(0, 1, 0),
        'Um neun war ich im Wirtshaus und habe Salat bestellt. Aus Überzeugung.',
        'At nine I was at the inn and ordered a salad. On principle.',
      ],
      [
        alone(1, 1, 2),
        'Um neun habe ich am Brunnen Wasser geholt. Da war sonst niemand, nur der Mond.',
        'At nine I was fetching water from the well. Nobody else was there, just the moon.',
      ],
      [
        at(2, 0, 0),
        'Um acht war ich im Wirtshaus. Otto braucht neue Becher. Er braucht immer neue Becher.',
        'At eight I was at the inn. Otto needs new mugs. Otto always needs new mugs.',
      ],
      [
        alone(3, 1, 1),
        'Um neun habe ich im Pfarrgarten meine Runde gedreht, ganz allein. Da waren die Rosen schon weg.',
        'At nine I did my round through the vicarage garden, all alone. The roses were already gone.',
      ],
    ],
  },
  {
    title: { de: 'Der rote Teppich', en: 'The Red Carpet' },
    what: {
      de: 'Um sieben hat jemand in der Schule den roten Teppich eingerollt und mitgenommen. Er ist acht Meter lang.',
      en: 'At seven, somebody rolled up the red carpet at the school and took it away. It is eight metres long.',
    },
    lesson: {
      de: 'Eine Spur am Tatort sagt dir, wo der Täter an diesem Abend auch noch war. Zu welcher Stunde, musst du herausfinden.',
      en: 'A trace at the scene tells you where else the culprit went that evening. You have to find out at which hour.',
    },
    confession: {
      de: 'Als Bürgermeister darf ich Teppiche verlegen. Dieser hier wird am Samstag gebraucht. Ich meine, er wird gereinigt.',
      en: 'As mayor I am allowed to move carpets. This one is needed on Saturday. I mean, it is being cleaned.',
    },
    cast: [12, 1, 15, 2],
    scenes: [0, 5, 8, 3],
    hours: 2,
    from: 7,
    place: 2,
    hour: 0,
    said: [
      [
        trace(0),
        'Am Tatort liegt Mehlstaub. Wer es war, muss an diesem Abend auch in der Mühle gewesen sein.',
        'There is flour dust at the scene. Whoever did it must also have been at the mill that evening.',
      ],
      [
        seen(0, 3, 3),
        'Die kleine Mia hat Frieda um sieben am Teich gesehen. Sie redete mit einer Forelle.',
        'Little Mia saw Frieda by the pond at seven. She was talking to a trout.',
      ],
      [
        at(0, 1, 3),
        'Um acht war ich am Teich. Kresse sammeln. Die beste wächst neben dem Frosch.',
        'At eight I was by the pond, picking cress. The best cress grows next to the frog.',
      ],
      [
        withOne(1, 0, 1, 0),
        'Um sieben war ich auf dem Marktplatz. Rosa stand neben mir und hat um Zwiebeln gefeilscht.',
        'At seven I was on the market square. Rosa stood next to me haggling over onions.',
      ],
      [
        at(2, 0, 1),
        'Um sieben habe ich auf dem Marktplatz Hände geschüttelt. Sehr viele. Einige zweimal.',
        'At seven I was shaking hands on the market square. Very many. Some of them twice.',
      ],
      [
        at(2, 1, 0),
        'Um acht habe ich die Mühle besichtigt. Ein Bürgermeister besichtigt gern.',
        'At eight I inspected the mill. Mayors like to inspect things.',
      ],
      [
        withOne(3, 1, 2, 1),
        'Um acht war ich in der Schule, Anton auch. Wir haben den Teppich gesucht. Er ist doch rot!',
        'At eight I was at the school, and so was Anton. We were looking for the carpet. It is red, after all!',
      ],
    ],
  },
  {
    title: { de: 'Ein Zelt ohne Dach', en: 'A Tent without a Roof' },
    what: {
      de: 'Um acht ist in der Scheune das große bunte Zelttuch verschwunden. Zurück blieb eine sehr überraschte Eule.',
      en: 'At eight, the big colourful tent cloth disappeared from the barn. All that is left is a very surprised owl.',
    },
    lesson: {
      de: 'Manche sagen nur, mit wem sie zusammen waren. Weißt du, wo die eine Person war, dann weißt du es auch von der anderen.',
      en: 'Some people only say who they were with. If you know where one of them was, you also know where the other was.',
    },
    confession: {
      de: 'Aus dem Tuch wurden zweihundert Wimpel. Meine Finger tun weh. Und nein, ich sage nicht, wofür die sind.',
      en: 'I turned that cloth into two hundred little flags. My fingers hurt. And no, I will not say what they are for.',
    },
    cast: [13, 10, 8, 3],
    scenes: [4, 9, 7, 1],
    hours: 2,
    from: 7,
    place: 2,
    hour: 1,
    said: [
      [
        count(1, 3, 2),
        'Der Wanderer hat um acht genau zwei der Verdächtigen im Wirtshaus gezählt.',
        'The hiker counted exactly two of the suspects at the inn at eight.',
      ],
      [
        count(1, 0, 1),
        'Um acht war genau eine Person von den Verdächtigen in der Schmiede. Das hat Oma Rabe gesehen.',
        'At eight, exactly one of the suspects was at the smithy. Granny Raven saw it.',
      ],
      [
        at(0, 0, 2),
        'Um sieben habe ich in der Scheune geübt. Die Eule ist mein strengstes Publikum.',
        'At seven I was practising in the barn. The owl is my toughest audience.',
      ],
      [
        at(1, 0, 2),
        'Um sieben war ich in der Scheune und habe das Tuch bewundert. Da war es noch da.',
        'At seven I was in the barn admiring the cloth. It was still there.',
      ],
      [
        at(1, 1, 1),
        'Um acht war ich an der Kapelle. Der Pfarrer braucht neue Vorhänge.',
        'At eight I was by the chapel. The vicar needs new curtains.',
      ],
      [
        together(2, 0, 0),
        'Um sieben war ich dort, wo Theo war. Man musste sich die Ohren zuhalten.',
        'At seven I was wherever Theo was. You had to cover your ears.',
      ],
      [
        together(2, 0, 1),
        'Lotte war um sieben auch bei mir. Die hatte sich Wolle in die Ohren gesteckt. Klug.',
        'Lotte was with me at seven too. She had put wool in her ears. Clever.',
      ],
      [
        at(3, 0, 0),
        'Um sieben stand ich in der Schmiede. Da stehe ich immer.',
        'At seven I was standing in the smithy. That is where I always stand.',
      ],
      [
        at(3, 1, 0),
        'Um acht auch. Schmiede. Hammer. Heiß.',
        'At eight, the same. Smithy. Hammer. Hot.',
      ],
    ],
  },
  {
    title: { de: 'Der große Topf', en: 'The Big Pot' },
    what: {
      de: 'Um sechs ist im Wirtshaus der größte Suppentopf des Dorfes verschwunden. Otto serviert jetzt in Tassen.',
      en: 'At six, the biggest soup pot in the village disappeared from the inn. Otto now serves soup in cups.',
    },
    lesson: {
      de: 'Achte auf das Wort nie. Wer einen Ort den ganzen Abend gemieden hat, kann auch keine Spur von dort mitbringen.',
      en: 'Watch out for people who were never somewhere. Whoever stayed away from a place cannot have brought a trace from there.',
    },
    confession: {
      de: 'Für hundert Portionen Gulasch reicht mein kleiner Topf nicht. Wieso hundert? Ich, äh, habe großen Hunger.',
      en: 'My little pot is no good for a hundred servings of stew. Why a hundred? I, er, am very hungry.',
    },
    cast: [14, 9, 12, 7],
    scenes: [0, 1, 3, 5],
    hours: 3,
    from: 6,
    place: 1,
    hour: 0,
    said: [
      [
        trace(0),
        'Auf dem leeren Herd liegt Mehlstaub. Wer es war, muss an diesem Abend auch in der Mühle gewesen sein.',
        'There is flour dust on the empty stove. Whoever did it must also have been at the mill that evening.',
      ],
      [
        seen(1, 2, 0),
        'Der alte Kutscher hat Ida um sieben am Teich gesehen. Sie hatte Lehm bis zu den Ellbogen.',
        'The old coachman saw Ida by the pond at seven. She had clay up to her elbows.',
      ],
      [
        alone(0, 0, 2),
        'Um sechs war ich am Teich und habe Lehm gestochen. Ganz allein, nur ich und der Matsch.',
        'At six I was by the pond digging clay. All alone, just me and the mud.',
      ],
      [
        at(0, 2, 3),
        'Um acht war ich auf dem Marktplatz. Zwei Teller verkauft, einen fallen lassen.',
        'At eight I was on the market square. Sold two plates, dropped one.',
      ],
      [
        never(1, 0),
        'In der Mühle war ich den ganzen Abend nicht. Vom Mehl müssen die Schafe niesen.',
        'I was not at the mill at all that evening. Flour makes the sheep sneeze.',
      ],
      [
        together(1, 0, 3),
        'Um sechs war Paul bei mir. Er hatte einen Brief für Schaf Nummer zwölf.',
        'At six Paul was with me. He had a letter for sheep number twelve.',
      ],
      [
        withOne(1, 2, 2, 2),
        'Um acht waren Rosa und ich am Teich. Sie sah sehr zufrieden aus.',
        'At eight Rosa and I were by the pond. She looked very pleased with herself.',
      ],
      [
        at(2, 0, 3),
        'Um sechs war ich auf dem Marktplatz. Möhren, Zwiebeln, das Übliche.',
        'At six I was on the market square. Carrots, onions, the usual.',
      ],
      [
        at(2, 1, 0),
        'Um sieben war ich in der Mühle und habe Mehl gekauft. Für, äh, Mehlsuppe.',
        'At seven I was at the mill buying flour. For, er, flour soup.',
      ],
      [
        at(2, 2, 2),
        'Um acht war ich am Teich. Man wird ja wohl noch spazieren dürfen.',
        'At eight I was by the pond. Surely one is allowed to take a walk.',
      ],
      [
        withOne(3, 1, 3, 1),
        'Um sieben war ich mit Jakob auf dem Marktplatz. Er hat mir den Brief diktiert, den er dann bekam.',
        'At seven I was on the market square with Jakob. He dictated the letter that he later received.',
      ],
      [
        alone(3, 2, 0),
        'Um acht habe ich die Post in die Mühle gebracht. Kein Mensch da, nur der Esel.',
        'At eight I took the post to the mill. Not a soul there, only the donkey.',
      ],
    ],
  },
  {
    title: { de: 'Limonade, eiskalt', en: 'Lemonade, Ice Cold' },
    what: {
      de: 'Um neun hat jemand am Brunnen zwei Fässer Limonade herausgezogen, die dort zum Kühlen hingen. Es prickelt noch.',
      en: 'At nine, somebody pulled up two barrels of lemonade that were cooling in the well. It is still fizzing.',
    },
    lesson: {
      de: 'Auch wer fehlt, zählt. Frag dich bei jeder Zahl, wer überhaupt noch dafür übrig ist.',
      en: 'It also matters who is missing. For every number, ask yourself who is left to make it up.',
    },
    confession: {
      de: 'Meine Limonade, mein Brunnen, mein Geheimnis. Gut, der Brunnen gehört allen. Aber am Samstag trinken ja auch alle mit.',
      en: 'My lemonade, my well, my secret. Fine, the well belongs to everybody. But then everybody gets a glass on Saturday.',
    },
    cast: [0, 1, 11, 5, 4],
    scenes: [2, 9, 6, 7],
    hours: 2,
    from: 8,
    place: 0,
    hour: 1,
    said: [
      [
        count(1, 2, 3),
        'Um neun waren genau drei der Verdächtigen im Pfarrgarten. Der Pfarrer hat durchs Fenster gezählt.',
        'At nine, exactly three of the suspects were in the vicarage garden. The vicar counted through the window.',
      ],
      [
        count(1, 1, 1),
        'Um neun war genau eine Person von den Verdächtigen an der Kapelle. Das weiß der alte Kutscher.',
        'At nine, exactly one of the suspects was by the chapel. The old coachman is sure of it.',
      ],
      [
        alone(0, 0, 2),
        'Um acht war ich allein im Pfarrgarten. Ich wollte einmal am Tag etwas riechen, das kein Brot ist.',
        'At eight I was alone in the vicarage garden. Once a day I like to smell something that is not bread.',
      ],
      [
        lacks(1, 1, 2, 4),
        'Um neun war ich im Pfarrgarten. Elsa wollte auch kommen, aber sie war nicht da. Unentschuldigt!',
        'At nine I was in the vicarage garden. Elsa was going to come too, but she was not there. No excuse note!',
      ],
      [
        alone(2, 0, 1),
        'Um acht begann mein Dienst an der Kapelle. Allein, wie immer. Nachtwächter ist kein Mannschaftssport.',
        'At eight I started my shift by the chapel. Alone, as always. Night watch is not a team sport.',
      ],
      [
        at(3, 0, 0),
        'Um acht war ich am Brunnen und habe nach meinen Fässern gesehen. Da hingen sie noch.',
        'At eight I was at the well checking on my barrels. They were still hanging there.',
      ],
      [
        lacks(3, 1, 3, 2),
        'Um neun war ich in der Scheune. Emil war nicht dort, falls Sie das fragen wollten.',
        'At nine I was in the barn. Emil was not there, in case you were going to ask.',
      ],
      [
        alone(4, 0, 3),
        'Um acht war ich allein in der Scheune und habe Diktate versteckt. Vor mir selbst.',
        'At eight I was alone in the barn, hiding dictations. From myself.',
      ],
    ],
  },
  {
    title: { de: 'Noten ohne Lied', en: 'Sheets without a Song' },
    what: {
      de: 'Um neun sind in der Schule die Notenblätter verschwunden. Auf dem Umschlag stand: Streng geheim, nicht singen!',
      en: 'At nine, the sheet music disappeared from the school. The cover said: top secret, do not sing!',
    },
    lesson: {
      de: 'Kommst du nicht weiter? Nimm bei einer Person einfach an, dass sie es war, und such den Widerspruch.',
      en: 'Stuck? Simply suppose that one person did it, and look for the contradiction.',
    },
    confession: {
      de: 'Das Dorf singt seit Tagen heimlich im Keller. Sie haben wirklich nichts gehört? Dann üben wir weiter.',
      en: 'The village has been singing in a cellar for days. You really did not hear anything? Then we will keep practising.',
    },
    cast: [13, 6, 2, 15, 8],
    scenes: [1, 3, 8, 9],
    hours: 3,
    from: 7,
    place: 2,
    hour: 2,
    said: [
      [
        count(1, 0, 3),
        'Um acht saßen genau drei der Verdächtigen im Wirtshaus. Otto hat drei Suppen serviert.',
        'At eight, exactly three of the suspects were at the inn. Otto served three soups.',
      ],
      [
        count(2, 0, 1),
        'Um neun war genau eine Person von den Verdächtigen im Wirtshaus. Otto hat eine Suppe serviert.',
        'At nine, exactly one of the suspects was at the inn. Otto served one soup.',
      ],
      [
        at(0, 0, 2),
        'Um sieben war ich in der Schule und habe die Noten sortiert. Nach Farbe.',
        'At seven I was at the school sorting the sheet music. By colour.',
      ],
      [
        at(0, 1, 0),
        'Um acht war ich im Wirtshaus. Linsensuppe. Musiker essen, was sie kriegen.',
        'At eight I was at the inn. Lentil soup. Musicians eat whatever they can get.',
      ],
      [
        withOne(0, 2, 0, 2),
        'Um neun war ich immer noch im Wirtshaus, mit Frieda. Wir haben über Fisch gestritten.',
        'At nine I was still at the inn, with Frieda. We argued about fish.',
      ],
      [
        never(1, 3),
        'An der Kapelle war ich an dem Abend kein einziges Mal. Die Brennnesseln dort und ich, wir reden nicht mehr.',
        'I did not go to the chapel once that evening. The nettles there and I are no longer on speaking terms.',
      ],
      [
        withOne(1, 0, 2, 0),
        'Um sieben war ich mit Theo in der Schule. Ich habe Kakteen gegossen, er hat geseufzt.',
        'At seven I was at the school with Theo. I watered the cacti, he sighed.',
      ],
      [
        alone(2, 0, 1),
        'Um sieben war ich am Teich. Allein. Fische zählen nicht, oder?',
        'At seven I was by the pond. Alone. Fish do not count, do they?',
      ],
      [
        withOne(2, 1, 1, 3),
        'Um acht war ich noch am Teich, und Willi kam dazu. Er hat den Enten eine Rede gehalten.',
        'At eight I was still by the pond, and Willi joined me. He gave a speech to the ducks.',
      ],
      [
        at(3, 0, 0),
        'Um sieben war ich im Wirtshaus. Rein dienstlich. Mit Nachtisch.',
        'At seven I was at the inn. Strictly business. With pudding.',
      ],
      [
        lacks(3, 2, 3, 0),
        'Um neun war ich an der Kapelle. Theo sollte mir dort vorspielen, aber er kam nicht.',
        'At nine I was by the chapel. Theo was supposed to play for me there, but he never came.',
      ],
      [
        lacks(4, 0, 0, 1),
        'Um sieben war ich im Wirtshaus. Greta war nicht da, sonst hätte sie den Salat gelobt.',
        'At seven I was at the inn. Greta was not there, or she would have praised the salad.',
      ],
      [
        together(4, 2, 1),
        'Um neun war Greta bei mir. Wir haben über Klee geredet, und wie wichtig er ist.',
        'At nine Greta was with me. We talked about clover, and how important it is.',
      ],
    ],
  },
  {
    title: { de: 'Wer hat meinen Hut?', en: 'Who Has My Hat?' },
    what: {
      de: 'Jetzt wird es persönlich: Um sieben ist im Wirtshaus dein eigener Detektivhut vom Haken verschwunden. Und heute ist Samstag.',
      en: 'Now it is personal: at seven, your own detective hat disappeared from its hook at the inn. And today is Saturday.',
    },
    lesson: {
      de: 'Diesmal gibt es keinen einzigen Hinweis, nur Gerede. Schau genau, wer wen wirklich gesehen hat.',
      en: 'This time there is not a single clue, only talk. Look closely at who really saw whom.',
    },
    confession: {
      de: 'Ich brauchte ihn als Backform! Kommen Sie, schnell, auf den Marktplatz. Rosen, Wimpel, Limonade, und in der Mitte eine Torte in Hutform. Alles Gute zum Geburtstag, vom ganzen Dorf!',
      en: 'I needed it as a baking tin! Quick, come to the market square. Roses, flags, lemonade, and in the middle a cake shaped like a hat. Happy birthday from the whole village!',
    },
    cast: [3, 4, 1, 10, 11, 0],
    scenes: [5, 0, 1, 9, 4],
    hours: 3,
    from: 6,
    place: 2,
    hour: 1,
    said: [
      [
        withOne(0, 0, 4, 5),
        'Um sechs war Berta bei mir in der Schmiede. Sie wollte eine sehr große Tortenplatte.',
        'At six Berta was with me at the smithy. She wanted a very large cake stand.',
      ],
      [
        withOne(0, 2, 0, 3),
        'Um acht war ich mit Lotte auf dem Marktplatz. Wir haben Wimpel, äh, Wolken angeschaut.',
        'At eight I was on the market square with Lotte. We were looking at flags, er, clouds.',
      ],
      [
        lacks(1, 0, 2, 3),
        'Um sechs war ich im Wirtshaus. Ihr Hut hing noch am Haken. Lotte war nicht dort.',
        'At six I was at the inn. Your hat was still on its hook. Lotte was not there.',
      ],
      [
        lacks(1, 1, 0, 0),
        'Um sieben war ich auf dem Marktplatz. Konrad war nicht da, dabei hatte er es versprochen.',
        'At seven I was on the market square. Konrad was not there, although he had promised.',
      ],
      [
        withOne(1, 2, 2, 2),
        'Um acht war ich mit Anton im Wirtshaus. Wir haben auf den leeren Haken gestarrt.',
        'At eight I was at the inn with Anton. We stared at the empty hook.',
      ],
      [
        withOne(2, 0, 3, 4),
        'Um sechs war ich an der Kapelle, mit Emil. Wir haben geprobt. Also, das Schweigen.',
        'At six I was by the chapel with Emil. We were rehearsing. Rehearsing silence, that is.',
      ],
      [
        withOne(2, 1, 4, 0),
        'Um sieben war ich in der Schmiede bei Konrad. Er hat gehämmert, ich habe genickt.',
        'At seven I was at the smithy with Konrad. He hammered, I nodded.',
      ],
      [
        lacks(3, 0, 0, 4),
        'Um sechs war ich auf dem Marktplatz. Emil war nicht dort, sonst hätte er meine Leiter gehalten.',
        'At six I was on the market square. Emil was not there, or he would have held my ladder.',
      ],
      [
        withOne(3, 1, 0, 4),
        'Um sieben war ich noch auf dem Marktplatz. Da kam Emil endlich und hielt die Leiter.',
        'At seven I was still on the market square. Emil finally came and held the ladder.',
      ],
      [
        together(3, 2, 5),
        'Um acht war Berta bei mir. Sie roch nach Buttercreme.',
        'At eight Berta was with me. She smelled of buttercream.',
      ],
      [
        alone(4, 2, 3),
        'Um acht war ich an der Kapelle. Allein. Einer muss ja Schmiere, äh, Wache stehen.',
        'At eight I was by the chapel. Alone. Somebody has to be the lookout, er, the watchman.',
      ],
      [
        at(5, 0, 4),
        'Um sechs war ich in der Schmiede. Fragen Sie nicht, warum.',
        'At six I was at the smithy. Do not ask why.',
      ],
      [
        withOne(5, 1, 0, 0),
        'Um sieben war ich mit Konrad auf dem Marktplatz. Ganz bestimmt. Schauen Sie nicht so.',
        'At seven I was on the market square with Konrad. Absolutely. Do not look at me like that.',
      ],
      [
        at(5, 2, 0),
        'Um acht war ich auch auf dem Marktplatz. Das stimmt nun wirklich.',
        'At eight I was on the market square too. Now that one is really true.',
      ],
    ],
  },
];

/** The logic of a written case, with culprit and evening found by the solver. */
export function solveStory(index: number) {
  const { cast, scenes, hours, place, hour, said } = STORY[index]!;
  const setup = {
    people: cast.length,
    places: scenes.length,
    hours,
    place,
    hour,
    claims: said.map(([claim]) => claim),
  };
  const solver = new Solver(setup);
  const culprit = solver.possible()[0]!;
  return { ...setup, culprit, evening: solver.evening(culprit) ?? [] };
}
