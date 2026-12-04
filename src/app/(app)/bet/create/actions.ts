'use server';

import { z } from 'zod';
import { db } from '@/db';
import { usersTable, betsTable, betOptionsTable, betAccessControlTable } from '@/db/schema';
import { ilike, inArray } from 'drizzle-orm';
import { Result } from '@/util/types';
import { getSession, requireSession } from '@/lib/auth-server';
import { BetError, toClientError } from '../errors';

const INVALID_USERS = 'Ungültige Personenauswahl';

const userIdsSchema = z
  .array(z.string({ error: INVALID_USERS }).min(1, INVALID_USERS).max(36, INVALID_USERS), {
    error: INVALID_USERS,
  })
  .max(200, 'Höchstens 200 Personen auswählbar')
  .optional();

const createBetSchema = z.object(
  {
    title: z
      .string({ error: 'Titel fehlt' })
      .trim()
      .min(3, 'Titel muss mindestens 3 Zeichen lang sein')
      .max(255, 'Titel darf höchstens 255 Zeichen lang sein'),
    description: z
      .string({ error: 'Ungültige Beschreibung' })
      .trim()
      .max(2000, 'Beschreibung darf höchstens 2000 Zeichen lang sein')
      .optional(),
    options: z
      .array(
        z
          .string({ error: 'Ungültige Option' })
          .trim()
          .min(1, 'Optionen dürfen nicht leer sein')
          .max(255, 'Eine Option darf höchstens 255 Zeichen lang sein'),
        { error: 'Ungültige Optionen' },
      )
      .min(2, 'Mindestens 2 Optionen erforderlich')
      .max(10, 'Höchstens 10 Optionen erlaubt'),
    visibility: z.enum(['public', 'private'], { error: 'Ungültige Sichtbarkeit' }),
    blacklistedUserIds: userIdsSchema,
    allowedUserIds: userIdsSchema,
  },
  { error: 'Ungültige Eingabe' },
);

type CreateBetInput = z.input<typeof createBetSchema>;

export async function createBet(rawInput: CreateBetInput): Promise<Result<{ betId: string }>> {
  try {
    const session = await requireSession();

    const parsed = createBetSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? 'Ungültige Eingabe' };
    }
    const input = parsed.data;
    const allowedUserIds = [...new Set(input.allowedUserIds)];
    const blacklistedUserIds = [...new Set(input.blacklistedUserIds)];
    const selectedUserIds = input.visibility === 'private' ? allowedUserIds : blacklistedUserIds;
    if (selectedUserIds.length > 0) {
      const existing = await db
        .select({ id: usersTable.id })
        .from(usersTable)
        .where(inArray(usersTable.id, selectedUserIds));
      if (existing.length !== selectedUserIds.length) {
        return { success: false, error: INVALID_USERS };
      }
    }

    let betId = '';
    await db.transaction(async (tx) => {
      const [bet] = await tx
        .insert(betsTable)
        .values({
          title: input.title,
          description: input.description,
          ownerId: session.user.id,
          visibility: input.visibility,
        })
        .returning({ id: betsTable.id });

      if (!bet) throw new BetError('Wette konnte nicht erstellt werden');
      betId = bet.id;

      await tx.insert(betOptionsTable).values(input.options.map((label) => ({ betId, label })));

      if (input.visibility === 'private' && allowedUserIds.length) {
        await tx.insert(betAccessControlTable).values(
          allowedUserIds.map((userId) => ({
            betId,
            userId,
            type: 'whitelist' as const,
          })),
        );
      } else if (input.visibility === 'public' && blacklistedUserIds.length) {
        await tx.insert(betAccessControlTable).values(
          blacklistedUserIds.map((userId) => ({
            betId,
            userId,
            type: 'blacklist' as const,
          })),
        );
      }
    });

    return { success: true, data: { betId } };
  } catch (e) {
    return { success: false, error: toClientError(e, 'createBet') };
  }
}

// Only names: email addresses of other users never leave the server.
export async function searchUsers(
  query: string,
): Promise<Result<Array<{ id: string; name: string }>>> {
  try {
    const session = await getSession();
    if (!session) return { success: false, error: 'Nicht authentifiziert' };
    if (typeof query !== 'string' || query.length < 2 || query.length > 100) {
      return { success: true, data: [] };
    }

    const pattern = `%${query.replace(/[\\%_]/g, '\\$&')}%`;
    const users = await db
      .select({ id: usersTable.id, name: usersTable.name })
      .from(usersTable)
      .where(ilike(usersTable.name, pattern))
      .limit(20);

    return { success: true, data: users };
  } catch (e) {
    return { success: false, error: toClientError(e, 'searchUsers') };
  }
}
