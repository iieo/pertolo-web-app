import { box, ellipse, type GroundLayer, path } from '@/components/pixel/art/ground';
import { paintPerson } from '@/components/pixel/art/people';
import { R } from '@/components/pixel/art/palette';
import { hash, Pixels, step } from '@/components/pixel/art/pixels';
import type { Sprite, Stage } from '@/components/pixel/engine/stage';
import { shadow, stones, tuft } from '@/components/pixel/props/nature';
import {
  barrel,
  belltower,
  boat,
  fence,
  fireflies,
  house,
  lantern,
  pier,
  signpost,
} from '@/components/pixel/props/village';
import type { SceneFactory } from '@/components/pixel/scenes/types';

import { FISH_W, paintFish } from './art';
import { fishOf, type FishId, type PlaceId, type Season } from './data';
import { ANGLER, lengthOf, poseOf, SEA, type Eye } from './pose';
import {
  ANGLER_LOOK,
  paintFloat,
  paintRock,
  paintSeasonBush,
  paintSeasonTree,
  paintSlab,
  paintTop,
  paintWheel,
  treeKind,
} from './scenery';

export interface LakeState {
  place: PlaceId;
  season: Season;
  eye: Eye;
}

/** Where the water begins. */
const SHORE = -2.1;
const shoreAt = (x: number) => SHORE + Math.sin(x * 0.45) * 0.35 + Math.sin(x * 1.3) * 0.15;

export const createScene: SceneFactory<LakeState> = (stage, first) => {
  let state = first;
  let built = '';
  let wheel: Sprite | null = null;
  let still = { sprites: 0, patches: 0 };

  const dot = (name: string, w: number, h: number, tone: readonly [number, number, number]) =>
    stage.art.add(`lake-${name}`, () => new Pixels(w, h).fill(() => [...tone] as never));

  const paint = (time: number) => {
    const { sprites, patches } = stage;
    sprites.length = still.sprites;
    patches.length = still.patches;
    const { view } = state.eye;
    const pose = poseOf(view, time);
    const wood = dot('rod', 2, 2, step(R.timber, 4));
    const thin = dot('line', 1, 1, step(R.paper, 5));
    const drop = dot('drop', 2, 2, step(R.water, 5));
    pose.rod.forEach((p) => sprites.push({ ...p, art: wood }));
    pose.line.forEach((p) => sprites.push({ ...p, art: thin }));
    pose.drops.forEach((p) => sprites.push({ ...p, art: drop }));
    if (pose.float) {
      const { tilt, ...at } = pose.float;
      sprites.push({
        ...at,
        y: at.y - (view.mode === 'idle' ? 0.5 : 0.3),
        art: stage.art.add('lake-float', paintFloat),
        turn: tilt,
      });
    }
    for (const r of pose.rings)
      patches.push({
        x: r.x,
        y: r.y,
        z: r.z,
        rx: r.size,
        rz: r.size * 0.6,
        kind: 'ring',
        color: [0.85, 0.95, 1, r.strength],
      });
    if (pose.shade)
      patches.push({
        x: pose.shade.x,
        y: SEA + 0.02,
        z: pose.shade.z,
        rx: pose.shade.long / 2,
        rz: pose.shade.long / 6,
        kind: 'disc',
        color: [0.03, 0.06, 0.14, 0.5],
      });
    if (pose.leap && view.fish) {
      const id: FishId = view.fish;
      const { turn, ...at } = pose.leap;
      sprites.push({
        ...at,
        art: stage.art.add(`lake-fish-${id}`, () => paintFish(id)),
        turn: -turn,
        scale: (lengthOf(view.size) * 16) / FISH_W + (fishOf(id).legend ? 0.2 : 0.1),
      });
    }
    if (wheel) wheel.turn = time * 0.5;
    stage.changed();
  };

  const build = async () => {
    const { place, season } = state;
    stage.clear();
    wheel = null;
    scenes[place](stage, season);
    stage.sprites.push({
      ...ANGLER,
      art: stage.art.add('lake-angler', () => paintPerson(ANGLER_LOOK, 'front', 'stand'), 2),
      fps: 0.7,
    });
    shadow(stage, ANGLER.x, ANGLER.z, 0.5);
    if (place === 'brook') {
      wheel = {
        x: 3.35,
        y: -0.35,
        z: -2.55,
        art: stage.art.add('lake-wheel', paintWheel),
      };
      stage.sprites.push(wheel);
    }
    still = { sprites: stage.sprites.length, patches: stage.patches.length };
    stage.setWater(true);
    paint(3);
    const wet: GroundLayer = { kind: 'water', inside: (x, z) => z - shoreAt(x), rough: 0.25 };
    const beach: GroundLayer = {
      kind: place === 'cliff' ? 'stone' : 'sand',
      inside: (x, z) => z - shoreAt(x) + 0.7,
      rough: 0.6,
    };
    await stage.paintGround({
      width: 58,
      depth: 34,
      centerZ: -6,
      base: season === 3 ? 'ice' : 'grass',
      layers: [beach, wet, ...grounds[place]],
      seed: 7,
    });
  };

  const off = stage.onFrame((time) => {
    // A still picture is painted by `show`, painting here would ask for the next one forever.
    if (built && !stage.still) paint(time);
  });
  const show = () => {
    if (built && stage.still) paint(3);
  };
  const unwatch = state.eye.watch(show);
  return {
    async update(next) {
      state = next;
      const key = `${next.place}-${next.season}`;
      if (key !== built) {
        built = key;
        await build();
      }
      show();
    },
    async layout() {
      const { w, h } = stage.free;
      const tall = h > w * 1.05;
      stage.shadowReach = 15;
      stage.mistiness = 0.8;
      stage.clearing.set(0, 1.5, 6, 5);
      stage.frame({
        target: [0.15, 0.6, 1.1],
        width: tall ? 6.6 : 9,
        depth: 7.4,
        height: 2.8,
        pitch: 0.4,
      });
      const key = `${state.place}-${state.season}`;
      if (key === built) return;
      built = key;
      await build();
    },
    dispose() {
      off();
      unwatch();
    },
  };
};

const grounds: Record<PlaceId, readonly GroundLayer[]> = {
  dock: [
    {
      kind: 'dirt',
      inside: path(1.3, [
        [ANGLER.x, -2.4],
        [-1, -4.5],
        [1.5, -7],
        [2, -12],
      ]),
      rough: 0.5,
    },
  ],
  reeds: [],
  brook: [
    {
      kind: 'water',
      inside: path(1.9, [
        [4.2, -1],
        [4, -4],
        [5.5, -8],
        [4.5, -16],
        [6, -24],
      ]),
      rough: 0.3,
    },
  ],
  cliff: [],
  isle: [
    // The lake goes on behind the island.
    { kind: 'water', inside: (_, z) => -9.5 - z, rough: 0.4 },
    { kind: 'water', inside: (x) => Math.abs(x) - 9, rough: 0.6 },
    { kind: 'stone', inside: ellipse(1.5, -5, 3.4, 1.9), rough: 0.5 },
    { kind: 'stone', inside: box(ANGLER.x, -2.9, 2, 2.4), rough: 0.2 },
  ],
};

function tree(stage: Stage, x: number, z: number, seed: number, now: Season, scale = 1) {
  const kind = treeKind(now, seed);
  const variant = seed % 2;
  stage.sprites.push({
    x,
    y: 0,
    z,
    art: stage.art.add(`lake-tree-${kind}-${variant}-${now}`, () =>
      paintSeasonTree(kind, variant, now),
    ),
    sway: 0.04,
    scale,
    flip: seed % 5 < 2,
  });
  shadow(stage, x, z, 0.8 * scale);
}
function bush(stage: Stage, x: number, z: number, seed: number, now: Season) {
  const variant = seed % 3;
  stage.sprites.push({
    x,
    y: 0,
    z,
    art: stage.art.add(`lake-bush-${variant}-${now}`, () => paintSeasonBush(variant, now)),
    sway: 0.02,
    flip: seed % 2 === 0,
  });
  shadow(stage, x, z, 0.9, 0.4);
}
function forest(stage: Stage, now: Season, from: number, to: number, count: number, wide = 13) {
  for (let i = 0; i < count; i++)
    tree(
      stage,
      (hash(i, 1, 31) - 0.5) * 2 * wide,
      from + (to - from) * hash(i, 2, 31),
      i * 7 + 1,
      now,
      0.95 + hash(i, 3, 31) * 0.4,
    );
}
/** Reed in the water, `free` keeps the view to the float clear. */
function reeds(stage: Stage, count: number, seed: number, free: (x: number, z: number) => boolean) {
  for (let i = 0; i < count; i++) {
    const x = (hash(i, 4, seed) - 0.5) * 17;
    const z = shoreAt(x) - 0.3 + hash(i, 5, seed) ** 1.6 * 4.4;
    if (!free(x, z)) continue;
    const before = stage.sprites.length;
    tuft(stage, x, z, i, 'reed');
    for (const s of stage.sprites.slice(before)) {
      s.y = SEA;
      s.scale = 1.5 + hash(i, 6, seed) * 0.6;
    }
  }
}
function flowers(stage: Stage, now: Season, count: number) {
  if (now === 3) return;
  const blooms = [
    undefined,
    step(R.honey, 4),
    step(R.berry, 4),
    undefined,
    step(R.sky, 4),
  ] as const;
  for (let i = 0; i < count; i++) {
    const x = (hash(i, 7, 3) - 0.5) * 15;
    const z = SHORE - 1 - hash(i, 8, 3) * 4;
    if (Math.abs(x - ANGLER.x) < 1.1) continue;
    tuft(stage, x, z, i, 'grass', now === 2 ? undefined : blooms[i % 5]);
  }
}
const cottage = (
  stage: Stage,
  x: number,
  z: number,
  roof: 'tileRed' | 'tileBlue' | 'tileMoss',
  seed: number,
  now: Season,
  style: 'timbered' | 'stone' = 'timbered',
) =>
  house(stage, {
    x,
    z,
    width: 3.2,
    depth: 2.8,
    walls: 1.9,
    gable: 1.6,
    // Snow on the roof.
    roof: now === 3 ? 'ice' : roof,
    style,
    seed,
    chimney: true,
  });

const jetty = (stage: Stage) => pier(stage, ANGLER.x, SHORE - 0.8, ANGLER.z - SHORE + 1.3, 1.5);

type Block = readonly [x: number, z: number, w: number, h: number, d: number, turn: number];
function rocks(stage: Stage, now: Season, blocks: readonly Block[]) {
  const front = stage.art.add(`lake-rock-${now}`, () => paintRock(5, now));
  const top = stage.art.add(`lake-top-${now}`, () => paintTop(now));
  stage.solids((s) => {
    for (const [x, z, w, h, d, turn] of blocks)
      s.move(x, -0.6, z, turn).box(0, 0, 0, w, h + 0.6, d, { front, top });
  });
}

const scenes: Record<PlaceId, (stage: Stage, now: Season) => void> = {
  dock(stage, now) {
    jetty(stage);
    cottage(stage, -4.6, -6.6, 'tileRed', 3, now);
    cottage(stage, 3.9, -7.4, 'tileBlue', 6, now);
    belltower(stage, 0.4, -11.5);
    boat(stage, 3.6, -0.7, 0.35, 'tileRed');
    lantern(stage, ANGLER.x + 1.3, SHORE - 0.7);
    barrel(stage, ANGLER.x - 1.4, SHORE - 0.8);
    fence(stage, [0.6, -4], [5, -3.7]);
    bush(stage, -3.6, -3.6, 4, now);
    bush(stage, 6, -4, 1, now);
    forest(stage, now, -10, -17, 20);
    flowers(stage, now, 18);
    fireflies(stage, { x0: -7, z0: -6, x1: 7, z1: -2 }, 10, 5);
  },
  reeds(stage, now) {
    jetty(stage);
    reeds(
      stage,
      80,
      3,
      (x, z) => (x < ANGLER.x - 0.9 || x > 3.4 || z < -1.2) && Math.abs(x - ANGLER.x) > 0.9,
    );
    boat(stage, -4.2, 1.2, 0.7, 'tileMoss');
    fence(stage, [0.4, -4.2], [6.2, -4]);
    signpost(stage, ANGLER.x + 1.3, SHORE - 0.9);
    bush(stage, 2.8, -3.4, 2, now);
    bush(stage, -4, -3.7, 5, now);
    forest(stage, now, -5, -14, 26);
    flowers(stage, now, 26);
    fireflies(stage, { x0: -7, z0: -4, x1: 7, z1: 1 }, 22, 8);
  },
  brook(stage, now) {
    jetty(stage);
    cottage(stage, 1, -5.6, 'tileMoss', 4, now, 'stone');
    for (const [x, z, seed] of [
      [3.2, -0.9, 1],
      [5.2, -0.4, 2],
      [4.6, 0.8, 0],
      [-3.8, -0.8, 1],
    ] as const)
      stones(stage, x, z, seed);
    lantern(stage, ANGLER.x + 1.2, SHORE - 0.8);
    barrel(stage, -0.9, -4.1);
    bush(stage, -3.5, -3.7, 3, now);
    tree(stage, -5, -5, 2, now, 1.25);
    forest(stage, now, -8.5, -16, 22);
    flowers(stage, now, 18);
    fireflies(stage, { x0: -7, z0: -6, x1: 3, z1: -2 }, 8, 2);
  },
  cliff(stage, now) {
    jetty(stage);
    rocks(stage, now, [
      [4.7, -4, 4.6, 3.1, 3, 0.15],
      [7.6, -3.1, 3, 1.7, 2.6, -0.2],
      [1.9, -5.6, 3.4, 2.2, 2.6, -0.1],
      [-5.4, -4.4, 3.6, 2.5, 3, 0.2],
      [-4, -2.4, 1.6, 0.9, 1.5, 0.4],
      [3.2, -0.9, 1.3, 0.6, 1, 0.5],
      [5.4, 0.2, 1.7, 0.7, 1.2, -0.4],
    ]);
    for (let i = 0; i < 16; i++)
      tree(stage, (hash(i, 1, 9) - 0.5) * 24, -7.6 - hash(i, 2, 9) * 7, i * 3, now, 1.25);
    signpost(stage, ANGLER.x + 1.3, SHORE - 0.9, true);
    stones(stage, -3.3, -0.6, 2);
    fireflies(stage, { x0: -6, z0: -4, x1: 6, z1: -2 }, 6, 4);
  },
  isle(stage, now) {
    jetty(stage);
    const wall = stage.art.add('lake-slab', paintSlab);
    stage.solids((s) => {
      const pillar = (x: number, z: number, h: number) =>
        s.move(x, 0, z).box(0, 0, 0, 0.6, h, 0.6, { front: wall });
      pillar(0.2, -4.6, 3);
      pillar(2.6, -4.6, 3);
      s.move(1.4, 3, -4.6).box(0, 0, 0, 3.2, 0.5, 0.7, { front: wall });
      pillar(4.4, -4.9, 1.7);
      pillar(-0.9, -6.4, 1.1);
      s.move(3.6, 0, -6.6).box(0, 0, 0, 2.6, 2, 0.5, { front: wall });
      s.move(5.2, 0, -3.4, 0.5).box(0, 0, 0, 1.2, 0.5, 0.5, { front: wall });
    });
    boat(stage, -4.1, -0.4, -0.5, 'tileBlue');
    lantern(stage, ANGLER.x + 1.2, SHORE - 0.7);
    tree(stage, -4.8, -4.8, 1, now, 1.4);
    tree(stage, 6.4, -5.6, 2, now, 1.1);
    tree(stage, -2.6, -7.4, 5, now);
    bush(stage, 5.8, -2.9, 2, now);
    bush(stage, -3.4, -3.3, 1, now);
    flowers(stage, now, 14);
    stage.glows.push({ x: 1.4, y: 1.6, z: -4.4, radius: 2.4, color: [0.12, 0.22, 0.3] });
    fireflies(stage, { x0: -6, z0: -7, x1: 6, z1: 0 }, 30, 6);
  },
};
