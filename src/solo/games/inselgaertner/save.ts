import { z } from 'zod';

import {
  addDay,
  dayKeySchema,
  dayNumber,
  NO_STREAK,
  onTimeSchema,
  streakSchema,
} from '../../kit/daily';
import { seedOf, seedSchema } from '../../kit/random';
import type { SaveRules } from '../../kit/save';
import type { DayKey } from '../../types';
import { type Game, groupSize, type Move, type Plan, pointsAt, replay, scoreOf } from './engine';
import { dailyPlan, goalsFor, ISLANDS, starsFor } from './islands';

const MAX_DAYS = 400;
/** Stars that open the free islands. */
export const FREE_NEEDS = 6;

const move = z.union([
  z.tuple([z.number().int().min(0).max(2), z.number().int().min(0).max(80)]),
  z.literal('swap'),
]);

const runSchema = z.object({
  mode: z.enum(['island', 'daily', 'free']),
  /** Position in ISLANDS, only for `island`. */
  island: z
    .number()
    .int()
    .min(0)
    .max(ISLANDS.length - 1),
  seed: seedSchema,
  day: dayKeySchema.nullable(),
  onTime: onTimeSchema,
  /** The game is played again from its moves: [place in the hand, field] or a new hand. */
  moves: z.array(move).max(80),
  /** The last step may be taken back once. */
  undo: z.boolean(),
});
export type Run = z.infer<typeof runSchema>;

export const GOALS = ['forest', 'home', 'lamp', 'wishes', 'honey', 'week'] as const;
export type Goal = (typeof GOALS)[number];

const progressSchema = z.object({
  /** Best stars for every island. */
  stars: z.array(z.number().int().min(0).max(3)).max(50),
  days: z.record(dayKeySchema, z.number().int().min(0)),
  streak: streakSchema,
  goals: z.array(z.enum(GOALS)),
});
export type Progress = z.infer<typeof progressSchema>;

const save: SaveRules<Progress, Run> = {
  version: 1,
  progress: progressSchema,
  newProgress: () => ({ stars: [], days: {}, streak: NO_STREAK, goals: [] }),
  run: runSchema,
  slotOf: (run) =>
    run.mode === 'island'
      ? `island-${run.island}`
      : run.mode === 'daily'
        ? `daily-${run.day}`
        : 'free',
  isBegun: (run) => run.moves.length > 0,
};

export default save;

export const islandRun = (island: number, seed: number): Run => ({
  mode: 'island',
  island,
  seed,
  day: null,
  moves: [],
  undo: false,
});
export const freeRun = (seed: number): Run => ({ ...islandRun(0, seed), mode: 'free' });
export const dailyRun = (day: DayKey): Run => ({
  ...islandRun(0, seedOf('day', Math.max(0, dayNumber(day)))),
  mode: 'daily',
  day,
});

export const planOf = (run: Run): Plan =>
  run.mode === 'island' ? ISLANDS[run.island]!.plan : dailyPlan(run.seed);

export const goalsOf = (run: Run): readonly [number, number, number] =>
  run.mode === 'island' ? ISLANDS[run.island]!.goals : goalsFor(run.seed, planOf(run));

export const gameOf = (run: Run): Game =>
  replay(
    run.seed,
    planOf(run),
    run.moves.map(
      (m): Move => (m === 'swap' ? { type: 'swap' } : { type: 'place', slot: m[0], at: m[1] }),
    ),
  );

export const starSum = (progress: Progress): number =>
  progress.stars.reduce((sum, stars) => sum + stars, 0);

export const isOpen = (progress: Progress, island: number): boolean =>
  starSum(progress) >= ISLANDS[island]!.needs &&
  (island === 0 || (progress.stars[island - 1] ?? 0) > 0);

/** Goals for life that this finished game reaches. */
export function reached(game: Game, streak: number): Goal[] {
  const most = (kind: string) =>
    Math.max(
      0,
      ...game.board.map((k, i) => (k === kind ? pointsAt(game.island, game.board, i) : 0)),
    );
  const checks: Record<Goal, boolean> = {
    forest: groupSize(game.island, game.board, 'tree') >= 8,
    home: most('house') >= 9,
    lamp: most('lantern') >= 10,
    wishes: game.granted === game.plan.seasons * 2,
    honey: most('hive') >= 8,
    week: streak >= 7,
  };
  return GOALS.filter((goal) => checks[goal]);
}

export function complete(progress: Progress, run: Run, game: Game, today: DayKey): Progress {
  const score = scoreOf(game);
  const next = { ...progress };
  if (run.mode === 'island') {
    const stars = starsFor(score, goalsOf(run));
    next.stars = Array.from({ length: Math.max(progress.stars.length, run.island + 1) }, (_, i) =>
      Math.max(progress.stars[i] ?? 0, i === run.island ? stars : 0),
    );
  }
  if (run.mode === 'daily' && run.day) {
    const days = { ...progress.days, [run.day]: Math.max(progress.days[run.day] ?? 0, score) };
    const kept = Object.keys(days).sort().slice(-MAX_DAYS);
    next.days = Object.fromEntries(kept.map((day) => [day, days[day]!]));
    if (run.day === today) next.streak = addDay(progress.streak, today);
  }
  next.goals = [...new Set([...progress.goals, ...reached(game, next.streak.count)])];
  return next;
}

/** The first open island without a star, then the day, then whatever has fewest stars. */
export function newRun({
  progress,
  seed,
  today,
}: {
  progress: Progress;
  seed: number;
  today: DayKey;
}): Run {
  const fresh = ISLANDS.findIndex((_, i) => isOpen(progress, i) && !progress.stars[i]);
  if (fresh >= 0) return islandRun(fresh, seed);
  if (progress.days[today] === undefined) return dailyRun(today);
  const weak = ISLANDS.map((_, i) => i)
    .filter((i) => isOpen(progress, i) && progress.stars[i]! < 3)
    .sort((a, b) => progress.stars[a]! - progress.stars[b]!)[0];
  return weak === undefined ? freeRun(seed) : islandRun(weak, seed);
}
