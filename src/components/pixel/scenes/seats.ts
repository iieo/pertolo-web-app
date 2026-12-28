export interface Seat {
  /** Place on the ground in units, the fire is the origin. */
  x: number;
  z: number;
  /** Where the feet are, in CSS pixels from the upper left of the free area. */
  px: number;
  py: number;
}

export interface SeatPlan {
  seats: Seat[];
  /** CSS pixels per unit. */
  unit: number;
  pitch: number;
  /** Half axes of the ring in units. */
  rx: number;
  rz: number;
  /** Height of the camera target that puts the ring into the middle of the free area. */
  tall: number;
  /** False when there is no room for a name plate below everybody. */
  names: boolean;
  /** So close that a finger would often hit the neighbour. Only a list is safe then. */
  tight: boolean;
}

/** Height and width of a standing person in units, as seen on the screen. */
export const PERSON_TALL = 2.15;
const PERSON_WIDE = 1.4;
export const PLATE_HEIGHT = 24;
const PLATE_WIDTH = 80;

/** Points with equal distance on a rounded rectangle. The first one is at the bottom. */
function ring(n: number, a: number, b: number, turn: number): { x: number; y: number }[] {
  const steps = 240;
  const at = (t: number) => {
    const c = Math.cos(t);
    const s = Math.sin(t);
    const p = 2 / 2.5;
    return { x: a * Math.sign(s) * Math.abs(s) ** p, y: b * Math.sign(c) * Math.abs(c) ** p };
  };
  const length = [0];
  let last = at(0);
  for (let i = 1; i <= steps; i++) {
    const next = at((i / steps) * Math.PI * 2);
    length.push(length[i - 1]! + Math.hypot(next.x - last.x, next.y - last.y));
    last = next;
  }
  const total = length[steps]!;
  const out: { x: number; y: number }[] = [];
  let k = 0;
  for (let i = 0; i < n; i++) {
    const want = ((i + turn) / n) * total;
    while (k < steps && length[k + 1]! < want) k++;
    const t = (want - length[k]!) / (length[k + 1]! - length[k]! || 1);
    out.push(at(((k + t) / steps) * Math.PI * 2));
  }
  return out;
}

/** People including their name plates must not cover each other. */
function collides(
  points: readonly { x: number; y: number }[],
  unit: number,
  plate: { w: number; h: number },
): boolean {
  const wide = Math.max(plate.w, PERSON_WIDE * unit);
  const tall = PERSON_TALL * unit + plate.h;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const a = points[i]!;
      const b = points[j]!;
      if (Math.abs(a.x - b.x) < wide && Math.abs(a.y - b.y) < tall) return true;
    }
  }
  return false;
}

/**
 * Finds the largest people that fit around the fire in an area of w by h pixels. When there is no
 * room for all names, people may stand closer together and `names` is false. The row below the ring
 * stays free for the plate of somebody who is highlighted.
 */
export function planSeats(count: number, w: number, h: number): SeatPlan {
  return arrange(count, w, h, true) ?? arrange(count, w, h, false) ?? squeeze(count, w, h);
}

function arrange(count: number, w: number, h: number, names: boolean): SeatPlan | null {
  const n = Math.max(1, count);
  const aspect = w / h;
  // Tall pictures keep some room above the ring for roofs and trees
  const roof = h > 420 ? h * 0.05 : 0;
  const room = h - roof;
  const pitch = aspect > 1.3 ? 0.66 : aspect < 0.8 ? 0.88 : 0.88 - ((aspect - 0.8) / 0.5) * 0.22;
  // A big group needs a bigger square
  const grow = Math.max(1, n / 9);
  // Without names a finger still needs its place
  const plate = names ? { w: Math.min(PLATE_WIDTH, w / 5.2), h: PLATE_HEIGHT } : { w: 44, h: 0 };
  const start = Math.round(Math.min(64, Math.max(40, room / 13)));
  for (let unit = start; unit >= (names ? 20 : 16); unit -= 1) {
    const a = Math.min((w - Math.max(plate.w, PERSON_WIDE * unit)) / 2 - 2, 8.2 * unit * grow);
    const b = Math.min(
      (room - PERSON_TALL * unit - PLATE_HEIGHT) / 2,
      6.6 * unit * Math.sin(pitch) * grow,
    );
    if (a < 1.6 * unit || b < 1.1 * unit) continue;
    for (const turn of [0.5, 0]) {
      const points = ring(n, a, b, turn);
      if (!collides(points, unit, plate))
        return finish(points, { unit, a, b, w, roof, room, pitch, names });
    }
  }
  return null;
}

/** Too many people for the area: they overlap, but everybody is there. */
function squeeze(count: number, w: number, h: number): SeatPlan {
  const unit = 20;
  const a = Math.max(40, w / 2 - 34);
  const b = Math.max(24, (h - PERSON_TALL * unit - PLATE_HEIGHT) / 2);
  const points = ring(Math.max(1, count), a, b, 0.5);
  return finish(points, { unit, a, b, w, roof: 0, room: h, pitch: 0.88, names: false });
}

function finish(
  points: readonly { x: number; y: number }[],
  o: {
    unit: number;
    a: number;
    b: number;
    w: number;
    roof: number;
    room: number;
    pitch: number;
    names: boolean;
  },
): SeatPlan {
  const { unit, a, b, pitch, names } = o;
  const near = (p: { x: number; y: number }, q: { x: number; y: number }) =>
    p !== q && Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y)) < 0.85 * 44;
  const cy = o.roof + o.room / 2 + (PERSON_TALL * unit - PLATE_HEIGHT) / 2;
  return {
    seats: points.map((p) => ({
      x: p.x / unit,
      z: p.y / (unit * Math.sin(pitch)),
      px: o.w / 2 + p.x,
      py: cy + p.y,
    })),
    unit,
    pitch,
    rx: a / unit,
    rz: b / (unit * Math.sin(pitch)),
    tall: (PERSON_TALL - PLATE_HEIGHT / unit) / Math.cos(pitch),
    names,
    tight: points.some((p) => points.some((q) => near(p, q))),
  };
}
