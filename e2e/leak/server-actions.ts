import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { send, type LeakResponse } from './http';
import { REPO_ROOT } from './inventory';

/**
 * Server Actions aus dem Build-Manifest. Die Action-ID ist ein Inhalts-Hash und ändert sich mit
 * jedem Build, deshalb wird sie zur Laufzeit gelesen und nie im Code festgehalten. Stabil ist
 * das Paar aus Quelldatei und Exportname.
 */

const MANIFEST = join(REPO_ROOT, '.next/server/server-reference-manifest.json');

interface ManifestEntry {
  filename?: string;
  exportedName?: string;
  workers?: Record<string, unknown>;
}

export interface BuiltAction {
  id: string;
  filename: string;
  exportedName: string;
  /** Seite, deren Bundle die Action enthält (Ziel des POST). Ohne Parameter bevorzugt. */
  hostPath: string;
}

function pagePattern(worker: string): string {
  const path = worker
    .replace(/^app/, '')
    .replace(/\/page$/, '')
    .replace(/\/\([^/]+\)/g, '');
  return path === '' ? '/' : path;
}

interface ManifestAction {
  id: string;
  filename: string;
  exportedName: string;
  hostPath: string | undefined;
}

function readManifestActions(): ManifestAction[] {
  if (!existsSync(MANIFEST)) return [];
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8')) as {
    node?: Record<string, ManifestEntry>;
  };
  return Object.entries(manifest.node ?? {})
    .flatMap(([id, entry]) => {
      if (entry.filename === undefined || entry.exportedName === undefined) return [];
      const pages = Object.keys(entry.workers ?? {})
        .filter((worker) => worker.endsWith('/page'))
        .map(pagePattern)
        .sort((a, b) => Number(a.includes('[')) - Number(b.includes('[')) || a.localeCompare(b));
      const [hostPattern] = pages;
      // Die Seite rendert nach der Action nicht mit; ein Platzhalter im Pfad reicht.
      const hostPath = hostPattern?.replace(/\[(?:\.\.\.)?[A-Za-z]+\]/g, 'LKXX');
      return [{ id, filename: entry.filename, exportedName: entry.exportedName, hostPath }];
    })
    .sort((a, b) =>
      `${a.filename}#${a.exportedName}`.localeCompare(`${b.filename}#${b.exportedName}`),
    );
}

/** Actions, die der Sweep per POST aufrufen kann: ihr Bundle hängt an mindestens einer Seite. */
export function readBuiltActions(): BuiltAction[] {
  return readManifestActions().flatMap(({ hostPath, ...action }) =>
    hostPath === undefined ? [] : [{ ...action, hostPath }],
  );
}

/**
 * Actions im Build ohne Seite (nur von Routen oder Layouts referenziert). Der Sweep findet für
 * sie keinen Pfad zum POST; die Abdeckungsprüfung in `server-actions.spec.ts` meldet sie.
 */
export function readUnhostedActionKeys(): string[] {
  return readManifestActions()
    .filter((action) => action.hostPath === undefined)
    .map((action) => `${action.filename}#${action.exportedName}`);
}

/**
 * Die Middleware lässt `/bet/*` schon bei irgendeinem Sitzungs-Cookie durch. Ohne Sitzung
 * schicken die Proben deshalb ein gefälschtes mit, so wie ein Angreifer es täte: die Action
 * selbst muss ablehnen.
 */
export const FORGED_SESSION_COOKIE = 'better-auth.session_token=leak-forged.invalid';

export function withForgedSession(path: string, cookie: string): string {
  if (!path.startsWith('/bet') || cookie.includes('better-auth.session_token=')) return cookie;
  return cookie.length > 0 ? `${cookie}; ${FORGED_SESSION_COOKIE}` : FORGED_SESSION_COOKIE;
}

export async function callAction({
  action,
  args,
  cookie,
}: {
  action: BuiltAction;
  args: unknown[];
  cookie: string;
}): Promise<LeakResponse & { sent: string }> {
  const body = JSON.stringify(args);
  const response = await send({
    method: 'POST',
    path: action.hostPath,
    cookie: withForgedSession(action.hostPath, cookie),
    headers: {
      'next-action': action.id,
      'content-type': 'text/plain;charset=UTF-8',
      accept: 'text/x-component',
      origin: new URL(process.env.E2E_BASE_URL ?? 'http://localhost:3199').origin,
    },
    body,
  });
  return { ...response, sent: `${action.hostPath}\n${body}\n${cookie}` };
}

/** Die Zeile `1:` des RSC-Payloads trägt den Rückgabewert der Action. */
function resultRow(body: string): string {
  const line = body.split('\n').find((row) => row.startsWith('1:'));
  return line === undefined ? '' : line.slice(2);
}

export type ActionOutcome =
  | { kind: 'rejected'; reason: string }
  | { kind: 'result'; value: unknown }
  | { kind: 'unparsed'; row: string };

/**
 * Wertet die Antwort einer Action aus. Abgelehnt ist sie nur, wenn sie mit Fehler (Digest im
 * Produktions-Build), Weiterleitung, ohne Rückgabewert oder mit einem `Result<T>` endet, dessen
 * oberste Ebene `success: false` ist. Ein `"success":false` irgendwo in verschachtelten Daten
 * zählt nicht. Eine Zeile, die sich nicht als JSON lesen lässt, gilt nicht als Ablehnung.
 */
export function actionOutcome(response: LeakResponse): ActionOutcome {
  if (response.status >= 300) return { kind: 'rejected', reason: `Status ${response.status}` };
  if ((response.headers['x-action-redirect'] ?? '') !== '') {
    return { kind: 'rejected', reason: 'Weiterleitung' };
  }
  const row = resultRow(response.body);
  if (row === '') return { kind: 'rejected', reason: 'kein Rückgabewert' };
  if (row.startsWith('E{')) return { kind: 'rejected', reason: 'Fehler' };
  let value: unknown;
  try {
    value = JSON.parse(row) as unknown;
  } catch {
    return { kind: 'unparsed', row };
  }
  if (value === null || value === '$undefined') {
    return { kind: 'rejected', reason: 'kein Rückgabewert' };
  }
  if (
    typeof value === 'object' &&
    !Array.isArray(value) &&
    (value as { success?: unknown }).success === false
  ) {
    return { kind: 'rejected', reason: 'success: false' };
  }
  return { kind: 'result', value };
}

/** Ob die Action ohne Ergebnis endete. Alle Pertolo-Actions liefern `Result<T>`. */
export function endedWithoutResult(response: LeakResponse): boolean {
  return actionOutcome(response).kind === 'rejected';
}

export function resultOf(response: LeakResponse): unknown {
  const outcome = actionOutcome(response);
  return outcome.kind === 'result' ? outcome.value : undefined;
}
