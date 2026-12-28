/** Turning of a rolling ball for the picture. Rows of a 3x3 matrix. */
type Matrix = [number, number, number, number, number, number, number, number, number];

export interface Pose {
  turn: number;
  lean: number;
  roll: number;
}

const START: Matrix = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/** Half turns that look the same on every ball: the band lies over the top again. */
const SAME: readonly (readonly [number, number, number])[] = [
  [1, 1, 1],
  [1, -1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
];

export class Rolling {
  private m: Matrix = [...START];

  /** Moves the ball by dx, dz. Slow balls turn their band up again. */
  move(dx: number, dz: number, radius: number, dt: number): Pose {
    const way = Math.hypot(dx, dz);
    if (way > 1e-5) {
      // Turns around the level axis across the way
      const x = dz / way;
      const z = -dx / way;
      const a = way / radius;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const t = 1 - c;
      const r: Matrix = [
        t * x * x + c,
        -s * z,
        t * x * z,
        s * z,
        c,
        -s * x,
        t * x * z,
        s * x,
        t * z * z + c,
      ];
      const m = this.m;
      const next = [...START] as Matrix;
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++)
          next[(i * 3 + j) as 0] =
            r[(i * 3) as 0]! * m[j as 0]! +
            r[(i * 3 + 1) as 0]! * m[(3 + j) as 0]! +
            r[(i * 3 + 2) as 0]! * m[(6 + j) as 0]!;
      this.m = next;
    }
    if (dt > 0 && way / dt < 2.2) this.straighten(Math.min(1, dt * 7));
    const m = this.m;
    return {
      roll: Math.asin(Math.max(-1, Math.min(1, -m[5]))),
      turn: Math.atan2(m[2], m[8]),
      lean: Math.atan2(m[3], m[4]),
    };
  }

  private straighten(share: number) {
    const m = this.m;
    const goal = SAME.reduce((best, d) =>
      d[0] * m[0] + d[1] * m[4] + d[2] * m[8] > best[0] * m[0] + best[1] * m[4] + best[2] * m[8]
        ? d
        : best,
    );
    if (goal[0] * m[0] + goal[1] * m[4] + goal[2] * m[8] > 2.99) {
      this.m = [...START];
      return;
    }
    const mix = m.map((v, i) => v + ((i % 4 === 0 ? goal[(i / 4) as 0]! : 0) - v) * share);
    // Straight and of length one again
    const unit = (v: number[]) => {
      const n = Math.hypot(v[0]!, v[1]!, v[2]!) || 1;
      return v.map((c) => c / n);
    };
    const a = unit(mix.slice(0, 3));
    const b0 = mix.slice(3, 6);
    const dot = a[0]! * b0[0]! + a[1]! * b0[1]! + a[2]! * b0[2]!;
    const b = unit(b0.map((v, i) => v - dot * a[i]!));
    this.m = [
      ...a,
      ...b,
      a[1]! * b[2]! - a[2]! * b[1]!,
      a[2]! * b[0]! - a[0]! * b[2]!,
      a[0]! * b[1]! - a[1]! * b[0]!,
    ] as Matrix;
  }
}
