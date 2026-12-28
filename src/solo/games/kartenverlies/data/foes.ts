import type { CardId, Status, Text } from './types';

export type FoeEffect =
  | { k: 'hit'; n: number; times?: number }
  | { k: 'guard'; n: number; to?: 'allies' }
  | { k: 'give'; s: Status; n: number; to: 'me' | 'self' | 'allies' }
  | { k: 'light'; n: number }
  /** Eats light and turns every point into guard. */
  | { k: 'devour'; n: number; guard: number }
  | { k: 'add'; card: CardId; n: number; to: 'draw' | 'discard' }
  | { k: 'summon'; id: FoeId; n: number }
  | { k: 'heal'; n: number }
  | { k: 'wait' };

export type FoeId = string;
export type MoveId = string;

/** Moves in a fixed order, or drawn by weight and never more than twice in a row. */
export interface Plan {
  first?: readonly MoveId[];
  loop?: readonly MoveId[];
  mix?: Readonly<Record<MoveId, number>>;
}

export interface FoeDef {
  name: Text;
  hp: readonly [number, number];
  kind?: 'elite' | 'boss' | 'moth';
  start?: Partial<Record<Status, number>>;
  /** Light changes nothing for its hits. */
  blind?: boolean;
  moves: Readonly<Record<MoveId, readonly FoeEffect[]>>;
  plan: Plan;
  /** Another plan once half of the life is gone. */
  half?: Plan;
  /** Tip for the collection book. */
  tip: Text;
}

const hit = (n: number, times?: number): FoeEffect =>
  times === undefined ? { k: 'hit', n } : { k: 'hit', n, times };
const guard = (n: number): FoeEffect => ({ k: 'guard', n });
const you = (s: Status, n: number): FoeEffect => ({ k: 'give', s, n, to: 'me' });
const self = (s: Status, n: number): FoeEffect => ({ k: 'give', s, n, to: 'self' });
const allies = (s: Status, n: number): FoeEffect => ({ k: 'give', s, n, to: 'allies' });
const light = (n: number): FoeEffect => ({ k: 'light', n });
const junk = (card: CardId, n: number, to: 'draw' | 'discard' = 'discard'): FoeEffect => ({
  k: 'add',
  card,
  n,
  to,
});
const summon = (id: FoeId, n = 1): FoeEffect => ({ k: 'summon', id, n });

export const FOES: Record<FoeId, FoeDef> = {
  moth: {
    name: { de: 'Lichtmotte', en: 'Light Moth' },
    hp: [9, 12],
    kind: 'moth',
    moves: { sip: [hit(3), light(-1)] },
    plan: { loop: ['sip'] },
    tip: {
      de: 'Kommt, wenn du zu lange im Hellen bleibst.',
      en: 'Comes when you stay in bright light for too long.',
    },
  },

  // Chapter 1, the cellars
  rat: {
    name: { de: 'Kellerratte', en: 'Cellar Rat' },
    hp: [13, 17],
    moves: { bite: [hit(6)], gnaw: [hit(3), you('crack', 1)] },
    plan: { mix: { bite: 3, gnaw: 2 } },
    tip: {
      de: 'Kommt selten allein. Besieg eine nach der anderen.',
      en: 'Rarely comes alone. Beat them one by one.',
    },
  },
  slug: {
    name: { de: 'Rußschnecke', en: 'Soot Snail' },
    hp: [27, 31],
    moves: { slime: [hit(5), junk('soot', 1)], ram: [hit(9)] },
    plan: { loop: ['slime', 'ram'] },
    tip: {
      de: 'Ihr Ruß verstopft dein Deck. Beeil dich.',
      en: 'Its soot clogs your deck. Be quick.',
    },
  },
  barrel: {
    name: { de: 'Fassgeist', en: 'Barrel Ghost' },
    hp: [30, 35],
    moves: { roll: [hit(11)], hide: [guard(8), self('might', 1)], bump: [hit(6), guard(5)] },
    plan: { loop: ['bump', 'hide', 'roll'] },
    tip: { de: 'Duckt sich, bevor es losrollt.', en: 'It ducks before it starts rolling.' },
  },
  spider: {
    name: { de: 'Kellerspinne', en: 'Cellar Spider' },
    hp: [21, 25],
    moves: { web: [hit(4), you('weary', 1)], bite: [hit(4, 2)] },
    plan: { mix: { web: 2, bite: 3 } },
    tip: { de: 'Ihr Netz macht dich müde.', en: 'Its web makes you weary.' },
  },
  bat: {
    name: { de: 'Stollenfledermaus', en: 'Tunnel Bat' },
    hp: [15, 18],
    moves: { flap: [hit(4), light(-2)], dive: [hit(7)] },
    plan: { mix: { flap: 1, dive: 1 } },
    tip: { de: 'Ihr Flügelschlag löscht Licht.', en: 'Its wings put out your light.' },
  },
  root: {
    name: { de: 'Wurzelkerl', en: 'Root Fellow' },
    hp: [36, 41],
    moves: { grow: [self('rage', 2)], whip: [hit(6)], stomp: [hit(5), guard(4)] },
    plan: { first: ['grow'], loop: ['whip', 'stomp'] },
    tip: {
      de: 'Wird in jeder Runde stärker. Warten hilft nicht.',
      en: 'Grows stronger every turn. Waiting does not help.',
    },
  },
  cellarer: {
    name: { de: 'Kellermeister', en: 'The Cellarer' },
    hp: [72, 78],
    kind: 'elite',
    moves: {
      tap: [hit(7), you('brittle', 2)],
      swing: [hit(14)],
      drink: [self('might', 2), guard(8)],
    },
    plan: { loop: ['tap', 'swing', 'drink', 'swing'] },
    tip: { de: 'Nach jedem Schluck schlägt er härter.', en: 'Every sip makes him hit harder.' },
  },
  ratQueen: {
    name: { de: 'Rattenkönigin', en: 'Rat Queen' },
    hp: [58, 64],
    kind: 'elite',
    moves: { call: [summon('rat')], claw: [hit(5, 2)], order: [allies('might', 2), guard(6)] },
    plan: { first: ['call'], loop: ['claw', 'order', 'claw', 'call'] },
    tip: { de: 'Ruft Ratten, solange Platz ist.', en: 'Calls rats as long as there is room.' },
  },
  oldWall: {
    name: { de: 'Die Alte Mauer', en: 'The Old Wall' },
    hp: [118, 118],
    kind: 'boss',
    start: { masonry: 5 },
    moves: {
      crush: [hit(15)],
      dust: [hit(6), you('brittle', 2), junk('soot', 1)],
      brace: [guard(12), self('might', 1)],
      fall: [hit(6, 3)],
    },
    plan: { loop: ['dust', 'crush', 'brace'] },
    half: { first: ['fall'], loop: ['crush', 'dust', 'fall'] },
    tip: {
      de: 'Treffer, die ihr Leben kosten, brechen Steine aus dem Mauerwerk.',
      en: 'Hits that cost her life break stones out of the masonry.',
    },
  },
  chest: {
    name: { de: 'Die Hungrige Truhe', en: 'The Hungry Chest' },
    hp: [118, 118],
    kind: 'boss',
    moves: {
      snap: [hit(12)],
      chew: [hit(5, 2), light(-2)],
      swallow: [{ k: 'devour', n: 3, guard: 4 }, you('weary', 1)],
      lure: [{ k: 'wait' }],
      gulp: [hit(26)],
    },
    plan: { loop: ['snap', 'swallow', 'chew', 'lure', 'gulp'] },
    tip: {
      de: 'Hält sie still, kommt danach ein sehr großer Bissen.',
      en: 'When it keeps still, a very big bite comes next.',
    },
  },

  // Chapter 2, the cisterns
  toad: {
    name: { de: 'Brunnenunke', en: 'Well Toad' },
    hp: [46, 52],
    moves: {
      tongue: [hit(10), you('weary', 1)],
      croak: [allies('might', 2), guard(6)],
      leap: [hit(14)],
    },
    plan: { loop: ['tongue', 'leap', 'croak'] },
    tip: { de: 'Ihr Quaken macht allen Mut.', en: 'Its croaking cheers everybody up.' },
  },
  eel: {
    name: { de: 'Glimmaal', en: 'Glow Eel' },
    hp: [38, 43],
    moves: { shock: [hit(5, 3)], glow: [light(3), hit(6)], coil: [guard(9), you('crack', 2)] },
    plan: { mix: { shock: 3, glow: 2, coil: 2 } },
    tip: {
      de: 'Macht es heller, als dir lieb ist.',
      en: 'Makes things brighter than you would like.',
    },
  },
  capKeeper: {
    name: { de: 'Pilzhüter', en: 'Cap Keeper' },
    hp: [50, 56],
    start: { mend: 3 },
    moves: { spores: [you('brittle', 2), hit(7)], butt: [hit(13)] },
    plan: { loop: ['spores', 'butt', 'butt'] },
    tip: { de: 'Wächst nach. Glut kommt dagegen an.', en: 'Grows back. Embers keep up with it.' },
  },
  drowned: {
    name: { de: 'Nasser Wächter', en: 'Drowned Guard' },
    hp: [54, 60],
    moves: { spear: [hit(15)], shield: [guard(14)], thrust: [hit(9), guard(7)] },
    plan: { loop: ['thrust', 'spear', 'shield'] },
    tip: { de: 'Schlag zu, wenn der Schild unten ist.', en: 'Strike when the shield is down.' },
  },
  jelly: {
    name: { de: 'Laternenqualle', en: 'Lantern Jelly' },
    hp: [30, 34],
    start: { thorns: 3 },
    moves: { sting: [hit(8)], pulse: [light(-2), you('crack', 1), hit(4)] },
    plan: { mix: { sting: 3, pulse: 2 } },
    tip: {
      de: 'Jeder Treffer brennt zurück. Wenige große Hiebe sind besser.',
      en: 'Every hit stings back. A few big blows are better.',
    },
  },
  crab: {
    name: { de: 'Schachtkrebs', en: 'Shaft Crab' },
    hp: [40, 46],
    start: { masonry: 6 },
    moves: { pinch: [hit(7, 2)], dig: [guard(8), self('might', 2)] },
    plan: { loop: ['pinch', 'dig', 'pinch'] },
    tip: { de: 'Der Panzer platzt Treffer für Treffer.', en: 'Its shell cracks hit by hit.' },
  },
  sluice: {
    name: { de: 'Schleusenwärterin', en: 'Sluice Keeper' },
    hp: [118, 126],
    kind: 'elite',
    moves: {
      open: [light(-4), you('brittle', 2), guard(10)],
      wave: [hit(9, 2)],
      hook: [hit(20)],
    },
    plan: { loop: ['open', 'wave', 'hook'] },
    tip: {
      de: 'Erst kommt das Wasser, dann der Haken.',
      en: 'First comes the water, then the hook.',
    },
  },
  pike: {
    name: { de: 'Blinder Hecht', en: 'Blind Pike' },
    hp: [108, 116],
    kind: 'elite',
    blind: true,
    moves: {
      dart: [hit(12)],
      bite: [hit(17), you('crack', 1)],
      circle: [self('might', 3), guard(8)],
    },
    plan: { loop: ['dart', 'bite', 'circle'] },
    tip: {
      de: 'Blind. Dunkelheit schützt dich nicht, Licht verrät dich nicht.',
      en: 'Blind. Darkness does not protect you, light does not betray you.',
    },
  },
  mothMother: {
    name: { de: 'Mutter der Motten', en: 'Mother of Moths' },
    hp: [205, 205],
    kind: 'boss',
    moves: {
      brood: [summon('moth', 2), guard(10)],
      dust: [you('weary', 2), hit(9)],
      wings: [hit(7, 3)],
      feast: [{ k: 'devour', n: 4, guard: 5 }, self('might', 2)],
    },
    plan: { loop: ['brood', 'wings', 'dust', 'feast', 'wings'] },
    tip: {
      de: 'Lebt von deinem Licht. Im Dunkeln wird sie nicht satt.',
      en: 'Lives on your light. In the dark she goes hungry.',
    },
  },
  undertow: {
    name: { de: 'Der Unterstrom', en: 'The Undertow' },
    hp: [188, 188],
    kind: 'boss',
    moves: {
      pull: [hit(12), junk('splinter', 2)],
      squeeze: [hit(4, 4)],
      dive: [guard(20), self('might', 2)],
      surge: [hit(20)],
    },
    plan: { loop: ['pull', 'squeeze', 'dive', 'surge'] },
    half: { first: ['dive'], loop: ['surge', 'squeeze', 'pull'] },
    tip: {
      de: 'Taucht er ab, folgt eine Welle.',
      en: 'When it dives, a wave follows.',
    },
  },

  // Chapter 3, the cold forge
  slagHound: {
    name: { de: 'Schlackenhund', en: 'Slag Hound' },
    hp: [58, 64],
    moves: { maul: [hit(9, 2)], breathe: [you('burn', 5), light(2)], howl: [allies('might', 2)] },
    plan: { loop: ['breathe', 'maul', 'howl', 'maul'] },
    tip: { de: 'Sein Atem brennt lange nach.', en: 'Its breath keeps burning.' },
  },
  armour: {
    name: { de: 'Leere Rüstung', en: 'Hollow Armour' },
    hp: [70, 78],
    start: { masonry: 8 },
    moves: {
      cleave: [hit(20)],
      guard: [guard(16), self('might', 2)],
      jab: [hit(12), you('crack', 1)],
    },
    plan: { loop: ['jab', 'cleave', 'guard'] },
    tip: {
      de: 'Innen ist niemand. Zu Hause ist sie trotzdem.',
      en: 'Nobody is inside. It is home all the same.',
    },
  },
  monk: {
    name: { de: 'Wachsmönch', en: 'Wax Monk' },
    hp: [52, 58],
    moves: {
      hymn: [allies('might', 2), { k: 'guard', n: 8, to: 'allies' }],
      drip: [hit(9), junk('soot', 2)],
      burn: [hit(6), you('burn', 4)],
    },
    plan: { loop: ['drip', 'hymn', 'burn'] },
    tip: { de: 'Sing ihn zuerst zur Ruhe.', en: 'Put him to rest first.' },
  },
  shade: {
    name: { de: 'Namenloser Schatten', en: 'Nameless Shade' },
    hp: [48, 54],
    start: { veil: 2 },
    moves: {
      touch: [hit(13), light(-2)],
      fade: [self('veil', 2), you('weary', 2)],
      reach: [hit(18)],
    },
    plan: { loop: ['touch', 'reach', 'fade'] },
    tip: {
      de: 'Der Schleier halbiert Treffer. Kleine Hiebe reißen ihn weg.',
      en: 'The veil halves hits. Small blows tear it away.',
    },
  },
  anvilImp: {
    name: { de: 'Ambosswicht', en: 'Anvil Imp' },
    hp: [36, 42],
    moves: { hammer: [hit(8), self('might', 1)], toss: [hit(11)], forge: [allies('might', 3)] },
    plan: { mix: { hammer: 3, toss: 2, forge: 1 } },
    tip: { de: 'Schmiedet, bis es wehtut.', en: 'Keeps forging until it hurts.' },
  },
  wallEye: {
    name: { de: 'Wandauge', en: 'Wall Eye' },
    hp: [64, 70],
    moves: {
      stare: [you('crack', 2), you('brittle', 1)],
      charge: [{ k: 'wait' }],
      ray: [hit(30)],
      blink: [hit(12)],
    },
    plan: { loop: ['blink', 'stare', 'charge', 'ray'] },
    tip: {
      de: 'Wenn es sich sammelt, brauchst du Schutz.',
      en: 'When it gathers itself, you need guard.',
    },
  },
  coldSmith: {
    name: { de: 'Schmied ohne Feuer', en: 'The Fireless Smith' },
    hp: [168, 178],
    kind: 'elite',
    moves: {
      temper: [self('might', 3), guard(15)],
      pound: [hit(11, 2)],
      quench: [light(-3), hit(14), you('weary', 1)],
      break: [hit(28)],
    },
    plan: { loop: ['quench', 'pound', 'temper', 'break'] },
    tip: { de: 'Er sucht nur seine Glut.', en: 'He is only looking for his embers.' },
  },
  masks: {
    name: { de: 'Lachende Maske', en: 'Laughing Mask' },
    hp: [82, 88],
    kind: 'elite',
    moves: { grin: [hit(8, 2)], mock: [you('weary', 2), you('crack', 1)], bite: [hit(17)] },
    plan: { loop: ['grin', 'mock', 'bite'] },
    tip: {
      de: 'Lacht nur, solange die andere weint.',
      en: 'Only laughs while the other one weeps.',
    },
  },
  sadMask: {
    name: { de: 'Weinende Maske', en: 'Weeping Mask' },
    hp: [82, 88],
    kind: 'elite',
    moves: {
      weep: [{ k: 'guard', n: 12, to: 'allies' }, light(-2)],
      sob: [hit(13)],
      wail: [allies('might', 2), junk('soot', 1)],
    },
    plan: { loop: ['weep', 'sob', 'wail'] },
    tip: { de: 'Tröstet die andere mit Schutz.', en: 'Comforts the other one with guard.' },
  },
  lightEater: {
    name: { de: 'Der Lichtfresser', en: 'The Light Eater' },
    hp: [330, 330],
    kind: 'boss',
    moves: {
      devour: [{ k: 'devour', n: 5, guard: 6 }, self('might', 1)],
      claw: [hit(11, 2)],
      gloom: [you('weary', 2), you('brittle', 2), hit(12)],
      maw: [hit(32)],
      splint: [hit(8, 3), junk('splinter', 1)],
    },
    plan: { loop: ['claw', 'gloom', 'devour', 'maw'] },
    half: { first: ['devour'], loop: ['splint', 'maw', 'gloom', 'devour'] },
    tip: {
      de: 'Jeder Funke, den er frisst, wird zu Schutz.',
      en: 'Every spark he eats turns into guard.',
    },
  },
  firstFlame: {
    name: { de: 'Die Erste Flamme', en: 'The First Flame' },
    hp: [285, 285],
    kind: 'boss',
    moves: {
      blaze: [light(4), hit(12)],
      lash: [hit(9, 3)],
      scorch: [you('burn', 7), guard(14)],
      nova: [hit(30)],
      rise: [self('might', 3), light(3)],
    },
    plan: { loop: ['blaze', 'lash', 'scorch', 'nova'] },
    half: { first: ['rise'], loop: ['lash', 'nova', 'blaze', 'scorch'] },
    tip: {
      de: 'Sie will, dass es hell ist. Halte dagegen.',
      en: 'It wants everything to be bright. Push back.',
    },
  },
};
export const foeDef = (id: FoeId): FoeDef => FOES[id]!;

/** A group and from which row of the map it may appear. */
export interface Chapter {
  name: Text;
  text: Text;
  easy: readonly (readonly FoeId[])[];
  hard: readonly (readonly FoeId[])[];
  elites: readonly (readonly FoeId[])[];
  bosses: readonly FoeId[];
}

export const CHAPTERS: readonly Chapter[] = [
  {
    name: { de: 'Die alten Keller', en: 'The Old Cellars' },
    text: {
      de: 'Unter dem Gasthaus führt eine Treppe weiter hinab, als sie sollte.',
      en: 'Below the inn a staircase leads further down than it should.',
    },
    easy: [['rat', 'rat'], ['slug'], ['spider'], ['bat', 'rat'], ['barrel']],
    hard: [
      ['root'],
      ['spider', 'bat'],
      ['barrel', 'rat'],
      ['rat', 'rat', 'rat'],
      ['slug', 'bat'],
      ['spider', 'rat'],
    ],
    elites: [['cellarer'], ['ratQueen']],
    bosses: ['oldWall', 'chest'],
  },
  {
    name: { de: 'Die Zisternen', en: 'The Cisterns' },
    text: {
      de: 'Es tropft. Irgendwo weiter unten atmet etwas.',
      en: 'Water drips. Somewhere further down something is breathing.',
    },
    easy: [['toad'], ['eel'], ['crab'], ['jelly', 'jelly'], ['drowned']],
    hard: [
      ['capKeeper', 'jelly'],
      ['drowned', 'eel'],
      ['toad', 'crab'],
      ['eel', 'jelly'],
      ['capKeeper', 'crab'],
      ['toad', 'eel'],
    ],
    elites: [['sluice'], ['pike']],
    bosses: ['mothMother', 'undertow'],
  },
  {
    name: { de: 'Die kalte Schmiede', en: 'The Cold Forge' },
    text: {
      de: 'Hier brannte einmal das Feuer, das jede Laterne im Dorf entzündet hat.',
      en: 'The fire that lit every lantern in the village once burned here.',
    },
    easy: [['slagHound'], ['anvilImp', 'anvilImp'], ['shade'], ['armour'], ['wallEye']],
    hard: [
      ['monk', 'slagHound'],
      ['shade', 'anvilImp'],
      ['armour', 'monk'],
      ['wallEye', 'anvilImp'],
      ['slagHound', 'shade'],
      ['anvilImp', 'anvilImp', 'monk'],
    ],
    elites: [['coldSmith'], ['masks', 'sadMask']],
    bosses: ['lightEater', 'firstFlame'],
  },
];
