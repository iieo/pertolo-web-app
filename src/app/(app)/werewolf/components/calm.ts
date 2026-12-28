'use client';

import { useSyncExternalStore } from 'react';

const KEY = 'ww-calm';
const REDUCED = '(prefers-reduced-motion: reduce)';
const listeners = new Set<() => void>();
let memory: boolean | null = null;

function read() {
  if (memory !== null) return memory;
  try {
    memory = localStorage.getItem(KEY) === 'on';
  } catch {
    memory = false;
  }
  return memory;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setCalm(on: boolean) {
  memory = on;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {}
  listeners.forEach((listener) => listener());
}

/** The choice for a picture without any motion, remembered on this device. */
export function useCalm() {
  return [useSyncExternalStore(subscribe, read, () => false), setCalm] as const;
}

/** True when nothing may move: the own switch or the setting of the device. */
export function useStillness() {
  const [calm] = useCalm();
  const reduced = useSyncExternalStore(
    (listener) => {
      const query = window.matchMedia(REDUCED);
      query.addEventListener('change', listener);
      return () => query.removeEventListener('change', listener);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
  return calm || reduced;
}
