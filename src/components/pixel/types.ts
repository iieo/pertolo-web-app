/** Free part of the scene in CSS pixels. Controls may cover the rest. */
export interface Inset {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface StageStats {
  fps: number;
  /** Mean time the main thread spends on a frame. */
  cpuMs: number;
  drawCalls: number;
  triangles: number;
  width: number;
  height: number;
  /** 0 is full resolution. */
  level: number;
}

export interface StagePointer {
  phase: 'down' | 'move' | 'up' | 'cancel';
  /** Tells fingers apart. */
  pointerId: number;
  /** Where the pointer meets the ground, in units. */
  x: number;
  z: number;
  /** Thing under the pointer, if it was registered for picking. */
  id: string | null;
}
