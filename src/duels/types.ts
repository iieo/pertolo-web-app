import type { z } from 'zod';

export type Seat = 0 | 1;
export type Locale = 'de' | 'en';

export const SEATS: readonly [Seat, Seat] = [0, 1];

export function otherSeat(seat: Seat): Seat {
  return seat === 0 ? 1 : 0;
}

/** All randomness and all time of an engine come from here. `now` is in milliseconds. */
export interface EngineContext {
  random: () => number;
  now: number;
}

export type DuelResult =
  | { winner: Seat | 'draw'; score?: readonly [number, number] }
  | { team: 'won' | 'lost'; score?: readonly [number, number] };

/** One choice on the setup screen. The labels live in the texts of the game. */
export interface OptionDefinition {
  key: string;
  values: readonly [string, ...string[]];
  default: string;
  /** The values are languages (`de`, `en`): the setup screen begins with the one of the texts. */
  byLocale?: boolean;
}

export type DuelOptions = Readonly<Record<string, string>>;

/** `error` is a short key. The texts of the game translate it (`errors`). */
export type MoveResult<State> = { ok: true; state: State } | { ok: false; error: string };

/**
 * Pure game logic, used in the browser (one phone) and on the server (two phones). It never
 * mutates its input and never touches React, storage, Date or Math.random.
 */
export interface DuelEngine<State, Move, View> {
  /** Raise it when the shape of State changes. Saved games of older versions are dropped. */
  version?: number;
  options?: readonly OptionDefinition[];
  /** Strict and bounded: it is the border check for everything a phone sends. */
  moveSchema: z.ZodType<Move>;
  /**
   * The state must survive JSON.stringify and stay below about 60 KB. `seen` are the numbers of
   * content that came up lately on the phone that starts the game, oldest first (`kit/seen.ts`).
   * It comes from a phone, so it is only a wish: pass it to `drawIds`, never look anything up with it.
   */
  setup(options: DuelOptions, starter: Seat, ctx: EngineContext, seen?: readonly number[]): State;
  /** Who may act now. Both seats in simultaneous phases, empty exactly when there is a result. */
  active(state: State): readonly Seat[];
  /** Only called for an active seat and with a move that passed `moveSchema`. */
  move(state: State, seat: Seat, move: Move, ctx: EngineContext): MoveResult<State>;
  /** What this seat may see. Leave everything else out, never just mark it as hidden. */
  view(state: State, seat: Seat): View;
  result(state: State): DuelResult | null;
  /** Point in time at which `expire` runs, or null without a running time limit. */
  deadline?(state: State): number | null;
  /** Called once the deadline has passed. Must end or move the deadline. */
  expire?(state: State, ctx: EngineContext): State;
}

/** Any engine, for code that works with all games. */
export type AnyDuelEngine = DuelEngine<unknown, unknown, unknown>;
