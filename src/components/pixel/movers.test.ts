import { BufferAttribute, BufferGeometry, Euler, Matrix4, ShaderMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { Movers } from './engine/movers';

const STILL = { x: 0, y: 0, z: 0, turn: 0, lean: 0, roll: 0 };

/** One triangle whose texels are all `mark`. */
function triangle(mark: number): BufferGeometry {
  const g = new BufferGeometry();
  const set = (name: string, size: number, values: number[]) =>
    g.setAttribute(name, new BufferAttribute(new Float32Array(values), size));
  set('position', 3, [1, 0, 0, 0, 2, 0, 0, 0, 3]);
  set('normal', 3, [0, 1, 0, 0, 1, 0, 0, 1, 0]);
  set('uv', 2, Array<number>(6).fill(mark));
  set('aRect', 4, Array<number>(12).fill(mark));
  return g;
}

describe('movers', () => {
  it('moves corners and normals like a mesh of its own', () => {
    const movers = new Movers(new ShaderMaterial());
    movers.move(movers.add(triangle(1)), STILL, true);
    const pose = { x: 4, y: 1, z: -2, turn: 0.7, lean: -0.4, roll: 1.2 };
    movers.move(movers.add(triangle(2)), pose, true);
    movers.flush();

    const m = new Matrix4()
      .makeRotationFromEuler(new Euler(1.2, 0.7, -0.4, 'YXZ'))
      .setPosition(4, 1, -2);
    const { position, normal } = movers.mesh.geometry.attributes;
    const corner = new Vector3(0, 2, 0).applyMatrix4(m);
    const up = new Vector3(0, 1, 0).transformDirection(m);
    corner.toArray().forEach((v, i) => expect(position!.array[4 * 3 + i]).toBeCloseTo(v, 5));
    up.toArray().forEach((v, i) => expect(normal!.array[4 * 3 + i]).toBeCloseTo(v, 5));
    expect(Array.from(position!.array.slice(0, 9))).toEqual([1, 0, 0, 0, 2, 0, 0, 0, 3]);
  });

  it('draws only what is visible, also after removing and hiding', () => {
    const movers = new Movers(new ShaderMaterial());
    const [a, b, c] = [1, 2, 3].map((mark) => movers.add(triangle(mark)));
    const marks = () => {
      movers.flush();
      const { geometry, visible } = movers.mesh;
      if (!visible) return [];
      const uv = geometry.getAttribute('uv').array;
      return Array.from({ length: geometry.drawRange.count / 3 }, (_, i) => uv[i * 6]);
    };
    expect(marks()).toEqual([1, 2, 3]);
    movers.move(b!, STILL, false);
    expect(marks()).toEqual([1, 3]);
    movers.remove(a!);
    movers.move(b!, STILL, true);
    expect(marks()).toEqual([2, 3]);
    movers.remove(b!);
    movers.remove(c!);
    expect(marks()).toEqual([]);
  });
});
