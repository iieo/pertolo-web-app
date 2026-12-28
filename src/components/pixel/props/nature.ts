import { paintBush, paintStones, paintTree, paintTuft, type TreeKind } from '../art/nature';
import type { RampName } from '../art/palette';
import { hash, type RGB } from '../art/pixels';
import type { Sprite, Stage } from '../engine/stage';

const SHADE = [0.06, 0.03, 0.12, 0.42] as const;

export function shadow(stage: Stage, x: number, z: number, rx: number, rz = rx * 0.6): void {
  stage.patches.push({ x, z, rx, rz, color: SHADE });
}

export function tree(
  stage: Stage,
  x: number,
  z: number,
  kind: TreeKind = 'oak',
  seed = 1,
  scale = 1,
): Sprite {
  const variant = Math.abs(seed) % 2;
  const art = stage.art.add(`tree-${kind}-${variant}`, () => paintTree(kind, 11 + variant * 6));
  const sprite: Sprite = { x, y: 0, z, art, sway: 0.05, scale, flip: seed % 3 === 0 };
  stage.sprites.push(sprite);
  shadow(stage, x, z, 0.8 * scale);
  return sprite;
}

export function bush(
  stage: Stage,
  x: number,
  z: number,
  seed = 1,
  color: RampName = 'oak',
  bloom?: RGB,
): Sprite {
  const variant = Math.abs(seed) % 3;
  const art = stage.art.add(`bush-${color}-${variant}-${bloom ?? ''}`, () =>
    paintBush(variant + 3, color, bloom),
  );
  const sprite: Sprite = { x, y: 0, z, art, sway: 0.02, flip: seed % 2 === 0 };
  stage.sprites.push(sprite);
  shadow(stage, x, z, 1, 0.45);
  return sprite;
}

export function tuft(
  stage: Stage,
  x: number,
  z: number,
  seed = 1,
  color: 'grass' | 'reed' = 'grass',
  bloom?: RGB,
): void {
  const variant = Math.abs(seed) % 4;
  const art = stage.art.add(`tuft-${color}-${variant}-${bloom ?? ''}`, () =>
    paintTuft(variant + 1, color, bloom),
  );
  stage.sprites.push({
    x,
    y: 0,
    z,
    art,
    sway: 0.09,
    flip: seed % 2 === 0,
    brightness: 0.9 + hash(seed, 1) * 0.2,
  });
}

export function stones(stage: Stage, x: number, z: number, seed = 1): void {
  const variant = Math.abs(seed) % 3;
  stage.sprites.push({
    x,
    y: 0,
    z,
    art: stage.art.add(`stones-${variant}`, () => paintStones(variant + 2)),
    flip: seed % 2 === 0,
  });
  shadow(stage, x, z, 0.85, 0.4);
}

const BLOOMS: readonly (RGB | undefined)[] = [
  undefined,
  undefined,
  [238, 120, 140],
  undefined,
  [172, 160, 245],
  undefined,
  [250, 205, 95],
];

/** Fills an area with tufts, flowers and bushes. `free` says where something may grow. */
export function meadow(
  stage: Stage,
  area: { x0: number; z0: number; x1: number; z1: number },
  free: (x: number, z: number) => boolean,
  options: { count?: number; seed?: number; reed?: (x: number, z: number) => boolean } = {},
): void {
  const { count = 220, seed = 5 } = options;
  const groups = Math.ceil(count / 5);
  for (let g = 0; g < groups; g++) {
    const cx = area.x0 + hash(g, 1, seed) * (area.x1 - area.x0);
    const cz = area.z0 + hash(g, 2, seed) * (area.z1 - area.z0);
    const kind = hash(g, 3, seed);
    if (kind > 0.88) {
      if (free(cx, cz))
        bush(
          stage,
          cx,
          cz,
          g,
          kind > 0.94 ? 'birch' : 'oak',
          kind > 0.96 ? [238, 120, 140] : undefined,
        );
      continue;
    }
    if (kind < 0.05) {
      if (free(cx, cz)) stones(stage, cx, cz, g);
      continue;
    }
    const bloom = BLOOMS[g % BLOOMS.length];
    const reed = options.reed?.(cx, cz) ? 'reed' : 'grass';
    for (let i = 0; i < 6; i++) {
      const x = cx + (hash(g, 10 + i, seed) - 0.5) * 2.6;
      const z = cz + (hash(g, 20 + i, seed) - 0.5) * 1.7;
      if (free(x, z)) tuft(stage, x, z, g * 7 + i, reed, i % 2 ? bloom : undefined);
    }
  }
}
