import type { Stage } from '../engine/stage';
import type { Inset, ScreenPoint } from '../types';

/** What a lazily loaded scene hands back. */
export interface SceneHandle<S> {
  /** New state from React. */
  update: (state: S) => void;
  /** The free area changed its size. Build again if the layout depends on it. */
  layout?: (free: { w: number; h: number }, inset: Inset) => void | Promise<void>;
  /** Places in CSS pixels where DOM controls should be, by id. */
  anchors?: () => Record<string, ScreenPoint>;
  dispose?: () => void;
}

export type SceneFactory<S> = (stage: Stage, state: S) => SceneHandle<S> | Promise<SceneHandle<S>>;
export interface SceneModule<S> {
  createScene: SceneFactory<S>;
}
