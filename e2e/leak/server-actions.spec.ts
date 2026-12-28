import { expect, test } from '@playwright/test';
import { buildActionArgs, buildPoisonArgs } from './action-args';
import {
  ACTION_NOT_INVOKED,
  ANON_RESULT_ALLOWED,
  FOREIGN_RESULT_ALLOWED,
  FOREIGN_SKIPPED,
} from './allowlist';
import {
  PERSONAS,
  PERSONA_TENANT,
  TENANTS,
  TENANT_A,
  TENANT_B,
  betUserOf,
  otherTenant,
  type CanaryTenant,
  type PersonaName,
} from './fixtures';
import { listActionFiles, type ActionExport } from './inventory';
import { ACTION_EXPORT_CLASSES, ACTION_FILE_CLASSES, type SurfaceClass } from './manifest';
import {
  callAction,
  endedWithoutResult,
  readBuiltActions,
  readUnhostedActionKeys,
  type BuiltAction,
} from './server-actions';
import { expectNoLeak, personaCookie } from './sweep';

/**
 * Server Actions direkt per POST, so wie ein Angreifer sie mit der ID aus dem Client-Bundle
 * aufruft.
 *
 * 1. Anonym: jede Action mit `[{}]`. Nichts darf etwas preisgeben, und private Actions dürfen
 *    kein Ergebnis liefern.
 * 2. Jede Persona mit IDs, Codes und Namen des fremden Mandanten (ohne eigenen Mandanten: A
 *    und B). Bet-, Werwolf-, Murderi- und Duell-Actions, lesend wie schreibend. Erwartet wird eine
 *    Ablehnung; schreibende Actions ändern also nur etwas, wenn ein Wächter fehlt.
 *
 * 3. Fehlerpfade: jede Action mit eigener Persona und vergifteten Argumenten (Nullbyte, keine
 *    UUID), damit DB-Fehler entstehen. Die Antwort darf keinen SQL- oder Stacktrace-Text tragen.
 *
 * Bewusst ausgelassen: schreibende Actions mit eigenen IDs (sie würden Fixtures ändern) und
 * die öffentlichen Abstimmungs-Actions der Inhaltsspiele im Fremd-Durchlauf.
 */

const actions = readBuiltActions();
const sources = new Map(listActionFiles().map((file) => [file.file, file]));

function keyOf(action: BuiltAction): string {
  return `${action.filename}#${action.exportedName}`;
}

function classOf(action: BuiltAction): SurfaceClass {
  return ACTION_EXPORT_CLASSES[keyOf(action)] ?? ACTION_FILE_CLASSES[action.filename] ?? 'bet-user';
}

function sourceExport(action: BuiltAction): ActionExport | undefined {
  return sources.get(action.filename)?.exports.find((entry) => entry.name === action.exportedName);
}

function isPrivate(surface: SurfaceClass): boolean {
  return surface !== 'public' && surface !== 'auth';
}

test.describe.configure({ mode: 'parallel' });

test('Build-Manifest passt zum Inventar', () => {
  expect(actions.length, 'Kein Build gefunden: erst `pnpm build`').toBeGreaterThan(0);
  const missing = actions.filter((action) => sourceExport(action) === undefined).map(keyOf);
  expect(missing, 'Actions im Build, die das Inventar nicht kennt').toEqual([]);
});

test('jede inventarisierte Action wird aufgerufen oder ist begründet ausgenommen', () => {
  const invoked = new Set(actions.map(keyOf));
  const unhosted = new Set(readUnhostedActionKeys());
  const inventory = [...sources.values()].flatMap((file) =>
    file.exports.map((entry) => `${file.file}#${entry.name}`),
  );
  const silent = inventory
    .filter((key) => !invoked.has(key) && ACTION_NOT_INVOKED[key] === undefined)
    .map((key) => `${key} (${unhosted.has(key) ? 'nur Route oder Layout' : 'nicht im Build'})`);
  expect(
    silent,
    'Diese Actions ruft der Sweep nicht auf. Eine Seite muss sie einbinden, sonst begründet in ' +
      'ACTION_NOT_INVOKED (e2e/leak/allowlist.ts) eintragen.',
  ).toEqual([]);
  const stale = Object.keys(ACTION_NOT_INVOKED).filter(
    (key) => !inventory.includes(key) || invoked.has(key),
  );
  expect(stale, 'ACTION_NOT_INVOKED: Action existiert nicht mehr oder wird aufgerufen').toEqual([]);
});

test.describe('anonym mit [{}]', () => {
  for (const action of actions) {
    test(keyOf(action), async () => {
      const response = await callAction({ action, args: [{}], cookie: '' });
      expectNoLeak({
        response,
        persona: 'anonymous',
        label: `Action ${keyOf(action)}`,
        sent: response.sent,
      });
      if (!isPrivate(classOf(action)) || ANON_RESULT_ALLOWED[keyOf(action)] !== undefined) return;
      expect(
        endedWithoutResult(response),
        `${keyOf(action)} lieferte ohne Sitzung ein Ergebnis: ${response.body.slice(0, 300)}`,
      ).toBe(true);
    });
  }
});

const foreignActions = actions.filter(
  (action) => isPrivate(classOf(action)) && FOREIGN_SKIPPED[keyOf(action)] === undefined,
);

function resultAllowed(action: BuiltAction, persona: PersonaName): boolean {
  const allowance = FOREIGN_RESULT_ALLOWED[keyOf(action)];
  if (allowance === undefined) return false;
  return allowance.betSessionOnly !== true || betUserOf(persona) !== undefined;
}

test.describe('fremder Mandant', () => {
  for (const action of foreignActions) {
    for (const persona of PERSONAS) {
      test(`${keyOf(action)} · ${persona}`, async () => {
        const own = PERSONA_TENANT[persona];
        const targets = own === undefined ? [...TENANTS] : [otherTenant(own)];
        const params = sourceExport(action)?.params ?? [];
        for (const tenant of targets) {
          const args = buildActionArgs({ file: action.filename, params, tenant });
          const response = await callAction({ action, args, cookie: personaCookie(persona) });
          expectNoLeak({
            response,
            persona,
            label: `Action ${keyOf(action)} mit Daten von ${tenant.key}`,
            sent: response.sent,
          });
          if (resultAllowed(action, persona)) continue;
          expect(
            endedWithoutResult(response),
            `${keyOf(action)} als ${persona} mit Daten von ${tenant.key} wurde angenommen: ` +
              response.body.slice(0, 300),
          ).toBe(true);
        }
      });
    }
  }
});

/** Persona, die den Wächter der Klasse passiert, damit die vergifteten Werte die DB erreichen. */
const ERROR_PROBE_PERSONA: Record<SurfaceClass, PersonaName> = {
  public: 'anonymous',
  auth: 'anonymous',
  'bet-user': 'betA',
  'werewolf-game': 'wwHostA',
  'murderi-game': 'muPlayerA',
  'duel-room': 'duHostA',
};

test.describe('Fehlerpfade ohne SQL- und Stacktrace-Text', () => {
  for (const action of actions) {
    // Anonym kommt bei Beitritt und Claim weiter bis zur DB als ein Spieler, der schon sitzt.
    const personas = [...new Set([ERROR_PROBE_PERSONA[classOf(action)], 'anonymous' as const])];
    for (const persona of personas) {
      test(`${keyOf(action)} · ${persona}`, async () => {
        const args = buildPoisonArgs({
          file: action.filename,
          params: sourceExport(action)?.params ?? [],
          tenant: TENANT_A,
        });
        test.skip(args === undefined, 'Nur Spielcode oder keine Parameter: nichts zu vergiften');
        if (args === undefined) return;
        const response = await callAction({ action, args, cookie: personaCookie(persona) });
        expectNoLeak({
          response,
          persona,
          label: `Action ${keyOf(action)} mit vergifteten Argumenten`,
          sent: response.sent,
        });
      });
    }
  }
});

/** Ohne Kontrolle wäre der Fremd-Teil auch grün, wenn die Argumente nie passen. */
test.describe('Action-Kontrolle', () => {
  const controls: { persona: PersonaName; tenant: CanaryTenant; key: string; marker: string }[] =
    [];
  for (const [tenant, bet, mu] of [
    [TENANT_A, 'betA', 'muPlayerA'],
    [TENANT_B, 'betB', 'muPlayerB'],
  ] as const) {
    controls.push(
      {
        persona: bet,
        tenant,
        key: 'src/app/(app)/bet/[betId]/actions.ts#getBetDetail',
        marker: tenant.bet.privateBetTitle,
      },
      {
        persona: bet,
        tenant,
        key: 'src/app/(app)/bet/[betId]/actions.ts#getBetChartData',
        marker: tenant.bet.optionLabels[0],
      },
      {
        persona: mu,
        tenant,
        key: 'src/app/(app)/murderi/actions.ts#dbGetMyState',
        marker: tenant.murderi.orders[1].killer,
      },
    );
  }
  for (const control of controls) {
    test(`${control.persona} liest ${control.key} mit eigenen Daten`, async () => {
      const action = actions.find((entry) => keyOf(entry) === control.key);
      expect(action, `${control.key} fehlt im Build`).toBeDefined();
      if (action === undefined) return;
      const params = sourceExport(action)?.params ?? [];
      const response = await callAction({
        action,
        args: buildActionArgs({ file: action.filename, params, tenant: control.tenant }),
        cookie: personaCookie(control.persona),
      });
      expect(response.status).toBe(200);
      expect(response.body).toContain(control.marker);
    });
  }
});
