import { inArray } from 'drizzle-orm';
import { afterAll, describe, expect, it, vi } from 'vitest';

import { assertLocalDatabase } from '../../../../../e2e/leak/local-db';

/** Needs a migrated local database in DATABASE_URL, otherwise it is skipped. */
const hasDatabase = Boolean(process.env.DATABASE_URL);
if (hasDatabase) assertLocalDatabase();

const tasks = vi.hoisted(() => [] as (() => Promise<void>)[]);
vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  after: (task: () => Promise<void>) => tasks.push(task),
}));

const { db, client } = await import('@/db');
const { werewolfGamesTable, werewolfPlayersTable } = await import('@/db/schema');
const { cleanUpSometimes } = await import('./clean-up');

const NOW = Date.now();
const daysAgo = (days: number) => new Date(NOW - days * 24 * 60 * 60_000);
const prefix = `t${Math.random().toString(36).slice(2, 6)}`;
const ids: string[] = [];

async function game(playedDaysAgo: number, seenDaysAgo: number | null) {
  const id = `${prefix}${ids.length}`;
  ids.push(id);
  const updatedAt = daysAgo(playedDaysAgo);
  await db.insert(werewolfGamesTable).values({ id, status: 'finished', updatedAt });
  if (seenDaysAgo !== null) {
    await db.insert(werewolfPlayersTable).values({
      gameId: id,
      token: `${id}-token`,
      name: 'Mia',
      seat: 1,
      lastSeenAt: daysAgo(seenDaysAgo),
    });
  }
  return id;
}

describe.skipIf(!hasDatabase)('clean-up of old Werewolf games', () => {
  afterAll(async () => {
    await db.delete(werewolfGamesTable).where(inArray(werewolfGamesTable.id, ids));
    await client.end();
  });

  it('deletes games with their players 30 days after the last activity and keeps the rest', async () => {
    const old = await game(31, 31);
    const empty = await game(31, null);
    const recent = await game(29, 29);
    const stillOpen = await game(31, 1);

    cleanUpSometimes(NOW);
    cleanUpSometimes(NOW + 1000);
    expect(tasks).toHaveLength(1);
    await tasks[0]?.();

    const games = await db
      .select({ id: werewolfGamesTable.id })
      .from(werewolfGamesTable)
      .where(inArray(werewolfGamesTable.id, ids));
    expect(games.map((g) => g.id).sort()).toEqual([recent, stillOpen].sort());
    const players = await db
      .select({ gameId: werewolfPlayersTable.gameId })
      .from(werewolfPlayersTable)
      .where(inArray(werewolfPlayersTable.gameId, [old, empty]));
    expect(players).toEqual([]);
  });
});
