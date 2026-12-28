import type { DuelRoomModel } from '@/db/schema';

import type { DuelSlug } from '../catalog';
import { engineVersion, type Series } from '../core';
import { otherSeat, type AnyDuelEngine, type DuelResult, type Seat } from '../types';

/** What the server tells a phone. Built field by field, never from a whole row. */

const AWAY_MS = 20_000;

export interface VisitorRoom {
  joined: false;
  code: string;
  slug: DuelSlug;
  /** Only while the second seat is free, to show who invites. */
  hostName: string | null;
  full: boolean;
  version: number;
}

export interface JoinedRoom {
  joined: true;
  code: string;
  slug: DuelSlug;
  version: number;
  seat: Seat;
  /** The second name is null while the room waits. */
  names: readonly [string, string | null];
  /** The other person has not been seen for a while. */
  away: boolean;
  serverNow: number;
  active: readonly Seat[];
  result: DuelResult | null;
  series: Series;
  rematch: readonly [boolean, boolean];
  /** What this seat may see. null while waiting or when the game was changed by an update. */
  view: unknown;
}

/** Sent instead of the whole room when the phone already has the current version. */
export interface UnchangedRoom {
  joined: true;
  unchanged: true;
  version: number;
  away: boolean;
  serverNow: number;
}

export type RoomResponse = VisitorRoom | JoinedRoom | UnchangedRoom;

/** The state, or null while waiting or when an update made it unreadable. */
export function readableState(room: DuelRoomModel, engine: AnyDuelEngine): unknown {
  return room.engineVersion === engineVersion(engine) ? (room.state ?? null) : null;
}

export function isAway(seenAt: Date | null, now: number): boolean {
  return !seenAt || now - seenAt.getTime() > AWAY_MS;
}

export function seenAt(room: Pick<DuelRoomModel, 'seen0' | 'seen1'>, seat: Seat): Date | null {
  return seat === 0 ? room.seen0 : room.seen1;
}

export function buildVisitorRoom(room: DuelRoomModel, slug: DuelSlug): VisitorRoom {
  const full = room.name1 !== null;
  return {
    joined: false,
    code: room.code,
    slug,
    hostName: full ? null : room.name0,
    full,
    version: room.version,
  };
}

export function buildJoinedRoom(
  room: DuelRoomModel,
  slug: DuelSlug,
  engine: AnyDuelEngine,
  seat: Seat,
  now: number,
): JoinedRoom {
  const state = readableState(room, engine);
  return {
    joined: true,
    code: room.code,
    slug,
    version: room.version,
    seat,
    names: [room.name0, room.name1],
    away: isAway(seenAt(room, otherSeat(seat)), now),
    serverNow: now,
    active: state === null ? [] : engine.active(state),
    result: state === null ? null : engine.result(state),
    series: { wins: [room.wins0, room.wins1], draws: room.draws },
    rematch: [room.rematch0, room.rematch1],
    view: state === null ? null : engine.view(state, seat),
  };
}
