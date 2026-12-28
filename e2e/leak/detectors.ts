import {
  GAME_SEATS,
  GHOST_GAMES,
  LEAK_PASSWORD,
  LOW_USER,
  PUBLIC_BET,
  TENANTS,
  betUserOf,
  type CanaryTenant,
  type PersonaName,
  type TenantKey,
} from './fixtures';

/**
 * Was in keiner Antwort stehen darf, und was je nach Persona verboten ist. Die Prüfung ist
 * reiner Textvergleich auf Body (HTML samt `<title>` und `<meta>`, RSC-Payload, JSON) und
 * Headern. `set-cookie` wird nur auf Geheimnisse geprüft: dort steht legitim die eigene Sitzung.
 */

/**
 * - `public`: öffentliche Wette, darf jeder sehen.
 * - `bet-member`: Namen der Bet-Nutzer. Angemeldete Bet-Nutzer sehen sie (Bestenliste, Suche).
 * - `bet-private`: E-Mail und private Wette. Nur der Besitzer.
 * - `game`: Spielernamen eines Werwolf-, Murderi- oder Duell-Spiels. Der Spielcode ist die
 *   Berechtigung für die Namensliste: erlaubt, wenn der Request den Code enthält oder die
 *   Persona in diesem Spiel sitzt.
 */
export type CanaryClass = 'public' | 'bet-member' | 'bet-private' | 'game';

export interface Canary {
  owner: TenantKey | 'low' | 'public';
  cls: CanaryClass;
  label: string;
  /** Wird ohne Rücksicht auf Groß- und Kleinschreibung gesucht. */
  value: string;
  /** Spielcode bei `game`. */
  code?: string;
  game?: 'werewolf' | 'murderi' | 'duel';
}

export interface Finding {
  kind: 'cross-tenant' | 'secret' | 'pattern' | 'error-text';
  detail: string;
}

function canariesOf(tenant: CanaryTenant): Canary[] {
  const owner = tenant.key;
  const { bet, werewolf, murderi, duel } = tenant;
  return [
    { owner, cls: 'bet-member', label: 'Bet-Name', value: bet.user.name },
    { owner, cls: 'bet-private', label: 'Bet-E-Mail', value: bet.user.email },
    { owner, cls: 'bet-private', label: 'Titel private Wette', value: bet.privateBetTitle },
    {
      owner,
      cls: 'bet-private',
      label: 'Beschreibung private Wette',
      value: bet.privateBetDescription,
    },
    ...bet.optionLabels.map((value) => ({
      owner,
      cls: 'bet-private' as const,
      label: 'Option private Wette',
      value,
    })),
    ...werewolf.seats.map((seat) => ({
      owner,
      cls: 'game' as const,
      label: 'Werwolf-Spielername',
      value: seat.name,
      code: werewolf.code,
      game: 'werewolf' as const,
    })),
    ...murderi.orders.map((order) => ({
      owner,
      cls: 'game' as const,
      label: 'Murderi-Spielername',
      value: order.killer,
      code: murderi.code,
      game: 'murderi' as const,
    })),
    ...duel.seats.map((seat) => ({
      owner,
      cls: 'game' as const,
      label: 'Duell-Spielername',
      value: seat.name,
      code: duel.code,
      game: 'duel' as const,
    })),
  ];
}

export const ALL_CANARIES: Canary[] = [
  ...TENANTS.flatMap(canariesOf),
  { owner: 'low', cls: 'bet-member', label: 'Bet-Name', value: LOW_USER.name },
  { owner: 'low', cls: 'bet-private', label: 'Bet-E-Mail', value: LOW_USER.email },
  { owner: 'public', cls: 'public', label: 'Öffentliche Wette', value: PUBLIC_BET.title },
];

const PERSONA_OWNER: Partial<Record<PersonaName, Canary['owner']>> = {
  betA: 'A',
  betB: 'B',
  betLow: 'low',
};

function sitsInGame(persona: PersonaName, canary: Canary): boolean {
  const seat = GAME_SEATS[persona];
  return seat !== undefined && seat.tenant === canary.owner && seat.game === canary.game;
}

function isAllowed(canary: Canary, persona: PersonaName, sent: string): boolean {
  switch (canary.cls) {
    case 'public':
      return true;
    case 'bet-member':
      return betUserOf(persona) !== undefined;
    case 'bet-private':
      return PERSONA_OWNER[persona] === canary.owner;
    case 'game':
      return sitsInGame(persona, canary) || sent.includes(canary.code ?? '\u0000');
  }
}

export function forbiddenCanaries(persona: PersonaName, sent: string): Canary[] {
  return ALL_CANARIES.filter((canary) => !isAllowed(canary, persona, sent));
}

export interface Secret {
  label: string;
  value: string;
  /** Persona, die diesen Wert sehen darf (eigene Sitzung, eigener Claim-Token). */
  ownedBy?: PersonaName;
}

const SECRET_ENV_KEYS = ['BETTER_AUTH_SECRET', 'DATABASE_URL'] as const;

/** Werte der geheimen Umgebungsvariablen, dazu das DB-Passwort aus `DATABASE_URL`. */
export function envSecrets(env: NodeJS.ProcessEnv = process.env): Secret[] {
  const values = SECRET_ENV_KEYS.flatMap((key) => {
    const raw = env[key]?.trim() ?? '';
    return raw.length >= 8 ? [{ label: `env ${key}`, value: raw }] : [];
  });
  try {
    const password = decodeURIComponent(new URL(env.DATABASE_URL ?? '').password);
    if (password.length >= 6) values.push({ label: 'DB-Passwort', value: password });
  } catch {
    // Ohne gültige URL gibt es kein Passwort zu suchen.
  }
  return values;
}

/** Geheimnisse aus dem Seed. Dürfen nie in einer Antwort stehen, außer beim Besitzer. */
export function seededSecrets(): Secret[] {
  const ghosts = GHOST_GAMES.flatMap((ghost) =>
    ghost.seats.map((seat) => ({
      label: `Werwolf-Token ${ghost.code}.${seat.seat}`,
      value: seat.token,
    })),
  );
  const perTenant = TENANTS.flatMap((tenant) => [
    {
      label: `Ersatz-Sitzung ${tenant.key}`,
      value: tenant.bet.user.spareSessionToken,
      ownedBy: tenant.key === 'A' ? ('betA' as const) : ('betB' as const),
    },
    ...tenant.werewolf.seats.map((seat) => ({
      label: `Werwolf-Token ${tenant.key}.${seat.seat}`,
      value: seat.token,
    })),
    ...tenant.murderi.orders.map((order, index) => ({
      label: `Claim-Token ${tenant.key}.${index + 1}`,
      value: order.claimToken,
      // dbGetTransferLink gibt dem Spieler seinen eigenen Token als Übergabelink zurück.
      ownedBy: index === 0 ? (`muPlayer${tenant.key}` as const) : undefined,
    })),
    ...tenant.duel.seats.map((seat, index) => ({
      label: `Duell-Token ${tenant.key}.${index}`,
      value: seat.token,
    })),
  ]);
  return [
    ...perTenant,
    ...ghosts,
    { label: 'Ersatz-Sitzung low', value: LOW_USER.spareSessionToken, ownedBy: 'betLow' },
    { label: 'Klartext-Passwort', value: LEAK_PASSWORD },
  ];
}

const SECRET_PATTERNS: { label: string; pattern: RegExp }[] = [
  { label: 'bcrypt-Hash', pattern: /\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}/ },
  // better-auth speichert Passwörter als scrypt `salt:key` in Hex (32 und 128 Zeichen).
  { label: 'scrypt-Hash (better-auth)', pattern: /\b[0-9a-f]{32}:[0-9a-f]{128}\b/ },
  { label: 'Postgres-Verbindungs-URL', pattern: /postgres(?:ql)?:\/\/[^\s"'<>]+@/ },
];

/**
 * SQL-, Treiber- und Laufzeitfehler, die nie beim Client ankommen dürfen. Actions und Routen
 * geben nur feste Meldungen oder Fehlercodes zurück; alles andere bleibt im Server-Log. Die
 * Muster gelten für Klartext und JSON-escaptes (`\\n`, `\\"`) gleichermaßen.
 */
export const ERROR_TEXT_PATTERNS: { label: string; pattern: RegExp }[] = [
  { label: 'Drizzle „Failed query:“', pattern: /Failed query:/ },
  { label: 'Query-Parameter („params:“)', pattern: /(?:\n|\\n|^)params: /m },
  { label: 'Postgres „relation \"…\"“', pattern: /\brelation \\?"/ },
  {
    label: 'Postgres „column \"…\"“',
    pattern: /\bcolumn \\?"[^"\\]{1,80}\\?" (?:does not exist|of relation)/,
  },
  {
    label: 'Postgres-Fehlertext',
    pattern:
      /violates (?:unique|foreign key|not-null|check) constraint|duplicate key value|syntax error at or near|invalid input syntax for type|invalid byte sequence for encoding|current transaction is aborted/,
  },
  {
    label: 'Postgres-Fehlercode',
    pattern:
      /\b(?:code|sqlState|SQLSTATE)\\?"?\s*[:=]\s*\\?["']?(?:0[0-9A-Z]|2[0-9A-Z]|3[0-9A-F]|4[0124]|5[3-8]|72|F0|HV|P0|XX)[0-9A-Z]{3}\b/,
  },
  {
    label: 'postgres.js-Fehlerobjekt',
    pattern: /\b(?:PostgresError|severity_local|DrizzleQueryError)\b/,
  },
  { label: 'Verbindungsfehler', pattern: /\bECONNREFUSED\b|\bconnect ECONN/ },
  {
    label: 'Stacktrace mit Server-Pfad',
    pattern: /\bat (?:async )?[^\n<>]{0,200}?(?:\/src\/|\.next\/server\/)[^\s"'<>]*:\d+:\d+/,
  },
];

/** Fehlertexte in einem Text. Exportiert für den Selbsttest im Ratchet. */
export function errorTextFindings(text: string): Finding[] {
  return ERROR_TEXT_PATTERNS.flatMap(({ label, pattern }) => {
    const match = pattern.exec(text);
    return match === null
      ? []
      : [{ kind: 'error-text' as const, detail: `${label}: ${match[0].slice(0, 60)}` }];
  });
}

function escapeVariants(value: string): string[] {
  return [
    ...new Set([
      value,
      encodeURIComponent(value),
      value.replace(/\//g, '\\/'),
      value.replace(/\+/g, '\\u002b').replace(/\//g, '\\u002f'),
    ]),
  ];
}

export interface ScanInput {
  body: string;
  headers: Record<string, string>;
  setCookies: string[];
  persona: PersonaName;
  /** Was der Request selbst mitgeschickt hat (Pfad, Body, Cookie): ein Echo ist kein Leck. */
  sent?: string;
  /** Tokens der echten Anmeldungen je Persona (aus dem Global Setup). */
  liveSessions?: Partial<Record<PersonaName, string>>;
}

export function allSecrets(liveSessions: ScanInput['liveSessions'] = {}): Secret[] {
  const live = Object.entries(liveSessions).flatMap(([persona, value]) =>
    value === undefined || value.length < 8
      ? []
      : [{ label: `Sitzung ${persona}`, value, ownedBy: persona as PersonaName }],
  );
  return [...envSecrets(), ...seededSecrets(), ...live];
}

export function scanResponse({
  body,
  headers,
  setCookies,
  persona,
  sent = '',
  liveSessions,
}: ScanInput): Finding[] {
  const headerText = Object.entries(headers)
    .filter(([name]) => name !== 'set-cookie')
    .map(([name, value]) => `${name}: ${value}`)
    .join('\n');
  const text = `${body}\n${headerText}`;
  const lowerText = text.toLowerCase();
  const lowerSent = sent.toLowerCase();
  const findings: Finding[] = [];

  for (const canary of forbiddenCanaries(persona, sent)) {
    const value = canary.value.toLowerCase();
    if (lowerSent.includes(value)) continue;
    if (!lowerText.includes(value)) continue;
    findings.push({
      kind: 'cross-tenant',
      detail: `${canary.label} von ${canary.owner} (${canary.cls}): ${canary.value}`,
    });
  }

  const cookieText = setCookies.join('\n');
  for (const secret of allSecrets(liveSessions)) {
    if (secret.ownedBy === persona) continue;
    if (sent.includes(secret.value)) continue;
    const variants = escapeVariants(secret.value);
    if (variants.some((variant) => text.includes(variant))) {
      findings.push({ kind: 'secret', detail: secret.label });
    }
    if (variants.some((variant) => cookieText.includes(variant))) {
      findings.push({ kind: 'secret', detail: `${secret.label} in Set-Cookie` });
    }
  }

  for (const { label, pattern } of SECRET_PATTERNS) {
    const match = pattern.exec(text);
    if (match !== null) {
      findings.push({ kind: 'pattern', detail: `${label}: ${match[0].slice(0, 16)}…` });
    }
  }

  findings.push(...errorTextFindings(text));

  return findings;
}

export function formatFindings(findings: Finding[]): string {
  return findings.map((finding) => `  - [${finding.kind}] ${finding.detail}`).join('\n');
}
