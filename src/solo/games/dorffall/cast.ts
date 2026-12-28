import type { Locale } from '../../types';

type Both<T = string> = Readonly<Record<Locale, T>>;

export interface Person {
  name: string;
  /** Seed of a figure that fits the job. */
  figure: string;
  job: Both;
  /** Small remarks that say nothing about the case. */
  quips: Both<readonly string[]>;
}

/** Names never need an ending in either language. */
export const PEOPLE: readonly Person[] = [
  {
    name: 'Berta',
    figure: 'Berta 1410',
    job: { de: 'Bäckerin', en: 'baker' },
    quips: {
      de: [
        'Ich stehe um drei Uhr auf. Um Mitternacht stelle ich nichts mehr an.',
        'Wenn ich lüge, soll mein Hefeteig nie wieder aufgehen.',
        'Fragen Sie schnell, im Ofen sind Brezeln.',
        'Bei mir verschwindet höchstens mal eine Rosinenschnecke. In mir.',
      ],
      en: [
        'I get up at three in the morning. I am far too tired for mischief.',
        'If I am lying, may my dough never rise again.',
        'Make it quick, there are pretzels in the oven.',
        'The only thing that vanishes at my place is a cinnamon bun. Into me.',
      ],
    },
  },
  {
    name: 'Anton',
    figure: 'Anton 3089',
    job: { de: 'Müller', en: 'miller' },
    quips: {
      de: [
        'Das Weiße an meiner Jacke ist Mehl. Immer.',
        'Ich mahle Korn, keine krummen Dinger.',
        'Mein Esel kann alles bezeugen. Er redet nur nicht mit Fremden.',
        'Wer zuerst kommt, mahlt zuerst. Und wer zuletzt kommt, wird verhört, oder was?',
      ],
      en: [
        'The white stuff on my jacket is flour. It always is.',
        'I grind grain, not axes.',
        'My donkey can confirm everything. He just does not talk to strangers.',
        'First come, first served. And who comes last gets questioned, is that it?',
      ],
    },
  },
  {
    name: 'Frieda',
    figure: 'Frieda 465',
    job: { de: 'Fischerin', en: 'fisherwoman' },
    quips: {
      de: [
        'Ja, ich rieche nach Forelle. Das ist nicht verboten.',
        'Mir geht so leicht keiner durchs Netz. Ihnen hoffentlich auch nicht.',
        'Der Fisch war übrigens so groß. Nein, größer.',
        'Ich kann stundenlang schweigen, das bringt der Beruf mit sich.',
      ],
      en: [
        'Yes, I smell of trout. That is not a crime.',
        'Not much slips through my net. I hope it is the same with yours.',
        'The fish was this big, by the way. No, bigger.',
        'I can keep quiet for hours. It comes with the job.',
      ],
    },
  },
  {
    name: 'Konrad',
    figure: 'Konrad 5278',
    job: { de: 'Schmied', en: 'blacksmith' },
    quips: {
      de: [
        'Ich habe Muskeln, aber auch ein weiches Herz.',
        'Reden wir nicht um den heißen Brei. Mit heißen Sachen kenne ich mich aus.',
        'Ein Hufeisen bringt Glück. Zehn bringen Rückenschmerzen.',
        'Ich schlage nur auf Eisen. Und manchmal auf meinen Daumen.',
      ],
      en: [
        'I have big muscles, but a soft heart.',
        'Let us strike while the iron is hot. That is literally my job.',
        'One horseshoe brings luck. Ten bring back pain.',
        'I only ever hit iron. And sometimes my thumb.',
      ],
    },
  },
  {
    name: 'Elsa',
    figure: 'Elsa 601',
    job: { de: 'Lehrerin', en: 'teacher' },
    quips: {
      de: [
        'Bitte im ganzen Satz fragen.',
        'Ich habe noch dreißig Hefte zu korrigieren. Alle über Molche.',
        'Lügen haben kurze Beine. Das steht bei mir an der Tafel.',
        'Notieren Sie das ruhig. Und achten Sie auf die Kommas.',
      ],
      en: [
        'Please ask in complete sentences.',
        'I still have thirty essays to mark. All of them about newts.',
        'Honesty is the best policy. It says so on my blackboard.',
        'Feel free to write that down. And mind the commas.',
      ],
    },
  },
  {
    name: 'Otto',
    figure: 'Otto 402',
    job: { de: 'Wirt', en: 'innkeeper' },
    quips: {
      de: [
        'Möchten Sie erst mal eine Suppe? Mit Suppe verhört es sich besser.',
        'Ich höre den ganzen Tag Geschichten. Meine ist wenigstens wahr.',
        'Bei mir schreibt nur einer an, und das ist der Bürgermeister.',
        'Ich bin Wirt. Ich vergesse nie ein Gesicht, nur manchmal eine Bestellung.',
      ],
      en: [
        'Would you like some soup first? Questions go down better with soup.',
        'I hear stories all day long. At least mine is true.',
        'Only one person never pays his bill, and that is the mayor.',
        'I never forget a face. Just the odd order.',
      ],
    },
  },
  {
    name: 'Greta',
    figure: 'Greta 2344',
    job: { de: 'Gärtnerin', en: 'gardener' },
    quips: {
      de: [
        'Ich rede sonst mit Tomaten. Die unterbrechen mich nicht.',
        'An meinen Händen klebt nur Erde.',
        'Über diese Sache muss erst einmal Gras wachsen.',
        'Mein Kürbis hat dieses Jahr einen Namen. Er heißt Gustav.',
      ],
      en: [
        'I usually talk to tomatoes. They never interrupt.',
        'The only thing on my hands is soil.',
        'I am rooted in the truth, if you will pardon the pun.',
        'My pumpkin has a name this year. It is Gustav.',
      ],
    },
  },
  {
    name: 'Paul',
    figure: 'Paul 3751',
    job: { de: 'Postbote', en: 'postman' },
    quips: {
      de: [
        'Ich bringe Briefe, keinen Ärger.',
        'Der einzige Verbrecher hier ist der Dackel von nebenan.',
        'Postkarten lese ich nie. Schöne Grüße aus Italien übrigens.',
        'Ich habe es eilig. Ein Paket quakt.',
      ],
      en: [
        'I deliver letters, not trouble.',
        'The only criminal around here is the sausage dog next door.',
        'I never read postcards. Greetings from Italy, by the way.',
        'I am in a hurry. One of the parcels is quacking.',
      ],
    },
  },
  {
    name: 'Hilde',
    figure: 'Hilde 476',
    job: { de: 'Imkerin', en: 'beekeeper' },
    quips: {
      de: [
        'Vierzigtausend Bienen vertrauen mir. Das sollte Ihnen reichen.',
        'Ich bin immer süß zu den Leuten. Meistens.',
        'Summ ich etwa? Verzeihung, das merke ich gar nicht mehr.',
        'Wer Honig nascht, dem kleben die Finger. Schauen Sie, meine sind sauber.',
      ],
      en: [
        'Forty thousand bees trust me. That should be enough for you.',
        'I am always sweet to people. Mostly.',
        'Was I humming? Sorry, I no longer notice.',
        'If you steal honey, your fingers get sticky. Look, mine are clean.',
      ],
    },
  },
  {
    name: 'Jakob',
    figure: 'Jakob 722',
    job: { de: 'Schäfer', en: 'shepherd' },
    quips: {
      de: [
        'Ich zähle Schafe. Beruflich. Deshalb gähne ich so viel.',
        'Schaf Nummer zwölf schaut auch immer so schuldig, und es war noch nie was.',
        'In der Ruhe liegt die Kraft. Und in der Wolle die Wärme.',
        'Fragen Sie langsam, ich komme gerade von der Weide.',
      ],
      en: [
        'I count sheep for a living. That is why I yawn so much.',
        'Sheep number twelve always looks guilty too, and it never did a thing.',
        'Calm down and have some wool.',
        'Ask slowly. I have just come from the pasture.',
      ],
    },
  },
  {
    name: 'Lotte',
    figure: 'Lotte 129',
    job: { de: 'Schneiderin', en: 'tailor' },
    quips: {
      de: [
        'Ihr Knopf ist lose. Das nur nebenbei.',
        'Meine Geschichte hat keine Löcher, dafür habe ich einen Blick.',
        'Ich nähe viel, aber keine Märchen.',
        'Mir reißt so schnell kein Faden. Auch nicht der Geduldsfaden.',
      ],
      en: [
        'Your button is loose. Just saying.',
        'There are no holes in my story. I have an eye for holes.',
        'I spin thread, not tales.',
        'It takes a lot to make me lose the thread.',
      ],
    },
  },
  {
    name: 'Emil',
    figure: 'Emil 2687',
    job: { de: 'Nachtwächter', en: 'night watchman' },
    quips: {
      de: [
        'Ich schlafe nie im Dienst. Ich ruhe nur die Augen aus.',
        'Meine Laterne ist hell, ich bin es abends auch.',
        'Hört, ihr Leut, und lasst euch sagen: Ich war es nicht.',
        'Nachts sind alle Katzen grau. Außer Minka, die ist orange.',
      ],
      en: [
        'I never sleep on duty. I only rest my eyes.',
        'My lantern is bright, and in the evening so am I.',
        'Hear ye, hear ye: it was not me.',
        'At night all cats are grey. Except Minka, she is orange.',
      ],
    },
  },
  {
    name: 'Rosa',
    figure: 'Rosa 471',
    job: { de: 'Köchin', en: 'cook' },
    quips: {
      de: [
        'Viele Köche verderben den Brei. Ich koche deshalb allein.',
        'Ich habe nichts ausgefressen. Ich habe nur gekostet.',
        'Mein Gulasch wartet nicht gern, und ich auch nicht.',
        'An der Geschichte fehlt Salz, finden Sie nicht?',
      ],
      en: [
        'Too many cooks spoil the broth. That is why I cook alone.',
        'I have not cooked anything up. Except lunch.',
        'My stew does not like to wait, and neither do I.',
        'This story needs salt, don’t you think?',
      ],
    },
  },
  {
    name: 'Theo',
    figure: 'Theo 284',
    job: { de: 'Musikant', en: 'fiddler' },
    quips: {
      de: [
        'Ich spiele Geige, keine Streiche.',
        'Soll ich es Ihnen vorsingen? Nein? Schade.',
        'Falsche Töne kommen bei mir nur beim Üben vor.',
        'Ich brauche noch einen Reim auf Verdächtiger.',
      ],
      en: [
        'I play the fiddle, not tricks.',
        'Shall I sing it for you? No? Pity.',
        'I only hit false notes when I practise.',
        'I still need a rhyme for suspect. Insect, maybe.',
      ],
    },
  },
  {
    name: 'Ida',
    figure: 'Ida 364',
    job: { de: 'Töpferin', en: 'potter' },
    quips: {
      de: [
        'Bei mir haben alle eine Tasse im Schrank. Mindestens.',
        'Der Ton macht die Musik, sage ich immer. Theo sieht das anders.',
        'Ich drehe mich beruflich im Kreis, aber nicht in dieser Sache.',
        'Vorsicht, die Vase da ist noch feucht.',
      ],
      en: [
        'I have all my cups in the cupboard, thank you.',
        'I go around in circles for a living, but not today.',
        'My story is solid. Fired at a thousand degrees.',
        'Careful, that vase is still wet.',
      ],
    },
  },
  {
    name: 'Willi',
    figure: 'Willi 3155',
    job: { de: 'Bürgermeister', en: 'mayor' },
    quips: {
      de: [
        'Dazu habe ich eine kurze Rede vorbereitet. Nur vierzig Minuten.',
        'Ich verspreche lückenlose Aufklärung. Und einen neuen Brunnen.',
        'Als Bürgermeister bin ich über jeden Verdacht erhaben. Dachte ich.',
        'Schreiben Sie bitte, dass ich dabei sehr würdevoll aussah.',
      ],
      en: [
        'I have prepared a short speech. Only forty minutes.',
        'I promise full transparency. And a new fountain.',
        'As mayor I am above suspicion. Or so I thought.',
        'Please note that I looked very dignified at the time.',
      ],
    },
  },
];

export interface Place {
  /** Short, for the notebook. */
  name: Both;
  /** Where somebody is. */
  at: Both;
  /** True for the place at any hour and says nothing about people. */
  remarks: Both<readonly string[]>;
  /** What somebody who was here leaves behind, a whole main clause. */
  trace: Both;
}

export const PLACES: readonly Place[] = [
  {
    name: { de: 'Mühle', en: 'Mill' },
    at: { de: 'in der Mühle', en: 'at the mill' },
    remarks: {
      de: [
        'Das Mühlrad quietschte zum Erbarmen.',
        'Ich musste dreimal niesen, so viel Mehl lag in der Luft.',
      ],
      en: [
        'The mill wheel was squeaking terribly.',
        'I sneezed three times, there was so much flour in the air.',
      ],
    },
    trace: { de: 'Am Tatort liegt Mehlstaub', en: 'There is flour dust at the scene' },
  },
  {
    name: { de: 'Wirtshaus', en: 'Inn' },
    at: { de: 'im Wirtshaus', en: 'at the inn' },
    remarks: {
      de: [
        'Es gab Linsensuppe, schon wieder.',
        'Die Uhr dort geht richtig, die Rechnung nicht immer.',
      ],
      en: ['It was lentil soup again.', 'The clock there is always right. The bill is not.'],
    },
    trace: {
      de: 'Am Tatort liegt ein Bierdeckel aus dem Wirtshaus',
      en: 'There is a beer mat from the inn at the scene',
    },
  },
  {
    name: { de: 'Brunnen', en: 'Well' },
    at: { de: 'am Brunnen', en: 'at the well' },
    remarks: {
      de: ['Das Wasser war eiskalt.', 'Ich habe mir etwas gewünscht. Was, bleibt geheim.'],
      en: ['The water was freezing.', 'I made a wish. I am not telling you what.'],
    },
    trace: {
      de: 'Am Tatort steht ein Eimer vom Brunnen',
      en: 'There is a bucket from the well at the scene',
    },
  },
  {
    name: { de: 'Teich', en: 'Pond' },
    at: { de: 'am Teich', en: 'by the pond' },
    remarks: {
      de: [
        'Die Frösche waren lauter als die Blaskapelle.',
        'Eine Ente hat mich die ganze Zeit angestarrt.',
      ],
      en: ['The frogs were louder than the brass band.', 'A duck kept staring at me.'],
    },
    trace: {
      de: 'Am Tatort liegt ein nasses Seerosenblatt',
      en: 'There is a wet lily pad at the scene',
    },
  },
  {
    name: { de: 'Schmiede', en: 'Smithy' },
    at: { de: 'in der Schmiede', en: 'at the smithy' },
    remarks: {
      de: ['Dort ist es wenigstens warm.', 'Mein Ärmel riecht immer noch nach Rauch.'],
      en: ['At least it is warm there.', 'My sleeve still smells of smoke.'],
    },
    trace: {
      de: 'Am Tatort liegt ein krummer Hufnagel',
      en: 'There is a bent horseshoe nail at the scene',
    },
  },
  {
    name: { de: 'Markt', en: 'Market' },
    at: { de: 'auf dem Marktplatz', en: 'on the market square' },
    remarks: {
      de: [
        'Die Tauben dort haben überhaupt keine Manieren.',
        'Ich habe nur schnell nach dem Wetterhahn geschaut.',
      ],
      en: [
        'The pigeons there have no manners at all.',
        'I just wanted a quick look at the weathercock.',
      ],
    },
    trace: {
      de: 'Am Tatort liegt eine Taubenfeder vom Marktplatz',
      en: 'There is a pigeon feather from the market square at the scene',
    },
  },
  {
    name: { de: 'Garten', en: 'Garden' },
    at: { de: 'im Pfarrgarten', en: 'in the vicarage garden' },
    remarks: {
      de: [
        'Es roch herrlich nach Lavendel.',
        'Eine Schnecke hat mich überholt, so gemütlich war es.',
      ],
      en: ['The lavender smelled wonderful.', 'It was so peaceful that a snail overtook me.'],
    },
    trace: {
      de: 'Am Tatort liegt ein Zweig Lavendel aus dem Pfarrgarten',
      en: 'There is a sprig of lavender from the vicarage garden at the scene',
    },
  },
  {
    name: { de: 'Scheune', en: 'Barn' },
    at: { de: 'in der Scheune', en: 'in the barn' },
    remarks: {
      de: [
        'Ich habe immer noch Heu in den Haaren.',
        'Die Eule im Gebälk kann das bestätigen, falls sie will.',
      ],
      en: [
        'I still have hay in my hair.',
        'The owl in the rafters can confirm it, if she feels like it.',
      ],
    },
    trace: { de: 'Am Tatort liegt Heu', en: 'There is hay at the scene' },
  },
  {
    name: { de: 'Schule', en: 'School' },
    at: { de: 'in der Schule', en: 'at the school' },
    remarks: {
      de: [
        'Die Stühle dort sind viel zu klein für mich.',
        'An der Tafel stand noch das große Einmaleins.',
      ],
      en: [
        'The chairs there are much too small for me.',
        'The times tables were still on the blackboard.',
      ],
    },
    trace: { de: 'Am Tatort liegt ein Stück Kreide', en: 'There is a piece of chalk at the scene' },
  },
  {
    name: { de: 'Kapelle', en: 'Chapel' },
    at: { de: 'an der Kapelle', en: 'by the chapel' },
    remarks: {
      de: [
        'Man hört dort sein eigenes Herz klopfen, so still ist es.',
        'Die Kerzen haben im Wind geflackert.',
      ],
      en: [
        'It is so quiet there, you can hear your own heartbeat.',
        'The candles were flickering in the wind.',
      ],
    },
    trace: { de: 'Am Tatort klebt Kerzenwachs', en: 'There is candle wax at the scene' },
  },
];

export interface Crime {
  title: Both;
  /** A whole sentence, {when} opens it and {at} is the place. */
  what: Both;
  /** What the culprit says in the end. */
  confession: Both;
}

export const CRIMES: readonly Crime[] = [
  {
    title: { de: 'Der verschwundene Kuchen', en: 'The Missing Cake' },
    what: {
      de: '{when} ist {at} der Kirschkuchen für das Dorffest verschwunden. Übrig ist nur ein Krümel.',
      en: '{when}, the cherry cake for the village fair disappeared {at}. Only one crumb is left.',
    },
    confession: {
      de: 'Ich wollte nur ein winziges Stück probieren. Und dann noch eins. Und dann war es zu spät.',
      en: 'I only wanted to try a tiny slice. And then another. And then it was too late.',
    },
  },
  {
    title: { de: 'Zwerge in Socken', en: 'Gnomes in Socks' },
    what: {
      de: '{when} hat jemand {at} allen Gartenzwergen bunte Socken angezogen. Sie passen sogar.',
      en: '{when}, somebody put colourful socks on all the garden gnomes {at}. They even fit.',
    },
    confession: {
      de: 'Es wird Winter, und die Kleinen stehen barfuß draußen. Irgendwer musste etwas tun.',
      en: 'Winter is coming and the little fellows stand outside with bare feet. Somebody had to do something.',
    },
  },
  {
    title: { de: 'Ein Hut geht um', en: 'A Hat on the Loose' },
    what: {
      de: '{when} ist {at} der Festhut des Dorfes abhandengekommen, der mit der langen Feder.',
      en: '{when}, the festive hat of the village went missing {at}, the one with the long feather.',
    },
    confession: {
      de: 'Er stand mir einfach zu gut. Ich wollte ihn nach dem Fest zurücklegen. Nach welchem Fest, habe ich nicht gesagt.',
      en: 'It simply looked too good on me. I was going to return it after the fair. I never said which fair.',
    },
  },
  {
    title: { de: 'Die Ziege mit dem blauen Bart', en: 'The Goat with the Blue Beard' },
    what: {
      de: '{when} hat jemand {at} der Ziege Mathilde den Bart blau gefärbt. Sie trägt ihn mit Stolz.',
      en: '{when}, somebody dyed the beard of Matilda the goat blue {at}. She wears it with pride.',
    },
    confession: {
      de: 'Mathilde wollte es so. Ich habe sie gefragt, und sie hat genickt.',
      en: 'Matilda wanted it. I asked her, and she nodded.',
    },
  },
  {
    title: { de: 'Die stumme Glocke', en: 'The Silent Bell' },
    what: {
      de: '{when} hat jemand {at} die Festglocke in dicke Wolle gepackt. Seitdem macht sie nur noch Puff.',
      en: '{when}, somebody wrapped the festival bell in thick wool {at}. Now it only goes poof.',
    },
    confession: {
      de: 'Einmal ausschlafen. Nur ein einziges Mal. War das zu viel verlangt?',
      en: 'One lie in. Just one single time. Was that too much to ask?',
    },
  },
  {
    title: { de: 'Der rollende Käse', en: 'The Rolling Cheese' },
    what: {
      de: '{when} ist {at} der größte Käse des Jahres verschwunden. Die Spur im Gras ist rund und riecht.',
      en: '{when}, the biggest cheese of the year disappeared {at}. The track in the grass is round and smells.',
    },
    confession: {
      de: 'Ich habe ihn nur angetippt, da rollte er los. Wir sind zusammen bis zum Bach gelaufen. Er war schneller.',
      en: 'I only gave it a little push and off it went. We ran to the stream together. It was faster.',
    },
  },
  {
    title: { de: 'Urlaub für die Vogelscheuche', en: 'A Holiday for the Scarecrow' },
    what: {
      de: '{when} wurde {at} die Vogelscheuche entführt. Am Zaun hängt eine Postkarte: Mir geht es gut.',
      en: '{when}, the scarecrow was kidnapped {at}. A postcard hangs on the fence: I am fine.',
    },
    confession: {
      de: 'Zwanzig Jahre steht sie da, bei jedem Wetter. Ich habe ihr einen Liegestuhl am Bach besorgt.',
      en: 'Twenty years out there in all weathers. I got her a deckchair by the stream.',
    },
  },
  {
    title: { de: 'Der goldene Löffel', en: 'The Golden Spoon' },
    what: {
      de: '{when} ist {at} der goldene Löffel vom Suppenwettbewerb verschwunden. Die Suppe ist noch da.',
      en: '{when}, the golden spoon of the soup contest disappeared {at}. The soup is still there.',
    },
    confession: {
      de: 'Mit dem Löffel schmeckt sogar mein Haferbrei. Ich hätte ihn abgewaschen zurückgegeben.',
      en: 'With that spoon even my porridge tastes good. I would have returned it, washed and all.',
    },
  },
  {
    title: { de: 'Der stille Kürbis', en: 'The Quiet Pumpkin' },
    what: {
      de: '{when} hat jemand {at} den Siegerkürbis gegen eine angemalte Melone getauscht.',
      en: '{when}, somebody swapped the winning pumpkin {at} for a painted melon.',
    },
    confession: {
      de: 'Aus dem Kürbis wurde Suppe für das halbe Dorf. Sie haben übrigens auch zwei Teller gegessen.',
      en: 'The pumpkin became soup for half the village. You had two bowls yourself, by the way.',
    },
  },
  {
    title: { de: 'Der leere Honigtopf', en: 'The Empty Honey Pot' },
    what: {
      de: '{when} hat jemand {at} den großen Honigtopf leer gelöffelt. Der Löffel steckt noch drin.',
      en: '{when}, somebody emptied the big honey pot {at}. The spoon is still stuck inside.',
    },
    confession: {
      de: 'Ich hatte Halsweh. Ein kleines bisschen. Ein sehr kleines bisschen.',
      en: 'I had a sore throat. A little one. A very little one.',
    },
  },
  {
    title: { de: 'Erbsen im Akkordeon', en: 'Peas in the Accordion' },
    what: {
      de: '{when} hat jemand {at} das Akkordeon der Kapelle mit Erbsen gefüllt. Es rasselt jetzt im Dreivierteltakt.',
      en: '{when}, somebody filled the band’s accordion with peas {at}. Now it rattles in waltz time.',
    },
    confession: {
      de: 'Die Kapelle kennt nur ein Lied. Ich wollte, dass es wenigstens einmal anders klingt.',
      en: 'The band only knows one song. I wanted it to sound different, just once.',
    },
  },
  {
    title: { de: 'Der Wegweiser spinnt', en: 'The Confused Signpost' },
    what: {
      de: '{when} hat jemand {at} den Wegweiser verdreht. Seitdem stehen lauter Wanderer im Hühnerstall.',
      en: '{when}, somebody turned the signpost around {at}. Ever since, hikers keep ending up in the henhouse.',
    },
    confession: {
      de: 'Die Hühner haben so selten Besuch. Und die Wanderer kaufen jetzt alle Eier.',
      en: 'The hens so rarely have visitors. And now all the hikers buy eggs.',
    },
  },
  {
    title: { de: 'Das geheime Rezept', en: 'The Secret Recipe' },
    what: {
      de: '{when} ist {at} das Rezept für die berühmten Dorfkekse verschwunden. Es war hundert Jahre alt und hatte Fettflecken.',
      en: '{when}, the recipe for the famous village biscuits disappeared {at}. It was a hundred years old and had grease stains.',
    },
    confession: {
      de: 'Ich wollte wissen, was drin ist. Butter. Es ist einfach nur sehr viel Butter.',
      en: 'I wanted to know what is in them. Butter. It is simply a lot of butter.',
    },
  },
  {
    title: { de: 'Der wandernde Regenschirm', en: 'The Wandering Umbrella' },
    what: {
      de: '{when} ist {at} der rote Regenschirm des Pfarrers verschwunden. Kurz darauf kam der Regen.',
      en: '{when}, the vicar’s red umbrella disappeared {at}. Shortly after that came the rain.',
    },
    confession: {
      de: 'Unter dem Holunder saß eine Igelfamilie im Nassen. Jetzt haben sie ein rotes Dach.',
      en: 'A family of hedgehogs was sitting in the wet under the elder bush. Now they have a red roof.',
    },
  },
  {
    title: { de: 'Laterne ohne Licht', en: 'Lantern without Light' },
    what: {
      de: '{when} hat jemand {at} die Kerze aus der Festlaterne genommen und eine Karotte hineingesteckt.',
      en: '{when}, somebody took the candle out of the festival lantern {at} and put in a carrot.',
    },
    confession: {
      de: 'Karotten sind gut für die Augen. Ich dachte, dann sieht man im Dunkeln auch ohne Kerze.',
      en: 'Carrots are good for your eyes. I thought we would not need the candle then.',
    },
  },
  {
    title: { de: 'Pudding im Stiefel', en: 'Pudding in the Boot' },
    what: {
      de: '{when} hat jemand {at} einen Gummistiefel mit Vanillepudding gefüllt. Den linken.',
      en: '{when}, somebody filled a rubber boot with vanilla pudding {at}. The left one.',
    },
    confession: {
      de: 'Alle Schüsseln waren schmutzig. In der Not nimmt man, was da ist.',
      en: 'All the bowls were dirty. You make do with what you have.',
    },
  },
  {
    title: { de: 'Die gestrickte Statue', en: 'The Knitted Statue' },
    what: {
      de: '{when} hat jemand {at} die Statue des Dorfgründers in einen rosa Pullover gesteckt.',
      en: '{when}, somebody put the statue of the village founder {at} into a pink jumper.',
    },
    confession: {
      de: 'Er schaut seit zweihundert Jahren so ernst. Rosa macht ihn viel freundlicher.',
      en: 'He has looked so serious for two hundred years. Pink makes him much friendlier.',
    },
  },
  {
    title: { de: 'Der Gockel schweigt', en: 'The Rooster Is Silent' },
    what: {
      de: '{when} hat jemand {at} den Hahn mit einer Schlafmütze zu Bett gebracht. Am Morgen haben alle verschlafen.',
      en: '{when}, somebody put the rooster to bed with a nightcap {at}. In the morning the whole village overslept.',
    },
    confession: {
      de: 'Er sah so müde aus. Ich habe ihm sogar ein Lied vorgesungen.',
      en: 'He looked so tired. I even sang him a lullaby.',
    },
  },
];

/** People who see everything and are never suspects. */
export const WITNESSES: Both<readonly string[]> = {
  de: [
    'Oma Rabe von nebenan',
    'die kleine Mia',
    'ein Wanderer auf der Durchreise',
    'der alte Kutscher',
  ],
  en: ['Granny Raven next door', 'little Mia', 'a hiker passing through', 'the old coachman'],
};
