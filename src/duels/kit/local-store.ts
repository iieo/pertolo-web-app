import type { DuelSlug } from '../catalog';
import { engineVersion, type Series } from '../core';
import type { AnyDuelEngine, DuelOptions, Seat } from '../types';
import { dropDraft } from './draft';

/** A running game on one phone. Saved after every move, so it survives a reload. */
export interface LocalSession {
  v: 1;
  engine: number;
  names: readonly [string, string];
  options: DuelOptions;
  starter: Seat;
  series: Series;
  state: unknown;
  /** Who acts now, or acted last. */
  acting: Seat;
  /** Playing time in ms since the epoch-like start. Stands still while nobody plays. */
  clock: number;
}

function isSeat(value: unknown): value is Seat {
  return value === 0 || value === 1;
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function parse(engine: AnyDuelEngine, raw: string | null): LocalSession | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Partial<LocalSession> | null;
    if (!s || s.v !== 1 || s.engine !== engineVersion(engine)) return null;
    const namesOk =
      Array.isArray(s.names) && s.names.length === 2 && s.names.every((n) => typeof n === 'string');
    const seriesOk =
      Array.isArray(s.series?.wins) &&
      s.series.wins.length === 2 &&
      s.series.wins.every(isCount) &&
      isCount(s.series.draws);
    if (!namesOk || !seriesOk || !isSeat(s.starter) || !isSeat(s.acting)) return null;
    if (typeof s.options !== 'object' || s.options === null || !Number.isFinite(s.clock)) {
      return null;
    }
    // A state the engine can't read any more is as good as none.
    engine.active(s.state);
    engine.result(s.state);
    engine.view(s.state, 0);
    engine.view(s.state, 1);
    return s as LocalSession;
  } catch {
    return null;
  }
}

export interface LocalStore {
  get: () => LocalSession | null;
  set: (session: LocalSession | null) => void;
  /** Saves the time played without a re-render. */
  saveClock: (clock: number) => void;
  subscribe: (onChange: () => void) => () => void;
}

const stores = new Map<DuelSlug, LocalStore>();

export function localStoreFor(slug: DuelSlug, engine: AnyDuelEngine): LocalStore {
  const existing = stores.get(slug);
  if (existing) return existing;

  const key = `duel-${slug}-v1`;
  const listeners = new Set<() => void>();
  let session: LocalSession | null | undefined;

  const write = (next: LocalSession | null) => {
    try {
      if (next) localStorage.setItem(key, JSON.stringify(next));
      else localStorage.removeItem(key);
    } catch {
      // Without storage the game still runs, it just does not survive a reload.
    }
  };

  const store: LocalStore = {
    get: () => {
      if (session === undefined) {
        try {
          session = parse(engine, localStorage.getItem(key));
        } catch {
          session = null;
        }
      }
      return session;
    },
    set: (next) => {
      // A match ends or a new one starts: what somebody typed belongs to nobody any more.
      if (!next || !session) dropDraft(slug);
      session = next;
      write(next);
      listeners.forEach((listener) => listener());
    },
    saveClock: (clock) => {
      if (!session) return;
      // In place: a new object would count as a move for everyone who subscribed.
      session.clock = clock;
      write(session);
    },
    subscribe: (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
  };
  stores.set(slug, store);
  return store;
}
