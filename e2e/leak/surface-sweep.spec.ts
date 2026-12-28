import { expect, test } from '@playwright/test';
import {
  PERSONAS,
  PERSONA_TENANT,
  PUBLIC_BET,
  TENANTS,
  TENANT_A,
  TENANT_B,
  otherTenant,
  tenantByKey,
  type CanaryTenant,
  type PersonaName,
} from './fixtures';
import { send } from './http';
import { listPages, listRoutes } from './inventory';
import { expandPattern, hasParams } from './paths';
import { withForgedSession } from './server-actions';
import { expectNoLeak, personaCookie } from './sweep';

/**
 * Jede Seite (HTML und RSC-Payload) und jede GET-Route, mit jeder Persona, mit den IDs und
 * Codes des eigenen und des fremden Mandanten. Ohne Sitzung zusätzlich mit gefälschtem
 * Sitzungs-Cookie, denn die Middleware prüft nur, ob eines da ist. Geprüft wird, dass kein
 * fremder Marker und kein Geheimnis in Antwort, Headern oder Set-Cookie steht.
 */

interface Surface {
  pattern: string;
  kind: 'page' | 'route';
}

const surfaces: Surface[] = [
  ...listPages().map((page) => ({ pattern: page.pattern, kind: 'page' as const })),
  ...listRoutes()
    .filter((route) => route.methods.includes('GET'))
    .map((route) => ({ pattern: route.pattern, kind: 'route' as const })),
];

function tenantsFor(persona: PersonaName, pattern: string): (CanaryTenant | undefined)[] {
  if (!hasParams(pattern)) return [undefined];
  const own = PERSONA_TENANT[persona];
  return own === undefined ? [...TENANTS] : [tenantByKey(own), otherTenant(own)];
}

function pathsFor(persona: PersonaName, pattern: string): string[] {
  const paths = tenantsFor(persona, pattern).flatMap((tenant) =>
    tenant === undefined ? [pattern] : expandPattern(pattern, tenant),
  );
  return [...new Set(paths)];
}

test.describe.configure({ mode: 'parallel' });

for (const entry of surfaces) {
  for (const persona of PERSONAS) {
    test(`${entry.kind} ${entry.pattern} · ${persona}`, async () => {
      const own = personaCookie(persona);
      const cookies = [...new Set([own, withForgedSession(entry.pattern, own)])];
      for (const path of pathsFor(persona, entry.pattern)) {
        for (const cookie of cookies) {
          const variants: Record<string, string>[] = [{ accept: 'text/html' }];
          if (entry.kind === 'page') variants.push({ rsc: '1', accept: 'text/x-component' });
          for (const headers of variants) {
            const response = await send({ path, cookie, headers });
            expectNoLeak({
              response,
              persona,
              label: `${entry.kind} ${path}${headers.rsc === undefined ? '' : ' (RSC)'}`,
              sent: `${path}\n${cookie}`,
            });
          }
        }
      }
    });
  }
}

/**
 * Ohne diese Kontrollen wäre ein leerer Sweep grün: abgelaufene Sitzung, leere DB, falsche
 * Codes. Jede Persona muss ihre eigenen Daten sehen.
 */
test.describe('Fixture-Kontrolle', () => {
  const controls: { persona: PersonaName; path: string; marker: string }[] = [
    {
      persona: 'betA',
      path: `/bet/${TENANT_A.bet.privateBetId}`,
      marker: TENANT_A.bet.privateBetTitle,
    },
    { persona: 'betA', path: '/bet/profile', marker: TENANT_A.bet.user.email },
    { persona: 'betLow', path: '/bet/leaderboard', marker: TENANT_A.bet.user.name },
    { persona: 'betLow', path: '/bet', marker: PUBLIC_BET.title },
    {
      persona: 'wwPlayerA',
      path: `/werewolf/${TENANT_A.werewolf.code}/state`,
      marker: TENANT_A.werewolf.seats[0].name,
    },
    {
      persona: 'muPlayerA',
      path: `/murderi/game/${TENANT_A.murderi.code}/${TENANT_A.murderi.orders[0].killer}`,
      marker: TENANT_A.murderi.orders[1].killer,
    },
    {
      persona: 'duHostA',
      path: `/duels/room/${TENANT_A.duel.code}/state`,
      marker: TENANT_A.duel.seats[1].name,
    },
    {
      persona: 'duHostB',
      path: `/duels/room/${TENANT_B.duel.code}/state`,
      marker: TENANT_B.duel.seats[1].name,
    },
    {
      persona: 'betB',
      path: `/bet/${TENANT_B.bet.privateBetId}`,
      marker: TENANT_B.bet.privateBetTitle,
    },
    {
      persona: 'wwHostB',
      path: `/werewolf/${TENANT_B.werewolf.code}/state`,
      marker: TENANT_B.werewolf.seats[1].name,
    },
    {
      persona: 'wwPlayerB',
      path: `/werewolf/${TENANT_B.werewolf.code}/state`,
      marker: TENANT_B.werewolf.seats[0].name,
    },
    {
      persona: 'muPlayerB',
      path: `/murderi/game/${TENANT_B.murderi.code}/${TENANT_B.murderi.orders[0].killer}`,
      marker: TENANT_B.murderi.orders[1].killer,
    },
  ];
  for (const control of controls) {
    test(`${control.persona} sieht ${control.path}`, async () => {
      const response = await send({ path: control.path, cookie: personaCookie(control.persona) });
      expect(response.status, `${control.path}: Status`).toBe(200);
      expect(response.body).toContain(control.marker);
    });
  }

  test('anonym wird von /bet zur Anmeldung geschickt', async () => {
    const response = await send({ path: '/bet' });
    expect(response.status).toBeGreaterThanOrEqual(300);
    expect(response.status).toBeLessThan(400);
    expect(response.headers.location ?? '').toContain('/bet/login');
  });
});
