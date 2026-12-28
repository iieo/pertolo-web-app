import { createRandom, pick, randomInt, seedOf, shuffled } from '../../kit/random';
import { CRIMES, PEOPLE, PLACES } from './cast';
import { type Claim, holds, type Setup, Solver } from './engine';
import { SKELETONS } from './skeletons';

export interface Case extends Setup {
  /** Positions in PEOPLE and PLACES. */
  cast: readonly number[];
  scenes: readonly number[];
  crime: number;
  /** The first hour as people say it, for example 8. */
  from: number;
  culprit: number;
  /** Person by hour, the place where they really were. */
  evening: readonly (readonly number[])[];
  /** Picks the wording. */
  tone: number;
}

export const MAX_LEVEL = 7;

interface Recipe {
  people: number;
  hours: number;
  places: number;
  kinds: readonly Claim['kind'][];
  /** Longest chain of claims somebody has to keep in mind, and the least for at least one suspect. */
  chain: readonly [min: number, max: number];
  clues: number;
  /** Claims in the whole case. */
  claims: number;
}

/** Monday to Sunday, also the steps of the endless mode. */
export const RECIPES: readonly Recipe[] = [
  {
    people: 3,
    hours: 2,
    places: 3,
    kinds: ['with', 'alone', 'count', 'seen'],
    chain: [2, 2],
    clues: 2,
    claims: 8,
  },
  {
    people: 4,
    hours: 2,
    places: 3,
    kinds: ['with', 'alone', 'count', 'seen'],
    chain: [2, 2],
    clues: 2,
    claims: 10,
  },
  {
    people: 4,
    hours: 2,
    places: 4,
    kinds: ['with', 'alone', 'without', 'together', 'count', 'seen'],
    chain: [3, 3],
    clues: 2,
    claims: 10,
  },
  {
    people: 4,
    hours: 3,
    places: 4,
    kinds: ['with', 'alone', 'without', 'together', 'count', 'seen', 'trace'],
    chain: [3, 3],
    clues: 3,
    claims: 14,
  },
  {
    people: 5,
    hours: 2,
    places: 4,
    kinds: ['with', 'without', 'together', 'never', 'count', 'seen'],
    chain: [3, 3],
    clues: 3,
    claims: 13,
  },
  {
    people: 5,
    hours: 3,
    places: 4,
    kinds: ['with', 'alone', 'without', 'together', 'never', 'count', 'seen', 'trace'],
    chain: [3, 4],
    clues: 3,
    claims: 17,
  },
  {
    people: 6,
    hours: 3,
    places: 5,
    kinds: ['with', 'alone', 'without', 'together', 'never', 'count', 'seen', 'trace'],
    chain: [3, 5],
    clues: 4,
    claims: 20,
  },
];

const isClue = (claim: Claim) => claim.by === null;

/** Everything true that somebody could say about this evening. */
function truths(
  evening: number[][],
  culprit: number,
  setup: Setup,
  kinds: readonly string[],
): Claim[] {
  const all: Claim[] = [];
  const { people, places, hours } = setup;
  for (let hour = 0; hour < hours; hour++) {
    for (let by = 0; by < people; by++) {
      const place = evening[by]![hour]!;
      if (by !== culprit)
        all.push({ by, kind: 'at', hour, place }, { by, kind: 'alone', hour, place });
      // The hour of the crime gives the culprit away, nobody can have been there.
      if (hour !== setup.hour || by !== culprit)
        all.push({ by: null, kind: 'seen', hour, place, who: by });
      for (let who = 0; who < people; who++) {
        if (who === by || by === culprit) continue;
        all.push({ by, kind: 'with', hour, place, who }, { by, kind: 'without', hour, place, who });
        all.push({ by, kind: 'together', hour, who });
      }
    }
    for (let place = 0; place < places; place++) {
      if (hour === setup.hour && place === setup.place) continue;
      const count = evening.filter((row) => row[hour] === place).length;
      all.push({ by: null, kind: 'count', hour, place, count });
    }
  }
  for (let place = 0; place < places; place++) {
    for (let by = 0; by < people; by++) if (by !== culprit) all.push({ by, kind: 'never', place });
    if (place !== setup.place) all.push({ by: null, kind: 'trace', place });
  }
  return all.filter(
    (claim) =>
      (claim.kind === 'at' || kinds.includes(claim.kind)) && holds(claim, evening, culprit),
  );
}

const hourOf = (claim: Claim) => ('hour' in claim ? claim.hour : -1);
/** Claims that already say where the speaker was at that hour. */
const tellsPlace = (claim: Claim) => ['at', 'with', 'without', 'alone'].includes(claim.kind);

/** Not two things about the same hour from one person that repeat each other. */
function repeats(claim: Claim, chosen: readonly Claim[]): boolean {
  return chosen.some((other) => {
    if (other.by !== claim.by) return false;
    if (claim.by === null) {
      if (claim.kind === 'trace' || other.kind === 'trace') return claim.kind === other.kind;
      return (
        hourOf(claim) === hourOf(other) &&
        'place' in other &&
        'place' in claim &&
        other.place === claim.place
      );
    }
    if (claim.kind === 'never' || other.kind === 'never') return claim.kind === other.kind;
    return hourOf(claim) === hourOf(other) && (tellsPlace(claim) || tellsPlace(other));
  });
}

export function attempt(
  random: () => number,
  recipe: Recipe,
): Omit<Case, 'cast' | 'scenes' | 'crime' | 'from' | 'tone'> | null {
  const { people, hours, places, kinds, chain } = recipe;
  const culprit = randomInt(random, people);
  const place = randomInt(random, places);
  const hour = randomInt(random, hours);
  const evening = Array.from({ length: people }, (_, who) =>
    Array.from({ length: hours }, (_, h) => {
      if (h !== hour) return randomInt(random, places);
      return who === culprit ? place : (place + 1 + randomInt(random, places - 1)) % places;
    }),
  );
  const base: Setup = { people, places, hours, place, hour, claims: [] };

  // The culprit has an excuse for the hour of the crime and mostly tells the truth about the rest.
  const excuse = (place + 1 + randomInt(random, places - 1)) % places;
  const lies: Claim[] = Array.from(
    { length: hours },
    (_, h): Claim => ({
      by: culprit,
      kind: 'at',
      hour: h,
      place: h === hour ? excuse : evening[culprit]![h]!,
    }),
  );
  if (kinds.includes('without') && random() < 0.35) {
    const who = (culprit + 1 + randomInt(random, people - 1)) % people;
    lies[hour] = {
      by: culprit,
      kind: random() < 0.5 && kinds.includes('with') ? 'with' : 'without',
      hour,
      place: excuse,
      who,
    };
  }
  const pool = shuffled(random, truths(evening, culprit, base, kinds));
  const chosen: Claim[] = [...lies];

  // Everybody has something to say about the hour of the crime.
  for (let by = 0; by < people; by++) {
    if (by === culprit) continue;
    const alibi = pool.find((claim) => claim.by === by && hourOf(claim) === hour);
    if (!alibi) return null;
    chosen.push(alibi);
  }
  const options = (list: readonly Claim[]) =>
    pool.filter(
      (claim) =>
        !repeats(claim, list) &&
        (!isClue(claim) || list.filter(isClue).length < recipe.clues) &&
        list.filter((other) => other.by === claim.by).length <
          (isClue(claim) ? recipe.clues : hours + 1),
    );
  const open = (list: readonly Claim[]) => {
    const solver = new Solver({ ...base, claims: list });
    let ways = 0;
    for (let i = 0; i < people; i++)
      ways += Math.log2(1 + solver.count(i)) * (i === culprit ? 1 : 2);
    return ways;
  };
  // Adds what helps most among a few random claims until only the truth is left.
  let left = open(chosen);
  while (left > 1) {
    if (chosen.length >= recipe.claims) return null;
    let best: Claim | null = null;
    let least = left;
    for (const claim of shuffled(random, options(chosen)).slice(0, 14)) {
      const now = open([...chosen, claim]);
      if (now < least - 0.01) [best, least] = [claim, now];
    }
    if (!best) return null;
    chosen.push(best);
    left = least;
  }
  // Nothing superfluous stays, except the word everybody has to say about the crime.
  for (const claim of shuffled(random, chosen)) {
    if (claim.by === culprit) continue;
    const rest = chosen.filter((other) => other !== claim);
    if (!isClue(claim) && !rest.some((other) => other.by === claim.by)) continue;
    if (open(rest) === 1) chosen.splice(chosen.indexOf(claim), 1);
  }
  const claims = chosen.sort((a, b) => (a.by ?? -1) - (b.by ?? -1) || hourOf(a) - hourOf(b));
  const solver = new Solver({ ...base, claims });
  const chains = Array.from({ length: people }, (_, i) => i)
    .filter((i) => i !== culprit)
    .map((i) => solver.contradiction(i).length);
  if (Math.max(...chains) > chain[1] || Math.max(...chains) < chain[0]) return null;
  // A clue that proves the excuse wrong all by itself would end harder cases at once.
  if (chain[0] > 2 && chains.filter((n) => n < 2).length > (people > 5 ? 1 : 0)) return null;
  if (solver.count(culprit) !== 1) return null;
  return { ...base, claims, culprit, evening };
}

/** The numbers in skeletons.ts name attempts that are known to work, so that no phone has to search. */
export const skeleton = (level: number, n: number) =>
  attempt(createRandom(seedOf('dorffall', level, n)), RECIPES[level - 1]!);

/**
 * Always the same case for the same seed, proven to have exactly one solution. The logic comes from a
 * list, people, places, deed and words from the seed, so no two evenings read the same.
 */
export function makeCase(seed: number, level: number, index = seed, crime = seed): Case {
  const list = SKELETONS[level - 1]!;
  const random = createRandom(seedOf('dorffall', seed, level));
  const recipe = RECIPES[level - 1]!;
  return {
    ...skeleton(level, list[index % list.length]!)!,
    cast: shuffled(
      random,
      PEOPLE.map((_, i) => i),
    ).slice(0, recipe.people),
    scenes: shuffled(
      random,
      PLACES.map((_, i) => i),
    ).slice(0, recipe.places),
    // Seven has no common factor with the number of crimes, so neighbours differ and all get a turn.
    crime: (crime * 7) % CRIMES.length,
    from: pick(random, [6, 7, 8]),
    tone: randomInt(random, 1_000_000),
  };
}
