import { afterEach, expect, test, vi } from 'vitest';

import bombe from '../games/bombe/engine';
import { defaultOptions, EMPTY_SERIES, engineVersion } from '../core';
import { localStoreFor } from './local-store';

afterEach(() => vi.unstubAllGlobals());

test('time played counts without a reload, too', () => {
  const saved = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
    removeItem: (key: string) => saved.delete(key),
  });
  const store = localStoreFor('bombe', bombe);
  const options = defaultOptions(bombe, 'de');
  store.set({
    v: 1,
    engine: engineVersion(bombe),
    names: ['Leo', 'Mia'],
    options,
    starter: 0,
    series: EMPTY_SERIES,
    state: bombe.setup(options, 0, { random: Math.random, now: 1000 }),
    acting: 0,
    clock: 1000,
  });
  const before = store.get();
  const changed = vi.fn();
  store.subscribe(changed);

  store.saveClock(9000);
  expect(store.get()?.clock).toBe(9000);
  expect(JSON.parse(saved.get('duel-bombe-v1')!).clock).toBe(9000);
  // The same object without a call, so no board takes it for a move.
  expect(store.get()).toBe(before);
  expect(changed).not.toHaveBeenCalled();
});
