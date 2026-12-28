import { eq, inArray } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { assertLocalDatabase } from '../../../../../e2e/leak/local-db';

/** Needs a migrated local database in DATABASE_URL, otherwise the database part is skipped. */
const hasDatabase = Boolean(process.env.DATABASE_URL);
if (hasDatabase) assertLocalDatabase();

const request = vi.hoisted(() => {
  process.env.NEXT_PUBLIC_DUELS_ONLINE = '1';
  return {
    address: '',
    cookies: new Map<string, string>(),
    after: [] as (() => Promise<void>)[],
  };
});

vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'x-forwarded-for': request.address }),
  cookies: async () => ({
    get: (name: string) => {
      const value = request.cookies.get(name);
      return value === undefined ? undefined : { value };
    },
    set: (name: string, value: string) => request.cookies.set(name, value),
  }),
}));
vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  after: (task: () => Promise<void>) => request.after.push(task),
}));
vi.mock('./[code]/room-client', () => ({ RoomClient: () => null }));

const { db, client } = await import('@/db');
const { duelLimitsTable, duelRoomsTable } = await import('@/db/schema');
const { buildVisitorRoom } = await import('@/duels/server/room-view');
const { cleanUp } = await import('@/duels/server/rooms');
const { createRoom, joinRoom, leaveRoom } = await import('./actions');
const { GET } = await import('./[code]/state/route');
const { default: DuelRoomPage } = await import('./[code]/page');

const CLAIM = 'a1'.repeat(32);
const DAY = 24 * 60 * 60_000;
const created: string[] = [];
let lastAddress = Math.floor(Math.random() * 2 ** 24);

function newPhone(sameAddress = false) {
  request.cookies.clear();
  if (sameAddress) return;
  lastAddress += 1;
  request.address = `10.${[16, 8, 0].map((shift) => (lastAddress >> shift) & 255).join('.')}`;
}

async function open() {
  const result = await createRoom('vier-gewinnt', 'Mia', {});
  if (!result.success) throw new Error(result.error);
  created.push(result.data.code);
  return result.data.code;
}

async function poll(code: string) {
  const response = await GET(new Request(`http://localhost/duels/room/${code}/state`), {
    params: Promise.resolve({ code }),
  });
  return { status: response.status, body: await response.json() };
}

async function row(code: string) {
  const [room] = await db.select().from(duelRoomsTable).where(eq(duelRoomsTable.code, code));
  return room;
}

beforeEach(() => newPhone());

afterAll(async () => {
  if (hasDatabase && created.length > 0) {
    await db.delete(duelRoomsTable).where(inArray(duelRoomsTable.code, created));
  }
  await client.end();
});

describe('room page', () => {
  const page = (code: string) => DuelRoomPage({ params: Promise.resolve({ code }) });

  it('sends other spellings to the address the cookie belongs to', async () => {
    await expect(page('abcdef')).rejects.toMatchObject({
      digest: expect.stringContaining(';/duels/room/ABCDEF;'),
    });
    await expect(page('ABCDEF')).resolves.toMatchObject({ props: { code: 'ABCDEF' } });
  });

  it.each(['abc', 'ABCDE1', 'ABCDEFG', '..%2Fx'])('knows no room %s', async (code) => {
    await expect(page(code)).rejects.toMatchObject({ digest: expect.stringContaining('404') });
  });
});

describe('visitor view', () => {
  const room = { code: 'ABCDEF', name0: 'Mia', name1: null, version: 0 };
  const view = (patch: object) =>
    buildVisitorRoom({ ...room, ...patch } as Parameters<typeof buildVisitorRoom>[0], 'dame');

  it('names the host only while a seat is free', () => {
    expect(view({})).toMatchObject({ hostName: 'Mia', full: false });
    expect(view({ name1: 'Leo' })).toMatchObject({ hostName: null, full: true });
  });
});

describe.skipIf(!hasDatabase)('rooms in the database', () => {
  it('limits new rooms per address, not for others', async () => {
    for (let i = 0; i < 20; i++) await open();
    expect(await createRoom('vier-gewinnt', 'Mia', {})).toEqual({ success: false, error: 'BUSY' });
    newPhone();
    await open();
    const ids = await db.select({ id: duelLimitsTable.id }).from(duelLimitsTable);
    for (const { id } of ids) expect(id).toMatch(/^[0-9a-f]{64}$/);
  });

  it('answers the same for right and wrong codes after too many guesses', async () => {
    const code = await open();
    const seat = new Map(request.cookies);
    newPhone();
    for (let i = 0; i < 15; i++) {
      expect((await poll('ZZZZZZ')).status).toBe(404);
      expect(await joinRoom('ZZZZZZ', 'Leo')).toMatchObject({ error: 'ROOM_NOT_FOUND' });
    }
    expect(await poll('ZZZZZZ')).toEqual({ status: 429, body: { error: 'BUSY' } });
    expect(await poll(code)).toEqual({ status: 429, body: { error: 'BUSY' } });
    expect(await joinRoom('ZZZZZZ', 'Leo')).toEqual({ success: false, error: 'BUSY' });
    expect(await joinRoom(code, 'Leo')).toEqual({ success: false, error: 'BUSY' });
    request.cookies.set(`duel_${code}`, 'made-up');
    expect(await leaveRoom(code)).toEqual({ success: false, error: 'BUSY' });

    // Somebody at the same address who already plays goes on.
    newPhone(true);
    for (const [name, value] of seat) request.cookies.set(name, value);
    expect((await poll(code)).body).toMatchObject({ joined: true, seat: 0 });
  });

  it('gives the seat again when the first answer got lost', async () => {
    const code = await open();
    newPhone();
    expect(await joinRoom(code, 'Leo', CLAIM)).toMatchObject({ success: true });
    const before = await row(code);
    expect(before?.claimHash).not.toBe(CLAIM);

    // The cookie never arrived.
    request.cookies.clear();
    expect(await joinRoom(code, 'Eve')).toMatchObject({ error: 'ROOM_FULL' });
    expect(await joinRoom(code, 'Eve', 'b2'.repeat(32))).toMatchObject({ error: 'ROOM_FULL' });
    expect(await joinRoom(code, 'Eve', { not: 'a string' })).toMatchObject({ error: 'ROOM_FULL' });
    expect(await joinRoom(code, 'Leo', CLAIM)).toMatchObject({ success: true });
    const after = await row(code);
    expect(after).toMatchObject({ name1: 'Leo', state: before?.state, version: before?.version });
    expect(after?.tokenHash1).not.toBe(before?.tokenHash1);

    // From the first use of the seat on only the cookie counts.
    expect((await poll(code)).body).toMatchObject({ joined: true, seat: 1 });
    expect((await row(code))?.claimHash).toBeNull();
    request.cookies.clear();
    expect(await joinRoom(code, 'Leo', CLAIM)).toMatchObject({ error: 'ROOM_FULL' });
  });

  it('never stores a claim that is no 32 random bytes', async () => {
    const code = await open();
    newPhone();
    expect(await joinRoom(code, 'Leo', 'short')).toMatchObject({ success: true });
    expect((await row(code))?.claimHash).toBeNull();
  });

  it('removes old rooms after the answer to a poll', async () => {
    const [stale, waiting, fresh] = [await open(), await open(), await open()];
    const age = (code: string, days: number, status: 'finished' | 'waiting') =>
      db
        .update(duelRoomsTable)
        .set({ status, updatedAt: new Date(Date.now() - days * DAY) })
        .where(eq(duelRoomsTable.code, code));
    await age(stale, 31, 'finished');
    await age(waiting, 3, 'waiting');
    await age(fresh, 29, 'finished');
    request.after.length = 0;
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 11 * 60_000 });
    try {
      await poll(fresh);
      await poll(fresh);
    } finally {
      vi.useRealTimers();
    }
    expect(request.after).toHaveLength(1);
    await request.after[0]?.();
    expect(await row(stale)).toBeUndefined();
    expect(await row(waiting)).toBeUndefined();
    expect(await row(fresh)).toBeDefined();
    await expect(cleanUp(Date.now())).resolves.toBeUndefined();
  });
});
