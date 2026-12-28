'use server';

import { randomInt } from 'node:crypto';
import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { duelRoomsTable } from '@/db/schema';
import { duelInfo, isDuelSlug } from '@/duels/catalog';
import { applyMove, distinctName, normalizeName, normalizeOptions } from '@/duels/core';
import { loadEngine } from '@/duels/engines';
import { readAvoid } from '@/duels/kit/draw';
import { ONLINE_ENABLED } from '@/duels/online';
import { hitLimit, isLimited } from '@/duels/server/limits';
import { logDuelError } from '@/duels/server/log';
import { buildJoinedRoom, type JoinedRoom, readableState } from '@/duels/server/room-view';
import {
  cleanUpSometimes,
  expireRoom,
  insertRoom,
  type LoadedRoom,
  lockRoom,
  newGamePatch,
  seatOf,
  serverContext,
  statePatch,
  type Tx,
  updateRoom,
} from '@/duels/server/rooms';
import {
  hashSeatToken,
  matchesHash,
  newSeatToken,
  normalizeClaim,
  normalizeRoomCode,
  readSeatToken,
  writeSeatToken,
} from '@/duels/server/session';
import type { Seat } from '@/duels/types';
import type { Result } from '@/util/types';

import { cameTooLate } from './stale-move';

const MAX_MOVE_LENGTH = 16_000;

function ok<T>(data: T): Result<T> {
  return { success: true, data };
}

function fail<T>(error: string): Result<T> {
  return { success: false, error };
}

function serverError<T>(where: string, error: unknown): Result<T> {
  logDuelError(where, error);
  return fail('SERVER_ERROR');
}

/** Slows down guessing: past the limit an existing and a wrong code get the same answer. */
async function brakeGuessing<T>(result: Result<T>): Promise<Result<T>> {
  if (result.success) return result;
  const { error } = result;
  const over =
    (error === 'ROOM_NOT_FOUND' && (await hitLimit('miss'))) ||
    ((error === 'NOT_JOINED' || error === 'ROOM_FULL') && (await isLimited('miss')));
  return over ? fail('BUSY') : result;
}

/** Runs `fn` for the seat of the room cookie, holding the row lock. */
async function withSeat(
  rawCode: unknown,
  where: string,
  fn: (context: {
    tx: Tx;
    loaded: LoadedRoom;
    seat: Seat;
    now: number;
  }) => Promise<Result<LoadedRoom>>,
): Promise<Result<JoinedRoom>> {
  if (!ONLINE_ENABLED) return fail('CLOSED');
  const code = normalizeRoomCode(rawCode);
  if (!code) return fail('INVALID_CODE');
  const token = await readSeatToken(code);
  if (!token) return fail('NOT_JOINED');
  try {
    const result = await db.transaction(async (tx): Promise<Result<JoinedRoom>> => {
      const found = await lockRoom(tx, code);
      if (!found) return fail('ROOM_NOT_FOUND');
      const seat = seatOf(found.room, token);
      if (seat === null) return fail('NOT_JOINED');
      const now = Date.now();
      const loaded = await expireRoom(tx, found, now);
      const outcome = await fn({ tx, loaded, seat, now });
      if (!outcome.success) return outcome;
      const { room, slug, engine } = outcome.data;
      return ok(buildJoinedRoom(room, slug, engine, seat, now));
    });
    return await brakeGuessing(result);
  } catch (error) {
    return serverError(where, error);
  }
}

export async function createRoom(
  slug: string,
  rawName: string,
  rawOptions: unknown,
  /** Content that came up lately on this phone, see `kit/seen.ts`. */
  rawSeen?: unknown,
): Promise<Result<{ code: string }>> {
  if (!ONLINE_ENABLED) return fail('CLOSED');
  if (typeof slug !== 'string' || !isDuelSlug(slug) || !duelInfo(slug).online) {
    return fail('INVALID_MOVE');
  }
  const name = normalizeName(rawName);
  if (!name) return fail('INVALID_NAME');
  try {
    const engine = await loadEngine(slug);
    const token = newSeatToken();
    const room = await insertRoom({
      slug,
      engine,
      options: normalizeOptions(engine, rawOptions),
      seen: readAvoid(rawSeen),
      name,
      tokenHash: hashSeatToken(token),
    });
    if (room === 'BUSY') return fail('BUSY');
    await writeSeatToken(room.code, token);
    return ok({ code: room.code });
  } catch (error) {
    return serverError('createRoom', error);
  }
}

/**
 * Takes the free seat and starts the game. Whoever already has a seat just stays in it.
 *
 * If the answer gets lost, the seat is taken but the cookie never arrived. `rawClaim`, a random
 * value the browser sent with the first try, then gets the same seat again with a new token. This
 * ends as soon as the seat is used with its cookie (`state/route.ts`), so it is no second key.
 */
export async function joinRoom(
  rawCode: string,
  rawName: string,
  rawClaim?: unknown,
): Promise<Result<{ code: string }>> {
  if (!ONLINE_ENABLED) return fail('CLOSED');
  const code = normalizeRoomCode(rawCode);
  if (!code) return fail('INVALID_CODE');
  const name = normalizeName(rawName);
  if (!name) return fail('INVALID_NAME');
  const claim = normalizeClaim(rawClaim);
  const existing = await readSeatToken(code);
  try {
    cleanUpSometimes();
    const limited = await isLimited('miss');
    const token = newSeatToken();
    const joined = await db.transaction(async (tx): Promise<Result<{ isNew: boolean }>> => {
      const loaded = await lockRoom(tx, code);
      if (!loaded) return fail('ROOM_NOT_FOUND');
      const { room, engine } = loaded;
      if (seatOf(room, existing) !== null) return ok({ isNew: false });
      if (limited) return fail('BUSY');
      if (room.name1 !== null) {
        if (!claim || !matchesHash(claim, room.claimHash)) return fail('ROOM_FULL');
        await tx
          .update(duelRoomsTable)
          .set({ tokenHash1: hashSeatToken(token) })
          .where(eq(duelRoomsTable.code, code));
        return ok({ isNew: true });
      }
      const now = Date.now();
      await updateRoom(tx, code, {
        name1: distinctName(name, room.name0),
        tokenHash1: hashSeatToken(token),
        claimHash: claim && hashSeatToken(claim),
        seen1: new Date(now),
        ...newGamePatch(room, engine, randomInt(2) === 0 ? 0 : 1, now),
      });
      return ok({ isNew: true });
    });
    if (!joined.success) return await brakeGuessing(joined);
    if (joined.data.isNew) await writeSeatToken(code, token);
    return ok({ code });
  } catch (error) {
    return serverError('joinRoom', error);
  }
}

/**
 * `version` is the version of the room the phone showed. Both people may act at once, so the other
 * person's moves do not make it stale. The own last move does: that stops a double tap from being
 * played twice. A move that came too late is no error, the answer is the current room.
 */
export async function playMove(
  code: string,
  version: number,
  move: unknown,
): Promise<Result<JoinedRoom>> {
  return withSeat(code, 'playMove', async ({ tx, loaded, seat, now }) => {
    const { room, engine } = loaded;
    // The other person was faster with the last tap, or the time ran out: just show the result.
    if (room.status === 'finished') return ok(loaded);
    const state = readableState(room, engine);
    if (room.status !== 'playing' || state === null) return fail('NOT_PLAYING');
    const ownLast = seat === 0 ? room.moved0 : room.moved1;
    if (!Number.isInteger(version) || version > room.version) return fail('STALE');
    if (version < ownLast) return ok(loaded);
    if ((JSON.stringify(move)?.length ?? 0) > MAX_MOVE_LENGTH) return fail('INVALID_MOVE');
    const applied = applyMove(engine, state, seat, move, serverContext(now));
    if (!applied.ok) {
      return cameTooLate(version, room.version, applied.error) ? ok(loaded) : fail(applied.error);
    }
    const next = await updateRoom(tx, room.code, {
      ...statePatch(room, engine, applied.state),
      ...(seat === 0 ? { moved0: room.version + 1 } : { moved1: room.version + 1 }),
      ...(seat === 0 ? { seen0: new Date(now) } : { seen1: new Date(now) }),
    });
    return ok({ ...loaded, room: next });
  });
}

/**
 * Starts the next game as soon as both have asked for it. The other person begins. As with
 * `createRoom` only the list of the host counts for what came up lately.
 */
export async function requestRematch(code: string, rawSeen?: unknown): Promise<Result<JoinedRoom>> {
  return withSeat(code, 'requestRematch', async ({ tx, loaded, seat, now }) => {
    const { room, engine } = loaded;
    const outdated = room.status === 'playing' && readableState(room, engine) === null;
    if (room.name1 === null || (room.status !== 'finished' && !outdated))
      return fail('NOT_FINISHED');
    const both = seat === 0 ? room.rematch1 : room.rematch0;
    const seen = seat === 0 ? readAvoid(rawSeen) : room.seen;
    const patch = both
      ? newGamePatch({ ...room, seen }, engine, room.starter === 0 ? 1 : 0, now)
      : seat === 0
        ? { rematch0: true, seen }
        : { rematch1: true };
    return ok({ ...loaded, room: await updateRoom(tx, room.code, patch) });
  });
}

/** Keeps the seat, so the same phone can come back. A room nobody joined is removed. */
export async function leaveRoom(code: string): Promise<Result<{ left: true }>> {
  const result = await withSeat(code, 'leaveRoom', async ({ tx, loaded, seat }) => {
    const { room } = loaded;
    if (room.name1 === null) {
      await tx.delete(duelRoomsTable).where(eq(duelRoomsTable.code, room.code));
    } else {
      await tx
        .update(duelRoomsTable)
        .set(seat === 0 ? { seen0: new Date(0) } : { seen1: new Date(0) })
        .where(eq(duelRoomsTable.code, room.code));
    }
    return ok(loaded);
  });
  return result.success ? ok({ left: true }) : result;
}
