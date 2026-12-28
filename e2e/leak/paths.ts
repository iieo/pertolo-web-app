import type { CanaryTenant } from './fixtures';
import { paramNames } from './inventory';

/**
 * Setzt IDs und Spielcodes eines Kanarien-Mandanten in ein URL-Muster ein. Der Catch-all von
 * better-auth bekommt mehrere lesende Endpunkte, die Nutzerdaten liefern können.
 */

const AUTH_READ_ENDPOINTS = ['get-session', 'list-sessions', 'list-accounts'];

function valueFor(name: string, pattern: string, tenant: CanaryTenant): string {
  if (name === 'betId') return tenant.bet.privateBetId;
  if (name === 'gameId') {
    return pattern.startsWith('/werewolf') ? tenant.werewolf.code : tenant.murderi.code;
  }
  if (name === 'code') return tenant.duel.code;
  // Das Segment ist nur kosmetisch; wer man ist, bestimmt das Claim-Cookie.
  if (name === 'player') return tenant.murderi.orders[1].killer;
  return 'leak-unknown';
}

function fill(pattern: string, tenant: CanaryTenant, catchAll: string): string {
  return paramNames(pattern).reduce(
    (path, name) =>
      path.replace(
        new RegExp(`\\[(?:\\.\\.\\.)?${name}\\]`),
        name === 'all' ? catchAll : encodeURIComponent(valueFor(name, pattern, tenant)),
      ),
    pattern,
  );
}

export function expandPattern(pattern: string, tenant: CanaryTenant): string[] {
  if (paramNames(pattern).includes('all')) {
    return AUTH_READ_ENDPOINTS.map((endpoint) => fill(pattern, tenant, endpoint));
  }
  return [fill(pattern, tenant, '')];
}

export function hasParams(pattern: string): boolean {
  return paramNames(pattern).length > 0;
}
