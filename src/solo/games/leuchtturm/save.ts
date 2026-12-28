import { z } from 'zod';

import type { SaveRules } from '../../kit/save';
import type { DayKey } from '../../types';
import { MAX_MOVES } from './engine';
import { LEVELS } from './levels';

const progressSchema = z.object({
  /** Stars by level number, starting at 1. */
  stars: z.record(z.string().regex(/^\d{1,3}$/), z.number().int().min(1).max(3)),
});
export type Progress = z.infer<typeof progressSchema>;

const runSchema = z.object({
  level: z.number().int().min(1).max(LEVELS.length),
  moves: z.array(z.number().int().min(0).max(255)).max(MAX_MOVES),
  hinted: z.boolean(),
});
export type Run = z.infer<typeof runSchema>;

const save: SaveRules<Progress, Run> = {
  version: 1,
  progress: progressSchema,
  newProgress: () => ({ stars: {} }),
  run: runSchema,
  slotOf: (run) => `level-${run.level}`,
  isBegun: (run) => run.moves.length > 0,
};

export default save;

export const startLevel = (level: number): Run => ({ level, moves: [], hinted: false });

/** Two levels may stay open, so nobody gets stuck. */
const MAY_SKIP = 2;

export function isOpen(progress: Progress, level: number): boolean {
  let missing = 0;
  for (let n = 1; n < level; n++) if (!progress.stars[n]) missing++;
  return missing <= MAY_SKIP;
}

/** The first level without a star, then the first without three. */
export function nextLevel(progress: Progress): number {
  const numbers = LEVELS.map((_, i) => i + 1);
  return (
    numbers.find((n) => !progress.stars[n]) ?? numbers.find((n) => progress.stars[n]! < 3) ?? 1
  );
}

export function addStars(progress: Progress, level: number, stars: number): Progress {
  const best = Math.max(stars, progress.stars[level] ?? 0);
  return { stars: { ...progress.stars, [level]: best } };
}

export function newRun({ progress }: { progress: Progress; seed: number; today: DayKey }): Run {
  return startLevel(nextLevel(progress));
}
