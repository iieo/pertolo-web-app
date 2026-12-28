import type { z } from 'zod';

import type { SoloSlug } from '../catalog';

/**
 * Everything one game keeps on this phone, under `solo-<slug>`. `progress` stays for good (levels,
 * unlocks, books), `run` is the game that can be continued.
 */
export interface SaveData<Progress, Run> {
  progress: Progress;
  run: Run | null;
  /** Other unfinished runs, last one first. Only with `slotOf`. */
  parked: readonly Run[];
  /** Best score by board, for example per level. The kit keeps it. */
  best: Readonly<Record<string, number>>;
  /** Finished games. */
  plays: number;
  /**
   * Which open game may write into which place, newest first: `[place, id]`. Every start takes the
   * place over, so the same run in another tab stops instead of writing old data back.
   */
  owners?: readonly Owner[];
}

type Owner = readonly [place: string, id: string];

export interface SaveRules<Progress, Run> {
  /** Raise it when the shape of progress or run changes, and add a step to `migrate`. */
  version: number;
  progress: z.ZodType<Progress>;
  newProgress: () => Progress;
  run: z.ZodType<Run>;
  /**
   * Runs with different names are kept side by side, for example `daily-2026-05-01`, `level-3` or
   * `endless`. The name must not change while a run is played. Without it there is one saved run.
   */
  slotOf?: (run: Run) => string;
  /** False while nobody would miss the run, for example before the first move. Default true. */
  isBegun?: (run: Run) => boolean;
  /**
   * Turns data of an older version into the current shape. Whatever does not fit the schema
   * afterwards is dropped. Without it an older progress is only kept if it still fits.
   */
  migrate?: (
    old: { progress: unknown; run: unknown },
    version: number,
  ) => {
    progress: unknown;
    run: unknown;
  };
}

interface Envelope {
  v: number;
  progress: unknown;
  run: unknown;
  parked: unknown;
  best: unknown;
  plays: unknown;
  owners?: unknown;
}

/** More would fill localStorage. The oldest run goes first. */
export const MAX_PARKED = 12;
/** Places outlive their runs, a game in another tab may not have begun yet. */
const MAX_OWNERS = 24;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function readBest(value: unknown): Record<string, number> {
  if (!isObject(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, number] => Number.isFinite(entry[1])),
  );
}

function readOwners(value: unknown): Owner[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (one): one is Owner =>
        Array.isArray(one) && one.length === 2 && one.every((part) => typeof part === 'string'),
    )
    .slice(0, MAX_OWNERS);
}

export function emptySave<P, R>(rules: SaveRules<P, R>): SaveData<P, R> {
  return { progress: rules.newProgress(), run: null, parked: [], best: {}, plays: 0 };
}

const begun = <P, R>(rules: SaveRules<P, R>, run: R) => rules.isBegun?.(run) ?? true;
/** Name of the place of a run. */
export const placeOf = <P, R>(rules: SaveRules<P, R>, run: R) => rules.slotOf?.(run) ?? 'main';
const sameSlot = <P, R>(rules: SaveRules<P, R>, a: R, b: R) =>
  placeOf(rules, a) === placeOf(rules, b);

/** The unfinished run in the place of `like`, if there is one. */
export function savedRun<P, R>(rules: SaveRules<P, R>, data: SaveData<P, R>, like: R): R | null {
  if (data.run !== null && sameSlot(rules, data.run, like)) return data.run;
  return data.parked.find((run) => sameSlot(rules, run, like)) ?? null;
}

/** Whether starting `next` costs a run somebody has begun. */
export function replacesRun<P, R>(rules: SaveRules<P, R>, data: SaveData<P, R>, next: R): boolean {
  const old = savedRun(rules, data, next);
  return old !== null && old !== next && begun(rules, old);
}

/** Makes `run` the current one and puts the one before aside. */
export function withRun<P, R>(
  rules: SaveRules<P, R>,
  data: SaveData<P, R>,
  run: R,
): SaveData<P, R> {
  const parked = [data.run, ...data.parked].filter(
    (other): other is R => other !== null && !sameSlot(rules, other, run) && begun(rules, other),
  );
  return { ...data, run, parked: parked.slice(0, MAX_PARKED) };
}

/** Like `withRun`, and from now on only the game with this id may write into the place. */
export function claimRun<P, R>(
  rules: SaveRules<P, R>,
  data: SaveData<P, R>,
  run: R,
  id: string,
): SaveData<P, R> {
  const place = placeOf(rules, run);
  const others = (data.owners ?? []).filter(([other]) => other !== place);
  return {
    ...withRun(rules, data, run),
    owners: [[place, id] as const, ...others].slice(0, MAX_OWNERS),
  };
}

export function ownsPlace<P, R>(data: SaveData<P, R>, place: string, id: string): boolean {
  return data.owners?.some(([other, owner]) => other === place && owner === id) ?? false;
}

/** Takes the run of this place away and leaves all others. */
export function withoutRun<P, R>(
  rules: SaveRules<P, R>,
  data: SaveData<P, R>,
  place: string,
): SaveData<P, R> {
  const stays = (run: R) => placeOf(rules, run) !== place;
  return {
    ...data,
    run: data.run !== null && stays(data.run) ? data.run : null,
    parked: data.parked.filter(stays),
  };
}

export function writeSave<P, R>(rules: SaveRules<P, R>, data: SaveData<P, R>): string {
  return JSON.stringify({ v: rules.version, ...data } satisfies Envelope);
}

/**
 * Never throws. Broken parts are dropped one by one: a broken run costs only the run. `intact` is
 * false when progress was lost, the store then keeps a copy of the text.
 */
export function readSave<P, R>(
  rules: SaveRules<P, R>,
  raw: string | null,
): { data: SaveData<P, R>; intact: boolean } {
  const empty = emptySave(rules);
  if (raw === null) return { data: empty, intact: true };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed)) return { data: empty, intact: false };
    const version = Number(parsed.v);
    let parts = { progress: parsed.progress, run: parsed.run };
    let parked: unknown[] = Array.isArray(parsed.parked) ? parsed.parked : [];
    if (version !== rules.version) {
      const old = parts;
      // A run of another version is only trusted when a migration looked at it.
      parts = { progress: old.progress, run: null };
      const { migrate } = rules;
      if (version < rules.version && migrate) {
        parts = migrate(old, version);
        parked = parked.map((run) => migrate({ progress: old.progress, run }, version).run);
      } else parked = [];
    }
    const progress = rules.progress.safeParse(parts.progress);
    const run = parts.run == null ? null : rules.run.safeParse(parts.run);
    const owners = readOwners(parsed.owners);
    return {
      data: {
        progress: progress.success ? progress.data : empty.progress,
        run: run?.success ? run.data : null,
        parked: parked
          .slice(0, MAX_PARKED)
          .map((one) => rules.run.safeParse(one))
          .flatMap((one) => (one.success ? [one.data] : [])),
        best: readBest(parsed.best),
        plays: typeof parsed.plays === 'number' && parsed.plays >= 0 ? Math.floor(parsed.plays) : 0,
        ...(owners.length > 0 && { owners }),
      },
      intact: progress.success,
    };
  } catch {
    return { data: empty, intact: false };
  }
}

export interface SaveStore<Progress, Run> {
  get: () => SaveData<Progress, Run>;
  /** Stable empty data for the server and the first picture. */
  initial: () => SaveData<Progress, Run>;
  /** Changes what is stored right now, also when another tab wrote it. Same object: no change. */
  update: (change: (old: SaveData<Progress, Run>) => SaveData<Progress, Run>) => void;
  /** Starts from nothing and keeps a copy of the text. */
  reset: () => void;
  /** False while the phone does not keep the data: storage full or blocked. */
  isSaved: () => boolean;
  subscribe: (onChange: () => void) => () => void;
}

export function createSaveStore<P, R>(slug: string, rules: SaveRules<P, R>): SaveStore<P, R> {
  const key = `solo-${slug}`;
  const initial = emptySave(rules);
  const listeners = new Set<() => void>();
  let data: SaveData<P, R> | undefined;
  /** The text in storage when we last looked. After a failed write `data` is newer than this. */
  let seen: string | null = null;
  let saved = true;

  const keepCopy = (raw: string) => {
    try {
      localStorage.setItem(`${key}-copy`, raw);
    } catch {}
  };

  /** Reads again if another tab wrote. Tells whether something changed. */
  const refresh = (): boolean => {
    let raw: string | null;
    try {
      raw = localStorage.getItem(key);
    } catch {
      // Without storage the game still runs, it just does not survive a reload.
      saved = false;
      data ??= initial;
      return false;
    }
    if (data !== undefined && raw === seen) return false;
    const read = readSave(rules, raw);
    if (!read.intact && raw !== null) {
      console.warn(`[solo] could not read ${key}, kept a copy`);
      keepCopy(raw);
    }
    seen = raw;
    data = read.data;
    return true;
  };

  const get = () => {
    if (data === undefined) refresh();
    return data ?? initial;
  };
  const notify = () => listeners.forEach((listener) => listener());
  const update = (change: (old: SaveData<P, R>) => SaveData<P, R>) => {
    const moved = refresh();
    const old = get();
    const next = change(old);
    if (next !== old) {
      data = next;
      try {
        const text = writeSave(rules, next);
        localStorage.setItem(key, text);
        seen = text;
        saved = true;
      } catch {
        saved = false;
      }
    } else if (!moved) return;
    notify();
  };

  const onStorage = (e: StorageEvent) => {
    if ((e.key === key || e.key === null) && refresh()) notify();
  };
  // A page out of the back and forward cache has missed the events.
  const onShow = () => {
    if (refresh()) notify();
  };

  return {
    initial: () => initial,
    get,
    update,
    reset: () => {
      refresh();
      if (seen !== null) keepCopy(seen);
      update(() => emptySave(rules));
    },
    isSaved: () => saved,
    subscribe: (onChange) => {
      const first = listeners.size === 0;
      listeners.add(onChange);
      if (first) {
        window.addEventListener('storage', onStorage);
        window.addEventListener('pageshow', onShow);
        // Nobody listened for a while, for example on the overview of all games.
        if (data !== undefined) onShow();
      }
      return () => {
        listeners.delete(onChange);
        if (listeners.size > 0) return;
        window.removeEventListener('storage', onStorage);
        window.removeEventListener('pageshow', onShow);
      };
    },
  };
}

const stores = new Map<
  SoloSlug,
  { rules: SaveRules<unknown, unknown>; store: SaveStore<unknown, unknown> }
>();

export function saveStoreFor(
  slug: SoloSlug,
  rules: SaveRules<unknown, unknown>,
): SaveStore<unknown, unknown> {
  const known = stores.get(slug);
  // Hot reload brings new rules, the old store would still hold data of the old shape.
  if (known?.rules === rules) return known.store;
  const store = createSaveStore(slug, rules);
  stores.set(slug, { rules, store });
  return store;
}
