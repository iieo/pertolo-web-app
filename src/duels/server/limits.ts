import { createHmac, randomBytes } from 'node:crypto';
import { isIP } from 'node:net';
import { and, eq, gt, inArray, lt, sql } from 'drizzle-orm';
import { headers } from 'next/headers';

import { db } from '@/db';
import { duelLimitsTable } from '@/db/schema';

const WINDOW_MS = 10 * 60_000;
/** Longer than any window, so a count never vanishes while it still matters. */
const KEEP_MS = 60 * 60_000;

/** Per address and window. Families, classes and mobile networks share one address. */
const LIMITS = {
  create: 20,
  /** Codes that do not exist. */
  miss: 30,
} as const;

type Kind = keyof typeof LIMITS;

/** Without a secret the limits only hold within one process, but no hash is ever unkeyed. */
const fallbackSecret = randomBytes(32).toString('hex');

function secret() {
  return (
    process.env.BETTER_AUTH_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.BETTER_AUTH_SECRETS ||
    fallbackSecret
  );
}

/** One home or phone owns a whole IPv6 /64, so only that part counts. */
export function addressGroup(raw: string): string | null {
  const address = raw.trim().replace(/^::ffff:(?=\d+\.)/i, '');
  const version = isIP(address);
  if (version === 4) return address;
  if (version !== 6 || address.includes('%')) return null;
  const [head = '', tail] = new URL(`http://[${address}]`).hostname.slice(1, -1).split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const gap = tail === undefined ? 0 : 8 - left.length - right.length;
  return [...left, ...Array<string>(gap).fill('0'), ...right].slice(0, 4).join(':');
}

/**
 * Vercel sets `x-vercel-forwarded-for` itself and drops what the client sent. Elsewhere the last
 * entry of `x-forwarded-for` comes from the nearest proxy, everything before it can be made up.
 */
export function clientAddress(from: Pick<Headers, 'get'>): string | null {
  const list = from.get('x-vercel-forwarded-for') ?? from.get('x-forwarded-for');
  const last = list?.split(',').at(-1);
  return last ? addressGroup(last) : null;
}

/** The address itself is never stored or logged. The key changes every day (UTC). */
export function limitId(kind: string, address: string, now: number): string {
  const day = new Date(now).toISOString().slice(0, 10);
  const dayKey = createHmac('sha256', secret()).update(`duel-limits:${day}`).digest();
  return createHmac('sha256', dayKey).update(`${kind}:${address}`).digest('hex');
}

async function idFor(kind: Kind, now: number) {
  const address = clientAddress(await headers());
  return address && limitId(kind, address, now);
}

/** Counts one more and says whether that was too many. Without an address nothing is counted. */
export async function hitLimit(kind: Kind, now = Date.now()): Promise<boolean> {
  const id = await idFor(kind, now);
  if (!id) return false;
  const started = new Date(now);
  const fresh = gt(duelLimitsTable.startedAt, new Date(now - WINDOW_MS));
  const [row] = await db
    .insert(duelLimitsTable)
    .values({ id, count: 1, startedAt: started })
    .onConflictDoUpdate({
      target: duelLimitsTable.id,
      set: {
        count: sql`case when ${fresh} then ${duelLimitsTable.count} + 1 else 1 end`,
        startedAt: sql`case when ${fresh} then ${duelLimitsTable.startedAt} else excluded.started_at end`,
      },
    })
    .returning({ count: duelLimitsTable.count });
  return (row?.count ?? 0) > LIMITS[kind];
}

export async function isLimited(kind: Kind, now = Date.now()): Promise<boolean> {
  const id = await idFor(kind, now);
  if (!id) return false;
  const [row] = await db
    .select({ count: duelLimitsTable.count })
    .from(duelLimitsTable)
    .where(
      and(eq(duelLimitsTable.id, id), gt(duelLimitsTable.startedAt, new Date(now - WINDOW_MS))),
    );
  return (row?.count ?? 0) >= LIMITS[kind];
}

export async function cleanUpLimits(now: number, max: number) {
  const old = db
    .select({ id: duelLimitsTable.id })
    .from(duelLimitsTable)
    .where(lt(duelLimitsTable.startedAt, new Date(now - KEEP_MS)))
    .limit(max)
    .for('update', { skipLocked: true });
  await db.delete(duelLimitsTable).where(inArray(duelLimitsTable.id, old));
}
