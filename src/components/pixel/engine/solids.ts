import { BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three';
import { TPU } from '../art/pixels';
import type { Art } from './atlas';

export type Point = readonly [number, number, number];
export interface BoxArt {
  front: Art;
  side?: Art;
  top?: Art;
}

/**
 * Collects quads into one geometry. Texture coordinates are texels, so a texel has the same size
 * on every solid. `move` places everything that follows.
 */
export class Solids {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly texel: number[] = [];
  private readonly rect: number[] = [];
  private readonly matrix = new Matrix4();
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private readonly c = new Vector3();

  move(x: number, y: number, z: number, turn = 0): this {
    this.matrix.makeRotationY(turn).setPosition(x, y, z);
    return this;
  }

  get empty(): boolean {
    return this.position.length === 0;
  }

  /** Corners counter-clockwise from the lower left. Texels are measured along the edges unless given. */
  quad(
    p: readonly [Point, Point, Point, Point],
    art: Art,
    uv?: readonly (readonly [number, number])[],
  ): this {
    const [a, b, c, d] = p;
    const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * TPU;
    const h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) * TPU;
    const t = uv ?? [
      [0, h],
      [w, h],
      [w, 0],
      [0, 0],
    ];
    this.triangle([a, b, c], art, [t[0]!, t[1]!, t[2]!]);
    return this.triangle([a, c, d], art, [t[0]!, t[2]!, t[3]!]);
  }

  triangle(
    p: readonly [Point, Point, Point],
    art: Art,
    uv: readonly (readonly [number, number])[],
  ): this {
    const v = [this.a, this.b, this.c];
    p.forEach((q, i) => v[i]!.set(q[0], q[1], q[2]).applyMatrix4(this.matrix));
    const n = this.b.clone().sub(this.a).cross(this.c.clone().sub(this.a)).normalize();
    v.forEach((q, i) => {
      this.position.push(q.x, q.y, q.z);
      this.normal.push(n.x, n.y, n.z);
      this.texel.push(uv[i]![0], uv[i]![1]);
      this.rect.push(art.x, art.y, art.w, art.h);
    });
    return this;
  }

  /** x, z: middle. y: lower side. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, art: BoxArt): this {
    const x0 = x - w / 2;
    const x1 = x + w / 2;
    const y1 = y + h;
    const z0 = z - d / 2;
    const z1 = z + d / 2;
    const side = art.side ?? art.front;
    const top = art.top ?? side;
    this.quad(
      [
        [x0, y, z1],
        [x1, y, z1],
        [x1, y1, z1],
        [x0, y1, z1],
      ],
      art.front,
    );
    this.quad(
      [
        [x1, y, z1],
        [x1, y, z0],
        [x1, y1, z0],
        [x1, y1, z1],
      ],
      side,
    );
    this.quad(
      [
        [x0, y, z0],
        [x0, y, z1],
        [x0, y1, z1],
        [x0, y1, z0],
      ],
      side,
    );
    this.quad(
      [
        [x1, y, z0],
        [x0, y, z0],
        [x0, y1, z0],
        [x1, y1, z0],
      ],
      side,
    );
    return this.quad(
      [
        [x0, y1, z1],
        [x1, y1, z1],
        [x1, y1, z0],
        [x0, y1, z0],
      ],
      top,
    );
  }

  /** Eight corners: lower four, then upper four, each counter-clockwise seen from above. */
  hexa(p: readonly Point[], art: Art, top = art): this {
    const q = (a: number, b: number, c: number, d: number, t: Art) =>
      this.quad([p[a]!, p[b]!, p[c]!, p[d]!], t);
    q(0, 1, 5, 4, art);
    q(1, 2, 6, 5, art);
    q(2, 3, 7, 6, art);
    q(3, 0, 4, 7, art);
    q(4, 5, 6, 7, top);
    return q(3, 2, 1, 0, art);
  }

  /** Upright round body, r1 is the radius at the top. */
  drum(
    x: number,
    y: number,
    z: number,
    r0: number,
    r1: number,
    h: number,
    art: Art,
    top?: Art,
    sides = 10,
  ): this {
    const at = (i: number, r: number, yy: number): Point => {
      const a = (i / sides) * Math.PI * 2;
      return [x + Math.sin(a) * r, yy, z + Math.cos(a) * r];
    };
    const wide = (Math.PI * 2 * Math.max(r0, r1) * TPU) / sides;
    for (let i = 0; i < sides; i++) {
      this.quad([at(i, r0, y), at(i + 1, r0, y), at(i + 1, r1, y + h), at(i, r1, y + h)], art, [
        [i * wide, h * TPU],
        [(i + 1) * wide, h * TPU],
        [(i + 1) * wide, 0],
        [i * wide, 0],
      ]);
      if (top && r1 > 0) {
        const a = at(i, r1, y + h);
        const b = at(i + 1, r1, y + h);
        const uv = (p: Point): [number, number] => [
          (p[0] - x) * TPU + top.w / 2,
          (p[2] - z) * TPU + top.h / 2,
        ];
        this.triangle([a, b, [x, y + h, z]], top, [uv(a), uv(b), [top.w / 2, top.h / 2]]);
      }
    }
    return this;
  }

  /** A round bar between two points, for logs and poles. */
  bar(from: Point, to: Point, r: number, art: Art, end = art, sides = 6): this {
    const f = new Vector3(...from);
    const dir = new Vector3(...to).sub(f);
    const long = dir.length();
    dir.normalize();
    const u = new Vector3(0, 1, 0.001).cross(dir).normalize();
    const v = dir.clone().cross(u);
    const at = (i: number, t: number): Point => {
      const a = (i / sides) * Math.PI * 2;
      const p = f
        .clone()
        .addScaledVector(dir, t)
        .addScaledVector(u, Math.cos(a) * r)
        .addScaledVector(v, Math.sin(a) * r);
      return [p.x, p.y, p.z];
    };
    const mid = (t: number): Point => {
      const p = f.clone().addScaledVector(dir, t);
      return [p.x, p.y, p.z];
    };
    const wide = (Math.PI * 2 * r * TPU) / sides;
    for (let i = 0; i < sides; i++) {
      this.quad([at(i, 0), at(i + 1, 0), at(i + 1, long), at(i, long)], art, [
        [i * wide, long * TPU],
        [(i + 1) * wide, long * TPU],
        [(i + 1) * wide, 0],
        [i * wide, 0],
      ]);
      const uv = (k: number): [number, number] => {
        const a = (k / sides) * Math.PI * 2;
        return [end.w / 2 + Math.cos(a) * r * TPU, end.h / 2 + Math.sin(a) * r * TPU];
      };
      this.triangle([at(i + 1, 0), at(i, 0), mid(0)], end, [
        uv(i + 1),
        uv(i),
        [end.w / 2, end.h / 2],
      ]);
      this.triangle([at(i, long), at(i + 1, long), mid(long)], end, [
        uv(i),
        uv(i + 1),
        [end.w / 2, end.h / 2],
      ]);
    }
    return this;
  }

  /** Round thing such as a ball or a stone. `squash` flattens it. */
  ball(
    x: number,
    y: number,
    z: number,
    r: number,
    art: Art,
    squash = 1,
    rings = 6,
    sides = 10,
  ): this {
    const at = (i: number, j: number): Point => {
      const a = (i / sides) * Math.PI * 2;
      const b = (j / rings) * Math.PI - Math.PI / 2;
      return [
        x + Math.sin(a) * Math.cos(b) * r,
        y + Math.sin(b) * r * squash,
        z + Math.cos(a) * Math.cos(b) * r,
      ];
    };
    for (let j = 0; j < rings; j++) {
      for (let i = 0; i < sides; i++) {
        const uv = (k: number, l: number): [number, number] => [
          (k / sides) * Math.PI * 2 * r * TPU,
          (1 - l / rings) * Math.PI * r * TPU,
        ];
        if (j > 0)
          this.triangle([at(i, j), at(i + 1, j), at(i + 1, j + 1)], art, [
            uv(i, j),
            uv(i + 1, j),
            uv(i + 1, j + 1),
          ]);
        if (j < rings - 1)
          this.triangle([at(i, j), at(i + 1, j + 1), at(i, j + 1)], art, [
            uv(i, j),
            uv(i + 1, j + 1),
            uv(i, j + 1),
          ]);
      }
    }
    return this;
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.normal), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.texel), 2));
    g.setAttribute('aRect', new BufferAttribute(new Float32Array(this.rect), 4));
    return g;
  }
}
