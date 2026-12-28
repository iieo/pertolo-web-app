import lighthouse from './lighthouse';
import train from './train';
import type { RoomDef } from './types';
import workshop from './workshop';

export const ROOM_IDS = ['lighthouse', 'workshop', 'train'] as const;
export type RoomId = (typeof ROOM_IDS)[number];
export const ROOMS: Record<RoomId, RoomDef> = { lighthouse, workshop, train };
