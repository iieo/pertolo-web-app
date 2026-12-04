'use server';

import { db } from '@/db';
import { userProfilesTable, pointTransactionsTable } from '@/db/schema';
import { Result } from '@/util/types';
import { auth } from '@/lib/auth';
import { headers } from 'next/headers';
import { isAPIError } from 'better-auth/api';
import { toClientError } from '../errors';

const SIGN_UP_ERRORS: Record<string, string> = {
  USER_ALREADY_EXISTS: 'Diese E-Mail-Adresse ist schon registriert',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Diese E-Mail-Adresse ist schon registriert',
  INVALID_EMAIL: 'Ungültige E-Mail-Adresse',
  INVALID_PASSWORD: 'Ungültiges Passwort',
  PASSWORD_TOO_SHORT: 'Passwort muss mindestens 8 Zeichen lang sein',
  PASSWORD_TOO_LONG: 'Passwort ist zu lang',
};

function signUpErrorMessage(e: unknown): string {
  if (isAPIError(e) && e.statusCode < 500) {
    const code = typeof e.body?.code === 'string' ? e.body.code : undefined;
    return (code && SIGN_UP_ERRORS[code]) || 'Registrierung fehlgeschlagen';
  }
  return toClientError(e, 'registerUser');
}

export async function registerUser(
  name: string,
  email: string,
  password: string,
): Promise<Result<{ userId: string }>> {
  try {
    const result = await auth.api.signUpEmail({
      body: { name, email, password },
      headers: await headers(),
    });

    if (!result?.user?.id) {
      return { success: false, error: 'Registrierung fehlgeschlagen' };
    }

    const userId = result.user.id;

    await db.transaction(async (tx) => {
      await tx.insert(userProfilesTable).values({
        userId,
        pointsBalance: 10000,
      });
      await tx.insert(pointTransactionsTable).values({
        userId,
        amount: 10000,
        type: 'signup_bonus',
        description: 'Willkommensbonus',
      });
    });

    return { success: true, data: { userId } };
  } catch (e) {
    return { success: false, error: signUpErrorMessage(e) };
  }
}
