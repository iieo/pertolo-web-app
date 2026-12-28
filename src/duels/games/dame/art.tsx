import type { Seat } from '../../types';
import { corners, disc, dot, frame, grain, paint, Pixels, sprite } from '../../kit/pixels';
import { BOARD_COLORS, CROWN, MARK, OUTLINE, PIECE } from './colors';
import { type Piece, SIZE } from './engine';

export const CELL = 16;
export const EDGE = 7;
export const BOARD = SIZE * CELL + 2 * EDGE;

const boardLayers = paint(BOARD, BOARD, (x, y) => {
  const edge = Math.min(x, y, BOARD - 1 - x, BOARD - 1 - y);
  if (edge === 0) return x === y || x === BOARD - 1 - y ? null : OUTLINE;
  if (edge === 1) return x === 1 || y === 1 ? BOARD_COLORS.frameLight : BOARD_COLORS.frameDark;
  if (edge < EDGE - 1) return grain(x, y, BOARD_COLORS.frame, 2);
  if (edge === EDGE - 1) return OUTLINE;
  const col = Math.floor((x - EDGE) / CELL);
  const row = Math.floor((y - EDGE) / CELL);
  // The lower left square is dark, so row and column add up to an odd number.
  const isDark = (row + col) % 2 === 1;
  return grain(x, y, isDark ? BOARD_COLORS.dark : BOARD_COLORS.light, 10 + row * 8 + col);
});

export function BoardArt() {
  return <Pixels layers={boardLayers} />;
}

const men = [disc(13, 0, PIECE[0]), disc(13, 1, PIECE[1])] as const;

/** The mark of the seat sits in the crown, so kings can be told apart without colours as well. */
const crownRows = (mark: readonly [string, string, string]) => [
  'c...c...c',
  'cc.ccc.cc',
  ...mark,
  'ccccccccc',
];
const crowns = [
  sprite(crownRows(['cccdddccc', 'cccdddccc', 'cccdddccc']), { c: PIECE[0].deep, d: CROWN }),
  sprite(crownRows(['ccccdcccc', 'cccdddccc', 'ccccdcccc']), { c: PIECE[1].deep, d: CROWN }),
] as const;
const plain = ([0, 1] as const).map((seat) =>
  disc(13, seat, { ...PIECE[seat], dark: PIECE[seat].main }),
);

/** A piece for the square with its corner at 0,0. Kings are two discs high and wear a crown. */
export function PieceArt({ seat, king }: Piece) {
  if (!king) return <Pixels layers={men[seat]} transform="translate(1.5 0.5)" />;
  return (
    <>
      <Pixels layers={men[seat]} transform="translate(1.5 1)" />
      <Pixels layers={plain[seat]!} transform="translate(1.5 -2.5)" />
      <Pixels layers={crowns[seat]} transform="translate(3.5 0.5)" />
    </>
  );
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

export function Illustration() {
  const at = (col: number, row: number) => `translate(${EDGE + col * CELL} ${EDGE + row * CELL})`;
  const pieces: readonly (readonly [number, number, Seat, boolean])[] = [
    [5, 0, 1, false],
    [3, 2, 1, false],
    [7, 2, 0, true],
    [2, 3, 0, false],
  ];
  return (
    <svg
      aria-hidden
      viewBox={`${EDGE + CELL} ${EDGE} ${7 * CELL} ${4 * CELL}`}
      className="mx-auto block w-full max-w-80"
    >
      <BoardArt />
      {pieces.map(([col, row, seat, king]) => (
        <g key={`${col}${row}`} transform={at(col, row)}>
          <PieceArt seat={seat} king={king} />
          {seat === 1 && col === 3 && <Corners kind="capture" />}
          {col === 2 && <Corners kind="select" />}
        </g>
      ))}
      <g transform={at(4, 1)}>
        <Target />
      </g>
    </svg>
  );
}
