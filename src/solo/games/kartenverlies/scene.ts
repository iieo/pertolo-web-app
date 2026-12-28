import { tiles } from '@/components/pixel/art/textures';
import { ellipse, type GroundKind } from '@/components/pixel/art/ground';
import type { RampName } from '@/components/pixel/art/palette';
import { hash } from '@/components/pixel/art/pixels';
import type { Lamp } from '@/components/pixel/engine/light';
import type { Glow, Sprite } from '@/components/pixel/engine/stage';
import type { SceneFactory } from '@/components/pixel/scenes/types';

import { FLOATS, FOE_FRAMES, foeSize, paintFoe } from './art/foes';
import { HERO_W, LANTERN, paintHero } from './art/heroes';
import { paintProp, propFrames } from './art/props';
import { FLOOR, HERO_X, HOVER, PROP_X, slotX, texel, type VaultView } from './view';

interface Mood {
  floor: GroundKind;
  lamp: readonly [number, number, number];
  tint: RampName;
}
const MOODS: readonly Mood[] = [
  { floor: 'cobble', lamp: [1.5, 0.75, 0.3], tint: 'timber' },
  { floor: 'stone', lamp: [0.35, 0.95, 1.15], tint: 'tileMoss' },
  { floor: 'stone', lamp: [0.5, 0.7, 1.5], tint: 'iron' },
];
const T = 16;

/** One vault. The camera looks at a back wall with arches, people stand where the page puts them. */
export const createScene: SceneFactory<VaultView> = (stage, first) => {
  let state = first;
  let built = '';
  let unit = 20;
  let free = stage.free;
  const actors = new Map<number, Sprite>();
  const shadows = new Map<number, (typeof stage.patches)[number]>();
  let hero: Sprite | null = null;
  let lantern: Lamp | null = null;
  let halo: Glow | null = null;

  const foeArt = (id: string) => stage.art.add(`kv-${id}`, () => paintFoe(id), FOE_FRAMES);
  const at = (part: number) => stage.under(free.w * part, free.h * FLOOR);

  /** Light has to be seen: the dark is small and cold, the bright fills the vault. */
  function light() {
    if (!lantern || !halo) return;
    const n = state.light;
    lantern.radius = 3 + n * 1.15;
    lantern.off = n === 0;
    const power = 0.7 + n * 0.12;
    lantern.color = [1.5 * power, 0.86 * power, 0.36 * power];
    halo.radius = 0.7 + n * 0.17;
    halo.hidden = n === 0;
  }

  function people() {
    if (!hero) return;
    const place = at(HERO_X);
    hero.x = place.x + (HERO_W / 2 - 15) / T;
    hero.z = place.z;
    hero.mark = state.heroHurt ? [1, 0.15, 0.1, 0.9] : undefined;
    hero.art = stage.art.add(
      `kv-${state.hero}-${state.light > 0}`,
      () => paintHero(state.hero, state.light > 0),
      2,
    );
    const lx = place.x + (LANTERN.x - 15) / T;
    if (lantern && halo) {
      lantern.x = halo.x = lx;
      lantern.y = halo.y = LANTERN.y / T;
      lantern.z = place.z + 0.6;
      halo.z = place.z + 0.1;
    }
    const seen = new Set<number>();
    state.foes.forEach((foe, i) => {
      seen.add(foe.key);
      const spot = at(slotX(state.foes.length, i));
      const flying = FLOATS.has(foe.id);
      let sprite = actors.get(foe.key);
      if (!sprite) {
        sprite = { x: 0, y: 0, z: 0, art: foeArt(foe.id), fps: 1.6, phase: hash(foe.key, 3) };
        stage.sprites.push(sprite);
        actors.set(foe.key, sprite);
        const patch = { x: 0, z: 0, rx: 1, rz: 0.4, color: [0.02, 0.01, 0.05, 0.5] as const };
        stage.patches.push(patch);
        shadows.set(foe.key, patch);
      }
      sprite.x = spot.x - (foe.acts ? 0.7 : 0) + (foe.hurt ? 0.2 : 0);
      sprite.z = spot.z + (foe.acts ? 0.4 : 0);
      sprite.y = (flying ? HOVER : 0) / T;
      sprite.brightness = foe.hurt ? 1.9 : 1;
      sprite.mark = foe.hurt ? [1, 0.3, 0.15, 0.9] : foe.marked ? [1, 0.8, 0.35, 0.95] : undefined;
      const patch = shadows.get(foe.key)!;
      patch.x = spot.x;
      patch.z = spot.z;
      patch.rx = (foeSize(foe.id).w / T) * 0.42;
    });
    for (const [key, sprite] of actors) {
      if (seen.has(key)) continue;
      stage.sprites.splice(stage.sprites.indexOf(sprite), 1);
      stage.patches.splice(stage.patches.indexOf(shadows.get(key)!), 1);
      actors.delete(key);
      shadows.delete(key);
    }
    light();
    stage.changed();
  }

  async function build() {
    const mood = MOODS[state.chapter] ?? MOODS[0]!;
    stage.clear();
    actors.clear();
    shadows.clear();
    const wide = Math.ceil(Math.max(free.w / 2, stage.size.w - free.w / 2) / unit) + 4;
    const back = stage.under(free.w / 2, free.h * 0.52).z;
    const stone = stage.art.add('kv-wall', tiles.masonry);
    const dark = stage.art.add('kv-dark', () => tiles.flat('iron', 0));
    const beam = stage.art.add(`kv-beam-${mood.tint}`, () => tiles.beam(mood.tint));
    stage.solids((s) => {
      s.box(0, 0, back - 1, wide * 2, 12, 1, { front: stone, side: stone, top: stone });
      for (let x = -wide + 2, i = 0; x < wide; x += 5, i++) {
        s.box(x, 0, back - 0.1, 1.1, 8, 1.1, { front: stone, side: stone, top: stone });
        s.box(x, 0, back, 1.6, 0.5, 1.5, { front: stone, side: stone, top: stone });
        s.box(x + 2.5, 0, back - 0.45, 2.4, 3.6, 0.1, { front: i % 2 ? dark : beam });
        s.box(x + 2.5, 3.6, back - 0.35, 3, 0.5, 0.4, { front: stone, side: stone, top: stone });
      }
    });
    for (let x = -wide + 2; x < wide; x += 5) {
      const lit = hash(Math.round(x), state.chapter, 5) > 0.35;
      if (!lit) continue;
      stage.sprites.push({
        x,
        y: 1.9,
        z: back + 0.75,
        art: stage.art.add(`kv-lamp${state.chapter}`, () => paintProp(`lamp${state.chapter}`), 2),
        fps: 3,
      });
      stage.lamps.push({ x, y: 2.6, z: back + 1.2, radius: 3.4, color: mood.lamp, always: true });
    }
    for (let i = 0; i < 9; i++) {
      const x = (hash(i, state.chapter, 2) - 0.5) * wide * 1.8;
      const kind = ['pot', 'bones', 'crate'][Math.floor(hash(i, 4, state.chapter) * 3)]!;
      const name = i % 3 === 0 ? `deco${state.chapter}` : kind;
      stage.sprites.push({
        x,
        y: 0,
        z: back + 0.9 + hash(i, 9) * 0.6,
        art: stage.art.add(`kv-${name}`, () => paintProp(name)),
      });
    }
    const place = at(HERO_X);
    hero = { x: place.x, y: 0, z: place.z, art: foeArt('rat'), fps: 1.3 };
    stage.sprites.push(hero);
    stage.patches.push({
      x: place.x,
      z: place.z,
      rx: 0.8,
      rz: 0.35,
      color: [0.02, 0.01, 0.05, 0.5],
    });
    lantern = { x: 0, y: 1, z: 0, radius: 5, color: [1.4, 0.8, 0.35], always: true };
    stage.lamps.push(lantern);
    // Enemies stay readable in the dark.
    const front = at(0.68);
    stage.lamps.push({
      ...front,
      y: 1.4,
      z: front.z + 1.4,
      radius: 5,
      color: [0.62, 0.5, 0.42],
      always: true,
    });
    halo = { x: 0, y: 1, z: 0, radius: 1.4, color: [1, 0.62, 0.22], power: 0.55 };
    stage.glows.push(halo);
    if (state.prop) {
      const { prop } = state;
      const spot = at(PROP_X);
      const warm = prop === 'fire' || prop === 'furnace';
      const art = stage.art.add(`kv-${prop}`, () => paintProp(prop), propFrames(prop));
      stage.sprites.push({ ...spot, y: 0, art, fps: warm ? 5 : 1.5 });
      stage.lamps.push({
        ...spot,
        y: 1.2,
        z: spot.z + 0.6,
        radius: warm ? 7 : 4,
        color: warm ? [1.7, 0.8, 0.3] : [1.2, 0.8, 0.45],
        always: true,
      });
    }
    people();
    stage.setWater(state.chapter === 1);
    await stage.paintGround({
      width: wide * 2 + 6,
      depth: 36,
      centerZ: back + 15,
      base: mood.floor,
      seed: 31 + state.chapter,
      layers:
        state.chapter === 1
          ? [
              {
                kind: 'water',
                inside: ellipse(wide * 0.5, back + 2.2, 4, 0.7),
                rough: 0.3,
                clean: true,
              },
              {
                kind: 'water',
                inside: ellipse(-wide * 0.45, back + 1.9, 3, 0.6),
                rough: 0.3,
                clean: true,
              },
            ]
          : [],
    });
    stage.changed(true);
  }

  const name = () => `${state.chapter}:${state.prop}:${Math.round(free.w)}:${Math.round(free.h)}`;
  function frame() {
    unit =
      texel(
        free.w,
        free.h,
        state.foes.map((f) => f.id),
      ) * T;
    stage.mistiness = 0.25;
    stage.shadowReach = 12;
    stage.frame({ width: free.w / unit, depth: 6, height: 5, pitch: 0.36, unit });
  }

  stage.setFrameLimit(stage.still ? 0 : 20);
  frame();
  return {
    update(next) {
      const zoom = next.foes.map((f) => f.id).join() !== state.foes.map((f) => f.id).join();
      state = next;
      if (zoom && !next.foes.length && name() === built) return people();
      if (zoom) {
        const old = unit;
        frame();
        if (old !== unit) built = '';
      }
      if (name() === built) return people();
      built = name();
      void build();
    },
    async layout(now) {
      free = { w: Math.max(80, now.w), h: Math.max(60, now.h) };
      frame();
      built = name();
      await build();
    },
  };
};
