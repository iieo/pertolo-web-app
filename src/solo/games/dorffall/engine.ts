/**
 * The logic behind every case. All suspects are somewhere at every hour. At the hour of the crime the
 * culprit was alone at the scene. Only the culprit may lie, everybody else tells the truth, and clues
 * are always true.
 *
 * Hours do not influence each other, so the solver looks at every hour on its own and tries all ways
 * to spread the people over the places. One bit per way makes this fast enough for phones.
 */
export type Claim =
  /** `by` null means a clue. All numbers are positions in the lists of the case. */
  | { by: number; kind: 'at'; hour: number; place: number }
  | { by: number; kind: 'with'; hour: number; place: number; who: number }
  | { by: number; kind: 'together'; hour: number; who: number }
  | { by: number; kind: 'alone'; hour: number; place: number }
  | { by: number; kind: 'without'; hour: number; place: number; who: number }
  | { by: number; kind: 'never'; place: number }
  | { by: null; kind: 'count'; hour: number; place: number; count: number }
  | { by: null; kind: 'seen'; hour: number; place: number; who: number }
  | { by: null; kind: 'trace'; place: number };

export interface Setup {
  people: number;
  places: number;
  hours: number;
  /** Place and hour of the crime. */
  place: number;
  hour: number;
  claims: readonly Claim[];
}

type Bits = Uint32Array;
interface Space {
  size: number;
  /** at[person][place]: all ways with this person at this place. */
  at: Bits[][];
  all: Bits;
}

const spaces = new Map<string, Space>();

function spaceOf(people: number, places: number): Space {
  const key = `${people}/${places}`;
  const known = spaces.get(key);
  if (known) return known;
  const size = places ** people;
  const words = Math.ceil(size / 32);
  const at = Array.from({ length: people }, () =>
    Array.from({ length: places }, () => new Uint32Array(words)),
  );
  const all = new Uint32Array(words);
  for (let way = 0; way < size; way++) {
    all[way >> 5]! |= 1 << (way & 31);
    for (let person = 0, rest = way; person < people; person++, rest = Math.floor(rest / places)) {
      at[person]![rest % places]![way >> 5]! |= 1 << (way & 31);
    }
  }
  const space = { size, at, all };
  spaces.set(key, space);
  return space;
}

const each = (length: number, f: (i: number) => number): Bits => {
  const out = new Uint32Array(length);
  for (let i = 0; i < length; i++) out[i] = f(i);
  return out;
};
const and = (a: Bits, b: Bits) => each(a.length, (i) => a[i]! & b[i]!);
const or = (a: Bits, b: Bits) => each(a.length, (i) => a[i]! | b[i]!);
const without = (a: Bits, b: Bits) => each(a.length, (i) => a[i]! & ~b[i]!);

function bitCount(bits: Bits): number {
  let n = 0;
  for (let word of bits) {
    word -= (word >>> 1) & 0x55555555;
    word = (word & 0x33333333) + ((word >>> 2) & 0x33333333);
    n += (((word + (word >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
  }
  return n;
}

/** All ways of one hour in which the claim holds, null when it says nothing about this hour. */
function waysOf(claim: Claim, hour: number, setup: Setup): Bits | null {
  const { at, all } = spaceOf(setup.people, setup.places);
  if (claim.kind === 'trace') return null;
  if (claim.kind === 'never') return without(all, at[claim.by]![claim.place]!);
  if (claim.hour !== hour) return null;
  const anyoneBut = (who: number, place: number) =>
    at.reduce<Bits>(
      (bits, row, i) => (i === who ? bits : or(bits, row[place]!)),
      new Uint32Array(all.length),
    );
  switch (claim.kind) {
    case 'at':
      return at[claim.by]![claim.place]!;
    case 'with':
      return and(at[claim.by]![claim.place]!, at[claim.who]![claim.place]!);
    case 'without':
      return without(at[claim.by]![claim.place]!, at[claim.who]![claim.place]!);
    case 'seen':
      return at[claim.who]![claim.place]!;
    case 'alone':
      return without(at[claim.by]![claim.place]!, anyoneBut(claim.by, claim.place));
    case 'together':
      return at[claim.by]!.reduce<Bits>(
        (bits, here, place) => or(bits, and(here, at[claim.who]![place]!)),
        new Uint32Array(all.length),
      );
    case 'count': {
      // exact[n]: ways with n of the people looked at so far at this place.
      let exact: Bits[] = [all];
      for (const row of at) {
        const here = row[claim.place]!;
        const next: Bits[] = [];
        for (let n = 0; n <= exact.length; n++) {
          const stays = exact[n] ? without(exact[n]!, here) : null;
          const joins = n > 0 ? and(exact[n - 1]!, here) : null;
          next.push(stays && joins ? or(stays, joins) : (stays ?? joins)!);
        }
        exact = next;
      }
      return exact[claim.count] ?? new Uint32Array(all.length);
    }
  }
}

export class Solver {
  private readonly ways: (Bits | null)[][];
  private readonly space: Space;

  constructor(readonly setup: Setup) {
    this.space = spaceOf(setup.people, setup.places);
    this.ways = setup.claims.map((claim) =>
      Array.from({ length: setup.hours }, (_, hour) => waysOf(claim, hour, setup)),
    );
  }

  /** Alone at the scene for the culprit, everybody else somewhere else. */
  private crime(culprit: number): Bits {
    const { at } = this.space;
    const { place } = this.setup;
    return at.reduce<Bits>(
      (bits, row, who) => (who === culprit ? bits : without(bits, row[place]!)),
      at[culprit]![place]!,
    );
  }

  /** Claims that have to be true if this person did it: all but their own. */
  trusted(culprit: number): number[] {
    return this.setup.claims.flatMap((claim, i) => (claim.by === culprit ? [] : [i]));
  }

  private hours(culprit: number, claims: readonly number[], crime = true): Bits[] {
    return Array.from({ length: this.setup.hours }, (_, hour) => {
      let bits = crime && hour === this.setup.hour ? this.crime(culprit) : this.space.all;
      for (const i of claims) {
        const ways = this.ways[i]![hour];
        if (ways) bits = and(bits, ways);
      }
      return bits;
    });
  }

  /** In how many ways the evening can have run if this person did it. */
  count(culprit: number, claims = this.trusted(culprit), crime = true): number {
    const hours = this.hours(culprit, claims, crime);
    let total = hours.reduce((n, bits) => n * bitCount(bits), 1);
    if (total === 0) return 0;
    const traces = claims.flatMap((i) => {
      const claim = this.setup.claims[i]!;
      return claim.kind === 'trace' ? [claim.place] : [];
    });
    // Ways in which the culprit never went where the trace comes from do not count. One trace per case.
    for (const place of traces.slice(0, 1)) {
      const there = this.space.at[culprit]![place]!;
      total -= hours.reduce((n, bits) => n * bitCount(without(bits, there)), 1);
    }
    return total;
  }

  /** Everybody who could have done it. A fair case leaves exactly one. */
  possible(): number[] {
    return Array.from({ length: this.setup.people }, (_, i) => i).filter((i) => this.count(i) > 0);
  }

  /** Smallest group of claims that rules this person out: none of them can be left away. */
  contradiction(suspect: number): number[] {
    if (this.count(suspect) > 0) return [];
    const search = (order: number[]) => {
      let needed = order;
      for (const i of order) {
        const rest = needed.filter((other) => other !== i);
        if (this.count(suspect, rest) === 0) needed = rest;
      }
      return needed;
    };
    const all = this.trusted(suspect);
    // Different orders find different groups, short ones are easier to follow.
    const orders = [
      all,
      [...all].reverse(),
      ...all.map((_, i) => [...all.slice(i), ...all.slice(0, i)]),
    ];
    return orders
      .map(search)
      .reduce((a, b) => (b.length < a.length ? b : a))
      .sort((a, b) => a - b);
  }

  /** True when these claims cannot all be true, whoever did it. So somebody among them lies. */
  clash(claims: readonly number[]): boolean {
    return Array.from({ length: this.setup.people }, (_, i) => i).every(
      (i) => this.count(i, [...claims]) === 0,
    );
  }

  /** The hour for which nothing is left if this person did it and these claims are true. */
  brokenHour(suspect: number, claims: readonly number[]): number | null {
    const hour = this.hours(suspect, claims).findIndex((bits) => bitCount(bits) === 0);
    return hour < 0 ? null : hour;
  }

  /** The only possible evening, person by hour. null when there is more than one. */
  evening(culprit: number): number[][] | null {
    if (this.count(culprit) !== 1) return null;
    const { claims, people, places } = this.setup;
    const trace = claims.find((claim) => claim.kind === 'trace');
    let hours = this.hours(culprit, this.trusted(culprit));
    if (trace && !hours.every((bits) => bitCount(bits) === 1)) {
      const there = this.space.at[culprit]![trace.place]!;
      const at = hours.findIndex((bits) => bitCount(and(bits, there)) > 0);
      hours = hours.map((bits, hour) => (hour === at ? and(bits, there) : bits));
    }
    const ways = hours.map((bits) => {
      const word = bits.findIndex(Boolean);
      return word * 32 + 31 - Math.clz32(bits[word]! & -bits[word]!);
    });
    return Array.from({ length: people }, (_, who) =>
      ways.map((way) => Math.floor(way / places ** who) % places),
    );
  }
}

/** Is the claim true on this evening? */
export function holds(
  claim: Claim,
  evening: readonly (readonly number[])[],
  culprit: number,
): boolean {
  if (claim.kind === 'never') return !evening[claim.by]!.includes(claim.place);
  if (claim.kind === 'trace') return evening[culprit]!.includes(claim.place);
  const there = evening.map((row) => row[claim.hour]!);
  const alone = (who: number) => there.every((place, i) => i === who || place !== there[who]);
  switch (claim.kind) {
    case 'at':
      return there[claim.by] === claim.place;
    case 'with':
      return there[claim.by] === claim.place && there[claim.who] === claim.place;
    case 'without':
      return there[claim.by] === claim.place && there[claim.who] !== claim.place;
    case 'together':
      return there[claim.by] === there[claim.who];
    case 'alone':
      return there[claim.by] === claim.place && alone(claim.by);
    case 'seen':
      return there[claim.who] === claim.place;
    case 'count':
      return there.filter((place) => place === claim.place).length === claim.count;
  }
}
