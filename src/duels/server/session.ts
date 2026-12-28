import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

const MAX_AGE = 60 * 60 * 24 * 30;
const CODE_LENGTH = 6;
// Without I and O, which look like 1 and 0. 24^6 codes are far too many to find a room by trying.
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

/** Path scoped, so the cookies of old rooms are not sent with every request of the site. */
function cookieOptions(code: string) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: `/duels/room/${code}`,
    maxAge: MAX_AGE,
  } as const;
}

function cookieName(code: string) {
  return `duel_${code}`;
}

export function newSeatToken() {
  return randomBytes(24).toString('base64url');
}

/** Only the hash is stored, so the database alone gives nobody a seat. */
export function hashSeatToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export function matchesHash(token: string, hash: string | null): boolean {
  if (!hash) return false;
  const a = Buffer.from(hashSeatToken(token), 'hex');
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function readSeatToken(code: string): Promise<string | null> {
  const value = (await cookies()).get(cookieName(code))?.value;
  return value && value.length <= 64 ? value : null;
}

export async function writeSeatToken(code: string, token: string) {
  (await cookies()).set(cookieName(code), token, cookieOptions(code));
}

/** What the browser made up before joining, see `kit/claim.ts`. 32 random bytes as hex. */
export function normalizeClaim(raw: unknown): string | null {
  return typeof raw === 'string' && /^[0-9a-f]{64}$/.test(raw) ? raw : null;
}

export function normalizeRoomCode(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length > 20) return null;
  const code = raw.trim().toUpperCase();
  return new RegExp(`^[${CODE_LETTERS}]{${CODE_LENGTH}}$`).test(code) ? code : null;
}

export function generateRoomCode() {
  return Array.from(
    { length: CODE_LENGTH },
    () => CODE_LETTERS[randomInt(CODE_LETTERS.length)],
  ).join('');
}
