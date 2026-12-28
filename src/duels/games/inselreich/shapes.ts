import { pixelPath } from '../../kit/pixel-path';
import { CENTRES, GROUPS, islandOf, MAP_ROWS, MAP_SIZE, regionAt, REGIONS, SEA_LINKS } from './map';

/** Everything that is drawn from the map, worked out once. One unit is one square of the map. */

const letter = (region: number) => String.fromCharCode(97 + region);

export const REGION_PATHS = Array.from({ length: REGIONS }, (_, i) =>
  pixelPath(MAP_ROWS, letter(i)),
);

export const LAND_PATH = pixelPath(
  MAP_ROWS.map((row) => row.replace(/[a-p]/g, 'x')),
  'x',
);

/** Upper edge of the land in each region, where the light falls. */
export const LIGHT_PATHS = Array.from({ length: REGIONS }, (_, i) =>
  pixelPath(
    MAP_ROWS.map((row, y) =>
      [...row]
        .map((sign, x) => (sign === letter(i) && regionAt(x, y - 1) !== i ? 'x' : '.'))
        .join(''),
    ),
    'x',
  ),
);

/** Lines around every square of a region that touches something else. */
function edges(inside: (x: number, y: number) => boolean): string {
  const parts: string[] = [];
  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      if (!inside(x, y)) continue;
      if (!inside(x, y - 1)) parts.push(`M${x} ${y}h1`);
      if (!inside(x, y + 1)) parts.push(`M${x} ${y + 1}h1`);
      if (!inside(x - 1, y)) parts.push(`M${x} ${y}v1`);
      if (!inside(x + 1, y)) parts.push(`M${x + 1} ${y}v1`);
    }
  }
  return parts.join('');
}

export const REGION_EDGES = Array.from({ length: REGIONS }, (_, i) =>
  edges((x, y) => regionAt(x, y) === i),
);

export const COAST = edges((x, y) => regionAt(x, y) !== null);

/** Wooden bridges over the sea, from coast to coast and a little further. */
export const BRIDGES = SEA_LINKS.map(([a, b]) => {
  const [ax, ay] = CENTRES[a]!;
  const [bx, by] = CENTRES[b]!;
  const steps = 200;
  const at = (i: number): [number, number] => [
    ax + 0.5 + ((bx - ax) * i) / steps,
    ay + 0.5 + ((by - ay) * i) / steps,
  ];
  const wet = Array.from({ length: steps }, (_, i) => i).filter((i) => {
    const [x, y] = at(i);
    return regionAt(Math.floor(x), Math.floor(y)) === null;
  });
  const [x1, y1] = at(wet[0]! - 5);
  const [x2, y2] = at(wet.at(-1)! + 5);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
});

/** Middle of each island, where the sign for the bonus stands. */
export const ISLAND_CENTRES = Array.from({ length: GROUPS }, (_, island) => {
  const own = CENTRES.filter((_centre, i) => islandOf(i) === island);
  const mean = (axis: 0 | 1) =>
    Math.round(own.reduce((sum, centre) => sum + centre[axis], 0) / own.length);
  return [mean(0), mean(1)] as const;
});

/** Trees, palms, rocks and flowers, one kind for each island. */
const STAMPS: readonly (readonly string[])[] = [
  ['.ooo.', 'ollgo', 'olggo', 'ogggo', '.oto.', '.oto.'],
  ['.g.g.', 'ggggg', 'g.tgg', '..t..', '..t..', '.yyy.'],
  ['..o..', '.owo.', '.owko', 'owkko', 'okkko', 'ooooo'],
  ['.p...', 'pyp..', '.p.r.', '.grgr', '..gr.', '..g..'],
];

/** Free space around the troops, from the middle of a stamp. */
const MARKER = 6;

function placeStamps(): { island: number; x: number; y: number }[] {
  const placed: { island: number; x: number; y: number }[] = [];
  for (let region = 0; region < REGIONS; region++) {
    const island = islandOf(region);
    const stamp = STAMPS[island]!;
    const spots: { x: number; y: number; order: number }[] = [];
    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const fits = stamp.every((row, j) =>
          [...row].every((_, i) => regionAt(x + i, y + j) === region),
        );
        // Any fixed order that looks random.
        if (fits) spots.push({ x, y, order: (x * 7919 + y * 104729) % 997 });
      }
    }
    spots.sort((a, b) => a.order - b.order);
    let count = 0;
    for (const { x, y } of spots) {
      const near = (cx: number, cy: number, r: number) =>
        Math.hypot(cx - (x + 2.5), cy - (y + 3)) < r;
      if (count === 3) break;
      if (CENTRES.some(([cx, cy]) => near(cx + 0.5, cy + 0.5, MARKER))) continue;
      if (near(...ISLAND_CENTRES[island]!, 4.5)) continue;
      if (placed.some((other) => near(other.x + 2.5, other.y + 3, 5.5))) continue;
      placed.push({ island, x, y });
      count++;
    }
  }
  return placed;
}

/** One path per colour for all of them together. */
export const PROP_PATHS: readonly (readonly [string, string])[] = (() => {
  const paths = new Map<string, string>();
  for (const { island, x, y } of placeStamps()) {
    const stamp = STAMPS[island]!;
    for (const sign of new Set(stamp.join('').replaceAll('.', ''))) {
      paths.set(sign, (paths.get(sign) ?? '') + pixelPath(stamp, sign, 1, x, y));
    }
  }
  return [...paths];
})();

/** Rows of the 4 by 4 arrangement for the arrow keys. */
export const gridPlace = (region: number): readonly [number, number] => {
  const island = islandOf(region);
  const inner = region % 4;
  return [
    Math.floor(island / 2) * 2 + Math.floor(inner / 2),
    (island % 2) * 2 + (inner % 2),
  ] as const;
};
