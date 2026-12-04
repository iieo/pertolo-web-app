import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { errorTextFindings } from './detectors';
import {
  REPO_ROOT,
  listActionFiles,
  listPages,
  listRoutes,
  readMiddlewareRules,
  reachesGuard,
  type ActionFile,
} from './inventory';
import {
  ACTION_EXPORT_CLASSES,
  ACTION_FILE_CLASSES,
  ACTION_GUARD_EXCEPTIONS,
  GUARDS,
  PAGE_CLASSES,
  ROUTE_CLASSES,
  ROUTE_GUARD_EXCEPTIONS,
  type SurfaceClass,
} from './manifest';
import { actionOutcome } from './server-actions';

/**
 * Ratchet ohne App: jede Route, jede Seite und jede Server Action ist klassifiziert, und die
 * Klassifizierung passt statisch zum Code. Neue, unklassifizierte Dateien und verwaiste
 * Manifest-Einträge lassen den Test scheitern.
 */

const routes = listRoutes();
const pages = listPages();
const actionFiles = listActionFiles();
const actionsByFile = new Map(actionFiles.map((file) => [file.file, file]));

function diffKeys(actual: string[], manifest: Record<string, unknown>) {
  const known = new Set(Object.keys(manifest));
  const present = new Set(actual);
  return {
    unclassified: actual.filter((file) => !known.has(file)),
    stale: [...known].filter((file) => !present.has(file)),
  };
}

function surfaceOf(file: ActionFile, exportName: string): SurfaceClass | undefined {
  return ACTION_EXPORT_CLASSES[`${file.file}#${exportName}`] ?? ACTION_FILE_CLASSES[file.file];
}

function exportReachesGuard(file: ActionFile, exportName: string): boolean {
  const action = file.exports.find((candidate) => candidate.name === exportName);
  const surface = surfaceOf(file, exportName);
  if (action === undefined || surface === undefined) return false;
  return reachesGuard({
    action,
    locals: file.locals,
    isGuard: (name) => GUARDS[surface].some((pattern) => pattern.test(name)),
  });
}

function needsGuard(surface: SurfaceClass | undefined): boolean {
  return surface !== undefined && GUARDS[surface].length > 0;
}

describe('Leak-Inventar', () => {
  it('findet die Oberfläche (sonst wäre jeder Vergleich leer)', () => {
    expect(routes.length).toBeGreaterThanOrEqual(5);
    expect(pages.length).toBeGreaterThan(25);
    expect(actionFiles.length).toBeGreaterThanOrEqual(10);
  });

  it('klassifiziert jede Route', () => {
    const { unclassified, stale } = diffKeys(
      routes.map((route) => route.file),
      ROUTE_CLASSES,
    );
    expect(unclassified, 'Neue Route: in ROUTE_CLASSES (e2e/leak/manifest.ts) eintragen').toEqual(
      [],
    );
    expect(stale, 'Route existiert nicht mehr: Eintrag entfernen').toEqual([]);
  });

  it('klassifiziert jede Seite', () => {
    const { unclassified, stale } = diffKeys(
      pages.map((page) => page.file),
      PAGE_CLASSES,
    );
    expect(unclassified, 'Neue Seite: in PAGE_CLASSES eintragen').toEqual([]);
    expect(stale, 'Seite existiert nicht mehr: Eintrag entfernen').toEqual([]);
  });

  it("klassifiziert jede 'use server'-Datei", () => {
    const { unclassified, stale } = diffKeys(
      actionFiles.map((file) => file.file),
      ACTION_FILE_CLASSES,
    );
    expect(unclassified, "Neue 'use server'-Datei: in ACTION_FILE_CLASSES eintragen").toEqual([]);
    expect(stale, 'Datei existiert nicht mehr: Eintrag entfernen').toEqual([]);
  });

  it('jede exportierte Server Action erreicht den Wächter ihrer Klasse', () => {
    const missing = actionFiles.flatMap((file) =>
      file.exports
        .filter((action) => needsGuard(surfaceOf(file, action.name)))
        .filter((action) => ACTION_GUARD_EXCEPTIONS[`${file.file}#${action.name}`] === undefined)
        .filter((action) => !exportReachesGuard(file, action.name))
        .map((action) => `${file.file}#${action.name} (${surfaceOf(file, action.name)})`),
    );
    expect(
      missing,
      'Diese Actions prüfen weder Sitzung noch Spiel-Cookie (getSession, requireSession, ' +
        'readToken, getClaimToken …). Wächter ergänzen oder begründet in ' +
        'ACTION_GUARD_EXCEPTIONS eintragen.',
    ).toEqual([]);
  });

  it('Ausnahmen für Actions sind weder verwaist noch überflüssig', () => {
    const problems = [
      ...Object.keys(ACTION_GUARD_EXCEPTIONS),
      ...Object.keys(ACTION_EXPORT_CLASSES),
    ].flatMap((key) => {
      const [file = '', name = ''] = key.split('#');
      const parsed = actionsByFile.get(file);
      if (parsed === undefined || !parsed.exports.some((action) => action.name === name)) {
        return [`${key}: gibt es nicht mehr`];
      }
      if (ACTION_GUARD_EXCEPTIONS[key] !== undefined && exportReachesGuard(parsed, name)) {
        return [`${key}: erreicht inzwischen einen Wächter, Ausnahme entfernen`];
      }
      return [];
    });
    expect(problems).toEqual([]);
  });

  it('jede Route mit privater Klasse prüft Zugriff', () => {
    const missing = routes.flatMap((route) => {
      const surface = ROUTE_CLASSES[route.file];
      if (!needsGuard(surface) || surface === undefined) return [];
      if (ROUTE_GUARD_EXCEPTIONS[route.file] !== undefined) return [];
      const source = readFileSync(join(REPO_ROOT, route.file), 'utf8');
      const guarded = GUARDS[surface].some((pattern) =>
        new RegExp(`\\b${pattern.source.replace(/^\^|\$$/g, '')}\\(`).test(source),
      );
      return guarded ? [] : [`${route.file} (${surface})`];
    });
    expect(missing, 'Routen ohne erkennbaren Wächter').toEqual([]);
  });

  it('Routen-Ausnahmen zeigen auf existierende Routen', () => {
    const files = new Set(routes.map((route) => route.file));
    expect(Object.keys(ROUTE_GUARD_EXCEPTIONS).filter((file) => !files.has(file))).toEqual([]);
  });

  it('jede Bet-Seite liegt hinter der Middleware, Anmeldeseiten davor', () => {
    const { matchers, openPrefixes } = readMiddlewareRules();
    expect(matchers, 'Matcher der Middleware nicht gefunden').toContain('/bet/:path*');
    const wrong = pages.flatMap((page) => {
      const surface = PAGE_CLASSES[page.file];
      const open = openPrefixes.some((prefix) => page.pattern.startsWith(prefix));
      const covered = page.pattern === '/bet' || page.pattern.startsWith('/bet/');
      if (surface === 'bet-user' && (!covered || open)) return [`${page.file}: nicht geschützt`];
      if (surface !== 'bet-user' && covered && !open) {
        return [`${page.file}: liegt hinter der Middleware, ist aber ${surface}`];
      }
      return [];
    });
    expect(wrong).toEqual([]);
  });
});

describe('Detektoren (Selbsttest)', () => {
  const rsc = (row: string) => ({
    status: 200,
    headers: {},
    setCookies: [],
    body: `0:{"a":"$@1","f":"","b":"x"}\n1:${row}\n`,
  });

  it('wertet nur das oberste success: false als Ablehnung', () => {
    expect(actionOutcome(rsc('{"success":false,"error":"Nicht authentifiziert"}')).kind).toBe(
      'rejected',
    );
    expect(actionOutcome(rsc('{"success":true,"data":{"items":[{"success":false}]}}')).kind).toBe(
      'result',
    );
    expect(actionOutcome(rsc('"$undefined"')).kind).toBe('rejected');
    expect(actionOutcome(rsc('E{"digest":"123"}')).kind).toBe('rejected');
    expect(actionOutcome(rsc('{"success":false')).kind).toBe('unparsed');
  });

  it('erkennt SQL-, DB- und Stacktrace-Text, auch JSON-escaped', () => {
    const leaks = [
      'Failed query: select "id" from "bets" where "id" = $1\nparams: abc',
      JSON.stringify({ error: 'Failed query: select 1\nparams: x' }),
      JSON.stringify({ error: 'relation "bets" does not exist' }),
      JSON.stringify({ code: '42P01' }),
      'invalid input syntax for type uuid: "x"',
      'Error: boom\n    at getBetDetail (/app/src/app/(app)/bet/[betId]/actions.ts:42:7)',
      '    at async Object.run (/app/.next/server/chunks/123.js:1:4567)',
    ];
    for (const text of leaks) expect(errorTextFindings(text), text).not.toEqual([]);
    const clean = [
      JSON.stringify({
        success: false,
        error: 'Etwas ist schiefgelaufen. Bitte versuch es noch einmal.',
      }),
      JSON.stringify({ success: false, error: 'SERVER_ERROR' }),
      JSON.stringify({ code: 'LKWA' }),
      '<script src="/_next/static/chunks/main.js"></script>',
    ];
    for (const text of clean) expect(errorTextFindings(text), text).toEqual([]);
  });
});
