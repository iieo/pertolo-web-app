import { createRandom, type SavableRandom } from '../../kit/random';
import { DISTRICT, districtAt, DISTRICTS, speedAt } from './engine';
import { Builder, type Piece, PIECES, WELCOME } from './pieces';

export type SurfaceKind = 'roof' | 'block' | 'thin' | 'rope' | 'loose' | 'awning';

export interface Surface {
  id: number;
  kind: SurfaceKind;
  x0: number;
  x1: number;
  h0: number;
  h1: number;
  /** Lower end, only for blocks standing on a roof. */
  floor: number;
  /** Chance for the picture, 0 to 1. */
  look: number;
}

export type HazardKind = 'over' | 'barrel' | 'crow' | 'icicle';

export interface Hazard {
  kind: HazardKind;
  /** Where the runner meets it. */
  x: number;
  w: number;
  lo: number;
  hi: number;
  /** Barrels lie still until the runner is this close. */
  reach: number;
  look: number;
}

export interface Pickup {
  id: number;
  x: number;
  h: number;
  /** Number of the cat, lanterns have none. */
  cat?: number;
}

export interface PlacedPiece {
  id: string;
  x: number;
}

/** The first index whose value is at least `x`, for lists sorted by place. */
function firstAt<T>(list: readonly T[], x: number, place: (item: T) => number): number {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (place(list[mid]!) < x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Longest surface, so that a search from the left never misses one that is still going on. */
const LONGEST = 460;

/** The whole way over the roofs. Grows as the runner comes closer, always the same for one seed. */
export class Course {
  readonly surfaces: Surface[] = [];
  readonly hazards: Hazard[] = [];
  readonly pickups: Pickup[] = [];
  readonly pieces: PlacedPiece[] = [];
  private readonly random: SavableRandom;
  private readonly builder: Builder;
  private recent: string[] = [];
  private untilCat: number;

  constructor(
    readonly seed: number,
    readonly from = 0,
    /** The very first run begins with the lessons. */
    readonly welcome = false,
    /** Only these pieces, for tests. */
    private readonly only?: readonly Piece[],
  ) {
    this.random = createRandom(seed);
    this.untilCat = 1 + Math.floor(this.random() * 2);
    this.builder = new Builder(this, this.random, from);
    this.builder.start();
    if (welcome) this.place(WELCOME);
    this.reach(from + 900);
  }

  reach(x: number) {
    while (this.builder.x < x) this.place(this.choose());
  }

  private place(piece: Piece) {
    this.pieces.push({ id: piece.id, x: this.builder.x });
    this.builder.begin();
    piece.make(this.builder);
    this.builder.finish();
  }

  private choose(): Piece {
    if (this.only) return this.only[Math.floor(this.random() * this.only.length)]!;
    const { x } = this.builder;
    const place = districtAt(x);
    const inside = (x % DISTRICT) / DISTRICT;
    // Every second or so a district has a cat waiting somewhere above.
    if (inside > 0.45 && this.untilCat <= place - districtAt(this.from) + 1) {
      this.untilCat += 1 + Math.floor(this.random() * 2);
      return PIECES.find((piece) => piece.id === 'cat')!;
    }
    const open = PIECES.filter((piece) => {
      if (piece.weight === 0 || this.recent.includes(piece.id)) return false;
      if (piece.from > x / DISTRICT) return false;
      if (piece.home === undefined) return true;
      return place < DISTRICTS ? piece.home <= place : true;
    });
    const weightOf = (piece: Piece) =>
      piece.home !== undefined && piece.home === place % DISTRICTS
        ? piece.weight * 3.2
        : piece.home !== undefined
          ? piece.weight * 0.6
          : piece.weight;
    let left = this.random() * open.reduce((sum, piece) => sum + weightOf(piece), 0);
    const chosen = open.find((piece) => (left -= weightOf(piece)) < 0) ?? open[0]!;
    this.recent = [...this.recent, chosen.id].slice(-2);
    return chosen;
  }

  firstSurface(x: number) {
    return firstAt(this.surfaces, x - LONGEST, (s) => s.x0);
  }
  firstHazard(x: number) {
    return firstAt(this.hazards, x, (s) => s.x);
  }
  firstPickup(x: number) {
    return firstAt(this.pickups, x, (s) => s.x);
  }

  /** Lowest surface around, falling far below it is the end. */
  floorAt(x: number): number {
    let low = Infinity;
    for (let i = this.firstSurface(x - 60); i < this.surfaces.length; i++) {
      const s = this.surfaces[i]!;
      if (s.x0 > x + 140) break;
      if (s.x1 >= x - 60 && s.kind !== 'block') low = Math.min(low, s.h0, s.h1);
    }
    return low === Infinity ? 0 : low;
  }

  /** Highest ground between two places. */
  topBetween(a: number, b: number): number {
    let top = -Infinity;
    for (let i = this.firstSurface(a); i < this.surfaces.length; i++) {
      const s = this.surfaces[i]!;
      if (s.x0 > b) break;
      if (s.x1 >= a) top = Math.max(top, s.h0, s.h1);
    }
    return top === -Infinity ? 0 : top;
  }

  solidBetween(a: number, b: number): boolean {
    for (let i = this.firstSurface(a); i < this.surfaces.length; i++) {
      const s = this.surfaces[i]!;
      if (s.x0 > a) break;
      if (s.kind === 'roof' && s.x1 >= b) return true;
    }
    return false;
  }

  speed(x: number) {
    return speedAt(x);
  }
}
