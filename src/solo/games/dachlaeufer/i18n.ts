import type { SoloTexts } from '../../kit/define';
import type { Locale } from '../../types';
import type { HazardKind } from './course';
import type { Death } from './engine';
import type { Mission } from './missions';
import type { SkillId } from './wardrobe';

const texts: Record<Locale, SoloTexts> = {
  de: {
    goal: 'Es wird Nacht über dem Dorf. Lauf über die Dächer, so weit du kommst, und sammle Laternen.',
    steps: [
      'Du läufst von allein und wirst langsam schneller.',
      'Tippe, um zu springen. Je länger du hältst, desto höher und weiter springst du.',
      'Wische nach unten, um unter Wäsche und Lasten durchzurutschen.',
      'Ein Sturz oder ein Stoß beendet den Lauf. Deine Laternen behältst du.',
    ],
    controls:
      'Tippe irgendwo zum Springen. Zum Rutschen wischst du nach unten oder drückst den Knopf. Mit der Tastatur springst du mit Leertaste oder Pfeil hoch und rutschst mit Pfeil runter.',
    details: [
      {
        title: 'Auf Dingen landen',
        text: 'Auf Schornsteinen und Kisten kannst du stehen. Nur von vorn darfst du nicht dagegenlaufen.',
      },
      {
        title: 'In der Luft wischen',
        text: 'Wischst du im Sprung nach unten, fällst du sofort und rutschst gleich weiter.',
      },
      {
        title: 'Knapp geht auch',
        text: 'Kurz hinter der Kante kannst du noch springen, und ein Tipp kurz vor der Landung zählt schon.',
      },
      {
        title: 'Laternen',
        text: 'Für Laternen lernst du neue Künste und kaufst Kleidung. Aufträge bringen dir noch mehr.',
      },
      {
        title: 'Route des Tages',
        text: 'Jeden Tag gibt es eine Strecke, die für alle gleich ist. Alle haben dort nur den Doppelsprung.',
      },
      {
        title: 'Später starten',
        text: 'Viertel, die du erreicht hast, kannst du als Start wählen. Gezählt werden nur die Meter, die du selbst läufst.',
      },
    ],
  },
  en: {
    goal: 'Night falls over the village. Run across the roofs as far as you can and collect lanterns.',
    steps: [
      'You run on your own and slowly get faster.',
      'Tap to jump. The longer you hold, the higher and further you go.',
      'Swipe down to slide under laundry and cargo.',
      'A fall or a bump ends the run. You keep your lanterns.',
    ],
    controls:
      'Tap anywhere to jump. To slide, swipe down or press the button. On a keyboard, jump with Space or Arrow Up and slide with Arrow Down.',
    details: [
      {
        title: 'Landing on things',
        text: 'You can stand on chimneys and crates. Just don’t run into them from the front.',
      },
      {
        title: 'Swiping in the air',
        text: 'Swipe down during a jump to drop at once and slide on.',
      },
      {
        title: 'Close is good enough',
        text: 'You can still jump just behind an edge, and a tap shortly before landing already counts.',
      },
      {
        title: 'Lanterns',
        text: 'Spend lanterns on new skills and clothes. Tasks bring you even more.',
      },
      {
        title: 'Route of the day',
        text: 'Every day has one course that is the same for everyone. All runners only have the double jump there.',
      },
      {
        title: 'Starting later',
        text: 'You can start in any district you have reached. Only the metres you run yourself count.',
      },
    ],
  },
};

export default texts;

export type New =
  | 'barrel'
  | 'crow'
  | 'icicle'
  | 'awning'
  | 'loose'
  | 'rope'
  | 'thin'
  | 'cat'
  | 'block'
  | 'over';

const de = {
  districts: ['Altstadt', 'Hafen', 'Färbergasse', 'Kirchplatz', 'Winterberg', 'Sternwarte'],
  again: 'am Morgen',
  metres: (n: number) => `${n.toLocaleString('de-DE')} m`,
  lanterns: (n: number) => (n === 1 ? '1 Laterne' : `${n.toLocaleString('de-DE')} Laternen`),
  lanternWord: 'Laternen',
  jump: 'Springen',
  slide: 'Rutschen',
  area: 'Spielfläche. Leertaste springt, Pfeil runter rutscht.',
  lessons: [
    'Tippe, um zu springen.',
    'Diese Lücke ist breit. Tippe und halte fest.',
    'Wische nach unten, um durchzurutschen.',
  ],
  lessonKeys: ['Leertaste', 'Leertaste halten', 'Pfeil runter'],
  lessonAgain: 'Gleich noch mal.',
  lessonDone: 'Du kannst es. Ab jetzt zählt jeder Meter.',
  news: {
    block: 'Ein Schornstein. Spring drüber oder obendrauf.',
    over: 'Hier hängt etwas tief. Rutsch durch.',
    barrel: 'Ein Fass rollt dir entgegen. Spring drüber.',
    crow: 'Krähen fliegen auf Kopfhöhe. Rutsch unter ihnen durch.',
    icicle: 'Eiszapfen fallen und bleiben stecken. Spring drüber.',
    awning: 'Lauf auf die Markise, sie wirft dich hoch.',
    loose: 'Lose Bretter halten nur kurz. Spring schnell weiter.',
    rope: 'Lauf einfach auf dem Seil weiter.',
    thin: 'Hohe Bretter kannst du von unten anspringen.',
    cat: 'Eine Dachkatze! Spring hoch zu ihr.',
  } satisfies Record<New, string>,
  missionDone: (text: string) => `Auftrag geschafft: ${text}`,
  rescued: 'Dein Glücksbringer hat dich gerettet.',
  catFound: (name: string) => `Du hast ${name} gefunden.`,
  over: {
    fall: 'Abgestürzt',
    wall: 'Gegen die Wand gelaufen',
    hit: 'Hängen geblieben',
  } satisfies Record<Death, string>,
  tips: {
    fall: 'Spring erst kurz vor der Kante und halte den Finger länger.',
    wall: 'Höhere Dächer brauchen einen langen Sprung.',
  } satisfies Record<Exclude<Death, 'hit'>, string>,
  hitTips: {
    over: 'Wisch früh genug nach unten. Du bleibst so lange unten, bis der Weg frei ist.',
    crow: 'Krähen fliegen auf Kopfhöhe. Wisch früh nach unten und rutsch unter ihnen durch.',
    barrel: 'Fässer rollen dir entgegen. Spring rechtzeitig drüber, Rutschen hilft hier nicht.',
    icicle: 'Eiszapfen stecken im Dach. Spring drüber, Rutschen hilft hier nicht.',
  } satisfies Record<HazardKind, string>,
  reached: (place: string) => `Du bist bis hierher gekommen: ${place}.`,
  bonus: 'Belohnungen',
  collected: 'Laternen gesammelt',
  newCats: 'Neue Katzen',
  dailyTitle: 'Route des Tages',
  dailyText: 'Eine Strecke für alle, nur mit Doppelsprung.',
  dailyBest: (n: number) => `Heute am weitesten: ${n} m`,
  dailyFirst: (n: number) => `Der erste Lauf des Tages bringt ${n} Laternen.`,
  dailyGo: 'Route laufen',
  running: 'Weiterlaufen',
  go: 'Loslaufen',
  missionsTitle: 'Aufträge',
  rank: (n: number) => `Rang ${n}`,
  rankText: (n: number) =>
    n === 1
      ? 'Noch ein Auftrag bis zum nächsten Rang.'
      : `Noch ${n} Aufträge bis zum nächsten Rang.`,
  mission: ({ what, span, goal }: Mission, places: readonly string[]) => {
    const n = goal.toLocaleString('de-DE');
    const once = span === 'once' ? ' in einem Lauf' : '';
    switch (what) {
      case 'metres':
        return span === 'once' ? `Lauf ${n} m weit` : `Lauf insgesamt ${n} m`;
      case 'lanterns':
        return `Sammle ${n} Laternen${once}`;
      case 'jumps':
        return `Spring ${n} Mal${once}`;
      case 'slides':
        return `Rutsch ${n} Mal${once}`;
      case 'bounces':
        return `Spring ${n} Mal von einer Markise ab${once}`;
      case 'highs':
        return `Lande ${n} Mal auf hohen Brettern oder Seilen${once}`;
      case 'cats':
        return `Besuche ${n} Dachkatzen${once}`;
      case 'place':
        return `Erreiche dieses Viertel: ${places[goal]}`;
      case 'daily':
        return goal === 1 ? 'Lauf die Route des Tages' : `Lauf ${n} Mal die Route des Tages`;
    }
  },
  progress: (value: number, goal: number) =>
    `${value.toLocaleString('de-DE')} von ${goal.toLocaleString('de-DE')}`,
  pays: (n: number) => `bringt ${n} Laternen`,
  startTitle: 'Startviertel',
  startText: 'Weiter hinten ist es von Anfang an schneller.',
  startAt: (place: string) => `Ab hier laufen: ${place}`,
  locked: 'noch nicht erreicht',
  skillsTitle: 'Künste',
  skills: {
    double: { name: 'Doppelsprung', text: 'Tippe in der Luft noch einmal.' },
    charm: { name: 'Glücksbringer', text: 'Rettet dich einmal in jedem Lauf.' },
    umbrella: { name: 'Regenschirm', text: 'Halte den Finger beim Fallen und schwebe.' },
    magnet: { name: 'Magnetstein', text: 'Zieht Laternen in deiner Nähe an.' },
  } satisfies Record<SkillId, { name: string; text: string }>,
  learned: 'gelernt',
  buy: (n: number) => `Für ${n} Laternen`,
  missing: (n: number) => (n === 1 ? 'Noch 1 Laterne' : `Noch ${n} Laternen`),
  clothesTitle: 'Kleiderschrank',
  outfits: {
    start: 'Dorfkind',
    baker: 'Bäcker',
    sailor: 'Matrose',
    gardener: 'Gärtnerin',
    sweep: 'Schornsteinfeger',
    forester: 'Försterin',
    catfriend: 'Katzenfreund',
    dyer: 'Färberin',
    pilot: 'Fliegerin',
    winter: 'Schneekind',
    shadow: 'Schatten',
    night: 'Nachtkatze',
    captain: 'Kapitänin',
    stars: 'Sternenläufer',
  } as Record<string, string>,
  wearing: 'angezogen',
  wear: 'Anziehen',
  take: 'Abholen',
  needsRank: (n: number) => `Ab Rang ${n}`,
  needsCats: (n: number) => `Ab ${n} Katzen`,
  catsTitle: 'Dachkatzen',
  catsText: 'Jedes Viertel hat drei. Sie sitzen gern weit oben.',
  catNames: [
    'Paprika',
    'Ruß',
    'Semmel',
    'Anker',
    'Sprotte',
    'Bootsmann',
    'Tinte',
    'Safran',
    'Zwirn',
    'Kreide',
    'Glocke',
    'Orgel',
    'Flocke',
    'Kufe',
    'Zimt',
    'Komet',
    'Messing',
    'Neumond',
  ],
  unknownCat: 'noch nicht gefunden',
  found: (n: number, of: number) => `${n} von ${of} gefunden`,
};

export type GameTexts = typeof de;

const en: GameTexts = {
  districts: ['Old Town', 'Harbour', 'Dyers’ Lane', 'Church Square', 'Winter Hill', 'Observatory'],
  again: 'in the morning',
  metres: (n) => `${n.toLocaleString('en-GB')} m`,
  lanterns: (n) => (n === 1 ? '1 lantern' : `${n.toLocaleString('en-GB')} lanterns`),
  lanternWord: 'Lanterns',
  jump: 'Jump',
  slide: 'Slide',
  area: 'Playing area. Space jumps, Arrow Down slides.',
  lessons: ['Tap to jump.', 'This gap is wide. Tap and hold.', 'Swipe down to slide through.'],
  lessonKeys: ['Space', 'Hold Space', 'Arrow Down'],
  lessonAgain: 'Once more.',
  lessonDone: 'You’ve got it. From now on every metre counts.',
  news: {
    block: 'A chimney. Jump over it or land on top.',
    over: 'Something hangs low here. Slide through.',
    barrel: 'A barrel rolls towards you. Jump over it.',
    crow: 'Crows fly at head height. Slide under them.',
    icicle: 'Icicles fall and stick in the roof. Jump over them.',
    awning: 'Run onto the awning, it throws you up.',
    loose: 'Loose boards only hold for a moment. Jump on quickly.',
    rope: 'Just keep running along the rope.',
    thin: 'You can jump onto high boards from below.',
    cat: 'A roof cat! Jump up to it.',
  },
  missionDone: (text) => `Task done: ${text}`,
  rescued: 'Your lucky charm saved you.',
  catFound: (name) => `You found ${name}.`,
  over: { fall: 'You fell', wall: 'You ran into a wall', hit: 'You got caught' },
  tips: {
    fall: 'Jump just before the edge and hold your finger longer.',
    wall: 'Higher roofs need a long jump.',
  },
  hitTips: {
    over: 'Swipe down early enough. You stay low until the way is clear.',
    crow: 'Crows fly at head height. Swipe down early and slide under them.',
    barrel: 'Barrels roll towards you. Jump over them in time, sliding does not help here.',
    icicle: 'Icicles stick in the roof. Jump over them, sliding does not help here.',
  },
  reached: (place) => `This is how far you got: ${place}.`,
  bonus: 'Rewards',
  collected: 'Lanterns collected',
  newCats: 'New cats',
  dailyTitle: 'Route of the day',
  dailyText: 'One course for everyone, double jump only.',
  dailyBest: (n) => `Furthest today: ${n} m`,
  dailyFirst: (n) => `The first run of the day brings ${n} lanterns.`,
  dailyGo: 'Run the route',
  running: 'Keep running',
  go: 'Start running',
  missionsTitle: 'Tasks',
  rank: (n) => `Rank ${n}`,
  rankText: (n) =>
    n === 1 ? 'One more task to the next rank.' : `${n} more tasks to the next rank.`,
  mission: ({ what, span, goal }, places) => {
    const n = goal.toLocaleString('en-GB');
    const once = span === 'once' ? ' in one run' : '';
    switch (what) {
      case 'metres':
        return span === 'once' ? `Run ${n} m` : `Run ${n} m in total`;
      case 'lanterns':
        return `Collect ${n} lanterns${once}`;
      case 'jumps':
        return `Jump ${n} times${once}`;
      case 'slides':
        return `Slide ${n} times${once}`;
      case 'bounces':
        return `Bounce off an awning ${n} times${once}`;
      case 'highs':
        return `Land on high boards or ropes ${n} times${once}`;
      case 'cats':
        return `Visit ${n} roof cats${once}`;
      case 'place':
        return `Reach this district: ${places[goal]}`;
      case 'daily':
        return goal === 1 ? 'Run the route of the day' : `Run the route of the day ${n} times`;
    }
  },
  progress: (value, goal) => `${value.toLocaleString('en-GB')} of ${goal.toLocaleString('en-GB')}`,
  pays: (n) => `brings ${n} lanterns`,
  startTitle: 'Starting district',
  startText: 'Further on it is faster right from the start.',
  startAt: (place) => `Run from here: ${place}`,
  locked: 'not reached yet',
  skillsTitle: 'Skills',
  skills: {
    double: { name: 'Double jump', text: 'Tap again while you are in the air.' },
    charm: { name: 'Lucky charm', text: 'Saves you once in every run.' },
    umbrella: { name: 'Umbrella', text: 'Hold your finger while falling to glide.' },
    magnet: { name: 'Lodestone', text: 'Pulls in lanterns close to you.' },
  },
  learned: 'learned',
  buy: (n) => `For ${n} lanterns`,
  missing: (n) => (n === 1 ? '1 lantern to go' : `${n} lanterns to go`),
  clothesTitle: 'Wardrobe',
  outfits: {
    start: 'Village kid',
    baker: 'Baker',
    sailor: 'Sailor',
    gardener: 'Gardener',
    sweep: 'Chimney sweep',
    forester: 'Forester',
    catfriend: 'Cat friend',
    dyer: 'Dyer',
    pilot: 'Pilot',
    winter: 'Snow kid',
    shadow: 'Shadow',
    night: 'Night cat',
    captain: 'Captain',
    stars: 'Star runner',
  },
  wearing: 'wearing',
  wear: 'Put on',
  take: 'Pick up',
  needsRank: (n) => `From rank ${n}`,
  needsCats: (n) => `From ${n} cats`,
  catsTitle: 'Roof cats',
  catsText: 'Every district has three. They like to sit high up.',
  catNames: [
    'Paprika',
    'Soot',
    'Crumpet',
    'Anchor',
    'Sprat',
    'Bosun',
    'Inky',
    'Saffron',
    'Thread',
    'Chalk',
    'Bell',
    'Organ',
    'Flake',
    'Skate',
    'Cinnamon',
    'Comet',
    'Brass',
    'New Moon',
  ],
  unknownCat: 'not found yet',
  found: (n, of) => `${n} of ${of} found`,
};

export const gameTexts: Record<Locale, GameTexts> = { de, en };
