import type { Seat } from '../../types';
import { MARK, OUTLINE, STONE, WOOD } from './colors';
import { LINES, PLACES } from './engine';
import { corners, disc, dot, grain, paint, Pixels, sprite } from '../../kit/pixels';

/** The board is a grid of 124 by 124 pixels. */
export const BOARD = 124;
export const GAP = 16;
export const EDGE = 14;
/** Less than at the sides, so the letters fit between the lowest stones and the rim. */
export const TOP = 12;

export const pointXY = (at: number): readonly [number, number] => {
  const [col, row] = PLACES[at]!;
  return [EDGE + col * GAP, TOP + row * GAP];
};

const grooves = new Set(
  LINES.flatMap(([a, , c]) => {
    const [x1, y1] = pointXY(a);
    const [x2, y2] = pointXY(c);
    return Array.from({ length: Math.max(x2 - x1, y2 - y1) + 1 }, (_, i) =>
      x1 === x2 ? `${x1},${y1 + i}` : `${x1 + i},${y1}`,
    );
  }),
);
const isGroove = (x: number, y: number) =>
  grooves.has(`${x},${y}`) || grooves.has(`${x - 1},${y}`) || grooves.has(`${x},${y - 1}`);
const isPit = (x: number, y: number) =>
  PLACES.some((_, at) => {
    const [px, py] = pointXY(at);
    return Math.hypot(x - px - 0.5, y - py - 0.5) < 2.6;
  });

const boardLayers = paint(BOARD, BOARD, (x, y) => {
  const edge = Math.min(x, y, BOARD - 1 - x, BOARD - 1 - y);
  const corner = Math.min(x, BOARD - 1 - x) + Math.min(y, BOARD - 1 - y);
  if (corner < 2) return null;
  if (edge === 0 || corner === 2) return OUTLINE;
  if (edge === 1) return x === 1 || y === 1 ? WOOD.rimLight : WOOD.rimDark;
  if (edge === 2) return WOOD.rim;
  if (isPit(x, y) || isGroove(x, y)) return WOOD.groove;
  if (isPit(x, y - 1) || isGroove(x, y - 1)) return WOOD.grooveLight;
  return grain(x, y, WOOD.plank, 3);
});

export function BoardArt() {
  return <Pixels layers={boardLayers} />;
}

const STONE_SIZE = 14;
const stoneLayers = [disc(STONE_SIZE, 0, STONE[0]), disc(STONE_SIZE, 1, STONE[1])] as const;

/** A stone in the middle of 0,0. */
export function Stone({ seat }: { seat: Seat }) {
  return <Pixels layers={stoneLayers[seat]} transform="translate(-6.5 -7.5)" />;
}

const targetLayers = dot(6, MARK.target, OUTLINE);

export function Target() {
  return <Pixels layers={targetLayers} transform="translate(-2.5 -2.5)" />;
}

const selectLayers = corners(20, MARK.select, OUTLINE);
const takeLayers = corners(20, MARK.take, OUTLINE);

export function Corners({ kind }: { kind: 'select' | 'take' }) {
  return (
    <Pixels layers={kind === 'take' ? takeLayers : selectLayers} transform="translate(-9.5 -9.5)" />
  );
}

const ringLayers = paint(18, 18, (x, y) => {
  const d = Math.hypot(x - 8.5, y - 8.5);
  return d <= 8.8 && d > 7.4 ? MARK.mill : null;
});

/** Marks the last move and closed mills. */
export function Ring() {
  return <Pixels layers={ringLayers} transform="translate(-8.5 -8.5)" />;
}

const smallStones = [disc(9, 0, STONE[0]), disc(9, 1, STONE[1])] as const;
const slotLayers = paint(9, 9, (x, y) => {
  const d = Math.hypot(x - 4, y - 4);
  if (d > 4.5) return null;
  return d > 3.4 ? WOOD.rimLight : WOOD.rimDark;
});
const crossLayers = sprite(
  ['r.....r', '.r...r.', '..r.r..', '...r...', '..r.r..', '.r...r.', 'r.....r'],
  { r: '#e8a08f' },
);

/** Nine places: stones in hand, stones on the board (empty) and lost stones (crossed out). */
export function Tray({ seat, hand, lost }: { seat: Seat; hand: number; lost: number }) {
  return (
    <svg aria-hidden viewBox="0 0 91 11" className="block w-full">
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} transform={`translate(${1 + i * 10} 0)`}>
          <Pixels layers={i < hand ? smallStones[seat] : slotLayers} />
          {i >= 9 - lost && <Pixels layers={crossLayers} transform="translate(1 1)" />}
        </g>
      ))}
    </svg>
  );
}

export function Illustration() {
  const own = [0, 1, 2, 12, 19];
  const theirs = [4, 10, 16, 23];
  return (
    <svg aria-hidden viewBox={`0 0 ${BOARD} ${BOARD}`} className="mx-auto block w-full max-w-72">
      <BoardArt />
      {[...own.map((at) => [at, 0] as const), ...theirs.map((at) => [at, 1] as const)].map(
        ([at, seat]) => (
          <g key={at} transform={`translate(${pointXY(at).join(' ')})`}>
            <Stone seat={seat} />
            {at < 3 && <Ring />}
            {at === 16 && <Corners kind="take" />}
          </g>
        ),
      )}
    </svg>
  );
}
