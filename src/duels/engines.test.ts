import { expect, test, vi } from 'vitest';

import { DUELS } from './catalog';
import { ENGINES, loadEngine } from './engines';

vi.mock('./games/hex/engine', () => {
  throw new Error('broken game');
});

test('a broken game does not touch the others', async () => {
  await expect(loadEngine('hex')).rejects.toThrow();
  const others = DUELS.map((duel) => duel.slug).filter((slug) => slug !== 'hex');
  for (const slug of others) {
    const engine = await loadEngine(slug);
    expect(typeof engine.setup, slug).toBe('function');
    expect(typeof engine.view, slug).toBe('function');
  }
  expect(others).toHaveLength(Object.keys(ENGINES).length - 1);
});
