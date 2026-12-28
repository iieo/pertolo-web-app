export const BEAST_TYPES = ['jaw', 'shell', 'spark', 'wave', 'venom'] as const;
export type BeastType = (typeof BEAST_TYPES)[number];

/** Each type is strong against the next one in the ring and weak the other way round. */
export function beats(type: BeastType): BeastType {
  return BEAST_TYPES[(BEAST_TYPES.indexOf(type) + 1) % BEAST_TYPES.length]!;
}

export function beatenBy(type: BeastType): BeastType {
  return BEAST_TYPES[(BEAST_TYPES.indexOf(type) + 4) % BEAST_TYPES.length]!;
}

export const STATUSES = ['poison', 'slow', 'blind', 'crack'] as const;
export type Status = (typeof STATUSES)[number];

export interface Attack {
  id: string;
  type: BeastType;
  /** Damage before strong and weak. 0 for everything that does not hurt. */
  power: number;
  /** How often it can be used in a game. Without a limit when missing. */
  uses?: number;
  /** Put on the other animal. */
  status?: Status;
  /** Acts before all normal attacks. */
  first?: true;
  heal?: number;
  guard?: true;
  charge?: true;
  /** Costs the attacker this much life. */
  recoil?: number;
}

export const BEAST_IDS = [
  'shark',
  'moray',
  'orca',
  'crab',
  'turtle',
  'nautilus',
  'ray',
  'angler',
  'squid',
  'dolphin',
  'whale',
  'octopus',
  'jelly',
  'puffer',
  'lionfish',
] as const;
export type BeastId = (typeof BEAST_IDS)[number];

export interface Beast {
  type: BeastType;
  life: number;
  /** All different, so the faster one is always clear. */
  speed: number;
  attacks: readonly [Attack, Attack, Attack, Attack];
}

export const BEASTS: Record<BeastId, Beast> = {
  shark: {
    type: 'jaw',
    life: 64,
    speed: 80,
    attacks: [
      { id: 'bite', type: 'jaw', power: 26 },
      { id: 'tear', type: 'jaw', power: 38, uses: 2, recoil: 10 },
      { id: 'ram', type: 'wave', power: 22 },
      { id: 'scent', type: 'jaw', power: 0, uses: 2, charge: true },
    ],
  },
  moray: {
    type: 'jaw',
    life: 62,
    speed: 88,
    attacks: [
      { id: 'dart', type: 'jaw', power: 17, first: true },
      { id: 'secondJaw', type: 'jaw', power: 22, uses: 3, status: 'crack' },
      { id: 'slime', type: 'venom', power: 14, uses: 2, status: 'poison' },
      { id: 'den', type: 'jaw', power: 0, uses: 2, guard: true },
    ],
  },
  orca: {
    type: 'jaw',
    life: 72,
    speed: 70,
    attacks: [
      { id: 'grab', type: 'jaw', power: 25 },
      { id: 'surge', type: 'wave', power: 32, uses: 2 },
      { id: 'tailSlap', type: 'shell', power: 22 },
      { id: 'echo', type: 'jaw', power: 0, uses: 2, charge: true },
    ],
  },
  crab: {
    type: 'shell',
    life: 75,
    speed: 35,
    attacks: [
      { id: 'claw', type: 'shell', power: 28 },
      { id: 'pinch', type: 'jaw', power: 20, uses: 3, status: 'crack' },
      { id: 'sideStep', type: 'shell', power: 20, first: true },
      { id: 'dig', type: 'shell', power: 0, uses: 3, guard: true },
    ],
  },
  turtle: {
    type: 'shell',
    life: 110,
    speed: 25,
    attacks: [
      { id: 'shellBump', type: 'shell', power: 26 },
      { id: 'beak', type: 'jaw', power: 24 },
      { id: 'tuckIn', type: 'shell', power: 0, uses: 2, guard: true },
      { id: 'rest', type: 'shell', power: 0, uses: 2, heal: 27 },
    ],
  },
  nautilus: {
    type: 'shell',
    life: 81,
    speed: 40,
    attacks: [
      { id: 'spiral', type: 'shell', power: 26 },
      { id: 'jet', type: 'wave', power: 20, first: true },
      { id: 'grip', type: 'shell', power: 18, uses: 3, status: 'slow' },
      { id: 'chamber', type: 'shell', power: 0, uses: 2, heal: 23 },
    ],
  },
  ray: {
    type: 'spark',
    life: 85,
    speed: 60,
    attacks: [
      { id: 'shock', type: 'spark', power: 29 },
      { id: 'numb', type: 'spark', power: 18, uses: 3, status: 'slow' },
      { id: 'finSlap', type: 'wave', power: 24 },
      { id: 'loadUp', type: 'spark', power: 0, uses: 2, charge: true },
    ],
  },
  angler: {
    type: 'spark',
    life: 90,
    speed: 45,
    attacks: [
      { id: 'flash', type: 'spark', power: 28 },
      { id: 'lure', type: 'spark', power: 18, uses: 3, status: 'blind' },
      { id: 'bigMouth', type: 'jaw', power: 26 },
      { id: 'lurk', type: 'spark', power: 0, uses: 2, charge: true },
    ],
  },
  squid: {
    type: 'spark',
    life: 58,
    speed: 95,
    attacks: [
      { id: 'lightBurst', type: 'spark', power: 26 },
      { id: 'glare', type: 'spark', power: 15, uses: 3, status: 'blind' },
      { id: 'kickBack', type: 'wave', power: 17, first: true },
      { id: 'fade', type: 'spark', power: 0, uses: 2, guard: true },
    ],
  },
  dolphin: {
    type: 'wave',
    life: 65,
    speed: 100,
    attacks: [
      { id: 'surf', type: 'wave', power: 26 },
      { id: 'click', type: 'spark', power: 16, uses: 3, status: 'slow' },
      { id: 'snout', type: 'shell', power: 20 },
      { id: 'breathe', type: 'wave', power: 0, uses: 2, heal: 23 },
    ],
  },
  whale: {
    type: 'wave',
    life: 101,
    speed: 20,
    attacks: [
      { id: 'flood', type: 'wave', power: 26 },
      { id: 'fluke', type: 'wave', power: 36, uses: 2 },
      { id: 'bellyFlop', type: 'shell', power: 24 },
      { id: 'song', type: 'wave', power: 0, uses: 1, heal: 29 },
    ],
  },
  octopus: {
    type: 'wave',
    life: 77,
    speed: 65,
    attacks: [
      { id: 'waterJet', type: 'wave', power: 27 },
      { id: 'ink', type: 'wave', power: 16, uses: 3, status: 'blind' },
      { id: 'hug', type: 'jaw', power: 22 },
      { id: 'camouflage', type: 'wave', power: 0, uses: 3, guard: true },
    ],
  },
  jelly: {
    type: 'venom',
    life: 90,
    speed: 50,
    attacks: [
      { id: 'burn', type: 'venom', power: 27 },
      { id: 'threads', type: 'venom', power: 14, uses: 3, status: 'poison' },
      { id: 'glow', type: 'spark', power: 22 },
      { id: 'drift', type: 'venom', power: 0, uses: 2, heal: 23 },
    ],
  },
  puffer: {
    type: 'venom',
    life: 92,
    speed: 55,
    attacks: [
      { id: 'toxin', type: 'venom', power: 29 },
      { id: 'nerve', type: 'venom', power: 16, uses: 3, status: 'slow' },
      { id: 'spikes', type: 'shell', power: 24 },
      { id: 'puffUp', type: 'venom', power: 0, uses: 3, guard: true },
    ],
  },
  lionfish: {
    type: 'venom',
    life: 74,
    speed: 75,
    attacks: [
      { id: 'finRays', type: 'venom', power: 28 },
      { id: 'sting', type: 'venom', power: 16, uses: 3, status: 'poison' },
      { id: 'snap', type: 'jaw', power: 22 },
      { id: 'fanOut', type: 'venom', power: 0, uses: 2, charge: true },
    ],
  },
};
