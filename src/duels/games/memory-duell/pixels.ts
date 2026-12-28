/** Draws small pictures from simple shapes on a grid of 24 x 24 pixels. */

export const GRID = 24;

type Point = readonly [number, number];

export type Shape =
  /** Ellipse: centre, radii. */
  | readonly ['oval', number, number, number, number, string]
  | readonly ['poly', readonly Point[], string]
  /** Line of the given thickness through the points. */
  | readonly ['line', readonly Point[], number, string]
  /** Rows of single pixels, drawn after the outline. */
  | readonly ['dots', readonly Point[], string]
  /** Same, but only where the animal is already. For stripes and bellies. */
  | readonly ['paint', Shape];

function inside(points: readonly Point[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i]!;
    const [bx, by] = points[j]!;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

function nearLine(points: readonly Point[], x: number, y: number, reach: number): boolean {
  return points.slice(1).some(([bx, by], i) => {
    const [ax, ay] = points[i]!;
    const length = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
    const along = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length));
    return Math.hypot(x - ax - along * (bx - ax), y - ay - along * (by - ay)) <= reach;
  });
}

function covers(shape: Shape, x: number, y: number): boolean {
  switch (shape[0]) {
    case 'oval':
      return ((x - shape[1]) / shape[3]) ** 2 + ((y - shape[2]) / shape[4]) ** 2 <= 1;
    case 'poly':
      return inside(shape[1], x, y);
    case 'line':
      return nearLine(shape[1], x, y, shape[2] / 2);
    case 'dots':
      return shape[1].some(([px, py]) => px === Math.floor(x) && py === Math.floor(y));
    case 'paint':
      return covers(shape[1], x, y);
  }
}

function colorOf(shape: Shape): string {
  return shape[0] === 'paint' ? colorOf(shape[1]) : (shape[shape.length - 1] as string);
}

function mixed(color: string, target: string, share: number): string {
  const part = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2]
    .map((i) => Math.round(part(color, i) * (1 - share) + part(target, i) * share))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`;
}

export interface Layer {
  color: string;
  path: string;
}

/**
 * Turns shapes into one path per colour: with a dark outline, warm light on upper edges and cool
 * shadow on lower ones.
 */
export function render(shapes: readonly Shape[], outline: string): Layer[] {
  const cells: (string | null)[] = Array.from({ length: GRID * GRID }, () => null);
  const at = (x: number, y: number) =>
    x < 0 || y < 0 || x >= GRID || y >= GRID ? null : (cells[y * GRID + x] ?? null);

  const draw = (list: readonly Shape[]) => {
    for (const shape of list) {
      for (let y = 0; y < GRID; y++) {
        for (let x = 0; x < GRID; x++) {
          if (!covers(shape, x + 0.5, y + 0.5)) continue;
          if (shape[0] === 'paint' && at(x, y) === null) continue;
          cells[y * GRID + x] = colorOf(shape);
        }
      }
    }
  };

  draw(shapes.filter((shape) => shape[0] !== 'dots'));
  const flat = [...cells];
  const filled = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < GRID && y < GRID && flat[y * GRID + x] !== null;
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const color = flat[y * GRID + x] ?? null;
      if (color !== null) {
        if (!filled(x, y - 1)) cells[y * GRID + x] = mixed(color, '#FFE9B8', 0.38);
        else if (!filled(x, y + 1) || !filled(x, y + 2)) {
          cells[y * GRID + x] = mixed(color, '#3B2A55', 0.32);
        }
      } else if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) {
        cells[y * GRID + x] = outline;
      }
    }
  }
  draw(shapes.filter((shape) => shape[0] === 'dots'));

  const paths = new Map<string, string>();
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; ) {
      const color = at(x, y);
      let end = x + 1;
      while (end < GRID && at(end, y) === color) end++;
      if (color !== null) {
        paths.set(color, `${paths.get(color) ?? ''}M${x} ${y}h${end - x}v1h${x - end}z`);
      }
      x = end;
    }
  }
  return [...paths].map(([color, path]) => ({ color, path }));
}
