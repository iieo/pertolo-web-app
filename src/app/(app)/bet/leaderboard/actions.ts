'use server';

import { db } from '@/db';
import { usersTable, userProfilesTable } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { Result } from '@/util/types';
import { getSession } from '@/lib/auth-server';
import { toClientError } from '../errors';

export async function getLeaderboard(): Promise<
  Result<Array<{ userId: string; name: string; pointsBalance: number }>>
> {
  try {
    const session = await getSession();
    if (!session) return { success: false, error: 'Nicht authentifiziert' };

    const rows = await db
      .select({
        userId: userProfilesTable.userId,
        name: usersTable.name,
        pointsBalance: userProfilesTable.pointsBalance,
      })
      .from(userProfilesTable)
      .innerJoin(usersTable, eq(userProfilesTable.userId, usersTable.id))
      .orderBy(desc(userProfilesTable.pointsBalance))
      .limit(50);

    return { success: true, data: rows };
  } catch (e) {
    return { success: false, error: toClientError(e, 'getLeaderboard') };
  }
}
