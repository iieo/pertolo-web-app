import { and, eq, lt, or, isNull } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import { db } from '@/db';
import { duelRoomsTable } from '@/db/schema';
import { ONLINE_ENABLED } from '@/duels/online';
import { hitLimit, isLimited } from '@/duels/server/limits';
import { logDuelError } from '@/duels/server/log';
import {
  buildJoinedRoom,
  buildVisitorRoom,
  isAway,
  type RoomResponse,
  seenAt,
} from '@/duels/server/room-view';
import {
  cleanUpSometimes,
  expireRoom,
  isDue,
  loadRoom,
  lockRoom,
  seatOf,
  TOUCH_MS,
} from '@/duels/server/rooms';
import { normalizeRoomCode, readSeatToken } from '@/duels/server/session';
import { otherSeat, type Seat } from '@/duels/types';

export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' };

function json(body: RoomResponse | { error: string }, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

async function touch(code: string, seat: Seat, now: number) {
  const seen = seat === 0 ? duelRoomsTable.seen0 : duelRoomsTable.seen1;
  await db
    .update(duelRoomsTable)
    .set(seat === 0 ? { seen0: new Date(now) } : { seen1: new Date(now) })
    .where(
      and(eq(duelRoomsTable.code, code), or(isNull(seen), lt(seen, new Date(now - TOUCH_MS)))),
    );
}

/** From here on the cookie is known to have arrived, joining again is no longer needed. */
async function dropClaim(code: string) {
  await db.update(duelRoomsTable).set({ claimHash: null }).where(eq(duelRoomsTable.code, code));
}

/** `?since=<version>` skips the board when nothing has changed since then. */
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  if (!ONLINE_ENABLED) return json({ error: 'CLOSED' }, 404);
  const code = normalizeRoomCode((await params).code);
  if (!code) return json({ error: 'INVALID_CODE' }, 400);
  const token = await readSeatToken(code);

  try {
    let loaded = await loadRoom(code);
    if (!loaded) {
      if (await hitLimit('miss')) return json({ error: 'BUSY' }, 429);
      return json({ error: 'ROOM_NOT_FOUND' }, 404);
    }
    cleanUpSometimes();
    const seat = seatOf(loaded.room, token);
    if (seat === null) {
      // The same answer as for a wrong code, otherwise guessing could just go on.
      if (await isLimited('miss')) return json({ error: 'BUSY' }, 429);
      return json(buildVisitorRoom(loaded.room, loaded.slug));
    }

    const now = Date.now();
    if (seat === 1 && loaded.room.claimHash) await dropClaim(code);
    const lastSeen = seenAt(loaded.room, seat);
    if (!lastSeen || now - lastSeen.getTime() > TOUCH_MS) await touch(code, seat, now);

    if (isDue(loaded, now)) {
      loaded = await db.transaction(async (tx) => {
        const locked = await lockRoom(tx, code);
        return locked && expireRoom(tx, locked, now);
      });
      if (!loaded) return json({ error: 'ROOM_NOT_FOUND' }, 404);
    }

    const { room, slug, engine } = loaded;
    if (new URL(req.url).searchParams.get('since') === String(room.version)) {
      return json({
        joined: true,
        unchanged: true,
        version: room.version,
        away: isAway(seenAt(room, otherSeat(seat)), now),
        serverNow: now,
      });
    }
    return json(buildJoinedRoom(room, slug, engine, seat, now));
  } catch (error) {
    logDuelError('state', error);
    return json({ error: 'SERVER_ERROR' }, 500);
  }
}
