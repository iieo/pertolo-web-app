import { z } from 'zod';

import { otherSeat, type DuelEngine, type Seat } from '../../types';

export interface IsolaState {
  cols: number;
  rows: number;
  /** `row * cols + col`, false means the stone is gone. */
  stones: boolean[];
  /** Where the two figures stand. */
  figures: [number, number];
  turn: Seat;
  step: 'move' | 'remove';
  /** Where the last figure came from. */
  from: number | null;
  removed: number | null;
  winner: Seat | null;
}

export type IsolaMove = { type: 'move'; cell: number } | { type: 'remove'; cell: number };

const BOARDS: Record<string, { cols: number; rows: number }> = {
  small: { cols: 5, rows: 7 },
  classic: { cols: 6, rows: 8 },
};
const MAX_CELLS = 48;

const cellSchema = z
  .number()
  .int()
  .min(0)
  .max(MAX_CELLS - 1);

type Position = Pick<IsolaState, 'cols' | 'rows' | 'stones' | 'figures'>;

/** Stones the figure of `seat` can step on: next to it, there and free. */
export function stepsOf({ cols, rows, stones, figures }: Position, seat: Seat): number[] {
  const row = Math.floor(figures[seat] / cols);
  const col = figures[seat] % cols;
  const steps: number[] = [];
  for (let r = row - 1; r <= row + 1; r++) {
    for (let c = col - 1; c <= col + 1; c++) {
      const cell = r * cols + c;
      if (r < 0 || c < 0 || r >= rows || c >= cols) continue;
      if (stones[cell] && !figures.includes(cell)) steps.push(cell);
    }
  }
  return steps;
}

export const canRemove = ({ stones, figures }: Position, cell: number) =>
  stones[cell] === true && !figures.includes(cell);

const engine: DuelEngine<IsolaState, IsolaMove, IsolaState> = {
  options: [{ key: 'board', values: ['small', 'classic'], default: 'classic' }],
  moveSchema: z.discriminatedUnion('type', [
    z.strictObject({ type: z.literal('move'), cell: cellSchema }),
    z.strictObject({ type: z.literal('remove'), cell: cellSchema }),
  ]),

  setup: (options, starter) => {
    const { cols, rows } = BOARDS[options.board ?? 'classic'] ?? BOARDS.classic!;
    // In the middle of the short sides, point symmetric when there is no exact middle.
    const top = Math.floor(cols / 2);
    return {
      cols,
      rows,
      stones: Array.from({ length: cols * rows }, () => true),
      figures: [cols * rows - 1 - top, top],
      turn: starter,
      step: 'move',
      from: null,
      removed: null,
      winner: null,
    };
  },

  active: (state) => (state.winner === null ? [state.turn] : []),

  move: (state, seat, { type, cell }) => {
    if (type === 'move') {
      if (state.step !== 'move') return { ok: false, error: 'removeFirst' };
      if (!stepsOf(state, seat).includes(cell)) return { ok: false, error: 'tooFar' };
      const figures: [number, number] = [...state.figures];
      figures[seat] = cell;
      return {
        ok: true,
        state: { ...state, figures, step: 'remove', from: state.figures[seat], removed: null },
      };
    }
    if (state.step !== 'remove') return { ok: false, error: 'moveFirst' };
    if (state.figures.includes(cell)) return { ok: false, error: 'occupied' };
    if (!state.stones[cell]) return { ok: false, error: 'gone' };
    const stones = [...state.stones];
    stones[cell] = false;
    const next: IsolaState = {
      ...state,
      stones,
      removed: cell,
      turn: otherSeat(seat),
      step: 'move',
    };
    return {
      ok: true,
      state: stepsOf(next, next.turn).length === 0 ? { ...next, winner: seat } : next,
    };
  },

  view: (state) => state,
  result: ({ winner }) => (winner === null ? null : { winner }),
};

export default engine;
