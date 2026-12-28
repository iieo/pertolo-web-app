import { randomInt } from 'node:crypto';
import { and, count, eq, gt, inArray, lt, or, sql } from 'drizzle-orm';
import { after } from 'next/server';

import { db } from '@/db';
import { type DuelRoomModel, duelRoomsTable } from '@/db/schema';

import { type DuelSlug, isDuelSlug } from '../catalog';
import { addToSeries, engineVersion, expireDue } from '../core';
import { loadEngine } from '../engines';
import type { AnyDuelEngine, DuelOptions, EngineContext, Seat } from '../types';
import { cleanUpLimits, hitLimit } from './limits';
import { logDuelError } from './log';
import { readableState } from './room-view';
import { generateRoomCode, matchesHash } from './session';

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const DAY_MS = 24 * 60 * 60_000;
const KEEP_MS = 30 * DAY_MS;
const KEEP_WAITING_MS = 2 * DAY_MS;
/** Last brake for the whole site. The limit per address in `limits.ts` comes first. */
const MAX_NEW_ROOMS = 3000;
const NEW_ROOMS_WINDOW_MS = 10 * 60_000;
const CLEAN_UP_MAX = 200;
const CLEAN_UP_EVERY_MS = 10 * 60_000;
const MAX_STATE_BYTES = 100_000;

export const TOUCH_MS = 5_000;

export function serverContext(now = Date.now()): EngineContext {
  const range = 2 ** 47;
  return { random: () => randomInt(range) / range, now };
}

export interface LoadedRoom {
  room: DuelRoomModel;
  slug: DuelSlug;
  engine: AnyDuelEngine;
}

export async function lockRoom(tx: Tx, code: string): Promise<LoadedRoom | null> {
  const [room] = await tx
    .select()
    .from(duelRoomsTable)
    .where(eq(duelRoomsTable.code, code))
    .for('update');
  return room ? resolve(room) : null;
}

export async function loadRoom(code: string): Promise<LoadedRoom | null> {
  const [room] = await db.select().from(duelRoomsTable).where(eq(duelRoomsTable.code, code));
  return room ? resolve(room) : null;
}

async function resolve(room: DuelRoomModel): Promise<LoadedRoom | null> {
  const { slug } = room;
  return isDuelSlug(slug) ? { room, slug, engine: await loadEngine(slug) } : null;
}

export function seatOf(
  room: Pick<DuelRoomModel, 'tokenHash0' | 'tokenHash1'>,
  token: string | null,
): Seat | null {
  if (!token) return null;
  if (matchesHash(token, room.tokenHash0)) return 0;
  if (matchesHash(token, room.tokenHash1)) return 1;
  return null;
}

type RoomPatch = Partial<typeof duelRoomsTable.$inferInsert>;

/** Writes and raises the version. The caller holds the row lock. */
export async function updateRoom(tx: Tx, code: string, patch: RoomPatch): Promise<DuelRoomModel> {
  const [room] = await tx
    .update(duelRoomsTable)
    .set({ ...patch, version: sql`${duelRoomsTable.version} + 1` })
    .where(eq(duelRoomsTable.code, code))
    .returning();
  if (!room) throw new Error('Room vanished while locked');
  return room;
}

/** Everything that changes with a new state, including the series when the game is over. */
export function statePatch(room: DuelRoomModel, engine: AnyDuelEngine, state: unknown): RoomPatch {
  if (Buffer.byteLength(JSON.stringify(state)) > MAX_STATE_BYTES) {
    throw new Error(`State of ${room.slug} is too large`);
  }
  const result = engine.result(state);
  if (!result) return { state };
  const series = addToSeries({ wins: [room.wins0, room.wins1], draws: room.draws }, result);
  return {
    state,
    status: 'finished',
    wins0: series.wins[0],
    wins1: series.wins[1],
    draws: series.draws,
    rematch0: false,
    rematch1: false,
  };
}

/** Fields for a fresh game. Moves based on an older version are refused from here on. */
export function newGamePatch(
  room: Pick<DuelRoomModel, 'version' | 'options' | 'seen'>,
  engine: AnyDuelEngine,
  starter: Seat,
  now: number,
): RoomPatch {
  return {
    status: 'playing',
    starter,
    state: engine.setup(room.options, starter, serverContext(now), room.seen ?? []),
    seen: null,
    engineVersion: engineVersion(engine),
    rematch0: false,
    rematch1: false,
    moved0: room.version + 1,
    moved1: room.version + 1,
  };
}

/** Applies time limits that ran out while nobody sent anything. */
export async function expireRoom(tx: Tx, loaded: LoadedRoom, now: number): Promise<LoadedRoom> {
  const { room, engine } = loaded;
  const state = readableState(room, engine);
  if (state === null || room.status !== 'playing') return loaded;
  const next = expireDue(engine, state, serverContext(now));
  if (next === state) return loaded;
  return { ...loaded, room: await updateRoom(tx, room.code, statePatch(room, engine, next)) };
}

export function isDue({ room, engine }: LoadedRoom, now: number): boolean {
  const state = readableState(room, engine);
  if (state === null || room.status !== 'playing') return false;
  const deadline = engine.deadline?.(state) ?? null;
  return deadline !== null && now >= deadline;
}

export async function cleanUp(now: number) {
  const old = db
    .select({ code: duelRoomsTable.code })
    .from(duelRoomsTable)
    .where(
      or(
        lt(duelRoomsTable.updatedAt, new Date(now - KEEP_MS)),
        and(
          eq(duelRoomsTable.status, 'waiting'),
          lt(duelRoomsTable.updatedAt, new Date(now - KEEP_WAITING_MS)),
        ),
      ),
    )
    .limit(CLEAN_UP_MAX)
    .for('update', { skipLocked: true });
  await db.delete(duelRoomsTable).where(inArray(duelRoomsTable.code, old));
  await cleanUpLimits(now, CLEAN_UP_MAX);
}

let cleanedAt = 0;

/** Rarely, and only once the answer is out, so nobody waits for it. */
export function cleanUpSometimes(now = Date.now()) {
  if (now - cleanedAt < CLEAN_UP_EVERY_MS) return;
  cleanedAt = now;
  after(async () => {
    try {
      await cleanUp(now);
    } catch (error) {
      logDuelError('cleanUp', error);
    }
  });
}

export async function insertRoom(values: {
  slug: DuelSlug;
  engine: AnyDuelEngine;
  options: DuelOptions;
  seen: number[];
  name: string;
  tokenHash: string;
}): Promise<{ code: string } | 'BUSY'> {
  const now = Date.now();
  cleanUpSometimes(now);
  if (await hitLimit('create', now)) return 'BUSY';
  const [recent] = await db
    .select({ rooms: count() })
    .from(duelRoomsTable)
    .where(gt(duelRoomsTable.createdAt, new Date(now - NEW_ROOMS_WINDOW_MS)));
  if ((recent?.rooms ?? 0) >= MAX_NEW_ROOMS) return 'BUSY';

  for (let attempt = 0; attempt < 5; attempt++) {
    const [room] = await db
      .insert(duelRoomsTable)
      .values({
        code: generateRoomCode(),
        slug: values.slug,
        options: values.options,
        seen: values.seen,
        engineVersion: engineVersion(values.engine),
        name0: values.name,
        tokenHash0: values.tokenHash,
        seen0: new Date(now),
      })
      .onConflictDoNothing()
      .returning({ code: duelRoomsTable.code });
    if (room) return room;
  }
  throw new Error('No free room code found');
}
