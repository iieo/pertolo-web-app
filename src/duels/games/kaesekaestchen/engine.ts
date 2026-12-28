import { z } from 'zod';

import { otherSeat, type DuelEngine, type Seat } from '../../types';

export const MAX_SIZE = 7;
const MAX_LINES = 2 * MAX_SIZE * (MAX_SIZE + 1);

export interface DotsState {
  /** Boxes per side. */
  size: number;
  /** First all flat lines row by row, then all upright ones row by row. */
  lines: boolean[];
  boxes: (Seat | null)[];
  turn: Seat;
  last: number | null;
  /** Boxes the last line closed. */
  closed: number[];
}

export type DotsMove = { type: 'draw'; line: number };

export interface LinePlace {
  flat: boolean;
  row: number;
  col: number;
}

export const lineCount = (size: number) => 2 * size * (size + 1);

export function linePlace(size: number, line: number): LinePlace {
  const flatLines = size * (size + 1);
  if (line < flatLines) return { flat: true, row: Math.floor(line / size), col: line % size };
  const rest = line - flatLines;
  return { flat: false, row: Math.floor(rest / (size + 1)), col: rest % (size + 1) };
}

export function lineIndex(size: number, { flat, row, col }: LinePlace): number {
  return flat ? row * size + col : size * (size + 1) + row * (size + 1) + col;
}

/** The four lines around a box: top, bottom, left, right. */
export function linesOfBox(size: number, box: number): number[] {
  const row = Math.floor(box / size);
  const col = box % size;
  return [
    lineIndex(size, { flat: true, row, col }),
    lineIndex(size, { flat: true, row: row + 1, col }),
    lineIndex(size, { flat: false, row, col }),
    lineIndex(size, { flat: false, row, col: col + 1 }),
  ];
}

/** One or two boxes next to a line. */
export function boxesOfLine(size: number, line: number): number[] {
  const { flat, row, col } = linePlace(size, line);
  const candidates = flat
    ? [
        [row - 1, col],
        [row, col],
      ]
    : [
        [row, col - 1],
        [row, col],
      ];
  return candidates.flatMap(([r, c]) =>
    r! >= 0 && c! >= 0 && r! < size && c! < size ? [r! * size + c!] : [],
  );
}

export function scoreOf(boxes: DotsState['boxes']): [number, number] {
  return [boxes.filter((owner) => owner === 0).length, boxes.filter((owner) => owner === 1).length];
}

const isOver = (state: DotsState) => state.boxes.every((owner) => owner !== null);

const engine: DuelEngine<DotsState, DotsMove, DotsState> = {
  options: [{ key: 'size', values: ['4', '5', '7'], default: '5' }],
  moveSchema: z.strictObject({
    type: z.literal('draw'),
    line: z
      .number()
      .int()
      .min(0)
      .max(MAX_LINES - 1),
  }),

  setup: (options, starter) => {
    const size = Number(options.size);
    return {
      size,
      lines: Array.from({ length: lineCount(size) }, () => false),
      boxes: Array.from({ length: size * size }, () => null),
      turn: starter,
      last: null,
      closed: [],
    };
  },

  active: (state) => (isOver(state) ? [] : [state.turn]),

  move: (state, seat, { line }) => {
    if (line >= state.lines.length) return { ok: false, error: 'INVALID_MOVE' };
    if (state.lines[line]) return { ok: false, error: 'lineTaken' };
    const lines = [...state.lines];
    lines[line] = true;
    const closed = boxesOfLine(state.size, line).filter((box) =>
      linesOfBox(state.size, box).every((side) => lines[side]),
    );
    const boxes = state.boxes.map((owner, box) => (closed.includes(box) ? seat : owner));
    return {
      ok: true,
      state: {
        ...state,
        lines,
        boxes,
        closed,
        last: line,
        turn: closed.length > 0 ? seat : otherSeat(seat),
      },
    };
  },

  view: (state) => state,

  result: (state) => {
    if (!isOver(state)) return null;
    const score = scoreOf(state.boxes);
    return { winner: score[0] === score[1] ? 'draw' : score[0] > score[1] ? 0 : 1, score };
  },
};

export default engine;
