/**
 * Schlägt fehl, wenn das Node im Docker-Image hinter einem Node-Security-Release derselben
 * Major-Linie liegt oder .nvmrc eine andere Version nennt als `FROM node:` im Dockerfile. Trivy
 * sieht die Node-Runtime im offiziellen Image nicht zuverlässig (sie kommt als Tarball, nicht als
 * Alpine-Paket), deshalb diese eigene Prüfung gegen https://nodejs.org/dist/index.json, wo jedes
 * Security-Release `security: true` trägt.
 *
 *   node scripts/ci/check-node-security-release.ts
 *
 * Ein Release zählt erst, wenn das Image-Tag unserer Variante (z. B. `22.23.5-alpine3.24`)
 * auf Docker Hub existiert; vorher gibt es nichts zum Pinnen, also nur eine Warnung.
 * nodejs.org oder Docker Hub nicht erreichbar: Warnung, kein Fehler.
 *
 * Exit: 0 aktuell, 1 hinter einem Security-Release mit veröffentlichtem Image oder .nvmrc weicht
 * ab, 2 kein Pin gefunden.
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const NODE_DOCKERFILES = ['Dockerfile'] as const;
export const NVMRC = '.nvmrc';
const NODE_INDEX_URL = 'https://nodejs.org/dist/index.json';
const ATTEMPTS = 3;

export type NodeRelease = { version: string; date: string; security: boolean };
export type NodePin = { version: string; variant: string };
type Version = { major: number; minor: number; patch: number };
export type TagState = 'present' | 'absent' | 'unknown';

/** `FROM node:22.23.5-alpine3.24@sha256:… AS base` ergibt `{ version: '22.23.5', variant: '-alpine3.24' }`. */
export function parseNodePins(dockerfile: string): NodePin[] {
  const pins = [
    ...dockerfile.matchAll(/^\s*FROM\s+(?:--platform=\S+\s+)?node:(\d+\.\d+\.\d+)([^@\s]*)/gim),
  ].map((match) => ({ version: match[1] ?? '', variant: match[2] ?? '' }));
  const unique = new Map(pins.map((pin) => [`${pin.version}${pin.variant}`, pin]));
  return [...unique.values()].filter((pin) => pin.version !== '');
}

/** `v22.23.5` ergibt `22.23.5`; ein Alias wie `lts/*` oder nur `22` ergibt null. */
export function parseNvmrc(content: string): string | null {
  const match = /^v?(\d+\.\d+\.\d+)\s*$/.exec(content.trim());
  return match?.[1] ?? null;
}

/** Die Pins, deren Version nicht der aus .nvmrc entspricht. */
export function nvmrcMismatches<T extends NodePin>(nvmrc: string | null, pins: readonly T[]): T[] {
  return pins.filter((pin) => pin.version !== nvmrc);
}

function parseVersion(version: string): Version | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version.trim());
  if (!match) return null;
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) };
}

function compareVersions(a: Version, b: Version): number {
  return a.major - b.major || a.minor - b.minor || a.patch - b.patch;
}

/** Alle neueren Security-Releases auf der Major-Linie von `current`, älteste zuerst. */
export function securityReleasesAfter(
  current: string,
  releases: readonly NodeRelease[],
): NodeRelease[] {
  const ours = parseVersion(current);
  if (!ours) throw new Error(`Keine Node-Version: ${current}`);
  return releases
    .filter((release) => release.security)
    .flatMap((release) => {
      const parsed = parseVersion(release.version);
      return parsed && parsed.major === ours.major && compareVersions(parsed, ours) > 0
        ? [{ release, parsed }]
        : [];
    })
    .sort((a, b) => compareVersions(a.parsed, b.parsed))
    .map(({ release }) => release);
}

export function imageTagFor(release: NodeRelease, variant: string): string {
  return `${release.version.replace(/^v/, '')}${variant}`;
}

/** Teilt in Releases, deren Image schon da ist (Fehler), und solche, die noch warten (Warnung). */
export function splitByImage(
  newer: readonly NodeRelease[],
  variant: string,
  tagStates: ReadonlyMap<string, TagState>,
): { actionable: NodeRelease[]; awaitingImage: NodeRelease[] } {
  const actionable = newer.filter(
    (release) => tagStates.get(imageTagFor(release, variant)) === 'present',
  );
  return {
    actionable,
    awaitingImage: newer.filter((release) => !actionable.includes(release)),
  };
}

function describe(releases: readonly NodeRelease[]): string {
  return releases
    .map((release) => `${release.version.replace(/^v/, '')} (${release.date})`)
    .join(', ');
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchIndex(attempt = 1): Promise<NodeRelease[] | null> {
  try {
    const response = await fetch(NODE_INDEX_URL, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as NodeRelease[];
  } catch (error) {
    if (attempt >= ATTEMPTS) {
      console.log(
        `::warning::${NODE_INDEX_URL} nicht erreichbar (${String(error)}), übersprungen.`,
      );
      return null;
    }
    await sleep(5_000 * attempt);
    return fetchIndex(attempt + 1);
  }
}

async function fetchTagState(tag: string, attempt = 1): Promise<TagState> {
  const url = `https://hub.docker.com/v2/namespaces/library/repositories/node/tags/${encodeURIComponent(tag)}`;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (response.status === 200) return 'present';
    if (response.status === 404) return 'absent';
    throw new Error(`HTTP ${response.status}`);
  } catch (error) {
    if (attempt >= ATTEMPTS) {
      console.log(`::warning::Docker Hub für node:${tag} nicht erreichbar (${String(error)}).`);
      return 'unknown';
    }
    await sleep(5_000 * attempt);
    return fetchTagState(tag, attempt + 1);
  }
}

async function main(): Promise<number> {
  const pins = NODE_DOCKERFILES.flatMap((file) =>
    parseNodePins(readFileSync(file, 'utf8')).map((pin) => ({ file, ...pin })),
  );
  if (pins.length === 0) {
    console.log(`::error::Keine Zeile \`FROM node:<X.Y.Z>\` in ${NODE_DOCKERFILES.join(', ')}.`);
    return 2;
  }
  const nvmrc = parseNvmrc(readFileSync(NVMRC, 'utf8'));
  const mismatched = nvmrcMismatches(nvmrc, pins);
  for (const pin of mismatched) {
    console.log(
      `::error file=${NVMRC}::${NVMRC} nennt ${nvmrc ?? 'keine exakte Version'}, ${pin.file} aber node:${pin.version}${pin.variant}. Beide auf dieselbe Version setzen.`,
    );
  }

  const releases = await fetchIndex();
  if (!releases) return mismatched.length > 0 ? 1 : 0;

  const checks = await Promise.all(
    pins.map(async (pin) => {
      const newer = securityReleasesAfter(pin.version, releases);
      const tags = newer.map((release) => imageTagFor(release, pin.variant));
      const states = await Promise.all(tags.map((tag) => fetchTagState(tag)));
      const tagStates = new Map(tags.map((tag, index) => [tag, states[index] ?? 'unknown']));
      return { pin, ...splitByImage(newer, pin.variant, tagStates) };
    }),
  );

  for (const { pin, actionable, awaitingImage } of checks) {
    if (actionable.length > 0) {
      console.log(
        `::error file=${pin.file}::Node ${pin.version} liegt hinter Security-Release ${describe(actionable)}. Das neueste davon in FROM node:<version>${pin.variant} pinnen und .nvmrc mitziehen.`,
      );
    }
    if (awaitingImage.length > 0) {
      console.log(
        `::warning file=${pin.file}::Node ${pin.version} liegt hinter ${describe(awaitingImage)}, das Image-Tag gibt es auf Docker Hub aber noch nicht.`,
      );
    }
    if (actionable.length === 0 && awaitingImage.length === 0) {
      console.log(
        `${pin.file}: Node ${pin.version}${pin.variant} ist auf dem neuesten Security-Stand.`,
      );
    }
  }
  return mismatched.length > 0 || checks.some((check) => check.actionable.length > 0) ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((code) => {
    process.exitCode = code;
  });
}
