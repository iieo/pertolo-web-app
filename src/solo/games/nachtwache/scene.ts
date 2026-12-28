import { ellipse, type GroundLayer, path } from '@/components/pixel/art/ground';
import { lerp, type Pixels, SHINE, SOLID } from '@/components/pixel/art/pixels';
import type { Stage } from '@/components/pixel/engine/stage';
import { campfire, fireflies, house } from '@/components/pixel/props/village';
import type { SceneFactory } from '@/components/pixel/scenes/types';

import { roofOf } from './art';
import { COLS, ROWS } from './data';
import { colOf, fireCell, lightOf, NODES, nodeX, nodeY, rowOf } from './field';
import { sightOf } from './night';
import type { Run } from './types';
import { forest, ground, moving, spriteOf, type Thing } from './view';

/** Units of one field. */
const F = 3;

export interface Eye {
  /** The scene leaves its painter here, the game calls it whenever the world has changed. */
  show: ((run: Run) => void) | null;
}
export interface VillageState {
  run: Run;
  flip: boolean;
  eye: Eye;
}

const MARKS = {
  none: undefined,
  danger: [1, 0.12, 0.08, 0.75],
  hit: [1, 0.9, 0.6, 0.9],
  held: [0.3, 0.6, 1, 0.8],
} as const;

/** The same stage, but everything that shines is dark. For houses that have put out their lights. */
function unlit(stage: Stage): Stage {
  const art = Object.create(stage.art) as Stage['art'];
  art.add = (key, paint, frames) =>
    stage.art.add(
      `dark-${key}`,
      () => {
        const p: Pixels = paint();
        for (let i = 0; i < p.data.length; i += 4) {
          const shines = p.data[i + 3] === SHINE;
          if (shines) p.data[i + 3] = SOLID;
          for (let c = 0; c < 3; c++) p.data[i + c]! *= shines ? 0.16 : 0.62;
        }
        return p;
      },
      frames,
    );
  return Object.create(stage, { art: { value: art } }) as Stage;
}

export const createScene: SceneFactory<VillageState> = (stage, first) => {
  let state = first;
  let built = '';
  let glow = '';
  let still = 0;
  let stillPatches = 0;
  let stillGlows = 0;
  let homes = '';
  let painted = '';

  const at = (x: number, y: number) => {
    const w = state.flip ? ROWS : COLS;
    const h = state.flip ? COLS : ROWS;
    const [sx, sy] = state.flip ? [y, x] : [x, y];
    return { x: (sx - (w - 1) / 2) * F, z: (sy - (h - 1) / 2) * F };
  };
  const art = (name: string) => {
    const s = spriteOf(name);
    return stage.art.add(`nw-${name}`, s.paint, s.frames);
  };
  const push = (t: Thing) => {
    const p = at(t.x, t.y);
    const lift = t.lift * F;
    stage.sprites.push({
      x: p.x,
      y: lift,
      z: p.z,
      art: art(t.art),
      flip: t.flip,
      fps: t.fps,
      phase: t.phase,
      scale: t.scale,
      turn: t.turn,
      mark: MARKS[t.mark],
      brightness: t.bright,
    });
    if (t.shade > 0)
      stage.patches.push({
        x: p.x,
        z: p.z,
        rx: t.shade * F,
        rz: t.shade * F * 0.55,
        color: [0.05, 0.02, 0.1, 0.42],
      });
  };

  const build = async () => {
    const { run, flip } = state;
    stage.clear();
    glow = '';
    const w = flip ? ROWS : COLS;
    const h = flip ? COLS : ROWS;
    const fire = fireCell(run.tiles);
    const f = at(colOf(fire), rowOf(fire));
    campfire(stage, f.x, f.z, 0.72);
    homes = run.houses.map((o) => (o.hp > 0 ? 1 : 0)).join('');
    run.houses.forEach((o, i) => {
      const p = at(colOf(o.at), rowOf(o.at));
      house(o.hp > 0 ? stage : unlit(stage), {
        x: p.x,
        z: p.z,
        width: 2.75,
        depth: 2.2,
        walls: 1.75,
        gable: 1.5,
        roof: roofOf(i),
        style: i % 3 === 2 ? 'stone' : 'timbered',
        seed: o.at,
        chimney: i % 2 === 0,
      });
    });
    for (const t of ground(run)) push(t);
    for (const t of forest(w, h, run.seed % 1000)) {
      const x = (t.x - (w - 1) / 2) * F;
      const z = (t.y - (h - 1) / 2) * F;
      stage.sprites.push({ x, y: 0, z, art: art(t.art), flip: t.flip, scale: t.scale, sway: 0.05 });
      stage.patches.push({ x, z, rx: 0.8 * t.scale, rz: 0.5, color: [0.05, 0.02, 0.1, 0.42] });
    }
    const wide = (w * F) / 2 + 3;
    const deep = (h * F) / 2 + 3;
    fireflies(stage, { x0: -wide, z0: -deep, x1: wide, z1: deep }, 14, 5);
    still = stage.sprites.length;
    stillPatches = stage.patches.length;
    stillGlows = stage.glows.length;
    show(run);
    // A house that goes dark is built anew, the ground below it stays.
    const soil = `${flip}-${run.seed}-${run.tiles}`;
    if (soil === painted) return;
    painted = soil;
    const layers: GroundLayer[] = [
      { kind: 'dirt', inside: ellipse(f.x, f.z, 3.1, 2.7), rough: 0.7 },
      ...run.houses.map((o): GroundLayer => {
        const p = at(colOf(o.at), rowOf(o.at));
        return {
          kind: 'dirt',
          inside: path(1.1, [
            [p.x, p.z + 1.2],
            [(p.x + f.x) / 2 + 0.5, (p.z + f.z) / 2 + 0.6],
            [f.x, f.z],
          ]),
          rough: 0.4,
        };
      }),
    ];
    let wet = false;
    [...run.tiles].forEach((tile, cell) => {
      if (tile !== 'w') return;
      wet = true;
      const p = at(colOf(cell), rowOf(cell));
      layers.push({ kind: 'sand', inside: ellipse(p.x, p.z, 1.95, 1.9), rough: 0.25 });
    });
    [...run.tiles].forEach((tile, cell) => {
      if (tile !== 'w') return;
      const p = at(colOf(cell), rowOf(cell));
      layers.push({ kind: 'water', inside: ellipse(p.x, p.z, 1.65, 1.6), rough: 0.15 });
    });
    stage.setWater(wet);
    await stage.paintGround({
      width: Math.max(w * F + 34, 74),
      depth: h * F + 52,
      centerZ: 9,
      base: 'grass',
      layers,
      seed: (run.seed % 97) + 1,
    });
  };

  const show = (run: Run) => {
    const { sprites, patches, glows, lamps } = stage;
    sprites.length = still;
    patches.length = stillPatches;
    glows.length = stillGlows;
    const light = run.night ? sightOf(run).light : lightOf(run);
    const fire = fireCell(run.tiles);
    for (let n = 0; n < NODES; n++) {
      if (light.burn[n]! <= 0) continue;
      const p = at(nodeX(n), nodeY(n));
      patches.push({
        x: p.x,
        y: 0.015,
        z: p.z,
        rx: F * 0.49,
        rz: F * 0.49,
        kind: 'square',
        color: [
          lerp(1, 2.1, stage.night),
          lerp(0.8, 1.3, stage.night),
          0.42,
          lerp(0.2, 0.3, stage.night),
        ],
      });
    }
    for (const t of moving(run, state.flip)) push(t);

    lamps.length = 0;
    const lamp = (x: number, y: number, up: number, reach: number, power: number) => {
      const p = at(x, y);
      lamps.push({
        x: p.x,
        y: up,
        z: p.z + 0.5,
        radius: reach * F,
        color: [2.6 * power, 1.3 * power, 0.5 * power],
        always: power > 1.8,
      });
      return p;
    };
    const halo = (p: { x: number; z: number }, y: number, radius: number, power = 1) =>
      glows.push({
        x: p.x,
        y,
        z: p.z + 0.9,
        radius,
        color: [0.62 * power, 0.32 * power, 0.1 * power],
        hidden: stage.night < 0.2,
      });
    if (!run.omen.noFire) lamp(colOf(fire), rowOf(fire), 1.4, 3, 1.3);
    for (const t of run.night?.torches ?? [])
      if (t.flight <= 0 && t.left > 0) halo(lamp(t.x, t.y, 0.9, 2.8, 1.9), 0.8, 2.6);
    for (const b of run.buildings) {
      const x = colOf(b.at);
      const y = rowOf(b.at);
      if (b.kind === 'brazier') halo(lamp(x, y, 1.6, 2.8, 1.6), 1.8, 2.2);
      if (b.kind !== 'lantern') continue;
      const { night } = run;
      if (night && !(b.glow > 0 || night.freeLight > 0 || (b.on && run.oil > 0))) continue;
      halo(lamp(x, y, 2.2, b.level > 1 ? 3.4 : 2.6, 1.7), 2.5, 1.7);
    }
    // Only eight lamps reach the shader, the ones in the middle of the action are listed first.
    for (const f of run.night?.fx ?? []) {
      const p = at(f.x, f.y);
      const part = f.age / 0.6;
      if (part >= 1) continue;
      if (f.kind === 'fire')
        glows.push({
          x: p.x,
          y: 0.8,
          z: p.z + 0.4,
          radius: 3.6,
          color: [1.1 * (1 - part), 0.5 * (1 - part), 0.12],
        });
      if (f.kind === 'fire' || f.kind === 'break' || f.kind === 'stomp')
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2 + f.id;
          glows.push({
            x: p.x + Math.sin(a) * part * 2.4,
            y: 0.5 + Math.sin(part * Math.PI) * (1 + (i % 3) * 0.5),
            z: p.z + Math.cos(a) * part * 1.6,
            radius: 0.16,
            color: f.kind === 'fire' ? [1, 0.6, 0.2] : [0.5, 0.42, 0.3],
            kind: 'halo',
            power: 1.4,
          });
        }
      if (f.kind === 'mist' || f.kind === 'vanish')
        glows.push({
          x: p.x,
          y: 1,
          z: p.z,
          radius: 2 + part * 7,
          color: [0.16 * (1 - part), 0.24 * (1 - part), 0.34 * (1 - part)],
        });
    }
    const key = light.key + run.buildings.map((b) => b.at + b.kind).join();
    const fresh = key !== glow;
    glow = key;
    const now = run.houses.map((o) => (o.hp > 0 ? 1 : 0)).join('');
    if (now !== homes && built) void build();
    else stage.changed(fresh);
  };

  state.eye.show = show;
  return {
    update(next) {
      const { run, flip } = state;
      state = next;
      next.eye.show = show;
      if (flip !== next.flip || run.seed !== next.run.seed || run.tiles !== next.run.tiles) {
        built = '';
        return;
      }
      show(next.run);
    },
    async layout() {
      const w = state.flip ? ROWS : COLS;
      const h = state.flip ? COLS : ROWS;
      stage.shadowReach = 18;
      stage.mistiness = 0.7;
      stage.clearing.set(0, 0, (w * F) / 2 + 4, (h * F) / 2 + 3);
      stage.frame({
        target: [0, 0, 0],
        width: w * F + 2.2,
        depth: h * F + 1.4,
        height: 1.4,
        pitch: 0.94,
      });
      const key = `${state.flip}-${state.run.seed}`;
      if (key === built) return;
      built = key;
      await build();
    },
    anchors() {
      const w = ((state.flip ? ROWS : COLS) * F) / 2;
      const h = ((state.flip ? COLS : ROWS) * F) / 2;
      return {
        a: stage.project(-w, 0, -h),
        b: stage.project(w, 0, -h),
        c: stage.project(w, 0, h),
        d: stage.project(-w, 0, h),
      };
    },
    dispose() {
      if (state.eye.show === show) state.eye.show = null;
    },
  };
};
