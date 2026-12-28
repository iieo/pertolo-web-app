import { describe, expect, test } from 'vitest';
import { z } from 'zod';

import { playRandomGames } from './testing';
import type { DuelEngine } from './types';

interface State {
  left: number;
  secret: string;
}

/** A tiny game that is correct. Each test breaks one thing and expects the helper to notice. */
const good: DuelEngine<State, { type: 'go' }, { left: number }> = {
  moveSchema: z.strictObject({ type: z.literal('go') }),
  setup: () => ({ left: 5, secret: 'kraken' }),
  active: ({ left }) => (left > 0 ? [left % 2 === 0 ? 0 : 1] : []),
  move: (state) => ({ ok: true, state: { ...state, left: state.left - 1 } }),
  view: ({ left }) => ({ left }),
  result: ({ left }) => (left > 0 ? null : { winner: 'draw' }),
};
const play = { move: () => ({ type: 'go' }) as const, games: 2 };

describe('playRandomGames', () => {
  test('accepts a correct engine', () => {
    expect(playRandomGames(good, play)).toMatchObject({ games: 2, longest: 5 });
  });

  test('finds a mutated state', () => {
    const engine: typeof good = {
      ...good,
      move: (state) => {
        state.left -= 1;
        return { ok: true, state };
      },
    };
    expect(() => playRandomGames(engine, play)).toThrow(/read only/);
  });

  test('finds a game that never ends', () => {
    const engine: typeof good = { ...good, move: (state) => ({ ok: true, state }) };
    expect(() => playRandomGames(engine, { ...play, maxMoves: 50 })).toThrow(/Not over/);
  });

  test('finds values JSON cannot carry', () => {
    const engine: typeof good = { ...good, setup: () => ({ left: NaN, secret: '' }) };
    expect(() => playRandomGames(engine, play)).toThrow(/NaN/);
  });

  test('finds secrets in a view', () => {
    const engine: typeof good = { ...good, view: (state) => state };
    expect(() => playRandomGames(engine, { ...play, secrets: ({ secret }) => [secret] })).toThrow(
      /sees the secret/,
    );
    expect(() =>
      playRandomGames(engine, { ...play, scramble: (state) => ({ ...state, secret: 'squid' }) }),
    ).toThrow(/depends on secrets/);
  });

  test('finds a schema that is not strict', () => {
    const engine: typeof good = { ...good, moveSchema: z.object({ type: z.literal('go') }) };
    expect(() => playRandomGames(engine, play)).toThrow(/strictObject/);
  });

  test('finds a result while somebody is still active', () => {
    const engine: typeof good = { ...good, active: () => [0] };
    expect(() => playRandomGames(engine, play)).toThrow(/exactly when/);
  });
});
