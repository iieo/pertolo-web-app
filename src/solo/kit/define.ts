import type { ComponentType, ReactNode } from 'react';

import type { SoloSlug } from '../catalog';
import type { DayKey, Locale } from '../types';
import type { SaveRules } from './save';

/** Explanation of one game in one language. On the start screen and in the rules. */
export interface SoloTexts {
  /** The aim in one or two sentences. */
  goal: string;
  /** Three to five short steps. */
  steps: readonly string[];
  /** What the fingers do, and the keyboard. */
  controls: string;
  /** Special cases, folded on the start screen. */
  details?: readonly { title: string; text: string }[];
}

export interface SoloResult<Run> {
  /** Big line, for example "Alle Schiffe sind sicher". */
  title: string;
  text?: string;
  /** Goes with a sound and nothing else, `title` has to say it. */
  outcome?: 'won' | 'lost';
  /** Needs `score` in the config. */
  score?: number;
  /** Scores of different boards are never compared, for example one board per level. */
  board?: string;
  /** Short facts, for example coins or waves. */
  lines?: readonly { label: string; value: string }[];
  /** Something of your own, for example stars. */
  extra?: ReactNode;
  /** Main button in front of "Noch mal", for example the next level. */
  next?: { label: string; run: Run };
  /**
   * Run for "Noch mal", or a function that makes one from a new seed. Without it the kit calls
   * `newRun`, null hides the button.
   */
  again?: Run | null | ((fresh: { seed: number; today: DayKey }) => Run);
}

export interface PlayProps<Progress, Run> {
  locale: Locale;
  /** The current run. Turn-based games keep everything in here. */
  run: Run;
  /** Changes and saves the run. Not for every frame, see `useSnapshot`. */
  setRun: (next: Run | ((old: Run) => Run)) => void;
  progress: Progress;
  setProgress: (change: (old: Progress) => Progress) => void;
  /** Stop everything that runs on time: menu, result, countdown or another app is in front. */
  paused: boolean;
  /** Less motion. Show results at once, no shaking, no wandering lights. */
  calm: boolean;
  /**
   * The run is over. Saves score and result at once and shows them after `delay` ms, so an ending
   * can play first. Call `setProgress` before it. Later calls are ignored.
   */
  finish: (result: SoloResult<Run>, delay?: number) => void;
  /** Opens the pause, for example from an own button. */
  pause: () => void;
  /** For `useSnapshot`. */
  registerSnapshot: (read: (() => Run) | null) => void;
}

export interface HomeProps<Progress, Run> {
  locale: Locale;
  progress: Progress;
  setProgress: (change: (old: Progress) => Progress) => void;
  run: Run | null;
  best: Readonly<Record<string, number>>;
  /** null until the page runs in the browser. */
  today: DayKey | null;
  /** The unfinished run in the same place (`slotOf`), for example to show "angefangen". */
  saved: (like: Run) => Run | null;
  /** Goes on with the unfinished run in the same place (`slotOf`), or starts this one. */
  open: (run: Run) => void;
  /** Starts this run from the beginning. Asks first when that costs an unfinished one. */
  startNew: (run: Run) => void;
}

export interface SoloConfig<Progress, Run> {
  slug: SoloSlug;
  texts: Record<Locale, SoloTexts>;
  save: SaveRules<Progress, Run>;
  /** Pure. Take all randomness from `seed` (see `createRandom`). */
  newRun: (args: { progress: Progress; seed: number; today: DayKey; locale: Locale }) => Run;
  /** The game itself. Fills the area below the header, never scrolls. */
  Play: ComponentType<PlayProps<Progress, Run>>;
  /** Own part of the start screen: levels, shop, collection, puzzle of the day. */
  Home?: ComponentType<HomeProps<Progress, Run>>;
  /** One small choice right above the start button, for example how hard. Not while a run waits. */
  StartChoice?: ComponentType<
    Pick<HomeProps<Progress, Run>, 'locale' | 'progress' | 'setProgress'>
  >;
  /** `Home` offers all ways to begin, so there is no "Neues Spiel" next to "Weiterspielen". */
  homeStarts?: boolean;
  /** Label of the start button, for example "Level 7 spielen". */
  startLabel?: (args: {
    progress: Progress;
    run: Run | null;
    locale: Locale;
    /** null until the page runs in the browser. */
    today: DayKey | null;
  }) => string;
  /** Small drawing next to the aim, square. Decorative, so mark it aria-hidden. */
  Illustration?: ComponentType;
  /** Something moves by itself: pause button, and a pause when the app goes to the background. */
  realtime?: boolean;
  /**
   * Counts 3, 2, 1 after a pause and when a run with `isBegun` is continued. `paused` stays true
   * until then. Needs `realtime`.
   */
  countdown?: boolean;
  /** False for rounds too short to continue. Quitting then asks first. */
  keepRun?: boolean;
  score?: { better: 'high' | 'low'; format: (value: number, locale: Locale) => string };
}

export type SoloGame = SoloConfig<unknown, unknown>;

export function defineSolo<Progress, Run>(config: SoloConfig<Progress, Run>): SoloGame {
  // The kit treats progress and runs as opaque values of one and the same game.
  return config as unknown as SoloGame;
}
