import type { FishId, Reach } from './data';

/** Where rod, line, float and fish are. Shared by the 3D scene and the flat picture. */

export interface View {
  mode: 'idle' | 'wait' | 'bite' | 'fight' | 'jump';
  reach: Reach;
  fish: FishId | null;
  /** Centimetres. */
  size: number;
  /** 1 far away to 0 at the shore. */
  left: number;
  tension: number;
  pulling: boolean;
  /** Seconds since the mode began. */
  age: number;
}
export const quietView = (reach: Reach): View => ({
  mode: 'idle',
  reach,
  fish: null,
  size: 20,
  left: 1,
  tension: 0,
  pulling: false,
  age: 0,
});

/** The angler stands at the end of the jetty. */
export const ANGLER = { x: -1.5, y: 0.18, z: 1.35 } as const;
export const SEA = -0.3;
const FLOATS = [
  { x: 1.3, z: 2.3 },
  { x: 1.7, z: 3.6 },
  { x: 1.9, z: 4.9 },
] as const;

export interface Spot3 {
  x: number;
  y: number;
  z: number;
}
export interface Pose {
  rod: Spot3[];
  line: Spot3[];
  float: (Spot3 & { tilt: number }) | null;
  rings: (Spot3 & { size: number; strength: number })[];
  /** Shadow in the water. */
  shade: (Spot3 & { long: number }) | null;
  drops: Spot3[];
  /** 0 to 1 while the fish leaps out of the water. */
  leap: (Spot3 & { turn: number }) | null;
}

const mix = (a: Spot3, b: Spot3, t: number): Spot3 => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  z: a.z + (b.z - a.z) * t,
});

export const JUMP = 1.1;

export function poseOf(view: View, time: number): Pose {
  const { mode, reach } = view;
  const goal = FLOATS[reach];
  const hand: Spot3 = { x: ANGLER.x + 0.42, y: ANGLER.y + 1.02, z: ANGLER.z + 0.08 };
  const bend = mode === 'fight' ? Math.min(1.1, view.tension) : 0.06;
  const swing =
    mode === 'wait' && view.age < 0.45 ? Math.sin((view.age / 0.45) * Math.PI) * 0.9 : 0;
  const rod: Spot3[] = [];
  const parts = 22;
  for (let i = 0; i <= parts; i++) {
    const t = i / parts;
    const curve = bend * t * t;
    rod.push({
      x: hand.x + t * (1.55 - swing * 1.3) - curve * 0.1,
      y: hand.y + t * (1.75 + swing * 0.3) - curve * 1.15,
      z: hand.z + t * 0.35 + curve * 0.35,
    });
  }
  const tip = rod.at(-1)!;
  const pose: Pose = { rod, line: [], float: null, rings: [], shade: null, drops: [], leap: null };

  let end: Spot3;
  let slack = 0.5;
  if (mode === 'idle') {
    end = { x: tip.x + 0.05, y: tip.y - 1.05, z: tip.z };
    slack = 0;
    pose.float = { ...end, tilt: Math.sin(time * 1.4) * 0.12 };
  } else if (mode === 'wait' || mode === 'bite') {
    const at: Spot3 = { x: goal.x, y: SEA, z: goal.z };
    const fly = mode === 'wait' ? Math.min(1, view.age / 0.7) : 1;
    end = mix(tip, at, fly);
    end.y += Math.sin(fly * Math.PI) * 1.2;
    if (fly < 1) slack = 0.1;
    else {
      const dip = mode === 'bite' ? -0.16 + Math.sin(time * 9) * 0.07 : Math.sin(time * 1.9) * 0.03;
      end.y = SEA + dip;
      const beat = mode === 'bite' ? 1.6 : 0.4;
      for (let i = 0; i < (mode === 'bite' ? 3 : 2); i++) {
        const t = (time * beat + i / 2) % 1;
        pose.rings.push({
          x: at.x,
          y: SEA + 0.03,
          z: at.z,
          size: 0.18 + t * (mode === 'bite' ? 0.95 : 0.6),
          strength: (1 - t) * (mode === 'bite' ? 0.9 : 0.4),
        });
      }
      if (mode === 'bite')
        pose.shade = {
          x: at.x + 0.25 + Math.sin(time * 3) * 0.15,
          y: SEA,
          z: at.z + 0.25,
          long: lengthOf(view.size),
        };
    }
    pose.float = { ...end, tilt: mode === 'bite' ? 0.35 : Math.sin(time * 1.5) * 0.1 };
  } else {
    const near = { x: ANGLER.x + 2, z: ANGLER.z + 0.55 };
    const wild = view.pulling ? 1.25 : 0.5;
    const speed = view.pulling ? 2.6 : 1.1;
    const at: Spot3 = {
      x: near.x + (goal.x - near.x + 0.5) * view.left + Math.sin(time * speed) * wild,
      y: SEA,
      z: near.z + (goal.z - near.z) * view.left + Math.cos(time * speed * 0.7) * wild * 0.3,
    };
    if (mode === 'fight') {
      end = at;
      slack = Math.max(0, 0.42 - view.tension * 0.4);
      pose.shade = { ...at, z: at.z + 0.2, long: lengthOf(view.size) };
      const n = view.pulling ? 9 : 3;
      for (let i = 0; i < n; i++) {
        const t = (time * (view.pulling ? 1.9 : 1) + i / n) % 1;
        const a = i * 2.4;
        pose.drops.push({
          x: at.x + Math.sin(a) * t * (view.pulling ? 0.8 : 0.35),
          y: SEA + 0.05 + Math.sin(t * Math.PI) * (view.pulling ? 0.75 : 0.22),
          z: at.z + Math.cos(a) * t * 0.35,
        });
      }
      for (let i = 0; i < 2; i++) {
        const t = (time * 1.3 + i / 2) % 1;
        pose.rings.push({ ...at, y: SEA + 0.03, size: 0.2 + t * 1.1, strength: (1 - t) * 0.7 });
      }
    } else {
      const t = Math.min(1, view.age / JUMP);
      const from = { x: near.x, y: SEA, z: near.z };
      end = {
        x: from.x - t * 0.5,
        y: from.y + Math.sin(t * Math.PI * 0.72) * 2.5,
        z: from.z,
      };
      slack = 0.05;
      pose.leap = { ...end, turn: 0.9 - t * 1.5 };
      pose.rings.push({ ...from, y: SEA + 0.03, size: 0.3 + t * 1.6, strength: 1 - t });
      for (let i = 0; i < 10; i++) {
        const a = i * 2.1;
        pose.drops.push({
          x: from.x + Math.sin(a) * t * 1.3,
          y: Math.max(SEA, SEA + Math.sin(t * Math.PI) * (0.7 + (i % 3) * 0.4)),
          z: from.z + Math.cos(a) * t * 0.5,
        });
      }
    }
  }
  const far = Math.hypot(end.x - tip.x, end.y - tip.y, end.z - tip.z);
  const steps = Math.min(64, Math.max(6, Math.round(far * 11)));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const p = mix(tip, end, t);
    p.y -= Math.sin(t * Math.PI) * slack;
    pose.line.push(p);
  }
  return pose;
}

/** Units that a fish is long in the picture. Small ones stay visible, big ones fit in. */
export const lengthOf = (cm: number) => Math.min(3.1, 0.55 + Math.sqrt(cm) * 0.17);

/** Carries the newest view from the game to whatever paints it, without React in between. */
export interface Eye {
  readonly view: View;
  set: (change: Partial<View>) => void;
  /** Paints again, for pictures that stand still. */
  show: () => void;
  watch: (painter: () => void) => () => void;
}
export function createEye(reach: Reach): Eye {
  const view = quietView(reach);
  const painters = new Set<() => void>();
  return {
    view,
    set: (change) => void Object.assign(view, change),
    show: () => painters.forEach((paint) => paint()),
    watch(painter) {
      painters.add(painter);
      return () => void painters.delete(painter);
    },
  };
}
