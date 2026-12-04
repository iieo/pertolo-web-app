import { z } from 'zod';

/** An error whose message is meant for the user and may be returned to the client as is. */
export class BetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BetError';
  }
}

export const GENERIC_ERROR = 'Etwas ist schiefgelaufen. Bitte versuch es noch einmal.';
export const NOT_AUTHENTICATED = 'Nicht authentifiziert';

export const idSchema = z.uuid();

/**
 * Turns a caught error into a message that is safe for the client. Anything that is not a
 * BetError (database errors carry SQL and parameters) is logged on the server only.
 */
export function toClientError(e: unknown, action: string): string {
  if (e instanceof BetError) return e.message;
  // requireSession() in @/lib/auth-server throws this exact message.
  if (e instanceof Error && e.message === 'Unauthorized') return NOT_AUTHENTICATED;
  console.error(`[bet] ${action} failed`, e);
  return GENERIC_ERROR;
}
