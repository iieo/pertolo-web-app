import {
  BufferAttribute,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  type ShaderMaterial,
} from 'three';

/** Draws many small quads in one call. Each entry writes its own numbers when something changed. */
export class Batch<T> {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  readonly items: T[] = [];
  dirty = true;
  private capacity = 0;
  private readonly arrays: Float32Array[] = [];

  /** `layout` lists attribute names with their number of floats. */
  constructor(
    material: ShaderMaterial,
    private readonly layout: readonly (readonly [string, number])[],
    private readonly write: (item: T, out: readonly Float32Array[], index: number) => boolean,
  ) {
    this.mesh = new Mesh(this.geometry(64), material);
    this.mesh.frustumCulled = false;
  }

  private geometry(capacity: number): InstancedBufferGeometry {
    const g = new InstancedBufferGeometry();
    g.setAttribute(
      'position',
      new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]), 3),
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.capacity = capacity;
    this.arrays.length = 0;
    for (const [name, size] of this.layout) {
      const a = new InstancedBufferAttribute(new Float32Array(capacity * size), size);
      a.setUsage(DynamicDrawUsage);
      g.setAttribute(name, a);
      this.arrays.push(a.array as Float32Array);
    }
    g.instanceCount = 0;
    return g;
  }

  add(item: T): T {
    this.items.push(item);
    this.dirty = true;
    return item;
  }

  remove(item: T): void {
    const i = this.items.indexOf(item);
    if (i >= 0) this.items.splice(i, 1);
    this.dirty = true;
  }

  clear(): void {
    this.items.length = 0;
    this.dirty = true;
  }

  flush(): void {
    if (!this.dirty) return;
    this.dirty = false;
    if (this.items.length > this.capacity) {
      this.mesh.geometry.dispose();
      this.mesh.geometry = this.geometry(Math.ceil(this.items.length * 1.5));
    }
    let n = 0;
    for (let i = 0; i < this.items.length; i++) if (this.write(this.items[i]!, this.arrays, n)) n++;
    const g = this.mesh.geometry;
    g.instanceCount = n;
    this.mesh.visible = n > 0;
    for (const [name] of this.layout) g.getAttribute(name).needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
  }
}
