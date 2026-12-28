import { and, eq, gte, inArray, lt, notExists } from 'drizzle-orm';
import { after } from 'next/server';

import { db } from '@/db';
import { werewolfGamesTable, werewolfPlayersTable } from '@/db/schema';

import { logWerewolfError } from './log';

/** The privacy policy names this time, change both together. */
const KEEP_MS = 30 * 24 * 60 * 60_000;
const EVERY_MS = 10 * 60_000;
const BATCH = 200;
const MAX_BATCHES = 20;

/** Deletes games nobody has played or watched for 30 days. Their players go with them (cascade). */
export async function cleanUp(now: number) {
  const limit = new Date(now - KEEP_MS);
  for (let i = 0; i < MAX_BATCHES; i++) {
    const old = db
      .select({ id: werewolfGamesTable.id })
      .from(werewolfGamesTable)
      .where(
        and(
          lt(werewolfGamesTable.updatedAt, limit),
          notExists(
            db
              .select({ id: werewolfPlayersTable.id })
              .from(werewolfPlayersTable)
              .where(
                and(
                  eq(werewolfPlayersTable.gameId, werewolfGamesTable.id),
                  gte(werewolfPlayersTable.lastSeenAt, limit),
                ),
              ),
          ),
        ),
      )
      .limit(BATCH)
      .for('update', { skipLocked: true });
    const deleted = await db
      .delete(werewolfGamesTable)
      .where(inArray(werewolfGamesTable.id, old))
      .returning({ id: werewolfGamesTable.id });
    if (deleted.length < BATCH) return;
  }
}

let cleanedAt = 0;

/** Rarely, and only once the answer is out, so nobody waits for it. */
export function cleanUpSometimes(now = Date.now()) {
  if (now - cleanedAt < EVERY_MS) return;
  cleanedAt = now;
  after(async () => {
    try {
      await cleanUp(now);
    } catch (error) {
      logWerewolfError('cleanUp', error);
    }
  });
}
