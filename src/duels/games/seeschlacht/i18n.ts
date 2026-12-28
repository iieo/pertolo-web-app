import type { DuelTexts } from '../../kit/define';
import type { Locale } from '../../types';
import type { BeastId, BeastType, Status } from './beasts';

const texts: Record<Locale, DuelTexts> = {
  de: {
    goal: 'Stellt je drei Meerestiere auf und besiegt die drei Tiere der anderen Person.',
    steps: [
      'Jede Person wählt heimlich drei von 15 Tieren. Das erste schwimmt nach vorn, die anderen warten auf der Bank.',
      'In jeder Runde wählt ihr beide heimlich: eine von vier Attacken oder ein anderes Tier einwechseln.',
      'Dann läuft die Runde ab. Zuerst wird gewechselt, danach greift das schnellere Tier zuerst an.',
      'Achtet auf den Ring: Zahn knackt Panzer, Panzer schützt vor Blitz, Blitz fährt durch Welle, Welle spült Gift weg, Gift verdirbt den Biss. Stark macht anderthalbfachen Schaden.',
      'Hat ein Tier kein Leben mehr, kommt das nächste. Auf einem Handy gebt ihr es einmal pro Runde weiter.',
    ],
    win: 'Wer zuerst alle drei Tiere der anderen Person besiegt hat. Fallen die letzten beiden in derselben Runde, ist es unentschieden.',
    details: [
      {
        title: 'Stark und schwach',
        text: 'Es zählt die Art der Attacke und die Art des Tiers, das getroffen wird. Stark heißt 1,5 mal so viel Schaden, in die andere Richtung nur 0,7 mal. Auf jeder Attacke steht schon der Schaden gegen das Tier, das gerade vorn ist.',
      },
      {
        title: 'Effekte',
        text: 'Vergiftet: verliert am Ende jeder Runde 9 Leben. Gelähmt: ist als Letztes dran. Geblendet: Attacken machen 40 % weniger Schaden. Angeknackst: bekommt 30 % mehr Schaden. Ein Effekt wirkt sofort und dann noch drei weitere Runden, ein neuer ersetzt den alten. Auf der Bank geht er weg.',
      },
      {
        title: 'Decken, Laden, Ausruhen',
        text: 'Wer sich deckt, bekommt in dieser Runde nur 40 % Schaden und keinen Effekt. Wer auflädt, trifft beim nächsten Angriff 60 % härter. Wer sich ausruht, bekommt Leben zurück und wird den Effekt los.',
      },
      {
        title: 'Blitzschnelle Attacken',
        text: 'Attacken mit dem Wort „zuerst“ kommen vor allen normalen Attacken, egal wie schnell die Tiere sind.',
      },
      {
        title: 'Sturm',
        text: 'Ab Runde 20 kommt ein Sturm auf. Am Ende jeder Runde verlieren dann beide vorderen Tiere Leben, jede Runde mehr. So endet jedes Spiel.',
      },
    ],
    options: {
      team: { label: 'Tiere', values: { pick: 'Selbst wählen', random: 'Austeilen' } },
    },
    errors: {
      twice: 'Jedes Tier darf nur einmal in dein Team.',
      alreadyIn: 'Dieses Tier ist schon vorn.',
      fainted: 'Dieses Tier hat kein Leben mehr.',
      usedUp: 'Diese Attacke ist aufgebraucht.',
    },
  },
  en: {
    goal: 'Each of you sends out three sea animals. Beat the three animals of the other person.',
    steps: [
      'Each person secretly picks three of 15 animals. The first one swims to the front, the others wait on the bench.',
      'Every round you both choose in secret: one of four attacks, or switching to another animal.',
      'Then the round plays out. Switches come first, after that the faster animal attacks first.',
      'Mind the ring: Jaw cracks Shell, Shell keeps out Spark, Spark runs through Wave, Wave washes away Venom, Venom spoils the bite of Jaw. Strong means one and a half times the damage.',
      'When an animal has no life left, the next one comes in. On one phone you pass it on once per round.',
    ],
    win: 'Whoever beats all three animals of the other person first. If the last two fall in the same round, it’s a draw.',
    details: [
      {
        title: 'Strong and weak',
        text: 'What counts is the type of the attack and the type of the animal that is hit. Strong means 1.5 times the damage, the other way round it’s only 0.7 times. Every attack already shows its damage against the animal in front.',
      },
      {
        title: 'Effects',
        text: 'Poisoned: loses 9 life at the end of every round. Numb: acts last. Blinded: attacks do 40% less damage. Cracked: takes 30% more damage. An effect starts at once and stays for three more rounds, a new one replaces the old one. On the bench it goes away.',
      },
      {
        title: 'Guard, charge, rest',
        text: 'Whoever guards takes only 40% damage this round and no effect. Whoever charges hits 60% harder with the next attack. Whoever rests gets life back and loses the effect.',
      },
      {
        title: 'Quick attacks',
        text: 'Attacks with the word “first” come before all normal attacks, no matter how fast the animals are.',
      },
      {
        title: 'Storm',
        text: 'From round 20 a storm rises. At the end of every round both animals in front lose life, more each round. That way every game ends.',
      },
    ],
    options: {
      team: { label: 'Animals', values: { pick: 'Pick yourself', random: 'Deal them' } },
    },
    errors: {
      twice: 'Each animal can only be in your team once.',
      alreadyIn: 'This animal is already in front.',
      fainted: 'This animal has no life left.',
      usedUp: 'This attack is used up.',
    },
  },
};

export default texts;

const beastsDe: Record<BeastId, string> = {
  shark: 'Weißer Hai',
  moray: 'Muräne',
  orca: 'Orca',
  crab: 'Krabbe',
  turtle: 'Schildkröte',
  nautilus: 'Nautilus',
  ray: 'Zitterrochen',
  angler: 'Anglerfisch',
  squid: 'Leuchtkalmar',
  dolphin: 'Delfin',
  whale: 'Blauwal',
  octopus: 'Krake',
  jelly: 'Qualle',
  puffer: 'Kugelfisch',
  lionfish: 'Feuerfisch',
};

const beastsEn: Record<BeastId, string> = {
  shark: 'White shark',
  moray: 'Moray eel',
  orca: 'Orca',
  crab: 'Crab',
  turtle: 'Sea turtle',
  nautilus: 'Nautilus',
  ray: 'Electric ray',
  angler: 'Anglerfish',
  squid: 'Firefly squid',
  dolphin: 'Dolphin',
  whale: 'Blue whale',
  octopus: 'Octopus',
  jelly: 'Jellyfish',
  puffer: 'Pufferfish',
  lionfish: 'Lionfish',
};

const attacksDe: Record<string, string> = {
  bite: 'Kräftiger Biss',
  tear: 'Zerreißen',
  ram: 'Rammstoß',
  scent: 'Witterung',
  dart: 'Zuschnappen',
  secondJaw: 'Zweiter Kiefer',
  slime: 'Giftschleim',
  den: 'Felsspalte',
  grab: 'Packen',
  surge: 'Wellenwand',
  tailSlap: 'Schwanzhieb',
  echo: 'Echolot',
  claw: 'Schwere Schere',
  pinch: 'Kneifen',
  sideStep: 'Seitenhieb',
  dig: 'Eingraben',
  shellBump: 'Panzerstoß',
  beak: 'Schnabelbiss',
  tuckIn: 'Einziehen',
  rest: 'Nickerchen',
  spiral: 'Spiralstoß',
  jet: 'Rückstoß',
  grip: 'Klammern',
  chamber: 'Luftkammer',
  shock: 'Stromstoß',
  numb: 'Kribbeln',
  finSlap: 'Flossenschlag',
  loadUp: 'Aufladen',
  flash: 'Grelle Laterne',
  lure: 'Lockendes Licht',
  bigMouth: 'Großes Maul',
  lurk: 'Lauern',
  lightBurst: 'Funkenregen',
  glare: 'Blendlicht',
  kickBack: 'Wasserdüse',
  fade: 'Verblassen',
  surf: 'Wellenritt',
  click: 'Klicklaute',
  snout: 'Schnauzenstoß',
  breathe: 'Luft holen',
  flood: 'Flutwelle',
  fluke: 'Fluke',
  bellyFlop: 'Bauchplatscher',
  song: 'Walgesang',
  waterJet: 'Wasserstrahl',
  ink: 'Tintenwolke',
  hug: 'Umschlingen',
  camouflage: 'Tarnung',
  burn: 'Brennen',
  threads: 'Nesselfäden',
  glow: 'Nachtleuchten',
  drift: 'Treiben lassen',
  toxin: 'Starkes Gift',
  nerve: 'Nervengift',
  spikes: 'Stachelkugel',
  puffUp: 'Aufblasen',
  finRays: 'Giftstrahlen',
  sting: 'Stich',
  snap: 'Schnapper',
  fanOut: 'Fächer spreizen',
};

const attacksEn: Record<string, string> = {
  bite: 'Mighty bite',
  tear: 'Tear',
  ram: 'Ram',
  scent: 'Scent',
  dart: 'Quick snap',
  secondJaw: 'Second jaw',
  slime: 'Toxic slime',
  den: 'Rock crevice',
  grab: 'Grab',
  surge: 'Wall of water',
  tailSlap: 'Tail slap',
  echo: 'Sonar',
  claw: 'Heavy claw',
  pinch: 'Pinch',
  sideStep: 'Side swipe',
  dig: 'Dig in',
  shellBump: 'Shell bump',
  beak: 'Beak bite',
  tuckIn: 'Tuck in',
  rest: 'Nap',
  spiral: 'Spiral bash',
  jet: 'Jet push',
  grip: 'Clamp',
  chamber: 'Air chamber',
  shock: 'Shock',
  numb: 'Tingle',
  finSlap: 'Fin slap',
  loadUp: 'Load up',
  flash: 'Bright lantern',
  lure: 'Luring light',
  bigMouth: 'Big mouth',
  lurk: 'Lurk',
  lightBurst: 'Shower of sparks',
  glare: 'Glare',
  kickBack: 'Water nozzle',
  fade: 'Fade',
  surf: 'Surf',
  click: 'Clicks',
  snout: 'Snout bump',
  breathe: 'Take a breath',
  flood: 'Flood wave',
  fluke: 'Fluke',
  bellyFlop: 'Belly flop',
  song: 'Whale song',
  waterJet: 'Water jet',
  ink: 'Ink cloud',
  hug: 'Tight hug',
  camouflage: 'Camouflage',
  burn: 'Burn',
  threads: 'Stinging threads',
  glow: 'Night glow',
  drift: 'Drift',
  toxin: 'Strong toxin',
  nerve: 'Nerve toxin',
  spikes: 'Ball of spikes',
  puffUp: 'Puff up',
  finRays: 'Venom rays',
  sting: 'Sting',
  snap: 'Snap',
  fanOut: 'Fan out',
};

export interface SeaTexts {
  beasts: Record<BeastId, string>;
  attacks: Record<string, string>;
  types: Record<BeastType, string>;
  /** Why this type is strong against the next one. */
  why: Record<BeastType, string>;
  statuses: Record<Status, string>;
  statusHelp: Record<Status, string>;
  strong: string;
  weak: string;
  first: string;
  life: string;
  speed: string;
  damage: (n: number) => string;
  puts: Record<Status, string>;
  guards: string;
  charges: string;
  heals: (n: number) => string;
  recoil: (n: number) => string;
  usesLeft: (n: number) => string;
  usedUp: string;
  charged: string;
  /** Which type it cracks and which one it fears. */
  matchup: (strong: string, weak: string) => string;
  pickTitle: string;
  slot: (n: number) => string;
  slotFree: string;
  add: string;
  remove: string;
  full: string;
  shuffle: string;
  done: string;
  teamReady: string;
  yourTeam: string;
  ask: (beast: string) => string;
  askReplace: string;
  waiting: string;
  chosenAttack: (name: string) => string;
  chosenSwitch: (name: string) => string;
  go: string;
  send: string;
  bench: string;
  fainted: string;
  fighterAt: (beast: string, who: string, life: number, max: number) => string;
  ringTitle: string;
  ringHelp: string;
  ringSay: string;
  effectsTitle: string;
  roundTitle: string;
  readRound: string;
  nothingYet: string;
  skip: string;
  close: string;
  round: (n: number) => string;
  storm: string;
  status: {
    pick: string;
    choose: (round: number) => string;
    otherReady: (name: string) => string;
    replace: string;
  };
  say: {
    enter: (beast: string) => string;
    switched: (from: string, to: string) => string;
    attack: (beast: string, attack: string, damage: number) => string;
    strong: string;
    weak: string;
    guarded: string;
    guards: (beast: string, attack: string) => string;
    charges: (beast: string, attack: string) => string;
    heals: (beast: string, attack: string, healed: number) => string;
    status: Record<Status, (beast: string) => string>;
    over: Record<Status, (beast: string) => string>;
    poison: (beast: string, damage: number) => string;
    recoil: (beast: string, damage: number) => string;
    storm: (beast: string, damage: number) => string;
    faint: (beast: string) => string;
  };
}

export const seaTexts: Record<Locale, SeaTexts> = {
  de: {
    beasts: beastsDe,
    attacks: attacksDe,
    types: { jaw: 'Zahn', shell: 'Panzer', spark: 'Blitz', wave: 'Welle', venom: 'Gift' },
    why: {
      jaw: 'Zahn knackt Panzer.',
      shell: 'Panzer schützt vor Blitz.',
      spark: 'Blitz fährt durch Welle.',
      wave: 'Welle spült Gift weg.',
      venom: 'Gift verdirbt den Biss von Zahn.',
    },
    statuses: {
      poison: 'Vergiftet',
      slow: 'Gelähmt',
      blind: 'Geblendet',
      crack: 'Angeknackst',
    },
    statusHelp: {
      poison: 'verliert am Ende jeder Runde 9 Leben',
      slow: 'ist als Letztes dran',
      blind: 'Attacken machen 40 % weniger Schaden',
      crack: 'bekommt 30 % mehr Schaden',
    },
    strong: 'stark',
    weak: 'schwach',
    first: 'zuerst',
    life: 'Leben',
    speed: 'Tempo',
    damage: (n) => `${n} Schaden`,
    puts: { poison: 'vergiftet', slow: 'lähmt', blind: 'blendet', crack: 'knackt an' },
    guards: 'deckt sich: nur 40 % Schaden',
    charges: 'nächster Angriff 60 % stärker',
    heals: (n) => `heilt ${n} und Effekte`,
    recoil: (n) => `kostet selbst ${n} Leben`,
    usesLeft: (n) => `noch ${n}`,
    usedUp: 'aufgebraucht',
    charged: 'Aufgeladen',
    matchup: (strong, weak) => `Greift stark gegen ${strong} an. Nimm dich vor ${weak} in Acht.`,
    pickTitle: 'Wähl drei Tiere',
    slot: (n) => (n === 0 ? 'Fängt an' : 'Bank'),
    slotFree: 'frei',
    add: 'Ins Team',
    remove: 'Raus',
    full: 'Team ist voll',
    shuffle: 'Zufall',
    done: 'Fertig',
    teamReady: 'Dein Team steht. Die andere Person wählt noch.',
    yourTeam: 'Dein Team',
    ask: (beast) => `${beast}: Attacke oder Wechsel?`,
    askReplace: 'Wer schwimmt nach vorn?',
    waiting: 'Gewählt. Die andere Person ist noch dran.',
    chosenAttack: (name) => `Deine Wahl: ${name}`,
    chosenSwitch: (name) => `Deine Wahl: ${name} kommt`,
    go: 'Los',
    send: 'Rein',
    bench: 'Bank',
    fainted: 'besiegt',
    fighterAt: (beast, who, life, max) => `${beast} von ${who}, ${life} von ${max} Leben. Details`,
    ringTitle: 'Wer schlägt wen?',
    ringHelp:
      'Jede Art ist stark gegen die nächste im Ring: 1,5 mal so viel Schaden. Andersherum ist sie schwach: 0,7 mal.',
    ringSay:
      'Zahn schlägt Panzer, Panzer schlägt Blitz, Blitz schlägt Welle, Welle schlägt Gift, Gift schlägt Zahn. Mehr dazu',
    effectsTitle: 'Effekte: sofort und noch drei Runden',
    roundTitle: 'Was gerade passiert ist',
    readRound: 'Nachlesen',
    nothingYet: 'Noch ist nichts passiert.',
    skip: 'Überspringen',
    close: 'Zurück zum Kampf',
    round: (n) => `Runde ${n}`,
    storm: 'Sturm',
    status: {
      pick: 'Wähl heimlich drei Tiere',
      choose: (round) => `Runde ${round}: Wähl heimlich`,
      otherReady: (name) => `${name} hat schon gewählt`,
      replace: 'Schick ein neues Tier nach vorn',
    },
    say: {
      enter: (beast) => `${beast} schwimmt nach vorn.`,
      switched: (from, to) => `${from} zieht sich zurück. ${to} kommt.`,
      attack: (beast, attack, damage) => `${beast}: ${attack}, ${damage} Schaden.`,
      strong: 'Das war stark!',
      weak: 'Eher schwach.',
      guarded: 'Gut gedeckt.',
      guards: (beast, attack) => `${beast}: ${attack}. Deckt sich.`,
      charges: (beast, attack) => `${beast}: ${attack}. Der nächste Angriff wird stärker.`,
      heals: (beast, attack, healed) => `${beast}: ${attack}. Plus ${healed} Leben.`,
      status: {
        poison: (beast) => `${beast} ist vergiftet.`,
        slow: (beast) => `${beast} ist gelähmt.`,
        blind: (beast) => `${beast} ist geblendet.`,
        crack: (beast) => `${beast} ist angeknackst.`,
      },
      over: {
        poison: (beast) => `${beast} ist nicht mehr vergiftet.`,
        slow: (beast) => `${beast} ist nicht mehr gelähmt.`,
        blind: (beast) => `${beast} sieht wieder klar.`,
        crack: (beast) => `${beast} ist wieder heil.`,
      },
      poison: (beast, damage) => `Das Gift kostet ${beast} ${damage} Leben.`,
      recoil: (beast, damage) => `${beast} verletzt sich dabei: ${damage} Schaden.`,
      storm: (beast, damage) => `Der Sturm trifft ${beast}: ${damage} Schaden.`,
      faint: (beast) => `${beast} ist besiegt!`,
    },
  },
  en: {
    beasts: beastsEn,
    attacks: attacksEn,
    types: { jaw: 'Jaw', shell: 'Shell', spark: 'Spark', wave: 'Wave', venom: 'Venom' },
    why: {
      jaw: 'Jaw cracks Shell.',
      shell: 'Shell keeps out Spark.',
      spark: 'Spark runs through Wave.',
      wave: 'Wave washes away Venom.',
      venom: 'Venom spoils the bite of Jaw.',
    },
    statuses: { poison: 'Poisoned', slow: 'Numb', blind: 'Blinded', crack: 'Cracked' },
    statusHelp: {
      poison: 'loses 9 life at the end of every round',
      slow: 'acts last',
      blind: 'attacks do 40% less damage',
      crack: 'takes 30% more damage',
    },
    strong: 'strong',
    weak: 'weak',
    first: 'first',
    life: 'Life',
    speed: 'Speed',
    damage: (n) => `${n} damage`,
    puts: { poison: 'poisons', slow: 'numbs', blind: 'blinds', crack: 'cracks' },
    guards: 'guards: only 40% damage',
    charges: 'next attack 60% stronger',
    heals: (n) => `heals ${n} and effects`,
    recoil: (n) => `costs ${n} life itself`,
    usesLeft: (n) => `${n} left`,
    usedUp: 'used up',
    charged: 'Charged',
    matchup: (strong, weak) => `Attacks strongly against ${strong}. Beware of ${weak}.`,
    pickTitle: 'Pick three animals',
    slot: (n) => (n === 0 ? 'Starts' : 'Bench'),
    slotFree: 'free',
    add: 'Add to team',
    remove: 'Remove',
    full: 'Team is full',
    shuffle: 'Random',
    done: 'Done',
    teamReady: 'Your team is ready. The other person is still picking.',
    yourTeam: 'Your team',
    ask: (beast) => `${beast}: attack or switch?`,
    askReplace: 'Who swims to the front?',
    waiting: 'Chosen. The other person is still thinking.',
    chosenAttack: (name) => `Your choice: ${name}`,
    chosenSwitch: (name) => `Your choice: ${name} comes in`,
    go: 'Go',
    send: 'Send in',
    bench: 'Bench',
    fainted: 'beaten',
    fighterAt: (beast, who, life, max) => `${beast} of ${who}, ${life} of ${max} life. Details`,
    ringTitle: 'Who beats whom?',
    ringHelp:
      'Each type is strong against the next one in the ring: 1.5 times the damage. The other way round it is weak: 0.7 times.',
    ringSay:
      'Jaw beats Shell, Shell beats Spark, Spark beats Wave, Wave beats Venom, Venom beats Jaw. More',
    effectsTitle: 'Effects: at once and three more rounds',
    roundTitle: 'What just happened',
    readRound: 'Read again',
    nothingYet: 'Nothing has happened yet.',
    skip: 'Skip',
    close: 'Back to the fight',
    round: (n) => `Round ${n}`,
    storm: 'Storm',
    status: {
      pick: 'Secretly pick three animals',
      choose: (round) => `Round ${round}: choose in secret`,
      otherReady: (name) => `${name} has already chosen`,
      replace: 'Send another animal to the front',
    },
    say: {
      enter: (beast) => `${beast} swims to the front.`,
      switched: (from, to) => `${from} pulls back. ${to} comes in.`,
      attack: (beast, attack, damage) => `${beast}: ${attack}, ${damage} damage.`,
      strong: 'That was strong!',
      weak: 'Rather weak.',
      guarded: 'Well guarded.',
      guards: (beast, attack) => `${beast}: ${attack}. Guards.`,
      charges: (beast, attack) => `${beast}: ${attack}. The next attack gets stronger.`,
      heals: (beast, attack, healed) => `${beast}: ${attack}. Plus ${healed} life.`,
      status: {
        poison: (beast) => `${beast} is poisoned.`,
        slow: (beast) => `${beast} is numb.`,
        blind: (beast) => `${beast} is blinded.`,
        crack: (beast) => `${beast} is cracked.`,
      },
      over: {
        poison: (beast) => `${beast} is no longer poisoned.`,
        slow: (beast) => `${beast} is no longer numb.`,
        blind: (beast) => `${beast} can see again.`,
        crack: (beast) => `${beast} is whole again.`,
      },
      poison: (beast, damage) => `The venom costs ${beast} ${damage} life.`,
      recoil: (beast, damage) => `${beast} gets hurt too: ${damage} damage.`,
      storm: (beast, damage) => `The storm hits ${beast}: ${damage} damage.`,
      faint: (beast) => `${beast} is beaten!`,
    },
  },
};
