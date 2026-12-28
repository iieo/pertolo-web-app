import { z } from 'zod';

import { shuffled } from './random';

/** Most numbers of seen content that a phone may send along. */
export const MAX_SEEN = 300;

export const avoidSchema = z.array(z.number().int().min(0).max(999)).max(MAX_SEEN);

/** For lists from a phone or from storage: whatever does not fit counts as nothing seen. */
export function readAvoid(raw: unknown): number[] {
  const parsed = avoidSchema.safeParse(raw);
  return parsed.success ? parsed.data : [];
}

/** Whoever sends a long list must not be able to choose what comes up. */
const LEAST_CHOICE = 3;

/**
 * Draws `count` different ids. Ids in `avoid` (oldest first) only come up when little else is left,
 * the oldest ones first. Ids in `never` do not come up at all.
 */
export function drawIds(
  random: () => number,
  ids: readonly number[],
  count: number,
  avoid: readonly number[],
  never: readonly number[] = [],
): number[] {
  const open = ids.filter((id) => !never.includes(id));
  const known = [...new Set(avoid)].filter((id) => open.includes(id));
  const fresh = open.filter((id) => !known.includes(id));
  const missing = Math.max(0, count * LEAST_CHOICE - fresh.length);
  return shuffled(random, [...fresh, ...known.slice(0, missing)]).slice(0, count);
}
