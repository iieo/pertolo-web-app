import { z } from 'zod';

import { randomInt } from '../../kit/random';
import { type DuelEngine, otherSeat, type Seat } from '../../types';

export const MAX_TRIES = 10;

export interface Try {
  code: number[];
  /** Right colour in the right place. */
  exact: number;
  /** Right colour, but in another place. */
  partial: number;
}

export interface FinishedCode {
  guesser: Seat;
  code: number[];
  solved: boolean;
  /** Tries needed. A code nobody cracked counts as one more than there are tries. */
  tries: number;
}

export interface CodeState {
  length: number;
  colors: number;
  repeats: boolean;
  /** Codes each person has to crack. */
  rounds: number;
  phase: 'set' | 'guess' | 'roundOver' | 'over';
  setter: Seat;
  code: number[];
  tries: Try[];
  finished: FinishedCode[];
}

export type CodeMove =
  | { type: 'set'; code: number[] }
  | { type: 'guess'; code: number[] }
  | { type: 'next' };

export interface CodeView extends Omit<CodeState, 'code'> {
  /** For whoever set it, and for both once the round is over. */
  code: number[] | null;
}

const codeSchema = z.array(z.number().int().min(0).max(7)).min(4).max(5);

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('set'), code: codeSchema }),
  z.strictObject({ type: z.literal('guess'), code: codeSchema }),
  z.strictObject({ type: z.literal('next') }),
]);

/** Every place of the code gives at most one peg, exact ones first. */
export function compareCodes(
  guess: readonly number[],
  code: readonly number[],
): Pick<Try, 'exact' | 'partial'> {
  const exact = guess.filter((color, i) => color === code[i]).length;
  const shared = [...new Set(guess)].reduce((sum, color) => {
    const count = (list: readonly number[]) => list.filter((other) => other === color).length;
    return sum + Math.min(count(guess), count(code));
  }, 0);
  return { exact, partial: shared - exact };
}

export function randomCode(
  { length, colors, repeats }: Pick<CodeState, 'length' | 'colors' | 'repeats'>,
  random: () => number,
): number[] {
  const code: number[] = [];
  while (code.length < length) {
    const color = randomInt(random, colors);
    if (repeats || !code.includes(color)) code.push(color);
  }
  return code;
}

function problem(state: CodeState, code: readonly number[]): string | null {
  if (code.length !== state.length || code.some((color) => color >= state.colors)) {
    return 'INVALID_MOVE';
  }
  if (!state.repeats && new Set(code).size < code.length) return 'noRepeats';
  return null;
}

export function totalTries(finished: readonly FinishedCode[]): [number, number] {
  const total: [number, number] = [0, 0];
  for (const { guesser, tries } of finished) total[guesser] += tries;
  return total;
}

const engine: DuelEngine<CodeState, CodeMove, CodeView> = {
  options: [
    { key: 'length', values: ['4', '5'], default: '4' },
    { key: 'colors', values: ['6', '8'], default: '6' },
    { key: 'repeats', values: ['no', 'yes'], default: 'no' },
    { key: 'rounds', values: ['1', '2', '3'], default: '1' },
  ],
  moveSchema,

  setup: (options, starter) => ({
    length: Number(options.length ?? 4),
    colors: Number(options.colors ?? 6),
    repeats: options.repeats === 'yes',
    rounds: Number(options.rounds ?? 1),
    phase: 'set',
    setter: starter,
    code: [],
    tries: [],
    finished: [],
  }),

  active: (state) => {
    if (state.phase === 'over') return [];
    return [state.phase === 'set' ? state.setter : otherSeat(state.setter)];
  },

  move: (state, seat, move) => {
    if (move.type === 'next') {
      if (state.phase !== 'roundOver') return { ok: false, error: 'INVALID_MOVE' };
      return { ok: true, state: { ...state, phase: 'set', setter: seat, code: [], tries: [] } };
    }
    if (state.phase !== move.type) return { ok: false, error: 'INVALID_MOVE' };
    const error = problem(state, move.code);
    if (error) return { ok: false, error };
    if (move.type === 'set') {
      return { ok: true, state: { ...state, phase: 'guess', code: move.code } };
    }

    if (state.tries.some((old) => old.code.join() === move.code.join())) {
      return { ok: false, error: 'alreadyTried' };
    }
    const answer = compareCodes(move.code, state.code);
    const tries = [...state.tries, { code: move.code, ...answer }];
    const solved = answer.exact === state.length;
    if (!solved && tries.length < MAX_TRIES) return { ok: true, state: { ...state, tries } };
    const finished = [
      ...state.finished,
      { guesser: seat, code: state.code, solved, tries: solved ? tries.length : MAX_TRIES + 1 },
    ];
    return {
      ok: true,
      state: {
        ...state,
        tries,
        finished,
        phase: finished.length >= state.rounds * 2 ? 'over' : 'roundOver',
      },
    };
  },

  view: (state, seat) => {
    const knows =
      state.phase === 'roundOver' ||
      state.phase === 'over' ||
      (state.phase === 'guess' && seat === state.setter);
    return { ...state, code: knows ? state.code : null };
  },

  result: (state) => {
    if (state.phase !== 'over') return null;
    const [a, b] = totalTries(state.finished);
    return { winner: a === b ? 'draw' : a < b ? 0 : 1 };
  },
};

export default engine;
