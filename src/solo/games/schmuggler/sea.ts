import { type Level, newWorld, wayTime, type World } from './engine';

/** The level on screen. It changes in place, React only gets to see what it has to show. */
export interface Sea {
  level: Level;
  world: World;
  path: { x: number; y: number }[];
  tries: number;
  /** Tenths of a second lost in failed tries, only counted on trips. */
  lost: number;
  back: number;
}

const failed = ({ world, tries, lost }: Sea) => ({
  tries: world.began === null ? tries : tries + 1,
  lost: lost + tenthsOf(world),
});

/** What is saved. A failed try counts at once, not only when the boat is back at the start. */
export const countsOf = (sea: Sea) =>
  sea.world.state === 'caught' ? failed(sea) : { tries: sea.tries, lost: sea.lost };

export function restart(sea: Sea) {
  Object.assign(sea, failed(sea));
  sea.world = newWorld(sea.level);
  sea.path = [];
  sea.back = 0;
}
export const tenthsOf = (world: World) => Math.round(wayTime(world) * 10);

export function steerAlong(sea: Sea): { x: number; y: number } {
  const { world, path } = sea;
  while (path.length > 0) {
    const [dx, dy] = [path[0]!.x - world.x, path[0]!.y - world.y];
    const d = Math.hypot(dx, dy);
    if (d < (path.length > 1 ? 0.14 : 0.1)) {
      path.shift();
      continue;
    }
    const pull = path.length > 1 ? 1 : Math.min(1, d * 3);
    return { x: (dx / d) * pull, y: (dy / d) * pull };
  }
  return { x: 0, y: 0 };
}

export function sailTo(sea: Sea, path: Sea['path']) {
  sea.path = path;
}

/** Counts the moment after being caught. */
export function waitBack(sea: Sea, dt: number): number {
  sea.back += dt;
  return sea.back;
}
