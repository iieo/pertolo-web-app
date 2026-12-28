import { ellipse, path } from '../art/ground';
import { lookFrom, looksFor, paintPerson, paintWolf, PERSON_H, type Pose } from '../art/people';
import { paintGrave, paintSleep } from '../art/things';
import { hash, seedFrom } from '../art/pixels';
import type { Glow, Patch, Sprite } from '../engine/stage';
import { bush, meadow, stones, tree } from '../props/nature';
import {
  barrel,
  belltower,
  campfire,
  fence,
  fireflies,
  house,
  lantern,
  signpost,
  well,
} from '../props/village';
import { planSeats, type SeatPlan } from './seats';
import type { SceneFactory } from './types';

export interface VillagePlayer {
  id: string;
  name: string;
  /** The same seed always gives the same figure. The name is a good seed. */
  seed?: string | number;
  alive?: boolean;
  /** Eyes closed, wrapped in a blanket. */
  asleep?: boolean;
  /** Raises a hand. */
  voted?: boolean;
  highlighted?: boolean;
  /** Colour of the highlight. */
  tone?: 'honey' | 'berry' | 'sky';
  figure?: 'villager' | 'wolf';
}

/**
 * How often the village is drawn. `lively` for scenes and choosing, `quiet` while people talk or
 * sleep, `still` only after a change. A change of the light is always drawn smoothly unless `still`.
 */
export type VillagePace = 'lively' | 'quiet' | 'still';

export interface VillageState {
  players: readonly VillagePlayer[];
  daylight: number;
  pace: VillagePace;
  /** Something lies on top of the village, so it does not have to be drawn. */
  covered: boolean;
}

const FPS: Record<VillagePace, number> = { lively: 20, quiet: 8, still: 0 };

const TONES = { honey: [1, 0.72, 0.2], berry: [1, 0.36, 0.36], sky: [0.6, 0.82, 1] } as const;

interface Figure {
  sprite: Sprite;
  foot: Patch;
  cast: Patch;
  ring: Patch;
  sleep: Sprite;
  glow: Glow;
}

export const createScene: SceneFactory<VillageState> = (stage, first) => {
  let state = first;
  stage.setFrameLimit(FPS[first.pace]);
  stage.setCovered(first.covered);
  let plan: SeatPlan | null = null;
  let figures: Figure[] = [];
  let night = -1;
  let front = 1;
  let seats: { x: number; z: number }[] = [];

  const artFor = (player: VillagePlayer, look: ReturnType<typeof lookFrom>, back: boolean) => {
    if (player.alive === false) {
      const variant = Math.abs(seedFrom(player.seed ?? player.name)) % 6;
      return stage.art.add(`grave-${variant}`, () => paintGrave(variant));
    }
    if (player.figure === 'wolf') return stage.art.add('wolf', paintWolf, 2);
    const pose: Pose = player.asleep ? 'sleep' : player.voted ? 'vote' : 'stand';
    const view = back ? 'back' : 'front';
    return stage.art.add(
      `person-${JSON.stringify(look)}-${view}-${pose}`,
      () => paintPerson(look, view, pose),
      2,
    );
  };

  const dress = () => {
    const { players } = state;
    const looks = looksFor(players.map((p) => p.seed ?? p.name));
    figures.forEach((f, i) => {
      const player = players[i];
      const seat = seats[i];
      if (!player || !seat) return;
      const dead = player.alive === false;
      const lit = player.highlighted === true;
      const tone = TONES[player.tone ?? 'honey'];
      f.sprite.art = artFor(player, looks[i]!, seat.z > front * 0.72);
      f.sprite.fps = dead ? 0 : player.asleep ? 0.55 : 1.1;
      f.sprite.mark = lit ? [...tone, 1] : [0, 0, 0, 0];
      f.sleep.hidden = dead || !player.asleep || player.figure === 'wolf';
      f.ring.hidden = !lit;
      f.ring.color = [...tone, 0.95];
      f.glow.hidden = !lit;
      f.glow.color = tone;
    });
    stage.changed(true);
  };

  const build = (free: { w: number; h: number }) => {
    const count = Math.max(1, state.players.length);
    plan = planSeats(count, free.w, free.h);
    stage.clear();
    stage.frame({
      width: plan.rx * 2,
      depth: plan.rz * 2,
      height: plan.tall,
      pitch: plan.pitch,
      unit: plan.unit,
    });
    // The plan is flat, the camera is not: the seats go exactly below their place on the screen
    seats = plan.seats.map((s) => stage.under(s.px, s.py));
    const rx = Math.max(2, ...seats.map((s) => Math.abs(s.x)));
    const rz = Math.max(2, ...seats.map((s) => -s.z));
    front = Math.max(1.6, ...seats.map((s) => s.z));
    const middle = (front - rz) / 2;
    stage.clearing.set(0, middle, rx + 1.6, (rz + front) / 2 + 1.6);
    stage.shadowReach = Math.max(rx, rz) + 8;

    const corners = [
      stage.unproject(0, 0),
      stage.unproject(1e-3 + stage.size.w, 0),
      stage.unproject(0, stage.size.h),
    ];
    const half = Math.min(24, Math.max(Math.abs(corners[0]!.x), Math.abs(corners[1]!.x)) + 1.5);
    const back = Math.max(-rz - 17, corners[0]!.z - 1);
    const near = Math.min(front + 22, corners[2]!.z + 1.5);
    const area = { x0: -half, x1: half, z0: back, z1: near };

    // Houses stand behind the ring, on wide screens also beside it
    const row = -rz - 4.6;
    const wide = rx > 5.4;
    const plots: { x: number; z: number; r: number }[] = [];
    const plot = (x: number, z: number, r: number) => {
      plots.push({ x, z, r });
      return { x, z };
    };
    const gate = wide ? 5.2 : 3.35;
    house(stage, {
      ...plot(-gate, row, 3.4),
      style: 'timbered',
      roof: 'tileRed',
      shutters: 'tileBlue',
      seed: 1,
      turn: 0.14,
    });
    house(stage, {
      ...plot(gate, row - 0.3, 3.2),
      style: 'boards',
      roof: 'tileMoss',
      shutters: 'berry',
      seed: 2,
      width: 4.4,
      gable: 1.9,
      turn: -0.16,
    });
    plot(0, row - 3.4, 2.2);
    belltower(stage, 0, row - 3.4);
    if (half > 9) {
      const out = Math.max(gate + 6.2, rx + 4.8);
      house(stage, {
        ...plot(-out, row + 1.6, 3.6),
        style: 'boards',
        roof: 'tileBlue',
        seed: 4,
        turn: 0.5,
        width: 4.5,
      });
      house(stage, {
        ...plot(out, row + 1.2, 3.6),
        style: 'timbered',
        roof: 'rust',
        shutters: 'tileMoss',
        seed: 3,
        turn: -0.5,
      });
      if (half > out + 5)
        house(stage, {
          ...plot(-out - 6.4, row - 1, 3.4),
          style: 'stone',
          roof: 'tileRed',
          seed: 6,
          turn: 0.3,
        });
    }

    campfire(
      stage,
      0,
      0,
      Math.min(1.7, Math.max(1, Math.min(rx, front) * 0.34)),
      Math.max(rx, rz) * 1.8,
    );
    if (wide && rz > 3.4) well(stage, rx + 2.9, -rz * 0.4);
    lantern(stage, -Math.min(rx * 0.55, 3), -rz - 1.7);
    lantern(stage, Math.min(rx * 0.55, 3), -rz - 1.7, true);
    lantern(stage, -Math.min(rx + 1.6, half - 1.2), front + 1.7);
    lantern(stage, Math.min(rx + 1.6, half - 1.2), front + 2, true);
    barrel(stage, -gate + 3, row + 2.9);
    barrel(stage, -gate + 3.7, row + 2.6);
    signpost(stage, Math.min(rx * 0.75, 3.6), front + 2.6);

    const roads = [
      path(2, [
        [0, front],
        [0.6, front + 5],
        [-1, near + 2],
      ]),
      path(1.7, [
        [-rx, -rz * 0.2],
        [-rx - 4, 0.6],
        [-half - 2, 1.6],
      ]),
      path(1.7, [
        [rx, rz * 0.2],
        [rx + 4, 1],
        [half + 2, 0],
      ]),
      path(1.5, [
        [-gate, row + 2],
        [-gate * 0.6, -rz],
      ]),
      path(1.5, [
        [gate, row + 2],
        [gate * 0.6, -rz],
      ]),
    ];
    const plaza = ellipse(0, middle, rx + 1.5, (rz + front) / 2 + 1.5);
    const free2 = (x: number, z: number) =>
      plaza(x, z) < -0.35 &&
      roads.every((r) => r(x, z) < -0.2) &&
      plots.every((p) => Math.hypot(x - p.x, z - p.z) > p.r);

    for (let i = 0; i < 44; i++) {
      const x = area.x0 + hash(i, 1, 9) * half * 2;
      const z =
        i % 3 === 0 ? row - 3 - hash(i, 2, 9) * 8 : area.z0 + hash(i, 2, 9) * (near - area.z0);
      const beside = Math.abs(x) > rx + 2.2;
      if (
        !free2(x, z) ||
        (!beside && z > row - 2) ||
        (z > -rz - 1 && z < front && Math.abs(x) < rx + 3)
      )
        continue;
      if (plots.some((p) => Math.abs(x - p.x) < p.r + 0.4 && z > p.z && z < p.z + 5.5)) continue;
      const kind = (['oak', 'pine', 'birch', 'oak', 'rust', 'pine'] as const)[i % 6]!;
      tree(stage, x, z, kind, i, 0.92 + hash(i, 5) * 0.25);
      plots.push({ x, z, r: 1.5 });
    }
    fence(stage, [-half, front + 3.6], [-Math.max(2.4, rx * 0.5), front + 3.6]);
    fence(stage, [Math.max(2.6, rx * 0.55), front + 3.8], [half, front + 3.8]);
    bush(stage, -gate - 2.6, row + 2.6, 1, 'birch', [238, 120, 140]);
    bush(stage, gate + 2.5, row + 2.2, 2);
    stones(stage, rx * 0.6, front + 4.9, 3);
    meadow(stage, area, free2, { count: Math.min(420, half * (near - back) * 0.62) });
    fireflies(
      stage,
      { x0: -Math.min(half, rx + 4), x1: Math.min(half, rx + 4), z0: -rz - 3, z1: front + 5 },
      30,
    );

    figures = state.players.map((player, i) => {
      const seat = seats[i]!;
      const sprite: Sprite = {
        x: seat.x,
        y: 0,
        z: seat.z,
        art: stage.art.add('wolf', paintWolf, 2),
        phase: hash(i, 3) * 2,
        flip: false,
      };
      const away = Math.atan2(seat.z, seat.x);
      const foot: Patch = {
        x: seat.x,
        z: seat.z,
        rx: 0.62,
        rz: 0.34,
        color: [0.06, 0.03, 0.12, 0.5],
      };
      const cast: Patch = {
        x: seat.x + Math.cos(away) * 1.15,
        z: seat.z + Math.sin(away) * 1.15,
        rx: 1.3,
        rz: 0.42,
        turn: away,
        color: [0.05, 0.03, 0.12, 0],
      };
      const ring: Patch = {
        x: seat.x,
        z: seat.z,
        y: 0.03,
        rx: 1.05,
        rz: 0.72,
        kind: 'ring',
        color: [1, 1, 1, 1],
        hidden: true,
      };
      const sleep: Sprite = {
        x: seat.x + 0.72,
        y: 1.5,
        z: seat.z + 0.05,
        art: stage.art.add('sleep', paintSleep),
        sway: 0.12,
        hidden: true,
        scale: 0.8,
      };
      const glow: Glow = {
        x: seat.x,
        y: 0.9,
        z: seat.z,
        radius: 1.8,
        color: [1, 1, 1],
        kind: 'fire',
        power: 0.16,
        hidden: true,
      };
      stage.patches.push(foot, cast, ring);
      stage.sprites.push(sprite, sleep);
      stage.glows.push(glow);
      stage.pickable(player.id, { x: seat.x, y: 0, z: seat.z, height: PERSON_H / 16, width: 1.5 });
      return { sprite, foot, cast, ring, sleep, glow };
    });
    night = -1;
    dress();
    return stage.paintGround({
      width: half * 2,
      depth: near - back,
      centerZ: (near + back) / 2,
      base: 'grass',
      seed: 4,
      layers: [
        ...roads.map((inside) => ({ kind: 'dirt' as const, inside })),
        { kind: 'cobble', inside: plaza, rough: 0.9 },
      ],
    });
  };

  // The fire throws long shadows outward, by day they fade
  const stop = stage.onFrame(() => {
    // A still picture must not depend on how the night came
    if (Math.abs(stage.night - night) < (stage.still ? 1e-9 : 0.02)) return;
    night = stage.night;
    for (const f of figures) f.cast.color = [0.04, 0.025, 0.1, 0.42 * night];
    stage.changed();
  });

  return {
    update(next) {
      const old = state.players;
      const same =
        next.players.length === old.length && next.players.every((p, i) => p.id === old[i]!.id);
      state = next;
      if (!same) void build(stage.free);
      else if (next.players !== old) dress();
      stage.setFrameLimit(FPS[next.pace]);
      if (next.pace === 'still') stage.setDaylight(next.daylight);
      stage.setCovered(next.covered);
    },
    async layout(free) {
      await build(free);
    },
    anchors() {
      const out: Record<string, { x: number; y: number }> = {};
      state.players.forEach((p, i) => {
        const seat = seats[i];
        if (seat) out[p.id] = stage.project(seat.x, 0, seat.z);
      });
      return out;
    },
    dispose() {
      stop();
    },
  };
};
