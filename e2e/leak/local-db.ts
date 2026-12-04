/**
 * Schutz vor einem Lauf gegen eine echte Datenbank: Seed und Sweep schreiben Testdaten und
 * löschen vorher die eigenen IDs. Erlaubt sind nur lokale Hosts und der Service-Name in CI.
 */

const LOCAL_DB_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]', 'postgres']);

export function assertLocalDatabase(raw: string | undefined = process.env.DATABASE_URL): void {
  if (raw === undefined || raw.length === 0) {
    throw new Error('DATABASE_URL fehlt. Der Leak Sweep läuft nur gegen eine Wegwerf-DB.');
  }
  let host: string;
  try {
    host = new URL(raw).hostname;
  } catch {
    throw new Error('DATABASE_URL ist keine gültige URL. Abbruch.');
  }
  if (!LOCAL_DB_HOSTS.has(host)) {
    throw new Error(`DATABASE_URL zeigt nicht auf einen lokalen Host (${host}). Abbruch.`);
  }
}
