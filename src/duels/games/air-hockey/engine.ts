import { z } from 'zod';

import { type DuelEngine, otherSeat, type Seat } from '../../types';

export interface HockeyState {
  target: number;
  goals: [number, number];
  /** Gets the puck next. */
  serve: Seat;
  last: Seat | null;
}

/** The puck moves in the board, the engine only counts. `nth` keeps a goal from counting twice. */
export type HockeyMove = { type: 'goal'; by: Seat; nth: number };

const engine: DuelEngine<HockeyState, HockeyMove, HockeyState> = {
  options: [{ key: 'goals', values: ['3', '7', '10'], default: '7' }],
  moveSchema: z.strictObject({
    type: z.literal('goal'),
    by: z.union([z.literal(0), z.literal(1)]),
    nth: z.number().int().min(1).max(19),
  }),

  setup: (options, starter) => ({
    target: Number(options.goals),
    goals: [0, 0],
    serve: starter,
    last: null,
  }),

  active: ({ goals, target }) => (Math.max(...goals) >= target ? [] : [0, 1]),

  move: (state, _seat, { by, nth }) => {
    const [a, b] = state.goals;
    if (nth !== a + b + 1) return { ok: false, error: 'INVALID_MOVE' };
    return {
      ok: true,
      state: {
        ...state,
        goals: by === 0 ? [a + 1, b] : [a, b + 1],
        serve: otherSeat(by),
        last: by,
      },
    };
  },

  view: (state) => state,

  result: ({ goals, target }) => {
    if (Math.max(...goals) < target) return null;
    return { winner: goals[0] > goals[1] ? 0 : 1, score: goals };
  },
};

export default engine;
