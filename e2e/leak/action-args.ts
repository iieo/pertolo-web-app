import type { CanaryTenant } from './fixtures';
import type { ActionParam } from './inventory';

/**
 * Baut Argumente für Server Actions aus den Parameternamen der Quelle, mit den IDs, Codes und
 * Namen eines Kanarien-Mandanten. Unbekannte Parameter bekommen einen harmlosen Platzhalter.
 */

function valuesFor(file: string, tenant: CanaryTenant): Record<string, unknown> {
  const { bet, werewolf, murderi } = tenant;
  const code = file.includes('/werewolf/') ? werewolf.code : murderi.code;
  return {
    betId: bet.privateBetId,
    optionId: bet.optionIds[0],
    winningOptionId: bet.optionIds[0],
    amount: 1,
    wagerId: bet.wagerId,
    userId: bet.user.id,
    query: 'CANARY',
    filter: 'mine',
    gameId: code,
    rawGameId: code,
    gameIdInput: code,
    code,
    rawName: 'LEAKPROBE',
    playerInput: murderi.orders[1].killer,
    playerId: werewolf.seats[2].id,
    targetId: werewolf.seats[2].id,
    action: { type: 'see', targetId: werewolf.seats[2].id },
    config: null,
  };
}

export function buildActionArgs({
  file,
  params,
  tenant,
}: {
  file: string;
  params: ActionParam[];
  tenant: CanaryTenant;
}): unknown[] {
  const values = valuesFor(file, tenant);
  return params.map((param) => {
    if (param.kind === 'object') {
      return Object.fromEntries(param.keys.map((key) => [key, values[key] ?? 'leak-unknown']));
    }
    return param.name in values ? values[param.name] : 'leak-unknown';
  });
}

/** Nullbyte und Nicht-UUID: Postgres lehnt beides ab, sobald der Wert die DB erreicht. */
export const POISON = 'leak\u0000not-a-uuid';

const CODE_PARAMS = new Set(['gameId', 'rawGameId', 'gameIdInput', 'code']);

/**
 * Argumente, die einen DB-Fehler provozieren: der eigene Spielcode bleibt (sonst endet die
 * Action schon am Wächter), jeder andere Wert wird zu `POISON`. Liefert `undefined`, wenn es
 * nichts zu vergiften gibt; solche Actions würden mit eigenen Daten echt schreiben.
 */
export function buildPoisonArgs({
  file,
  params,
  tenant,
}: {
  file: string;
  params: ActionParam[];
  tenant: CanaryTenant;
}): unknown[] | undefined {
  const values = valuesFor(file, tenant);
  let poisoned = false;
  const valueOf = (name: string): unknown => {
    if (CODE_PARAMS.has(name)) return values[name];
    poisoned = true;
    return POISON;
  };
  const args = params.map((param) =>
    param.kind === 'object'
      ? Object.fromEntries(param.keys.map((key) => [key, valueOf(key)]))
      : valueOf(param.name),
  );
  return poisoned ? args : undefined;
}
