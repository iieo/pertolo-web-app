import { INK, R } from '@/components/pixel/art/palette';
import { hash, noise, Pixels, type Ramp, step } from '@/components/pixel/art/pixels';
import type { Glow, Patch, Sprite, Stage } from '@/components/pixel/engine/stage';
import type { SceneFactory } from '@/components/pixel/scenes/types';

import type { BeastType } from './beasts';
import type { StageAct, StageState } from './battle-stage';
import { paintBeast } from './pictures';

/** Places of both animals. The first belongs to the person looking at the screen. */
const PLACES = [
  { x: -2.35, z: 1.5 },
  { x: 2.35, z: -1.7 },
] as const;

const FLASH: Record<BeastType, readonly [number, number, number]> = {
  jaw: [1, 0.35, 0.3],
  shell: [0.75, 0.85, 1],
  spark: [1, 0.85, 0.3],
  wave: [0.3, 0.8, 1],
  venom: [0.75, 0.35, 1],
};

function paintKelp(seed: number): Pixels {
  const p = new Pixels(22, 74);
  for (let s = 0; s < 3; s++) {
    const x0 = 5 + s * 6;
    const top = 6 + hash(s, 1, seed) * 26;
    for (let y = 73; y > top; y--) {
      const x = x0 + Math.sin(y / 7 + s * 2 + seed) * 2.2;
      p.rect(x, y, 2, 1, step(R.oak, 1.5 + (y % 9 < 2 ? 1 : 0)));
      if (y % 7 === s) {
        const side = (y + s) % 2 ? 1 : -1;
        for (let i = 1; i < 6; i++) {
          p.set(x + side * i, y - i * 0.7, step(R.birch, 3.4 - i * 0.3));
          p.set(x + side * i, y - i * 0.7 + 1, step(R.oak, 2.4));
        }
      }
    }
  }
  return p.outline(INK);
}

/** A bush of branches, grown from the root. */
function paintCoral(ramp: Ramp, seed: number): Pixels {
  const p = new Pixels(40, 34);
  const grow = (x: number, y: number, angle: number, length: number, width: number) => {
    let cx = x;
    let cy = y;
    for (let i = 0; i < length; i++) {
      cx += Math.cos(angle);
      cy -= Math.abs(Math.sin(angle));
      p.rect(cx - width / 2, cy, width, 1.5, step(ramp, 1.6 + (1 - cy / 34) * 2.6));
      p.set(cx - width / 2, cy, step(ramp, 4));
    }
    if (width < 2) return;
    for (const [i, turn] of [-0.55, 0.45].entries()) {
      grow(cx, cy, angle + turn + (hash(i, length, seed) - 0.5) * 0.4, length * 0.78, width - 1);
    }
  };
  grow(20, 33, Math.PI / 2, 9, 4);
  grow(17, 33, Math.PI / 2 + 0.7, 7, 3);
  grow(24, 33, Math.PI / 2 - 0.75, 7, 3);
  return p.outline(INK);
}

function paintBrain(ramp: Ramp, seed: number): Pixels {
  const p = new Pixels(34, 20);
  p.ellipse(16.5, 18, 15.4, 15.4, (nx, ny, x, y) => {
    if (y > 18) return null;
    const maze = Math.sin(x / 1.4 + noise(x / 4, y / 4, seed) * 9) > 0.2;
    return step(ramp, 3.2 - ny * 1.2 - nx * 0.8 - 2 - (maze ? 1 : 0) + 1.6);
  });
  return p.outline(INK);
}

function paintRock(seed: number, w = 46, h = 30): Pixels {
  const p = new Pixels(w, h);
  for (let x = 1; x < w - 1; x++) {
    const t = (x / (w - 1)) * 2 - 1;
    const top = h - (h - 3) * Math.sqrt(1 - t * t) * (0.74 + noise(x / 6, seed, 2) * 0.35);
    for (let y = Math.max(1, Math.round(top)); y < h; y++) {
      const v = (y - top) / (h - top);
      const facet = noise(x / 6, y / 4, seed) - 0.5;
      const moss = v < 0.24 && noise(x / 3, 1, seed) > 0.42;
      p.set(x, y, step(moss ? R.pine : R.stone, 3.4 - v * 2 - t * 0.7 + facet * 1.6));
    }
  }
  return p.outline(INK);
}

function paintJar(): Pixels {
  const p = new Pixels(30, 20);
  p.ellipse(13, 11, 11.4, 7.4, (nx, ny, x, y) =>
    step(R.dirt, 3 - ny * 1.8 - nx * 0.4 - (x % 8 === 0 ? 1 : 0) - (hash(x, y, 1) > 0.9 ? 1 : 0)),
  );
  p.rect(23, 7, 4, 8, step(R.dirt, 2));
  p.rect(26, 5, 2, 12, step(R.dirt, 3.6));
  p.rect(27, 7, 1, 8, INK);
  p.line(14, 3, 21, 5, step(R.dirt, 4));
  return p.outline(INK);
}

function scenery(stage: Stage) {
  const add = (sprite: Partial<Sprite> & Pick<Sprite, 'x' | 'z' | 'art'>) =>
    stage.sprites.push({ y: 0, ...sprite });
  const kelp = [1, 2, 3].map((n) => stage.art.add(`kelp-${n}`, () => paintKelp(n)));
  const rocks = [1, 2].map((n) => stage.art.add(`sea-rock-${n}`, () => paintRock(n)));
  const ridge = stage.art.add('sea-ridge', () => paintRock(5, 96, 54));
  const corals = (['berry', 'honey', 'plum'] as const).map((name, n) =>
    stage.art.add(`coral-${name}`, () => paintCoral(R[name], n)),
  );
  const brains = (['rust', 'birch'] as const).map((name, n) =>
    stage.art.add(`brain-${name}`, () => paintBrain(R[name], n)),
  );

  for (const [x, z, scale] of [
    [-9, -9, 1],
    [-3.4, -10.5, 1.2],
    [3, -10, 1],
    [9, -9.5, 1.3],
    [-14, -8, 1.2],
    [14.5, -8, 1.1],
  ] as const) {
    add({ x, z, art: ridge, scale, flip: x > 0, brightness: 0.75 });
  }
  for (let i = 0; i < 34; i++) {
    const x = (hash(i, 1, 3) - 0.5) * 30;
    const z = -4.2 - hash(i, 2, 3) * 5;
    add({ x, z, art: kelp[i % 3]!, sway: 0.22, flip: i % 2 === 0, scale: 0.8 + hash(i, 3) * 0.4 });
  }
  for (const [x, z, n] of [
    [-5.6, -3.4, 0],
    [-4, -4.4, 1],
    [6.6, -3.6, 2],
    [-7.5, -1.4, 2],
    [7.6, 0.4, 0],
    [0.4, -4.6, 0],
    [-8.8, 1.8, 1],
    [5.4, 3.4, 1],
  ] as const) {
    add({ x, z, art: corals[n]!, flip: n === 1, scale: 1.1 });
    stage.patches.push({ x, z, rx: 1, rz: 0.4, color: [0.02, 0.05, 0.16, 0.45] });
  }
  for (const [x, z, n] of [
    [-6.4, -2.2, 0],
    [5.8, 1.4, 1],
    [-5.6, 3.5, 1],
    [8.8, -2, 0],
  ] as const) {
    add({ x, z, art: brains[n]! });
    stage.patches.push({ x, z, rx: 1.2, rz: 0.45, color: [0.02, 0.05, 0.16, 0.45] });
  }
  for (const [x, z, n] of [
    [7.4, -4.4, 0],
    [-7.2, -4.2, 1],
    [-9.6, -0.4, 0],
    [9.4, 2.6, 1],
  ] as const) {
    add({ x, z, art: rocks[n]! });
  }
  add({ x: 3.9, z: 2.9, art: stage.art.add('sea-jar', paintJar) });

  stage.lamps.push(
    { x: 0, y: 5, z: 0.5, radius: 11, color: [0.55, 1.25, 1.5], always: true },
    { x: PLACES[0].x, y: 3, z: 4, radius: 6, color: [0.9, 0.8, 0.6], always: true },
    { x: PLACES[1].x, y: 3.4, z: 0.8, radius: 6, color: [0.8, 0.8, 0.75], always: true },
    { x: -5, y: 1.2, z: -3, radius: 4, color: [1.4, 0.4, 0.5], always: true },
    { x: 6.6, y: 1.2, z: -2.8, radius: 4, color: [0.7, 0.4, 1.3], always: true },
  );
}

interface Actor {
  sprite: Sprite;
  shade: Patch;
  halo: Glow;
  key: string | null;
}

export const createScene: SceneFactory<StageState> = (stage, first) => {
  let state = first;
  let actors: Actor[] = [];
  let bubbles: Glow[] = [];
  let burst: { glow: Glow; vx: number; vy: number; x: number; y: number }[] = [];
  let act: StageAct | null = null;
  let since = 0;

  const show = (seat: 0 | 1) => {
    const actor = actors[seat];
    if (!actor) return;
    const beast = state.beasts[seat];
    actor.key = beast;
    actor.sprite.hidden = beast === null;
    actor.shade.hidden = beast === null;
    if (beast) actor.sprite.art = stage.art.add(`beast-${beast}`, () => paintBeast(beast));
  };

  const pose = (seat: 0 | 1, time: number) => {
    const actor = actors[seat]!;
    const place = PLACES[seat];
    const dir = seat === 0 ? 1 : -1;
    let x: number = place.x;
    let z: number = place.z;
    let y = stage.still ? 0.35 : 0.35 + Math.sin(time * 1.7 + seat * 2) * 0.14;
    let turn = 0;
    let light = 1;
    let glow = 0;
    if (act) {
      const t = Math.min(1, since / act.seconds);
      const mine = act.seat === seat;
      if (act.kind === 'attack') {
        const go = Math.sin(Math.min(1, t / 0.7) * Math.PI);
        if (mine) {
          x += dir * go * 1.7;
          z -= dir * go * 1.1;
          turn = -dir * go * 0.12;
        } else if (t > 0.34 && t < 0.8 && act.hurts) {
          const k = 1 - (t - 0.34) / 0.46;
          x += Math.sin(since * 70) * 0.16 * k + dir * -0.35 * k;
          light = 1 + 0.9 * k;
          glow = k;
        }
      } else if (mine && act.kind === 'enter') {
        const k = (1 - t) ** 2;
        x -= dir * k * 7;
        y += k * 1.2;
      } else if (mine && act.kind === 'faint') {
        y -= t * 0.4;
        turn = dir * t * 0.9;
        light = 1 - t * 0.6;
      } else if (mine && act.kind === 'self') {
        y += Math.sin(t * Math.PI) * 0.3;
        glow = Math.sin(t * Math.PI) * 0.8;
      } else if (mine && act.kind === 'hurt') {
        x += Math.sin(since * 60) * 0.12 * (1 - t);
        light = 1 + 0.6 * (1 - t);
      }
    } else if (state.fallen[seat]) {
      y -= 0.4;
      turn = dir * 0.9;
      light = 0.4;
    }
    Object.assign(actor.sprite, { x, y, z, turn, brightness: light });
    actor.shade.x = x;
    actor.shade.z = z;
    Object.assign(actor.halo, { x, y: y + 1.5, z: z + 0.2, power: glow, hidden: glow < 0.02 });
    if (act) actor.halo.color = FLASH[act.tint];
  };

  const spray = (target: 0 | 1, tint: BeastType) => {
    const place = PLACES[target];
    burst.forEach(({ glow }) => (glow.hidden = true));
    burst.forEach((b, i) => {
      const angle = hash(i, 1, 5) * Math.PI * 2;
      const speed = 1.6 + hash(i, 2, 5) * 2.6;
      b.vx = Math.cos(angle) * speed;
      b.vy = Math.sin(angle) * speed + 0.8;
      b.x = place.x;
      b.y = 1.7;
      Object.assign(b.glow, { z: place.z + 0.6, color: FLASH[tint], hidden: false });
    });
  };

  const build = async () => {
    stage.clear();
    const { w, h } = stage.free;
    stage.mistiness = 0.4;
    stage.shadowReach = 12;
    stage.clearing.set(0, 0, 9, 7);
    stage.frame({
      target: [0, 0, 0],
      width: w / h > 1.9 ? 11 : 8.9,
      depth: 4.6,
      height: 3.7,
      pitch: 0.36,
    });
    scenery(stage);
    actors = PLACES.map((place, i) => {
      const sprite: Sprite = {
        ...place,
        y: 0,
        art: stage.art.add('kelp-1', () => paintKelp(1)),
        flip: i === 1,
        scale: i === 0 ? 1.02 : 1.06,
        hidden: true,
      };
      const shade: Patch = { ...place, rx: 1.7, rz: 0.55, color: [0.02, 0.05, 0.16, 0.5] };
      const halo: Glow = { ...place, y: 1.5, radius: 2.6, color: [1, 1, 1], hidden: true };
      stage.sprites.push(sprite);
      stage.patches.push(shade);
      stage.glows.push(halo);
      return { sprite, shade, halo, key: null };
    });
    bubbles = Array.from({ length: 22 }, (_, i) => {
      const glow: Glow = {
        x: (hash(i, 1, 9) - 0.5) * 16,
        y: hash(i, 2, 9) * 6,
        z: -3.4 + hash(i, 3, 9) * 6,
        radius: 0.1 + hash(i, 4, 9) * 0.08,
        color: [0.5, 0.85, 1],
        kind: 'spark',
        power: 0.5,
      };
      stage.glows.push(glow);
      return glow;
    });
    burst = Array.from({ length: 16 }, () => {
      const glow: Glow = {
        x: 0,
        y: 0,
        z: 0,
        radius: 0.24,
        color: [1, 1, 1],
        kind: 'spark',
        hidden: true,
      };
      stage.glows.push(glow);
      return { glow, vx: 0, vy: 0, x: 0, y: 0 };
    });
    show(0);
    show(1);
    pose(0, 0);
    pose(1, 0);
    stage.changed(true);
    await stage.paintGround({
      width: 34,
      depth: 30,
      centerZ: 1,
      base: 'sand',
      seed: 12,
      layers: [
        {
          kind: 'stone',
          rough: 0.9,
          inside: (x, z) => 1.5 - Math.hypot(x + 9, z + 2),
        },
        {
          kind: 'stone',
          rough: 0.9,
          inside: (x, z) => 1.7 - Math.hypot(x - 9, z - 1),
        },
      ],
    });
  };

  let splashed = false;
  const stop = stage.onFrame((time, dt) => {
    if (actors.length === 0) return;
    if (act) {
      since += dt;
      if (act.kind === 'attack' && act.hurts && !splashed && since > act.seconds * 0.34) {
        splashed = true;
        spray(act.seat === 0 ? 1 : 0, act.tint);
      }
      if (since >= act.seconds) act = null;
    }
    pose(0, time);
    pose(1, time);
    for (const [i, b] of bubbles.entries()) {
      b.y += dt * (0.5 + (i % 5) * 0.12);
      if (b.y > 6.5) b.y = 0;
    }
    for (const b of burst) {
      if (b.glow.hidden) continue;
      b.vx *= 1 - dt * 2.6;
      b.vy = b.vy * (1 - dt * 2.6) + dt * 1.2;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.glow.x = b.x;
      b.glow.y = b.y;
      b.glow.power = Math.max(0, (b.glow.power ?? 1) - dt * 1.3);
      if (b.glow.power <= 0) b.glow.hidden = true;
    }
    stage.changed();
  });

  let last = first.act?.n ?? -1;
  return {
    update(next) {
      const before = state;
      state = next;
      if (next.act && next.act.n !== last && !stage.still) {
        last = next.act.n;
        act = next.act;
        since = 0;
        splashed = false;
        burst.forEach(({ glow }) => {
          glow.hidden = true;
          glow.power = 1;
        });
      } else if (!next.act) act = null;
      for (const seat of [0, 1] as const) {
        if (before.beasts[seat] !== next.beasts[seat] || actors[seat]?.key !== next.beasts[seat]) {
          show(seat);
        }
      }
      if (stage.still && actors.length > 0) {
        pose(0, 0);
        pose(1, 0);
      }
      stage.changed(true);
    },
    layout: build,
    dispose: stop,
  };
};
