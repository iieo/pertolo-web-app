import type { Seat } from '../../types';
import { dot, frame, noise, paint, Pixels, sprite } from '../../kit/pixels';
import { FLOOR, GOAL, MARK, OUTLINE, PAWN, WALL } from './colors';
import { SIZE, type Wall } from './engine';

export const CELL = 12;
export const PITCH = 16;
export const EDGE = 5;
export const BOARD = SIZE * PITCH - (PITCH - CELL) + 2 * EDGE;
const LONG = 2 * CELL + (PITCH - CELL);
const THICK = 6;

/** `seat` is who sits at the lower edge. */
export function squareXY(square: number, seat: Seat): [number, number] {
  const row = Math.floor(square / SIZE);
  const col = square % SIZE;
  const across = seat === 1 ? SIZE - 1 - col : col;
  const down = seat === 1 ? row : SIZE - 1 - row;
  return [EDGE + across * PITCH, EDGE + down * PITCH];
}

/** Middle of the corner a wall is built on. */
export function cornerXY({ row, col }: Pick<Wall, 'row' | 'col'>, seat: Seat): [number, number] {
  const across = seat === 1 ? SIZE - 2 - col : col;
  const down = seat === 1 ? row : SIZE - 2 - row;
  return [EDGE + (across + 1) * PITCH - 2, EDGE + (down + 1) * PITCH - 2];
}

/** The corner closest to a point of the drawing. */
export function cornerAt(x: number, y: number, seat: Seat): Pick<Wall, 'row' | 'col'> {
  const index = (value: number) =>
    Math.min(SIZE - 2, Math.max(0, Math.round((value + 2 - EDGE) / PITCH) - 1));
  const across = index(x);
  const down = index(y);
  return seat === 1 ? { row: down, col: SIZE - 2 - across } : { row: SIZE - 2 - down, col: across };
}

const paintFloor = (bottom: Seat) =>
  paint(BOARD, BOARD, (x, y) => {
    const edge = Math.min(x, y, BOARD - 1 - x, BOARD - 1 - y);
    if (edge === 0) return OUTLINE;
    const inX = x - EDGE;
    const inY = y - EDGE;
    const across = Math.floor(inX / PITCH);
    const down = Math.floor(inY / PITCH);
    const cx = inX - across * PITCH;
    const cy = inY - down * PITCH;
    const outside = across < 0 || down < 0 || across >= SIZE || down >= SIZE;
    if (outside || cx >= CELL || cy >= CELL) {
      return noise(x, y, 5) < 0.15 ? FLOOR.jointDark : FLOOR.joint;
    }
    const top: Seat = bottom === 0 ? 1 : 0;
    // The far row is the goal of the person at the lower edge.
    const goal = down === 0 ? bottom : down === SIZE - 1 ? top : null;
    const tone = goal === null ? FLOOR : GOAL[goal];
    if (goal !== null) {
      const dx = Math.abs(cx - 5.5);
      const dy = Math.abs(cy - 5.5);
      if (goal === 0 ? Math.hypot(dx, dy) < 2.3 : dx + dy <= 3) return GOAL[goal].mark;
    }
    if (cy === CELL - 1 || cx === CELL - 1) return tone.dark;
    if (cy === 0 || cx === 0) return tone.light;
    const speck = noise(x, y, 9);
    return speck < 0.05 ? tone.dark : speck > 0.96 ? tone.light : tone.stone;
  });
const floors = [paintFloor(0), paintFloor(1)] as const;

export function Floor({ bottom }: { bottom: Seat }) {
  return <Pixels layers={floors[bottom]} />;
}

const pawns = [
  sprite(
    [
      '...####...',
      '..#++oo#..',
      '.#+oooo-#.',
      '.#+ooo--#.',
      '..#oo--#..',
      '..######..',
      '..#+oo-#..',
      '.#+oooo-#.',
      '#+oooooo-#',
      '##########',
    ],
    PAWN[0],
  ),
  sprite(
    [
      '....##....',
      '...#++#...',
      '..#+oo-#..',
      '.#+oooo-#.',
      '..#oo--#..',
      '...#--#...',
      '..######..',
      '.#+oooo-#.',
      '#+oooooo-#',
      '##########',
    ],
    PAWN[1],
  ),
] as const;

export function Pawn({ seat }: { seat: Seat }) {
  return <Pixels layers={pawns[seat]} transform="translate(1 1)" />;
}

type Look = keyof typeof WALL;

const paintWall = (look: Look, dir: Wall['dir']) => {
  const { edge, brick, light, mortar } = WALL[look];
  const colorAt = (along: number, across: number) => {
    if (along === 0 || across === 0 || along === LONG - 1 || across === THICK - 1) return edge;
    // Stripes for a place that does not work, so that it does not depend on the colour alone.
    if (look === 'bad') return (along + across) % 5 < 2 ? mortar : brick;
    if ((along + (across > 2 ? 3 : 0)) % 7 === 0) return mortar;
    return across === 1 ? light : brick;
  };
  return dir === 'h'
    ? paint(LONG, THICK, (x, y) => colorAt(x, y))
    : paint(THICK, LONG, (x, y) => colorAt(y, x));
};
const wallLayers = Object.fromEntries(
  (Object.keys(WALL) as Look[]).map((look) => [
    look,
    { h: paintWall(look, 'h'), v: paintWall(look, 'v') },
  ]),
) as Record<Look, Record<Wall['dir'], ReturnType<typeof paint>>>;

export function WallArt({ wall, seat, look }: { wall: Wall; seat: Seat; look: Look }) {
  const [x, y] = cornerXY(wall, seat);
  const [w, h] = wall.dir === 'h' ? [LONG, THICK] : [THICK, LONG];
  return (
    <Pixels
      layers={wallLayers[look][wall.dir]}
      transform={`translate(${x - w / 2} ${y - h / 2})`}
    />
  );
}

const targetLayers = dot(6, MARK, OUTLINE);
export function Target() {
  return <Pixels layers={targetLayers} transform="translate(3 3)" />;
}

const lastLayers = frame(CELL, MARK);
export function LastFrame() {
  return <Pixels layers={lastLayers} />;
}

export function Illustration() {
  const walls: readonly Wall[] = [
    { row: 5, col: 3, dir: 'h' },
    { row: 6, col: 5, dir: 'v' },
    { row: 6, col: 1, dir: 'h' },
  ];
  const at = (square: number) => `translate(${squareXY(square, 0).join(' ')})`;
  return (
    <svg
      aria-hidden
      viewBox={`${EDGE + PITCH - 2} 0 ${7 * PITCH} ${5 * PITCH}`}
      className="mx-auto block w-full max-w-72"
    >
      <Floor bottom={0} />
      <g transform={at(5 * 9 + 4)}>
        <Pawn seat={0} />
      </g>
      <g transform={at(7 * 9 + 4)}>
        <Pawn seat={1} />
      </g>
      {[5 * 9 + 3, 5 * 9 + 5].map((square) => (
        <g key={square} transform={at(square)}>
          <Target />
        </g>
      ))}
      {walls.map((wall, i) => (
        <WallArt key={i} wall={wall} seat={0} look="built" />
      ))}
    </svg>
  );
}
