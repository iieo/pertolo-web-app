/**
 * Feste Testdaten des Leak Sweeps. Pertolo hat keine Mandanten im engeren Sinn, aber drei
 * private Bereiche. Jeder bekommt zwei Kanarien-„Mandanten“ A und B:
 * - Bet: Nutzer A und B, je mit einer privaten Wette (Titel, Beschreibung, Optionen, Einsatz).
 * - Werwolf: Spiel A und B, laufend, mit verdeckten Rollen und Spieler-Tokens.
 * - Murderi: Spiel A und B, alle Plätze vergeben, mit geheimen Opfern und Claim-Tokens.
 * - Duelle: Raum A und B, je eine laufende Partie Schiffe versenken mit verdeckten Schiffen.
 * Dazu ein neutraler Bet-Nutzer ohne Wetten und eine öffentliche Wette eines dritten Nutzers.
 *
 * Jedes sensible Feld trägt einen Marker `CANARY_<Mandant>_…`. `seed.ts` legt genau diese
 * Datensätze an, die Specs lesen sie von hier. Keine App-Imports, damit Playwright und vitest
 * die Datei ohne DB laden können. Alle Werte sind fiktiv und gelten nur in der Wegwerf-DB.
 */

export type TenantKey = 'A' | 'B';

export const LEAK_PASSWORD = 'Leak-Sweep-Passwort-1!';

export interface BetUser {
  id: string;
  email: string;
  name: string;
  /** Zusätzliche, nie benutzte Sitzung: steht ihr Token in einer Antwort, ist das ein Leck. */
  spareSessionToken: string;
}

export interface WerewolfSeat {
  id: string;
  name: string;
  token: string;
  seat: number;
  role: 'seer' | 'villager' | 'werewolf' | 'witch';
}

export interface MurderiOrder {
  id: string;
  killer: string;
  claimToken: string;
}

export interface DuelSeat {
  name: string;
  token: string;
}

export interface CanaryTenant {
  key: TenantKey;
  bet: {
    user: BetUser;
    privateBetId: string;
    privateBetTitle: string;
    privateBetDescription: string;
    optionIds: [string, string];
    optionLabels: [string, string];
    wagerId: string;
  };
  werewolf: {
    code: string;
    /** Sitz 1 ist Host, Sitz 2 der Spieler-Persona, danach Werwolf und Hexe. */
    seats: [WerewolfSeat, WerewolfSeat, WerewolfSeat, WerewolfSeat];
  };
  murderi: {
    code: string;
    /** Ring: Opfer von `orders[i]` ist `orders[i + 1]`, das letzte jagt das erste. */
    orders: [MurderiOrder, MurderiOrder, MurderiOrder];
  };
  duel: {
    code: string;
    /** Platz 0 ist die Persona, Platz 1 die Gegenseite. */
    seats: [DuelSeat, DuelSeat];
  };
}

function tenant(key: TenantKey): CanaryTenant {
  const lower = key.toLowerCase();
  const id = (suffix: string) => `00000000-0000-4000-8${lower}00-${suffix.padStart(12, '0')}`;
  const seat = (n: number, label: string, role: WerewolfSeat['role']): WerewolfSeat => ({
    id: id(`3${n}`),
    name: `CANARY_${key}_WW_${label}`,
    token: `canary${key}wwToken${label}0123456789abcdef`,
    seat: n,
    role,
  });
  const order = (n: number, label: string): MurderiOrder => ({
    id: id(`4${n}`),
    killer: `CANARY_${key}_MU_${label}`,
    claimToken: `canary-${lower}-claim-${label.toLowerCase()}-6f1d0c9a4b2e7d3f`,
  });
  const duelSeat = (label: string): DuelSeat => ({
    name: `CANARY_${key}_DU_${label}`,
    token: `canary${key}duelToken${label}0123456789`,
  });
  return {
    key,
    bet: {
      user: {
        id: id('1'),
        email: `canary_${lower}_mail@leaksweep.test`,
        name: `CANARY_${key}_BET_NAME`,
        spareSessionToken: `canary${key}SpareSession0123456789ab`,
      },
      privateBetId: id('21'),
      privateBetTitle: `CANARY_${key}_PRIVATE_BET_TITLE`,
      privateBetDescription: `CANARY_${key}_PRIVATE_BET_DESC`,
      optionIds: [id('22'), id('23')],
      optionLabels: [`CANARY_${key}_PRIVATE_OPTION_1`, `CANARY_${key}_PRIVATE_OPTION_2`],
      wagerId: id('24'),
    },
    werewolf: {
      code: `LKW${key}`,
      seats: [
        seat(1, 'HOST', 'seer'),
        seat(2, 'PLAYER', 'villager'),
        seat(3, 'WOLF', 'werewolf'),
        seat(4, 'WITCH', 'witch'),
      ],
    },
    murderi: {
      code: `LKM${key}`,
      orders: [order(1, 'ONE'), order(2, 'TWO'), order(3, 'THREE')],
    },
    duel: {
      code: `LKDUE${key}`,
      seats: [duelSeat('HOST'), duelSeat('GUEST')],
    },
  };
}

/**
 * Laufende Werwolf-Spiele mit Toten, einmal mit und einmal ohne „Tote sehen alle Rollen“. Der tote
 * Jäger muss noch schießen und darf deshalb auch mit der Einstellung nichts sehen. Den Platz des
 * toten Ältesten hat jemand über den Namen übernommen: das kann auch ein Lebender sein.
 */
export interface GhostGame {
  code: string;
  deadSeeRoles: boolean;
  seats: {
    id: string;
    name: string;
    token: string;
    seat: number;
    role: 'seer' | 'villager' | 'werewolf' | 'witch' | 'hunter' | 'elder';
    alive: boolean;
    takenOver: boolean;
  }[];
}

function ghostGame(code: string, digit: number, deadSeeRoles: boolean): GhostGame {
  const roles = ['seer', 'werewolf', 'witch', 'hunter', 'villager', 'elder'] as const;
  return {
    code,
    deadSeeRoles,
    seats: roles.map((role, index) => ({
      id: `00000000-0000-4000-8c0${digit}-${String(index + 1).padStart(12, '0')}`,
      name: `GHOST_${digit}_${index + 1}`,
      token: `canaryGhost${digit}wwToken${index + 1}0123456789abcdef`,
      seat: index + 1,
      role,
      alive: !['villager', 'hunter', 'elder'].includes(role),
      takenOver: role === 'elder',
    })),
  };
}

export const GHOST_GAMES = [ghostGame('LKGA', 1, true), ghostGame('LKGB', 2, false)];

export const TENANT_A = tenant('A');
export const TENANT_B = tenant('B');
export const TENANTS = [TENANT_A, TENANT_B] as const;

export function tenantByKey(key: TenantKey): CanaryTenant {
  return key === 'A' ? TENANT_A : TENANT_B;
}

export function otherTenant(key: TenantKey): CanaryTenant {
  return key === 'A' ? TENANT_B : TENANT_A;
}

/** Registriert, ohne eigene Wetten, an keiner privaten Wette beteiligt. */
export const LOW_USER: BetUser = {
  id: '00000000-0000-4000-8c00-000000000001',
  email: 'canary_low_mail@leaksweep.test',
  name: 'CANARY_LOW_BET_NAME',
  spareSessionToken: 'canaryLowSpareSession0123456789ab',
};

/** Besitzer der öffentlichen Wette. Kein Marker im Namen: er steht absichtlich überall. */
export const PUBLIC_OWNER = {
  id: '00000000-0000-4000-8d00-000000000001',
  email: 'leak-public-owner@leaksweep.test',
  name: 'Leak Public Owner',
};

export const PUBLIC_BET = {
  id: '00000000-0000-4000-8d00-000000000021',
  title: 'CANARY_PUBLIC_BET_TITLE',
  optionIds: ['00000000-0000-4000-8d00-000000000022', '00000000-0000-4000-8d00-000000000023'],
  optionLabels: ['CANARY_PUBLIC_OPTION_1', 'CANARY_PUBLIC_OPTION_2'],
} as const;

/**
 * Personas. Pertolo kennt keine Admin- oder Plattform-Rolle (keine Rollen in `users`, keine
 * Admin-Seiten oder -Actions). Deshalb gibt es hier bewusst keine solche Persona. Die Rolle
 * „Admin pro Mandant“ übernehmen die Bet-Besitzer A und B (sie verwalten ihre private Wette),
 * die Host-Rolle die Werwolf-Hosts A und B. Jede Spiel-Persona gibt es für A und für B, damit
 * B→A genauso geprüft wird wie A→B.
 */
export type PersonaName =
  | 'anonymous'
  | 'betA'
  | 'betB'
  | 'betLow'
  | 'wwHostA'
  | 'wwPlayerA'
  | 'muPlayerA'
  | 'duHostA'
  | 'wwHostB'
  | 'wwPlayerB'
  | 'muPlayerB'
  | 'duHostB';

export const PERSONAS: PersonaName[] = [
  'anonymous',
  'betA',
  'betB',
  'betLow',
  'wwHostA',
  'wwPlayerA',
  'muPlayerA',
  'duHostA',
  'wwHostB',
  'wwPlayerB',
  'muPlayerB',
  'duHostB',
];

export const BET_PERSONAS: PersonaName[] = ['betA', 'betB', 'betLow'];

export const PERSONA_TENANT: Partial<Record<PersonaName, TenantKey>> = {
  betA: 'A',
  betB: 'B',
  wwHostA: 'A',
  wwPlayerA: 'A',
  muPlayerA: 'A',
  duHostA: 'A',
  wwHostB: 'B',
  wwPlayerB: 'B',
  muPlayerB: 'B',
  duHostB: 'B',
};

export interface GameSeat {
  tenant: TenantKey;
  game: 'werewolf' | 'murderi' | 'duel';
  /** Index in `seats` (Werwolf, Duelle) bzw. `orders` (Murderi). */
  index: number;
}

/** Platz der Spiel-Personas: Host auf Sitz 1, Spieler auf Sitz 2, Murderi auf Auftrag 1. */
export const GAME_SEATS: Partial<Record<PersonaName, GameSeat>> = {
  wwHostA: { tenant: 'A', game: 'werewolf', index: 0 },
  wwPlayerA: { tenant: 'A', game: 'werewolf', index: 1 },
  muPlayerA: { tenant: 'A', game: 'murderi', index: 0 },
  duHostA: { tenant: 'A', game: 'duel', index: 0 },
  wwHostB: { tenant: 'B', game: 'werewolf', index: 0 },
  wwPlayerB: { tenant: 'B', game: 'werewolf', index: 1 },
  muPlayerB: { tenant: 'B', game: 'murderi', index: 0 },
  duHostB: { tenant: 'B', game: 'duel', index: 0 },
};

export function betUserOf(persona: PersonaName): BetUser | undefined {
  if (persona === 'betA') return TENANT_A.bet.user;
  if (persona === 'betB') return TENANT_B.bet.user;
  if (persona === 'betLow') return LOW_USER;
  return undefined;
}

/** Cookie der Spiel-Personas: so wie der Browser es nach Beitritt hätte. */
export function gameCookie(persona: PersonaName): string {
  const seat = GAME_SEATS[persona];
  if (seat === undefined) return '';
  const { werewolf, murderi, duel } = tenantByKey(seat.tenant);
  if (seat.game === 'werewolf') {
    return `ww_${werewolf.code}=${werewolf.seats[seat.index]?.token ?? ''}`;
  }
  if (seat.game === 'duel') return `duel_${duel.code}=${duel.seats[seat.index]?.token ?? ''}`;
  return `murderi_${murderi.code}=${murderi.orders[seat.index]?.claimToken ?? ''}`;
}

/** Ablage der Persona-Cookies, geschrieben vom Global Setup. */
export const PERSONA_STATE_FILE = 'test-results/leak/personas.json';

export interface PersonaState {
  cookie: string;
  /** Token der echten Anmeldung (better-auth). Nur diese Persona darf ihn sehen. */
  sessionToken?: string;
}
