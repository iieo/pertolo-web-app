import type { Exhibit, LockShape } from '../exhibits';

/** Side a and side b of the wall. */
export type Side = 'a' | 'b';

export interface PuzzleDef {
  id: string;
  lock: LockShape;
  /** Solved before everything needed for this one can be seen. */
  needs: readonly string[];
}

export interface ThingDef {
  id: string;
  side: Side;
  /** Can be seen once these puzzles are solved. */
  after?: string;
  /** Carries the lock of this puzzle. */
  lock?: string;
}

export interface BuiltRoom {
  /** Never leaves the server before a puzzle is solved or its last hint is taken. */
  answers: Record<string, string[]>;
  exhibits: Record<string, Exhibit>;
  /** Digits that show up inside a lock once it is open. */
  seals?: Record<string, number>;
}

export interface RoomDef {
  puzzles: readonly PuzzleDef[];
  things: readonly ThingDef[];
  build: (random: () => number) => BuiltRoom;
}
