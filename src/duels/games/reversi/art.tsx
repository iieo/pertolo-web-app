import type { Seat } from '../../types';
import { disc, dot, frame, grain, noise, paint, Pixels } from '../../kit/pixels';
import { DISC, FELT, FRAME, MARK, OUTLINE } from './colors';
import { SIZE } from './engine';

export const CELL = 14;
export const EDGE = 7;
export const BOARD = SIZE * CELL + 2 * EDGE;

const boardLayers = paint(BOARD, BOARD, (x, y) => {
  const edge = Math.min(x, y, BOARD - 1 - x, BOARD - 1 - y);
  if (edge < 1 && Math.min(x, BOARD - 1 - x) === Math.min(y, BOARD - 1 - y)) return null;
  if (edge === 0) return OUTLINE;
  if (edge === 1) return x === 1 || y === 1 ? FRAME.light : FRAME.dark;
  if (edge < EDGE - 1) return grain(x, y, FRAME.wood, 5);
  if (edge === EDGE - 1) return FRAME.dark;
  const cx = x - EDGE;
  const cy = y - EDGE;
  // The four brass pins of a classic board.
  const nearPin = (v: number) => Math.min(Math.abs(v - 2 * CELL), Math.abs(v - 6 * CELL));
  if (nearPin(cx) + nearPin(cy) <= 1) return FELT.brass;
  if (cx % CELL === 0 || cy % CELL === 0) return FELT.line;
  const value = noise(x, y, 9);
  if (value < 0.1) return FELT.dark;
  return value > 0.93 ? FELT.light : FELT.cloth;
});

export function BoardArt() {
  return <Pixels layers={boardLayers} />;
}

const discLayers = [disc(11, 0, DISC[0]), disc(11, 1, DISC[1])] as const;

/** Fills a cell whose corner is at 0,0. */
export function Disc({ seat }: { seat: Seat }) {
  return <Pixels layers={discLayers[seat]} transform="translate(2 1)" />;
}

const targetLayers = dot(5, MARK, OUTLINE);
export function Target() {
  return <Pixels layers={targetLayers} transform="translate(5 5)" />;
}

const lastLayers = frame(13, MARK);
export function LastFrame() {
  return <Pixels layers={lastLayers} transform="translate(1 1)" />;
}

const pickLayers = dot(5, MARK, OUTLINE);
/** On discs that would turn over. */
export function FlipHint() {
  return <Pixels layers={pickLayers} transform="translate(5 4)" />;
}

export const cellXY = (at: number): readonly [number, number] => [
  EDGE + (at % SIZE) * CELL,
  EDGE + Math.floor(at / SIZE) * CELL,
];

export function Illustration() {
  const discs: readonly (readonly [number, Seat])[] = [
    [17, 0],
    [18, 1],
    [19, 1],
    [20, 1],
    [27, 0],
    [28, 1],
    [35, 1],
    [36, 0],
  ];
  return (
    <svg
      aria-hidden
      viewBox={`${EDGE} ${EDGE + CELL} ${7 * CELL + 1} ${4 * CELL + 1}`}
      className="mx-auto block w-full max-w-80"
    >
      <BoardArt />
      {discs.map(([at, seat]) => (
        <g key={at} transform={`translate(${cellXY(at).join(' ')})`}>
          <Disc seat={seat} />
          {at > 17 && at < 21 && <FlipHint />}
        </g>
      ))}
      <g transform={`translate(${cellXY(21).join(' ')})`}>
        <Disc seat={0} />
        <LastFrame />
      </g>
    </svg>
  );
}
