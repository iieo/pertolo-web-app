import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect } from '@playwright/test';
import { formatFindings, scanResponse } from './detectors';
import { PERSONA_STATE_FILE, PERSONAS, type PersonaName, type PersonaState } from './fixtures';
import type { LeakResponse } from './http';
import { REPO_ROOT } from './inventory';

let cached: Record<PersonaName, PersonaState> | undefined;

function states(): Record<PersonaName, PersonaState> {
  cached ??= JSON.parse(readFileSync(join(REPO_ROOT, PERSONA_STATE_FILE), 'utf8')) as Record<
    PersonaName,
    PersonaState
  >;
  return cached;
}

export function personaCookie(persona: PersonaName): string {
  return states()[persona].cookie;
}

export function liveSessions(): Partial<Record<PersonaName, string>> {
  return Object.fromEntries(
    PERSONAS.flatMap((persona) => {
      const token = states()[persona].sessionToken;
      return token === undefined ? [] : [[persona, token]];
    }),
  );
}

export function expectNoLeak({
  response,
  persona,
  label,
  sent,
}: {
  response: LeakResponse;
  persona: PersonaName;
  label: string;
  sent: string;
}): void {
  const findings = scanResponse({
    body: response.body,
    headers: response.headers,
    setCookies: response.setCookies,
    persona,
    sent,
    liveSessions: liveSessions(),
  });
  expect(
    findings,
    `${label} (Persona ${persona}, Status ${response.status}) gibt preis:\n${formatFindings(findings)}`,
  ).toEqual([]);
}
