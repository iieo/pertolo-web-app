import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  Euler,
  Matrix3,
  Matrix4,
  Mesh,
  type ShaderMaterial,
} from 'three';

export interface MoverPose {
  x: number;
  y: number;
  z: number;
  /** Radians: around the upright axis, then leaning to the side and to the front. */
  turn: number;
  lean: number;
  roll: number;
}

/** One thing that moves as a whole. Change it only with `Movers.move`. */
export interface Mover {
  readonly geometry: BufferGeometry;
  /** First vertex in the shared buffers, -1 while it is hidden. */
  at: number;
  moved: boolean;
  readonly matrix: Matrix4;
  visible: boolean;
}

const FIXED = [
  ['uv', 2],
  ['aRect', 4],
] as const;

/**
 * Draws all moving things in one call for the picture and one for the shadows. Their corners are
 * moved here instead of by the graphics card. That is cheap for the few thousand of a game.
 */
export class Movers {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly items = new Set<Mover>();
  private readonly turn = new Matrix3();
  private readonly euler = new Euler();
  private capacity = 0;
  private repack = true;
  private dirty = true;

  constructor(material: ShaderMaterial) {
    this.mesh = new Mesh(new BufferGeometry(), material);
    this.mesh.visible = false;
  }

  /** Takes over the geometry. */
  add(geometry: BufferGeometry): Mover {
    const mover: Mover = {
      geometry,
      at: -1,
      moved: true,
      matrix: new Matrix4(),
      visible: true,
    };
    this.items.add(mover);
    this.repack = this.dirty = true;
    return mover;
  }

  remove(mover: Mover): void {
    if (!this.items.delete(mover)) return;
    mover.geometry.dispose();
    this.repack = this.dirty = true;
  }

  move(mover: Mover, { x, y, z, turn, lean, roll }: MoverPose, visible: boolean): void {
    mover.matrix
      .makeRotationFromEuler(this.euler.set(roll, turn, lean, 'YXZ'))
      .setPosition(x, y, z);
    if (mover.visible !== visible) this.repack = true;
    mover.visible = visible;
    mover.moved = this.dirty = true;
  }

  clear(): void {
    for (const { geometry } of this.items) geometry.dispose();
    this.items.clear();
    this.repack = this.dirty = true;
  }

  flush(): void {
    if (!this.dirty) return;
    this.dirty = false;
    if (this.repack) this.pack();
    const position = this.mesh.geometry.getAttribute('position');
    const normal = this.mesh.geometry.getAttribute('normal');
    if (!position || !normal) return;
    for (const mover of this.items) {
      if (!mover.moved || mover.at < 0) continue;
      mover.moved = false;
      const from = mover.geometry.getAttribute('position').array;
      const out = mover.geometry.getAttribute('normal').array;
      const m = mover.matrix.elements;
      const n = this.turn.setFromMatrix4(mover.matrix).elements;
      const to = position.array;
      const toNormal = normal.array;
      const start = mover.at * 3;
      for (let i = 0; i < from.length; i += 3) {
        const [x, y, z] = [from[i]!, from[i + 1]!, from[i + 2]!];
        to[start + i] = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!;
        to[start + i + 1] = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
        to[start + i + 2] = m[2]! * x + m[6]! * y + m[10]! * z + m[14]!;
        const [a, b, c] = [out[i]!, out[i + 1]!, out[i + 2]!];
        toNormal[start + i] = n[0]! * a + n[3]! * b + n[6]! * c;
        toNormal[start + i + 1] = n[1]! * a + n[4]! * b + n[7]! * c;
        toNormal[start + i + 2] = n[2]! * a + n[5]! * b + n[8]! * c;
      }
    }
    position.needsUpdate = normal.needsUpdate = true;
  }

  /** Puts the visible things one after the other into the shared buffers. */
  private pack(): void {
    this.repack = false;
    let count = 0;
    for (const mover of this.items) {
      mover.at = mover.visible ? count : -1;
      mover.moved = true;
      if (mover.visible) count += mover.geometry.getAttribute('position').count;
    }
    if (count > this.capacity) {
      this.capacity = Math.ceil(count * 1.25);
      this.mesh.geometry.dispose();
      const g = new BufferGeometry();
      for (const [name, size] of [['position', 3], ['normal', 3], ...FIXED] as const) {
        const attribute = new BufferAttribute(new Float32Array(this.capacity * size), size);
        attribute.setUsage(DynamicDrawUsage);
        g.setAttribute(name, attribute);
      }
      this.mesh.geometry = g;
    }
    for (const [name, size] of FIXED) {
      const target = this.mesh.geometry.getAttribute(name);
      if (!target) continue;
      for (const { at, geometry } of this.items) {
        if (at >= 0)
          (target.array as Float32Array).set(geometry.getAttribute(name).array, at * size);
      }
      target.needsUpdate = true;
    }
    this.mesh.geometry.setDrawRange(0, count);
    this.mesh.visible = count > 0;
  }
}
