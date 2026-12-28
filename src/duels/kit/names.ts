import { useSyncExternalStore } from 'react';

import { MAX_NAME_LENGTH } from '../core';

const KEY = 'duels-names';
const EMPTY: readonly [string, string] = ['', ''];

let cached: readonly [string, string] | null = null;
const listeners = new Set<() => void>();

function read(): readonly [string, string] {
  if (cached) return cached;
  let names = EMPTY;
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (Array.isArray(stored)) {
      const [first, second] = stored as unknown[];
      if (typeof first === 'string' && typeof second === 'string') {
        names = [first.slice(0, MAX_NAME_LENGTH), second.slice(0, MAX_NAME_LENGTH)];
      }
    }
  } catch {}
  cached = names;
  return names;
}

export function storeNames(names: readonly [string, string]) {
  cached = names;
  try {
    localStorage.setItem(KEY, JSON.stringify(names));
  } catch {}
  listeners.forEach((listener) => listener());
}

/** What people typed last time, unchanged and maybe empty. */
export function useStoredNames(): readonly [string, string] {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    read,
    () => EMPTY,
  );
}
