import { FLOATS, foeSize } from './art/foes';
import { eventDef } from './data/events';
import type { FoeId } from './data/foes';
import type { HeroId } from './data/types';
import type { Run } from './engine';
import type { Fight } from './fight';

export interface ActorView {
  key: number;
  id: FoeId;
  /** Does something right now. */
  acts: boolean;
  /** Was just hit. */
  hurt: boolean;
  marked: boolean;
}
/** Everything the picture shows. The three.js scene and the flat one draw the same. */
export interface VaultView {
  chapter: number;
  hero: HeroId;
  heroHurt: boolean;
  /** 0 to 10. */
  light: number;
  /** What stands in the room when nobody fights. */
  prop: string | null;
  foes: readonly ActorView[];
}

export function viewOf(
  run: Run,
  fight: Fight | null,
  more: {
    acting: number | null;
    hurt: readonly number[];
    heroHurt: boolean;
    target: number | null;
  },
): VaultView {
  const { phase } = run;
  return {
    chapter: run.chapter,
    hero: run.hero,
    heroHurt: more.heroHurt,
    light: fight ? fight.light : 5,
    prop:
      phase.k === 'camp'
        ? 'fire'
        : phase.k === 'trader'
          ? 'mouse'
          : phase.k === 'event'
            ? eventDef(phase.id).art
            : phase.k === 'reward' && phase.boss
              ? 'treasure'
              : null,
    foes: (fight?.foes ?? []).map((foe) => ({
      key: foe.key,
      id: foe.id,
      acts: more.acting === foe.key,
      hurt: more.hurt.includes(foe.key),
      marked: more.target === foe.key || more.target === -1,
    })),
  };
}

/** Where everybody stands, as parts of the picture. The same for the scenes and the signs above. */
export const FLOOR = 0.8;
export const HERO_X = 0.13;
export const PROP_X = 0.66;
export const slotX = (count: number, i: number): number =>
  ([[0.66], [0.49, 0.81], [0.4, 0.63, 0.87]][Math.max(1, Math.min(3, count)) - 1] ?? [])[i] ?? 0.66;
export const slotWidth = (count: number) => (count === 1 ? 0.6 : count === 2 ? 0.32 : 0.235);

/** CSS pixels for one texel. */
export function texel(w: number, h: number, ids: readonly FoeId[]): number {
  const tall = Math.max(44, ...ids.map((id) => foeSize(id).h + (FLOATS.has(id) ? HOVER : 0)));
  const wide = Math.max(40, ...ids.map((id) => foeSize(id).w));
  const byHeight = (h * FLOOR - 58) / tall;
  const byWidth = (w * slotWidth(ids.length)) / wide;
  return Math.max(0.8, Math.min(3.2, byHeight, byWidth, w / 178));
}
/** Texels between the floor and somebody who flies. */
export const HOVER = 7;
