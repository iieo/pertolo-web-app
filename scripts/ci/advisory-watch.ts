/**
 * Advisory-Watch (.github/workflows/advisory-watch.yml): prüft alle direkten Abhängigkeiten aus
 * pnpm-lock.yaml gegen die GitHub Advisory Database (geprüfte und ungeprüfte Einträge) und die
 * Frameworks zusätzlich gegen die Advisories ihres eigenen Repositorys. Die erscheinen dort oft
 * Tage, bevor sie in der globalen Datenbank und damit in pnpm audit ankommen.
 *
 * Für jede HIGH/CRITICAL-Advisory (oder eine ohne Einstufung), die die gesperrte Version trifft,
 * öffnet das Skript ein Issue mit dem Label `advisory-watch`, einmal je GHSA-ID.
 *
 *   GH_TOKEN=… GH_REPO=owner/repo DRY_RUN=true node scripts/ci/advisory-watch.ts
 *
 * Fehler beim Abruf sind Warnungen, kein Abbruch: ein Ausfall von GitHub darf nichts blockieren.
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const API = 'https://api.github.com';
const LABEL = 'advisory-watch';

/** Paket → Repository, dessen eigene Security-Advisories zusätzlich gelesen werden. */
export const FRAMEWORK_REPOS: Readonly<Record<string, string>> = {
  next: 'vercel/next.js',
  react: 'react/react',
  'react-dom': 'react/react',
  'better-auth': 'better-auth/better-auth',
  'drizzle-orm': 'drizzle-team/drizzle-orm',
  postgres: 'porsager/postgres',
  zod: 'colinhacks/zod',
  'swagger-ui-react': 'swagger-api/swagger-ui',
};

export type LockedPackage = { name: string; version: string };
type Advisory = {
  ghsa_id: string;
  summary: string;
  severity: string | null;
  html_url: string;
  vulnerabilities: {
    package: { name: string } | null;
    vulnerable_version_range: string | null;
    // Globale Datenbank: first_patched_version, Repository-Advisories: patched_versions.
    first_patched_version?: string | { identifier: string } | null;
    patched_versions?: string | null;
  }[];
};
type Vulnerability = Advisory['vulnerabilities'][number];
type Version = { core: number[]; pre: string[] };

/** Die direkten Abhängigkeiten des Root-Importers mit der aufgelösten Version. */
export function lockedDirectDependencies(lockfile: string): LockedPackage[] {
  const root = /^importers:\n\n {2}\.:\n([\s\S]*?)(?=\n {2}\S|\npackages:)/m.exec(lockfile);
  if (!root?.[1]) return [];
  const entries = [
    ...root[1].matchAll(/^ {6}'?([^'\s:]+)'?:\n {8}specifier: .*\n {8}version: (\S+)/gm),
  ];
  return entries
    .map((match) => ({ name: match[1] ?? '', version: (match[2] ?? '').split('(')[0] ?? '' }))
    .filter((pkg) => pkg.name !== '' && parseVersion(pkg.version) !== null);
}

function parseVersion(raw: string): Version | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/.exec(raw.trim());
  if (!match) return null;
  return {
    core: [Number(match[1]), Number(match[2]), Number(match[3])],
    pre: match[4] ? match[4].split('.') : [],
  };
}

function comparePre(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return b.length - a.length;
  const index = a.findIndex((part, i) => part !== b[i]);
  if (index === -1) return a.length - b.length;
  const left = a[index] ?? '';
  const right = b[index] ?? '';
  const bothNumeric = /^\d+$/.test(left) && /^\d+$/.test(right);
  return bothNumeric ? Number(left) - Number(right) : left.localeCompare(right);
}

function compareVersions(a: Version, b: Version): number {
  const index = a.core.findIndex((part, i) => part !== b.core[i]);
  return index === -1 ? comparePre(a.pre, b.pre) : (a.core[index] ?? 0) - (b.core[index] ?? 0);
}

function satisfiesComparator(version: Version, comparator: string): boolean {
  const match = /^(>=|<=|>|<|=)?\s*(\S+)$/.exec(comparator.trim());
  const bound = match ? parseVersion(match[2] ?? '') : null;
  if (!match || !bound) return false;
  const order = compareVersions(version, bound);
  const operator = match[1] ?? '=';
  if (operator === '>=') return order >= 0;
  if (operator === '>') return order > 0;
  if (operator === '<=') return order <= 0;
  if (operator === '<') return order < 0;
  return order === 0;
}

/** GitHub-Bereiche wie `>= 16.0.0, < 16.4.5`; mehrere Bereiche mit `||`. */
export function inRange(rawVersion: string, range: string): boolean {
  const version = parseVersion(rawVersion);
  if (!version) return false;
  return range
    .split('||')
    .some((part) =>
      part.split(',').every((comparator) => satisfiesComparator(version, comparator)),
    );
}

function patchedVersions(advisory: Advisory, name: string): Version[] {
  return advisory.vulnerabilities
    .filter((vulnerability) => vulnerability.package?.name === name)
    .flatMap((vulnerability) => [
      vulnerability.first_patched_version,
      vulnerability.patched_versions,
    ])
    .map((patched) =>
      typeof patched === 'object' && patched !== null ? patched.identifier : patched,
    )
    .flatMap((patched) => (patched ? patched.split(',') : []))
    .flatMap((patched) => parseVersion(patched) ?? []);
}

function sameReleaseLine(a: Version, b: Version): boolean {
  return a.core[0] === b.core[0] && (a.core[0] !== 0 || a.core[1] === b.core[1]);
}

/**
 * Repository-Advisories tragen oft offene Bereiche wie `>=13.5.1` neben dem Fix 13.5.7. Eine
 * Version gilt deshalb auch als gepatcht, wenn sie neuer ist als jeder Fix, oder mindestens so neu
 * wie ein Fix derselben Release-Linie (gleiche Major, bei 0.x gleiche Minor).
 */
export function isPatched(rawVersion: string, patched: readonly Version[]): boolean {
  const version = parseVersion(rawVersion);
  if (!version || patched.length === 0) return false;
  const newerThanAll = patched.every((fix) => compareVersions(version, fix) >= 0);
  const fixedOnLine = patched.some(
    (fix) => sameReleaseLine(version, fix) && compareVersions(version, fix) >= 0,
  );
  return newerThanAll || fixedOnLine;
}

function affects(vulnerability: Vulnerability, pkg: LockedPackage): boolean {
  return (
    vulnerability.package?.name === pkg.name &&
    vulnerability.vulnerable_version_range !== null &&
    inRange(pkg.version, vulnerability.vulnerable_version_range)
  );
}

export function isRelevant(advisory: Advisory, pkg: LockedPackage): boolean {
  const serious = advisory.severity === null || ['high', 'critical'].includes(advisory.severity);
  return (
    serious &&
    advisory.vulnerabilities.some((vulnerability) => affects(vulnerability, pkg)) &&
    !isPatched(pkg.version, patchedVersions(advisory, pkg.name))
  );
}

async function github<T>(path: string, init: RequestInit = {}): Promise<T | null> {
  try {
    const response = await fetch(`${API}${path}`, {
      ...init,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${process.env.GH_TOKEN ?? ''}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...init.headers,
      },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as T;
  } catch (error) {
    console.log(`::warning::GitHub-API ${path.split('?')[0]}: ${String(error)}`);
    return null;
  }
}

async function advisoriesFor(pkg: LockedPackage): Promise<Advisory[]> {
  const affects = encodeURIComponent(`${pkg.name}@${pkg.version}`);
  const global = await Promise.all(
    ['reviewed', 'unreviewed'].map((type) =>
      github<Advisory[]>(`/advisories?ecosystem=npm&type=${type}&affects=${affects}&per_page=100`),
    ),
  );
  const repo = FRAMEWORK_REPOS[pkg.name];
  const own = repo
    ? await github<Advisory[]>(`/repos/${repo}/security-advisories?state=published&per_page=100`)
    : [];
  return [...global.flat(), ...(own ?? [])].filter(
    (advisory): advisory is Advisory => advisory !== null && isRelevant(advisory, pkg),
  );
}

async function openIssue(repo: string, advisory: Advisory, pkg: LockedPackage): Promise<void> {
  const existing = await github<{ total_count: number }>(
    `/search/issues?q=${encodeURIComponent(`repo:${repo} is:issue label:${LABEL} "${advisory.ghsa_id}" in:title`)}`,
  );
  if (existing === null || existing.total_count > 0) return;
  const title = `${advisory.ghsa_id}: ${pkg.name}@${pkg.version} (${advisory.severity ?? 'ohne Einstufung'})`;
  const body = [
    `${advisory.summary}`,
    '',
    `- Advisory: ${advisory.html_url}`,
    `- Gesperrte Version: \`${pkg.name}@${pkg.version}\``,
    '',
    'Gemeldet von der Advisory-Watch (.github/workflows/advisory-watch.yml). Beheben durch ein Update, oder begründet triagieren und das Issue schließen.',
  ].join('\n');
  if (process.env.DRY_RUN !== 'false') {
    console.log(`[dry run] Issue: ${title}`);
    return;
  }
  await github(`/repos/${repo}/issues`, {
    method: 'POST',
    body: JSON.stringify({ title, body, labels: [LABEL] }),
  });
  console.log(`Issue geöffnet: ${title}`);
}

async function main(): Promise<number> {
  const repo = process.env.GH_REPO;
  if (!repo || !process.env.GH_TOKEN) {
    console.log('::error::GH_TOKEN und GH_REPO fehlen.');
    return 2;
  }
  const packages = lockedDirectDependencies(readFileSync('pnpm-lock.yaml', 'utf8'));
  if (packages.length === 0) {
    console.log('::error::Keine direkten Abhängigkeiten in pnpm-lock.yaml gefunden.');
    return 2;
  }
  const findings = (
    await Promise.all(
      packages.map(async (pkg) =>
        (await advisoriesFor(pkg)).map((advisory) => ({ pkg, advisory })),
      ),
    )
  ).flat();
  const unique = [
    ...new Map(findings.map((finding) => [finding.advisory.ghsa_id, finding])).values(),
  ];
  console.log(`${packages.length} Pakete geprüft, ${unique.length} relevante Advisories.`);
  for (const { pkg, advisory } of unique) {
    console.log(
      `::warning::${advisory.ghsa_id} betrifft ${pkg.name}@${pkg.version}: ${advisory.summary}`,
    );
    await openIssue(repo, advisory, pkg);
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((code) => {
    process.exitCode = code;
  });
}
