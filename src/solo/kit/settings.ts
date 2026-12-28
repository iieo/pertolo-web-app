import { useSyncExternalStore } from 'react';

import { useReducedMotion } from '@/duels/kit/use-animation';

export { setLocale, useLocale } from '@/duels/kit/locale';
export { playSound, setSound, useSound } from '@/duels/kit/sound';

const KEY = 'solo-calm';
let chosen: boolean | null = null;
const listeners = new Set<() => void>();

function isCalm(): boolean {
  if (chosen === null) {
    try {
      chosen = localStorage.getItem(KEY) === 'on';
    } catch {
      chosen = false;
    }
  }
  return chosen;
}

export function setCalm(calm: boolean) {
  chosen = calm;
  try {
    localStorage.setItem(KEY, calm ? 'on' : 'off');
  } catch {}
  listeners.forEach((listener) => listener());
}

/** Only the switch on the settings page. Games use the `calm` they get from the kit. */
export function useCalmSetting(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    isCalm,
    () => false,
  );
}

/** Less motion, either switched on here or in the system settings. */
export function useCalm(): boolean {
  const setting = useCalmSetting();
  const reduced = useReducedMotion();
  return setting || reduced;
}
