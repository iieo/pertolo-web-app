import type {
  BuildingKind,
  EventId,
  ExtraKind,
  FindId,
  HelperId,
  PlaceId,
  Side,
  WolfKind,
} from './data';

export interface House {
  at: number;
  hp: number;
  max: number;
}

export interface Building {
  at: number;
  kind: BuildingKind;
  level: number;
  hp: number;
  /** Wood that went into it, and how much of that today. */
  paid: number;
  fresh: number;
  /** Lanterns: burning. Traps: how often it can still snap. */
  on: boolean;
  uses: number;
  /** Seconds until it can throw, snap or be lit again. */
  wait: number;
  /** Lanterns: seconds of light without oil. */
  glow: number;
  /** Towers: stones thrown. */
  shots: number;
}

export interface Helper {
  who: HelperId;
  at: number;
  hp: number;
  wait: number;
  /** Seconds until the whistle works again. */
  calm: number;
}

export interface Gate {
  side: Side;
  /** Field on the edge where they come out of the forest. */
  at: number;
}

export interface Wave {
  at: number;
  units: { kind: WolfKind; gate: number }[];
}

export interface Plan {
  gates: Gate[];
  waves: Wave[];
}

/** Things that count for the next night only. */
export interface Omen {
  /** Factor for the oil of lanterns. */
  oil: number;
  torches: number;
  dogs: number;
  fast: boolean;
  asleep: boolean;
  noFire: boolean;
}

/** What tells people apart. All five are visible in their pictures. */
export interface Suspect {
  name: number;
  hat: boolean;
  glasses: boolean;
  beard: boolean;
  fair: boolean;
  warm: boolean;
  /** Which hat, hair and cloth inside of that. */
  look: number;
}
export type Feature = 'hat' | 'glasses' | 'beard' | 'fair' | 'warm';

export interface Hunt {
  suspects: Suspect[];
  wolf: number;
  /** In the order in which they are found. */
  clues: Feature[];
  found: number;
  accused: number | null;
  accusedOn: number;
}

export type WolfState = 'run' | 'wind' | 'rest' | 'flee' | 'gone' | 'leap';

export interface Wolf {
  id: number;
  kind: WolfKind;
  x: number;
  y: number;
  hp: number;
  max: number;
  state: WolfState;
  /** Seconds left in this state. */
  wait: number;
  /** Node he walks to, -1 for none. */
  to: number;
  /** Node he is going to bite, -1 for none. */
  goal: number;
  /** Caught by a trap, a dog or the bell. */
  held: number;
  slow: number;
  /** Runs faster after a howl. */
  boost: number;
  under: boolean;
  seen: boolean;
  loot: number;
  /** Seconds until the special trick of the big ones and the howler. */
  trick: number;
  tricks: number;
  left: boolean;
  /** Seconds since he was hit, for the picture. */
  hurt: number;
}

export interface Shot {
  x: number;
  y: number;
  wolf: number;
  damage: number;
  splash: boolean;
  slow: boolean;
}

export interface Torch {
  x: number;
  y: number;
  /** Seconds until it lands, then below 0. */
  flight: number;
  left: number;
  ash: number;
}

export interface Dog {
  x: number;
  y: number;
  state: 'home' | 'go' | 'hold' | 'back' | 'rest';
  tx: number;
  ty: number;
  wolf: number;
  wait: number;
}

export const FX_KINDS = [
  'hit',
  'scare',
  'bite',
  'bell',
  'fire',
  'out',
  'howl',
  'dig',
  'steal',
  'snap',
  'break',
  'stomp',
  'dark',
  'repair',
  'wave',
  'mist',
  'vanish',
  'bark',
  'boss',
] as const;
export type FxKind = (typeof FX_KINDS)[number];
export interface Fx {
  id: number;
  kind: FxKind;
  x: number;
  y: number;
  age: number;
}

export interface Night {
  /** Seconds since dusk. */
  t: number;
  /** Runs ahead when the fields are empty. */
  clock: number;
  ticks: number;
  wave: number;
  /** Wolves of the running waves that are still in the forest. */
  coming: { kind: WolfKind; gate: number; wait: number }[];
  wolves: Wolf[];
  shots: Shot[];
  torches: Torch[];
  dogs: Dog[];
  charges: number;
  charge: number;
  bell: number;
  haste: number;
  freeLight: number;
  repair: number;
  oilPart: number;
  /** Nodes that shine tonight without anybody's help. */
  worms: number[];
  saved: number[];
  fx: Fx[];
  nextId: number;
  scared: number;
  houseLoss: number;
  over: number;
}

export type Phase = 'find' | 'helper' | 'event' | 'build' | 'night' | 'won' | 'lost';

export interface Run {
  seed: number;
  rng: number;
  endless: boolean;
  /** Difficulty, 1 to 6. */
  step: number;
  /** True in the very first game, which explains itself. */
  lesson: number;
  place: PlaceId;
  tiles: string;
  extras: ExtraKind[];
  /** Nights survived in all games before this one, decides what can turn up. */
  nights: number;
  day: number;
  phase: Phase;
  wood: number;
  oil: number;
  houses: House[];
  buildings: Building[];
  helpers: Helper[];
  finds: FindId[];
  offerFinds: FindId[];
  offerHelpers: HelperId[];
  /** `at`: field of the building that the smith has improved. */
  event: { id: EventId; chosen: number; lucky: boolean; at?: number } | null;
  usedEvents: EventId[];
  omen: Omen;
  owed: { day: number; wood: number } | null;
  plan: Plan;
  met: WolfKind[];
  hunt: Hunt;
  night: Night | null;
  stats: { scared: number; bosses: number; torches: number; quiet: number; points: number };
}
