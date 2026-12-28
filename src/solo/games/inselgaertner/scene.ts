import { paintStones, paintTree, paintTuft } from '@/components/pixel/art/nature';
import { R, type RampName } from '@/components/pixel/art/palette';
import { hash, noise, Pixels, type RGB, step } from '@/components/pixel/art/pixels';
import { tiles } from '@/components/pixel/art/textures';
import { paintLantern } from '@/components/pixel/art/things';
import type { Solids } from '@/components/pixel/engine/solids';
import type { Stage } from '@/components/pixel/engine/stage';
import type { SceneFactory } from '@/components/pixel/scenes/types';

import { GUEST_ICONS, paintIcon } from './art';
import type { Board, Island, Kind } from './engine';
import type { Goal } from './save';

export interface IslandState {
  island: Island;
  board: Board;
  season: number;
  /** A tile that is only tried out. */
  ghost: { at: number; kind: Kind } | null;
  /** A tile somebody asks about. */
  asked: number | null;
  guests: readonly Goal[];
}

/** Distance from the middle of a field to its corners. */
const SIZE = 1.6;
const TOP = 0.24;
const MAX_LAMPS = 7;
const PITCH = 1.02;

type Mover = ReturnType<Stage['mover']>;

const place = ({ q, r }: { q: number; r: number }) => ({
  x: SIZE * Math.sqrt(3) * (q + r / 2),
  z: SIZE * 1.5 * r,
});

/** Distance to the edge of a field, positive inside. */
const insideHex = (dx: number, dz: number) => {
  const x = Math.abs(dx);
  const z = Math.abs(dz);
  return (SIZE * Math.sqrt(3)) / 2 - Math.max(x, x / 2 + (z * Math.sqrt(3)) / 2);
};

const flat = (stage: Stage, color: RampName, tone: number) =>
  stage.art.add(`flat-${color}-${tone}`, () => tiles.flat(color, tone));

/** Grass, meadow and snow: the island shows the season. */
const turf = (stage: Stage, season: number, light: boolean) => {
  const look = season % 4;
  return stage.art.add(`isle-turf-${look}-${light}`, () =>
    new Pixels(48, 48).fill((x, y) => {
      const patch = noise(x / 9, y / 6, 3 + look) * 1.4 + (light ? 0.5 : 0);
      const blade = hash(x, y >> 1, 6) > 0.8 ? 0.8 : 0;
      if (look === 3 && noise(x / 5, y / 4, 9) > 0.52) return step(R.ice, 3 + blade);
      if (look === 2 && hash(x >> 1, y >> 1, 8) > 0.95) return step(R.rust, 3);
      if (look === 0 && hash(x, y, 8) > 0.99) return [255, 240, 200];
      return step(look === 1 ? R.birch : R.grass, 1.9 + patch + blade);
    }),
  );
};
const water = (stage: Stage) =>
  stage.art.add('isle-water', () =>
    new Pixels(48, 48).fill((x, y) => {
      const wave = noise(x / 8, y / 3, 4);
      return step(R.water, wave > 0.7 ? 4.4 : wave > 0.5 ? 3 : 2.4);
    }),
  );
const soil = (stage: Stage) =>
  stage.art.add('isle-soil', () =>
    new Pixels(48, 48).fill((_, y) => step(R.dirt, y % 8 < 3 ? 0.6 : 2)),
  );

const BLOOMS: readonly RGB[] = [
  [240, 150, 160],
  [250, 205, 95],
  [255, 240, 200],
  [170, 175, 245],
];
const TREES = ['oak', 'birch', 'rust', 'pine'] as const;

export const createScene: SceneFactory<IslandState> = (stage, first) => {
  let state = first;
  let land: ReturnType<Stage['solids']> | null = null;
  let things: ReturnType<Stage['solids']> | null = null;
  let sails: { mover: Mover; x: number; z: number; phase: number }[] = [];
  let shown = '';
  let painted = '';

  stage.setWater(true);
  stage.setFrameLimit(12);

  const visible = () => state.island.cells.filter((cell) => cell.season <= state.season);
  const middle = () => {
    const spots = visible().map(place);
    const xs = spots.map((p) => p.x);
    const zs = spots.map((p) => p.z);
    const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
    const [z0, z1] = [Math.min(...zs), Math.max(...zs)];
    return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
  };

  const look = () => {
    const { x, z, w, d } = middle();
    stage.frame({
      target: [x, TOP, z],
      width: w + SIZE * 2,
      depth: d + SIZE * 2.3,
      height: 1,
      pitch: PITCH,
    });
    stage.shadowReach = Math.max(w, d) / 2 + 5;
  };

  const buildLand = async () => {
    const cells = visible();
    if (land) stage.remove(land);
    land = stage.solids((s) => {
      for (const cell of cells) {
        const { x, z } = place(cell);
        const light = (cell.q - cell.r + 300) % 3 === 0;
        s.drum(
          x,
          0,
          z,
          SIZE * 0.95,
          SIZE * 0.95,
          TOP,
          flat(stage, 'dirt', 1),
          turf(stage, state.season, light),
          6,
        );
      }
    });
    const all = state.island.cells.map(place);
    const wide = Math.max(...all.map((p) => Math.abs(p.x))) * 2 + 9;
    const deep = Math.max(...all.map((p) => Math.abs(p.z))) * 2 + 9;
    const spots = cells.map(place);
    const inside = (extra: number) => (x: number, z: number) =>
      Math.max(...spots.map((p) => insideHex(x - p.x, z - p.z))) + extra;
    await stage.paintGround({
      width: Math.ceil(wide),
      depth: Math.ceil(deep),
      base: 'water',
      layers: [
        { kind: 'sand', inside: inside(0.75), rough: 0.35 },
        { kind: 'dirt', inside: inside(0.12), rough: 0.1 },
      ],
      seed: 4,
    });
  };

  const sprite = (x: number, z: number, art: ReturnType<typeof flat>, more = {}) =>
    stage.sprites.push({ x, y: TOP, z, art, ...more });
  const shade = (x: number, z: number, rx: number, rz = rx * 0.6) =>
    stage.patches.push({ x, y: TOP + 0.02, z, rx, rz, color: [0.08, 0.06, 0.16, 0.34] });
  const tuft = (x: number, z: number, seed: number, color: 'grass' | 'reed', bloom?: RGB) =>
    sprite(
      x,
      z,
      stage.art.add(`tuft-${color}-${seed % 4}-${bloom ?? ''}`, () =>
        paintTuft((seed % 4) + 1, color, bloom),
      ),
      { sway: 0.03, flip: seed % 2 === 0 },
    );

  const paint: Record<Kind, (s: Solids, x: number, z: number, seed: number) => void> = {
    tree(_, x, z, seed) {
      const kind = TREES[state.season % 4]!;
      for (const [dx, dz, scale] of [
        [-0.5, -0.1, 0.44],
        [0.5, 0.45, 0.38],
      ] as const) {
        const variant = (seed + (dx > 0 ? 1 : 0)) % 2;
        const art = stage.art.add(`tree-${kind}-${variant}`, () =>
          paintTree(kind, 11 + variant * 6),
        );
        sprite(x + dx, z + dz, art, { sway: 0.04, scale, flip: seed % 3 === 0 });
        shade(x + dx, z + dz, 0.6 * scale + 0.2);
      }
    },
    flowers(s, x, z, seed) {
      s.drum(x, TOP, z, 1.15, 1.1, 0.05, flat(stage, 'dirt', 0), soil(stage), 8);
      [
        [-0.6, -0.45],
        [0.1, -0.6],
        [0.7, -0.2],
        [-0.25, 0.05],
        [-0.7, 0.4],
        [0.4, 0.35],
        [0, 0.7],
      ].forEach(([dx, dz], i) =>
        tuft(x + dx!, z + dz!, seed + i, 'grass', BLOOMS[(seed + i) % BLOOMS.length]),
      );
    },
    hive(s, x, z, seed) {
      const wood = flat(stage, 'timber', 2);
      const straw = flat(stage, 'honey', 3);
      const dark = flat(stage, 'honey', 2);
      s.box(x, TOP, z, 1.1, 0.35, 0.8, { front: wood });
      s.drum(x, TOP + 0.35, z, 0.52, 0.56, 0.3, straw, straw, 10);
      s.drum(x, TOP + 0.65, z, 0.56, 0.5, 0.28, dark, dark, 10);
      s.drum(x, TOP + 0.93, z, 0.5, 0.36, 0.26, straw, straw, 10);
      s.drum(x, TOP + 1.19, z, 0.36, 0.08, 0.2, dark, dark, 10);
      s.box(x, TOP + 0.42, z + 0.52, 0.22, 0.2, 0.08, { front: flat(stage, 'bark', 0) });
      shade(x, z, 0.95);
      for (let i = 0; i < 3; i++) {
        stage.glows.push({
          x: x + (i - 1) * 0.5,
          y: TOP + 1 + i * 0.25,
          z: z + 0.5,
          radius: 0.16,
          color: [0.9, 0.65, 0.15],
          kind: 'firefly',
          phase: seed + i * 2,
        });
      }
    },
    house(s, x, z, seed) {
      const wall = flat(stage, 'plaster', 3);
      const roof = stage.art.add(`isle-roof-${seed % 2}`, () =>
        tiles.roof(seed % 2 ? 'tileRed' : 'tileBlue'),
      );
      const [w, d, h, up] = [0.82, 0.62, 0.85, 0.8];
      const y = TOP + h;
      s.box(x, TOP, z, w * 2, h, d * 2, { front: wall });
      s.triangle(
        [
          [x - w, y, z + d],
          [x + w, y, z + d],
          [x, y + up, z + d],
        ],
        wall,
        [
          [0, 8],
          [8, 8],
          [4, 0],
        ],
      );
      // Two slopes, the ridge runs away from the viewer
      s.quad(
        [
          [x - w - 0.16, y - 0.14, z + d + 0.14],
          [x, y + up + 0.04, z + d + 0.14],
          [x, y + up + 0.04, z - d - 0.14],
          [x - w - 0.16, y - 0.14, z - d - 0.14],
        ],
        roof,
      );
      s.quad(
        [
          [x, y + up + 0.04, z + d + 0.14],
          [x + w + 0.16, y - 0.14, z + d + 0.14],
          [x + w + 0.16, y - 0.14, z - d - 0.14],
          [x, y + up + 0.04, z - d - 0.14],
        ],
        roof,
      );
      s.box(x + 0.38, y + 0.35, z - 0.2, 0.26, 0.65, 0.26, { front: flat(stage, 'stone', 3) });
      s.box(x - 0.3, TOP, z + d, 0.36, 0.62, 0.04, { front: flat(stage, 'timber', 1) });
      s.box(x + 0.32, TOP + 0.3, z + d, 0.36, 0.34, 0.04, { front: flat(stage, 'honey', 4) });
      shade(x, z + 0.1, 1.15, 0.85);
      stage.glows.push({
        x: x + 0.32,
        y: TOP + 0.45,
        z: z + d + 0.1,
        radius: 0.8,
        color: [0.5, 0.28, 0.08],
      });
    },
    pond(s, x, z, seed) {
      s.drum(x, TOP, z, 1.28, 1.24, 0.05, flat(stage, 'sand', 2), flat(stage, 'sand', 3), 12);
      s.drum(x, TOP + 0.05, z, 1.06, 1.06, 0.02, water(stage), water(stage), 12);
      tuft(x - 0.85, z - 0.5, seed, 'reed');
      tuft(x + 0.8, z - 0.55, seed + 1, 'reed');
      tuft(x + 0.55, z + 0.85, seed + 2, 'grass');
    },
    field(s, x, z, seed) {
      s.drum(x, TOP, z, 1.3, 1.28, 0.05, flat(stage, 'dirt', 0), soil(stage), 6);
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 4; i++) {
          tuft(
            x - 0.78 + i * 0.52 + (row % 2) * 0.1,
            z - 0.6 + row * 0.6,
            seed + i + row,
            'reed',
            [248, 210, 108],
          );
        }
      }
    },
    mill(s, x, z, seed) {
      const wall = flat(stage, 'plaster', 4);
      s.drum(x, TOP, z, 0.72, 0.5, 1.5, wall, wall, 8);
      s.drum(x, TOP + 1.5, z, 0.62, 0.05, 0.6, flat(stage, 'tileRed', 3), undefined, 8);
      s.box(x, TOP, z + 0.66, 0.36, 0.6, 0.06, { front: flat(stage, 'timber', 1) });
      shade(x, z, 1);
      const mover = stage.mover((m) => {
        const wood = flat(stage, 'timber', 3);
        const cloth = flat(stage, 'cream', 4);
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          m.bar([0, 0, 0], [dx * 1.05, dy * 1.05, 0], 0.05, wood, wood, 4);
          m.box(
            dx * 0.62 - dy * 0.14,
            dy * 0.62 + dx * 0.14 - (dx ? 0.13 : 0.4),
            0.02,
            dx ? 0.8 : 0.26,
            dx ? 0.26 : 0.8,
            0.03,
            { front: cloth },
          );
        }
      });
      sails.push({ mover, x, z: z + 0.72, phase: seed });
    },
    lantern(_, x, z) {
      sprite(x, z, stage.art.add('lantern', paintLantern));
      shade(x, z, 0.35);
      if (stage.lamps.length < MAX_LAMPS) {
        stage.lamps.push({
          x: x + 0.22,
          y: TOP + 1.9,
          z: z + 0.25,
          radius: 4.5,
          color: [1, 0.62, 0.28],
        });
      }
      stage.glows.push({
        x: x + 0.22,
        y: TOP + 2.1,
        z: z + 0.1,
        radius: 1.4,
        color: [0.62, 0.32, 0.1],
      });
    },
  };

  const turnSails = (time: number) => {
    for (const { mover, x, z, phase } of sails) {
      stage.move(mover, {
        x,
        y: TOP + 1.45,
        z,
        turn: 0,
        roll: 0,
        lean: 0.4 + (stage.still ? 0 : time * 0.5) + phase,
      });
    }
  };

  const buildThings = () => {
    const { island, board, ghost, asked, guests, season } = state;
    if (things) stage.remove(things);
    for (const { mover } of sails) stage.removeMover(mover);
    sails = [];
    stage.sprites.length = stage.patches.length = stage.glows.length = stage.lamps.length = 0;
    things = stage.solids((s) => {
      island.cells.forEach((cell, i) => {
        if (cell.season > season) return;
        const { x, z } = place(cell);
        const kind = ghost?.at === i ? ghost.kind : board[i];
        if (kind) return paint[kind](s, x, z, i);
        if (cell.ground === 'grass') return;
        const variant = i % 3;
        sprite(
          x,
          z - 0.2,
          stage.art.add(`stones-${variant}`, () => paintStones(variant + 2)),
        );
        shade(x, z - 0.2, 0.9, 0.45);
        if (cell.ground === 'spring') {
          s.drum(x, TOP, z + 0.45, 0.95, 0.95, 0.04, flat(stage, 'stone', 4), water(stage), 10);
          s.box(x, TOP + 0.04, z - 0.02, 0.4, 0.7, 0.06, { front: flat(stage, 'water', 5) });
          stage.glows.push({ x, y: TOP + 0.3, z: z + 0.5, radius: 0.9, color: [0.1, 0.25, 0.32] });
        } else {
          sprite(
            x + 0.35,
            z + 0.6,
            stage.art.add('stones-0', () => paintStones(2)),
            { scale: 0.7 },
          );
        }
      });
    });
    const marked = ghost?.at ?? asked;
    if (marked !== null) {
      const { x, z } = place(island.cells[marked]!);
      stage.patches.push({
        x,
        y: TOP + 0.04,
        z,
        rx: 1.35,
        rz: 1.25,
        kind: 'ring',
        color: [1, 0.78, 0.25, 1],
      });
    }
    // Visitors sit at the lower corner of fields that were there from the start
    guests.forEach((goal, i) => {
      const cell = island.cells[i + 1];
      if (!cell) return;
      const { x, z } = place(cell);
      sprite(
        x,
        z + 1.32,
        stage.art.add(`isle-guest-${goal}`, () => paintIcon(GUEST_ICONS[goal])),
      );
      shade(x, z + 1.32, 0.55, 0.25);
    });
    turnSails(0);
    stage.changed(true);
  };

  const stopTurning = stage.onFrame((time) => {
    if (sails.length > 0 && !stage.still) {
      turnSails(time);
      stage.changed();
    }
  });

  return {
    update(next) {
      state = next;
      const now = JSON.stringify([next.season, next.board, next.ghost, next.asked, next.guests]);
      if (now === shown) return;
      shown = now;
      buildThings();
      const ground = `${next.season}`;
      if (ground !== painted) {
        painted = ground;
        look();
        void buildLand();
      }
    },
    async layout() {
      look();
      if (painted) return;
      painted = `${state.season}`;
      await buildLand();
    },
    anchors() {
      const corner = middle();
      const at = stage.project(corner.x, TOP, corner.z);
      const side = stage.project(corner.x + SIZE * Math.sqrt(3), TOP, corner.z);
      const below = stage.project(corner.x, TOP, corner.z + SIZE * 1.5);
      return {
        ...Object.fromEntries(
          state.island.cells.map((cell, i) => {
            const { x, z } = place(cell);
            return [String(i), stage.project(x, TOP, z)];
          }),
        ),
        size: { x: side.x - at.x, y: below.y - at.y },
      };
    },
    dispose() {
      stopTurning();
    },
  };
};
