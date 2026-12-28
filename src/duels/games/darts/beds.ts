/** The board: order of the numbers, real ring sizes in mm, and which bed a point lies in. */

/** Clockwise, starting at the top. */
export const NUMBERS = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
] as const;
export type BoardNumber = (typeof NUMBERS)[number];

export const RADIUS = {
  innerBull: 6.35,
  outerBull: 15.9,
  tripleIn: 99,
  tripleOut: 107,
  doubleIn: 162,
  doubleOut: 170,
  edge: 225.5,
} as const;

/** S, D or T with the number. 25 is the bull, D25 its red middle. */
export type Target = `${'S' | 'D' | 'T'}${BoardNumber}` | 'S25' | 'D25';
export type Bed = Target | 'M';

export type Ring = 'S' | 'D' | 'T';

export function splitBed(bed: Target): { ring: Ring; number: number } {
  return { ring: bed[0] as Ring, number: Number(bed.slice(1)) };
}

export function bedPoints(bed: Bed): number {
  if (bed === 'M') return 0;
  const { ring, number } = splitBed(bed);
  return number * (ring === 'T' ? 3 : ring === 'D' ? 2 : 1);
}

export const isDouble = (bed: Bed) => bed[0] === 'D';

const SECTOR = Math.PI / 10;

/** Index in NUMBERS of the wedge a direction points to. */
export function wedgeAt(x: number, y: number): number {
  const angle = Math.atan2(x, -y);
  return (Math.round(angle / SECTOR) + 20) % 20;
}

export function bedAt(x: number, y: number): Bed {
  const r = Math.hypot(x, y);
  if (r <= RADIUS.innerBull) return 'D25';
  if (r <= RADIUS.outerBull) return 'S25';
  if (r > RADIUS.doubleOut) return 'M';
  const number = NUMBERS[wedgeAt(x, y)]!;
  if (r >= RADIUS.doubleIn) return `D${number}`;
  if (r >= RADIUS.tripleIn && r <= RADIUS.tripleOut) return `T${number}`;
  return `S${number}`;
}

/** Middle of a bed. For a plain number that is the large field between triple and double. */
export function bedCenter(bed: Target): { x: number; y: number } {
  const { ring, number } = splitBed(bed);
  if (number === 25) return { x: 0, y: ring === 'D' ? 0 : -(RADIUS.innerBull + 4.7) };
  const angle = NUMBERS.indexOf(number as BoardNumber) * SECTOR;
  const r =
    ring === 'D'
      ? (RADIUS.doubleIn + RADIUS.doubleOut) / 2
      : ring === 'T'
        ? (RADIUS.tripleIn + RADIUS.tripleOut) / 2
        : (RADIUS.tripleOut + RADIUS.doubleIn) / 2;
  return { x: Math.sin(angle) * r, y: -Math.cos(angle) * r };
}

/** Beds in the order people like to aim at them, large and valuable ones first. */
const BY_VALUE = [20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] as const;
const LIKED_DOUBLES = [
  20, 16, 18, 12, 10, 8, 14, 4, 6, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1,
] as const;
const singles: Target[] = [...BY_VALUE.map((n) => `S${n}` as const), 'S25'];
const doubles: Target[] = [...LIKED_DOUBLES.map((n) => `D${n}` as const), 'D25'];
const triples: Target[] = BY_VALUE.map((n) => `T${n}` as const);

/** Shortest way to exactly zero with the darts that are left, or null. */
export function checkout(rest: number, darts: number, doubleOut: boolean): Target[] | null {
  const last = doubleOut ? doubles : [...singles, ...doubles, ...triples];
  const before = [...triples, ...singles, 'D25' as const, ...doubles];
  const easyFirst = [...singles, ...triples, 'D25' as const, ...doubles];
  const finish = (value: number) => last.find((bed) => bedPoints(bed) === value) ?? null;

  if (darts < 1 || rest < 1 || rest > 180) return null;
  const one = finish(rest);
  if (one) return [one];
  if (darts < 2) return null;
  // The way that ends on the best liked field wins
  const two = (value: number, beds: readonly Target[]) => {
    let best: Target[] | null = null;
    let rank = Infinity;
    for (const bed of beds) {
      const end = finish(value - bedPoints(bed));
      if (!end || last.indexOf(end) >= rank) continue;
      best = [bed, end];
      rank = last.indexOf(end);
    }
    return best;
  };
  const pair = two(rest, easyFirst);
  if (pair) return pair;
  if (darts < 3) return null;
  for (const bed of before) {
    const way = two(rest - bedPoints(bed), before);
    if (way) return [bed, ...way];
  }
  return null;
}
