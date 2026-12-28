import { corners, dot, frame, grain, paint, Pixels, sprite } from '../../kit/pixels';
import { BOARD_COLORS, MARK, OUTLINE, PIECES } from './colors';
import { type Kind, kindOf, type Side, sideOf } from './rules';

export const CELL = 16;
export const EDGE = 2;
export const BOARD = 8 * CELL + 2 * EDGE;

const DRAWINGS: Record<Kind, readonly string[]> = {
  p: [
    '................',
    '................',
    '................',
    '......####......',
    '.....#+oo-#.....',
    '.....#+oo-#.....',
    '.....#ooo-#.....',
    '....########....',
    '....#+oooo-#....',
    '.....######.....',
    '......#oo#......',
    '.....#+oo-#.....',
    '....#+oooo-#....',
    '...#+oooooo-#...',
    '...##########...',
    '................',
  ],
  r: [
    '................',
    '..###..##..###..',
    '..#+###oo###-#..',
    '..#+oooooooo-#..',
    '..############..',
    '....#+oooo-#....',
    '....#+oooo-#....',
    '....#+oooo-#....',
    '....#+oooo-#....',
    '....#+oooo-#....',
    '...##########...',
    '...#+oooooo-#...',
    '..############..',
    '..#+oooooooo-#..',
    '..############..',
    '................',
  ],
  n: [
    '......##.##.....',
    '.....#+##o#.....',
    '....#+oooo##....',
    '...#+oooooo-#...',
    '..#+o#ooooo-#...',
    '..#+oooooooo-#..',
    '.#+ooooo#ooo-#..',
    '.#oo-###.#oo-#..',
    '..###..##ooo-#..',
    '......#+oooo-#..',
    '.....#+ooooo-#..',
    '....#+oooooo-#..',
    '..############..',
    '..#+oooooooo-#..',
    '..############..',
    '................',
  ],
  b: [
    '.......##.......',
    '......#+o#......',
    '.......##.......',
    '......#oo#......',
    '.....#+oo-#.....',
    '....#+oo##-#....',
    '....#+o##o-#....',
    '....#+oooo-#....',
    '.....#+oo-#.....',
    '....########....',
    '.....#+oo-#.....',
    '....#+oooo-#....',
    '...#+oooooo-#...',
    '..#+oooooooo-#..',
    '..############..',
    '................',
  ],
  q: [
    '.......##.......',
    '.##...#+o#...##.',
    '#+o#...##...#+o#',
    '.##...#oo#...##.',
    '.#o#..#oo#..#o#.',
    '.#+o#.#oo#.#o-#.',
    '..#+o##oo##o-#..',
    '..#+oooooooo-#..',
    '...#+oooooo-#...',
    '...##########...',
    '....#+oooo-#....',
    '....#+oooo-#....',
    '...#+oooooo-#...',
    '..#+oooooooo-#..',
    '..############..',
    '................',
  ],
  k: [
    '......####......',
    '....###oo###....',
    '....#oooooo#....',
    '....###oo###....',
    '..#####oo#####..',
    '.#+ooo####ooo-#.',
    '.#+oooo##oooo-#.',
    '.#+oooo##oooo-#.',
    '..#+ooo##ooo-#..',
    '...#+oooooo-#...',
    '...##########...',
    '....#+oooo-#....',
    '...#+oooooo-#...',
    '..#+oooooooo-#..',
    '..############..',
    '................',
  ],
};

const pieceLayers = Object.fromEntries(
  (['w', 'b'] as const).flatMap((side) =>
    (Object.keys(DRAWINGS) as Kind[]).map((kind) => [
      `${side}${kind}`,
      sprite(DRAWINGS[kind], PIECES[side]),
    ]),
  ),
);

/** `piece` is a letter as in the position, upper case is white. Fills a square of 16 by 16. */
export function PieceArt({ piece }: { piece: string }) {
  return <Pixels layers={pieceLayers[`${sideOf(piece)}${kindOf(piece)}`] ?? []} />;
}

export function PieceIcon({
  side,
  kind,
  className,
}: {
  side: Side;
  kind: Kind;
  className?: string;
}) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={className}>
      <PieceArt piece={side === 'w' ? kind.toUpperCase() : kind} />
    </svg>
  );
}

const boardLayers = paint(BOARD, BOARD, (x, y) => {
  const edge = Math.min(x, y, BOARD - 1 - x, BOARD - 1 - y);
  if (edge === 0) return OUTLINE;
  if (edge === 1) return BOARD_COLORS.frame;
  const col = Math.floor((x - EDGE) / CELL);
  const row = Math.floor((y - EDGE) / CELL);
  const isDark = (row + col) % 2 === 1;
  return grain(x, y, isDark ? BOARD_COLORS.dark : BOARD_COLORS.light, 30 + row * 8 + col);
});

export function BoardArt() {
  return <Pixels layers={boardLayers} />;
}

const targetLayers = dot(6, MARK.target, OUTLINE);
export function Target() {
  return <Pixels layers={targetLayers} transform="translate(5 5)" />;
}

const cornerLayers = {
  select: corners(16, MARK.select, OUTLINE),
  capture: corners(16, MARK.capture, OUTLINE),
};
export function Corners({ kind }: { kind: keyof typeof cornerLayers }) {
  return <Pixels layers={cornerLayers[kind]} />;
}

const lastLayers = frame(16, MARK.last);
export function LastFrame() {
  return <Pixels layers={lastLayers} />;
}

/** Striped, so that it does not depend on the colour alone. */
const checkLayers = paint(16, 16, (x, y) => ((x + y) % 4 < 2 ? MARK.check : null));
export function CheckGround() {
  return <Pixels layers={checkLayers} />;
}

export function Illustration() {
  const at = (col: number, row: number) => `translate(${EDGE + col * CELL} ${EDGE + row * CELL})`;
  const pieces: readonly (readonly [string, number, number])[] = [
    ['r', 0, 0],
    ['k', 4, 0],
    ['p', 5, 1],
    ['p', 6, 1],
    ['n', 2, 2],
    ['Q', 4, 3],
    ['P', 3, 3],
    ['K', 1, 3],
  ];
  return (
    <svg
      aria-hidden
      viewBox={`${EDGE} ${EDGE} ${7 * CELL} ${4 * CELL}`}
      className="mx-auto block w-full max-w-80"
    >
      <BoardArt />
      <g transform={at(4, 0)}>
        <CheckGround />
      </g>
      {pieces.map(([piece, col, row]) => (
        <g key={`${col}${row}`} transform={at(col, row)}>
          <PieceArt piece={piece} />
        </g>
      ))}
      {[1, 2].map((row) => (
        <g key={row} transform={at(4, row)}>
          <Target />
        </g>
      ))}
    </svg>
  );
}
