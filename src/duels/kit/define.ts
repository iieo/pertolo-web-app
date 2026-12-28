import type { ComponentType } from 'react';

import type { DuelSlug } from '../catalog';
import type { AnyDuelEngine, DuelEngine, DuelResult, Locale, Seat } from '../types';

/** Explanation and labels of one game in one language. Shown on the setup screen and in the game. */
export interface DuelTexts {
  /** The aim in one or two sentences. */
  goal: string;
  /** Three to five short steps: how a turn works. */
  steps: readonly string[];
  /** How the game ends and who wins. */
  win: string;
  /** Special cases. Only shown in the rules dialog, not on the setup screen. */
  details?: readonly { title: string; text: string }[];
  /** By option key. `values` has a short label for every value. */
  options?: Record<string, { label: string; description?: string; values: Record<string, string> }>;
  /** By error key of the engine. */
  errors?: Record<string, string>;
}

export interface BoardProps<View, Move> {
  view: View;
  /** Whose eyes the board is for. On one phone in open games: the person whose turn it is. */
  seat: Seat;
  /** This seat may move right now. */
  isActive: boolean;
  names: readonly [string, string];
  locale: Locale;
  mode: 'local' | 'online';
  /** `as` only counts in shared-screen games on one phone: who made the move. */
  onMove: (move: Move, as?: Seat) => void;
  /** A move is on its way to the server. */
  pending: boolean;
  /** Same time as `ctx.now` of the engine. Call it in effects and handlers, not while rendering. */
  clock: () => number;
  /** Only in shared-screen games on one phone: the views of both seats. */
  views?: readonly [View, View];
}

export interface StatusArgs<View> {
  view: View;
  seat: Seat;
  isActive: boolean;
  names: readonly [string, string];
  locale: Locale;
  mode: 'local' | 'online';
}

export interface DuelClientConfig<State, Move, View> {
  slug: DuelSlug;
  engine: DuelEngine<State, Move, View>;
  Board: ComponentType<BoardProps<View, Move>>;
  texts: Record<Locale, DuelTexts>;
  /** Small drawing next to the explanation. Decorative, so mark it aria-hidden. */
  Illustration?: ComponentType;
  /** Line under the names, also read out by screen readers. null uses "Ben ist dran". */
  status?: (args: StatusArgs<View>) => string | null;
  /** Shown next to the names, for example points or rounds won. */
  scores?: (view: View) => readonly [number | string, number | string] | null;
  /** Sentence under "Leo gewinnt", for example why. */
  resultDetail?: (args: StatusArgs<View> & { result: DuelResult }) => string | null;
  /**
   * Handover games on one phone: after a move that ends the turn, people still see their own view
   * with a button to pass the phone. Return true to skip that and go straight to the cover.
   */
  skipReview?: (view: View, seat: Seat) => boolean;
  /** Overrides the dark tint of the catalog colour behind the board. Hex, dark enough for white. */
  surface?: string;
}

export type DuelClient = DuelClientConfig<unknown, unknown, unknown> & { engine: AnyDuelEngine };

export function defineDuel<State, Move, View>(
  config: DuelClientConfig<State, Move, View>,
): DuelClient {
  // The hosts treat states, moves and views as opaque values of one and the same game.
  return config as unknown as DuelClient;
}
