import { box, type GroundKind } from '../art/ground';
import type { RampName } from '../art/palette';
import { hash } from '../art/pixels';
import { tiles } from '../art/textures';
import type { Mover } from '../engine/movers';
import type { Framing, Patch } from '../engine/stage';
import { meadow, tree } from '../props/nature';
import { fireflies, lantern } from '../props/village';
import { type ThingPainter, THINGS } from '../props/things';
import type { SceneFactory } from './types';

export interface ArenaPose {
  x: number;
  z: number;
  y?: number;
  /** Radians: around the upright axis, then leaning to the side and to the front. */
  turn?: number;
  lean?: number;
  roll?: number;
}

export interface ArenaThing extends ArenaPose {
  id: string;
  /** One of the built-in things or one that was passed to `arenaScene`. */
  kind: string;
  size?: readonly [number, number, number];
  color?: RampName;
  /** Ring on the ground below. */
  highlighted?: boolean;
  hidden?: boolean;
  pickable?: boolean;
}

export type ArenaMark = Omit<Patch, 'hidden'>;
export type ArenaView = 'table' | 'lane' | 'top' | 'side';

export interface ArenaState {
  board: {
    width: number;
    depth: number;
    surface: GroundKind;
    /** Wooden edge around the board, on by default. */
    rim?: boolean;
    /** Blocks on the board. x and z are the middle. */
    walls?: readonly { x: number; z: number; w: number; d: number; h?: number; color?: RampName }[];
    /** Lines, circles and fields painted on the surface. */
    marks?: readonly ArenaMark[];
  };
  things: readonly ArenaThing[];
  view?: ArenaView;
  /** Overrides parts of the view. */
  framing?: Partial<Framing>;
  /** Set to false when the thing already moves in small steps. */
  smooth?: boolean;
  /**
   * Runs before every picture, for games with their own physics. Change poses with `set`, React
   * does not have to render for that.
   */
  drive?: (dt: number, set: (id: string, pose: Partial<ArenaPose>) => void) => void;
}

const VIEWS: Record<ArenaView, { pitch: number; height: number }> = {
  table: { pitch: 0.85, height: 1.2 },
  lane: { pitch: 0.62, height: 1.4 },
  top: { pitch: 1.16, height: 0.4 },
  side: { pitch: 0.2, height: 8 },
};

interface Live {
  thing: ArenaThing;
  shape: string;
  solid: Mover;
  shade: Patch;
  ring: Patch;
  now: Required<ArenaPose>;
}

const full = (p: ArenaPose): Required<ArenaPose> => ({
  x: p.x,
  y: p.y ?? 0,
  z: p.z,
  turn: p.turn ?? 0,
  lean: p.lean ?? 0,
  roll: p.roll ?? 0,
});
const KEYS = ['x', 'y', 'z', 'turn', 'lean', 'roll'] as const;

/** A board in the meadow. Pass your own things to add kinds to the built-in ones. */
export function arenaScene(own: Record<string, ThingPainter> = {}): SceneFactory<ArenaState> {
  const kinds: Record<string, ThingPainter> = { ...THINGS, ...own };
  return (stage, first) => {
    let state = first;
    const live = new Map<string, Live>();

    const place = (l: Live) => {
      const { solid, now, shade, ring, thing } = l;
      stage.move(solid, now, !thing.hidden);
      shade.x = ring.x = now.x;
      shade.z = ring.z = now.z;
      shade.hidden =
        thing.hidden || now.y > 3 || thing.kind === 'hole' || state.board.surface === 'water';
      ring.hidden = thing.hidden || !thing.highlighted;
      if (thing.pickable) {
        const [w, h] = thing.size ?? [0.9, 0.9];
        stage.pickable(thing.id, { x: now.x, y: now.y, z: now.z, height: h, width: w });
      }
    };

    const sync = () => {
      const seen = new Set<string>();
      for (const thing of state.things) {
        seen.add(thing.id);
        const shape = JSON.stringify([thing.kind, thing.size, thing.color]);
        let l = live.get(thing.id);
        if (l && l.shape !== shape) {
          drop(l);
          l = undefined;
        }
        if (!l) {
          const paint = kinds[thing.kind];
          if (!paint) throw new Error(`Unknown thing: ${thing.kind}`);
          const [w, , d] = thing.size ?? [0.8, 0, 0.8];
          const wide = Math.max(0.3, w / 2 + 0.12);
          const deep = Math.max(0.24, d / 2 + 0.1);
          l = {
            thing,
            shape,
            solid: stage.mover((s) => paint(s, stage, thing)),
            shade: { x: 0, z: 0, rx: wide, rz: deep, color: [0.05, 0.03, 0.1, 0.36] },
            ring: {
              x: 0,
              z: 0,
              y: 0.04,
              rx: wide + 0.3,
              rz: deep + 0.3,
              kind: 'ring',
              color: [0.95, 0.72, 0.28, 1],
            },
            now: full(thing),
          };
          stage.patches.push(l.shade, l.ring);
          live.set(thing.id, l);
        }
        l.thing = thing;
        if (state.smooth === false || stage.still) l.now = full(thing);
        place(l);
      }
      for (const [id, l] of live) {
        if (seen.has(id)) continue;
        drop(l);
        live.delete(id);
        stage.pickable(id, null);
      }
      stage.changed(true);
    };

    const drop = (l: Live) => {
      stage.removeMover(l.solid);
      for (const p of [l.shade, l.ring]) {
        const i = stage.patches.indexOf(p);
        if (i >= 0) stage.patches.splice(i, 1);
      }
    };

    const build = async () => {
      const { board } = state;
      const { width: w, depth: d } = board;
      stage.clear();
      live.clear();
      const view = VIEWS[state.view ?? 'table'];
      const framing: Framing = { width: w + 0.9, depth: d + 0.9, ...view, ...state.framing };
      stage.frame(framing);
      stage.shadowReach = Math.max(w, d) / 2 + 5;
      stage.clearing.set(0, 0, w / 2 + 1.5, d / 2 + 1.5);
      stage.setWater(board.surface === 'water');

      if (board.rim !== false) {
        const beam = stage.art.add('beam', () => tiles.beam());
        const t = 0.32;
        const h = 0.42;
        stage.solids((s) => {
          s.box(0, 0, -d / 2 - t / 2, w + t * 2, h, t, { front: beam });
          s.box(0, 0, d / 2 + t / 2, w + t * 2, h, t, { front: beam });
          s.box(-w / 2 - t / 2, 0, 0, t, h, d, { front: beam });
          s.box(w / 2 + t / 2, 0, 0, t, h, d, { front: beam });
        });
      }
      stage.solids((s) => {
        for (const wall of board.walls ?? []) {
          s.move(wall.x, 0, wall.z);
          THINGS.block(s, stage, {
            size: [wall.w, wall.h ?? 0.5, wall.d],
            color: wall.color ?? 'timber',
          });
        }
        if (!board.walls?.length) s.move(0, 0, 0);
      });
      for (const mark of board.marks ?? []) {
        // A line has to cover at least one texel on both sides of its middle
        const line = { ...mark, rx: Math.max(0.04, mark.rx), rz: Math.max(0.04, mark.rz) };
        stage.patches.push({ y: board.surface === 'water' ? -0.18 : 0.015, ...line });
      }

      const { size } = stage;
      const corner = [
        stage.unproject(0, 0),
        stage.unproject(size.w, 0),
        stage.unproject(0, size.h),
      ] as const;
      const seen = (v: number, limit: number) =>
        Number.isFinite(v) && Math.abs(v) < limit ? Math.abs(v) : limit;
      const half = Math.max(
        w / 2 + 3,
        Math.min(24, Math.max(seen(corner[0].x, 24), seen(corner[1].x, 24)) + 1.5),
      );
      const far = corner[0].z < 0 ? Math.min(d / 2 + 18, -corner[0].z + 1.5) : d / 2 + 18;
      const near = Math.max(d / 2 + 2, Math.min(d / 2 + 12, corner[2].z + 1.5));
      const free = (x: number, z: number) => Math.abs(x) > w / 2 + 1 || Math.abs(z) > d / 2 + 1;
      for (let i = 0; i < 40; i++) {
        const x = (hash(i, 1, 21) - 0.5) * half * 2;
        const z = -far + hash(i, 2, 21) * (far + near);
        const behind = z < -d / 2 - 2.4;
        const beside = Math.abs(x) > w / 2 + 3 && z < d / 2 - 2;
        if (!behind && !beside) continue;
        tree(
          stage,
          x,
          z,
          (['oak', 'pine', 'birch', 'pine', 'rust'] as const)[i % 5]!,
          i,
          0.85 + hash(i, 3) * 0.3,
        );
      }
      meadow(stage, { x0: -half, x1: half, z0: -far, z1: near }, free, {
        count: Math.min(360, half * (far + near) * 0.7),
        seed: 8,
      });
      for (const [x, z] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ] as const)
        lantern(stage, x * (w / 2 + 1), z * (d / 2 + 0.6), x > 0);
      fireflies(stage, { x0: -half, x1: half, z0: -Math.min(far, d), z1: near }, 18);

      sync();
      await stage.paintGround({
        width: half * 2,
        depth: far + near,
        centerZ: (near - far) / 2,
        base: 'grass',
        seed: 6,
        layers: [
          {
            kind: board.surface,
            inside: box(0, 0, w + 0.3, d + 0.3),
            rough: board.rim === false ? 0.6 : 0,
            clean: board.rim !== false,
          },
        ],
      });
    };

    const set = (id: string, pose: Partial<ArenaPose>) => {
      const l = live.get(id);
      if (!l) return;
      Object.assign(l.now, pose);
      place(l);
    };
    const stop = stage.onFrame((_, dt) => {
      if (state.drive) {
        state.drive(dt, set);
        stage.changed(true);
        return;
      }
      if (state.smooth === false || stage.still) return;
      let moved = false;
      const k = 1 - Math.exp(-dt * 11);
      for (const l of live.values()) {
        const want = full(l.thing);
        let busy = false;
        for (const key of KEYS) {
          const gap = want[key] - l.now[key];
          if (gap === 0) continue;
          busy = true;
          l.now[key] = Math.abs(gap) < 0.004 ? want[key] : l.now[key] + gap * k;
        }
        if (busy) place(l);
        moved ||= busy;
      }
      if (moved) stage.changed(true);
    });

    let frame = JSON.stringify([first.board, first.view, first.framing]);
    return {
      update(next) {
        state = next;
        const key = JSON.stringify([next.board, next.view, next.framing]);
        if (key === frame) return sync();
        frame = key;
        void build();
      },
      layout: build,
      anchors: () =>
        Object.fromEntries(
          [...live].map(([id, l]) => [id, stage.project(l.now.x, l.now.y, l.now.z)]),
        ),
      dispose: stop,
    };
  };
}

export const createScene = arenaScene();
