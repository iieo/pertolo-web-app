import { shuffled } from '../../../kit/random';

/**
 * Picks true statements until only one candidate is left, then drops every statement that is not
 * needed. Null when the statements cannot single it out.
 */
export function singleOut<Candidate, Clue>(
  random: () => number,
  candidates: readonly Candidate[],
  pool: readonly Clue[],
  holds: (clue: Clue, candidate: Candidate) => boolean,
): Clue[] | null {
  let left = candidates;
  let clues: Clue[] = [];
  for (const clue of shuffled(random, pool)) {
    const next = left.filter((candidate) => holds(clue, candidate));
    if (next.length === left.length) continue;
    clues.push(clue);
    left = next;
    if (left.length === 1) break;
  }
  if (left.length !== 1) return null;
  for (const clue of [...clues]) {
    const without = clues.filter((other) => other !== clue);
    if (candidates.filter((c) => without.every((other) => holds(other, c))).length === 1) {
      clues = without;
    }
  }
  return clues;
}

/** All ways to put `length` of the items in a row. */
export function arrangements<T>(items: readonly T[], length: number): T[][] {
  if (length === 0) return [[]];
  return items.flatMap((item) =>
    arrangements(
      items.filter((other) => other !== item),
      length - 1,
    ).map((rest) => [item, ...rest]),
  );
}
