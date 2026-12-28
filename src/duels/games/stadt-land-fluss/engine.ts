import { z } from 'zod';

import { drawIds } from '../../kit/draw';
import { type DuelEngine, type EngineContext, otherSeat, type Seat, SEATS } from '../../types';
import { type Category, CATEGORY_IDS, ROUND_LETTERS } from './categories';

const LETTER_IDS = [...ROUND_LETTERS].map((_, id) => id);

export const MIN_CATEGORIES = 3;
export const MAX_CATEGORIES = 8;
export const MAX_ANSWER = 30;

type Pair<T> = [T, T];

/** `missing`: nothing written. `letter`: starts with the wrong letter. */
export type Verdict = 'ok' | 'disputed' | 'rejected' | 'missing' | 'letter';

interface Sheet {
  deadline: number | null;
  done: boolean;
  answers: string[];
}

export interface RoundResult {
  letter: string;
  /** By seat, then by category. */
  answers: Pair<string[]>;
  verdicts: Pair<Verdict[]>;
  points: Pair<number[]>;
}

/** `rejected[seat][category]`: this answer should not count. */
export type Vote = Pair<boolean[]>;

export interface CategoriesState {
  phase: 'choose' | 'write' | 'vote' | 'over';
  chooser: Seat;
  seconds: number;
  rounds: number;
  categories: Category[];
  /** One letter per round, drawn at the start. */
  letters: string[];
  round: number;
  sheets: Pair<Sheet>;
  votes: Pair<Vote | null>;
  finished: RoundResult[];
}

export type CategoriesMove =
  | { type: 'choose'; categories: Category[] }
  | { type: 'start' }
  | { type: 'draft'; answers: string[] }
  | { type: 'done'; answers: string[] }
  | { type: 'vote'; rejected: boolean[][] };

export interface CategoriesView {
  phase: CategoriesState['phase'];
  chooser: Seat;
  seconds: number;
  rounds: number;
  round: number;
  categories: Category[];
  /** Hidden until this seat has started its own time. */
  letter: string | null;
  deadline: number | null;
  done: boolean;
  answers: string[];
  otherDone: boolean;
  /** Both sheets, only while voting. */
  sheets: Pair<string[]> | null;
  votes: Pair<Vote | null>;
  last: RoundResult | null;
  points: Pair<number>;
}

const answersSchema = z.array(z.string().max(MAX_ANSWER)).min(MIN_CATEGORIES).max(MAX_CATEGORIES);
const votesSchema = z.array(z.boolean()).min(MIN_CATEGORIES).max(MAX_CATEGORIES);

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('choose'),
    categories: z.array(z.enum(CATEGORY_IDS)).min(MIN_CATEGORIES).max(MAX_CATEGORIES),
  }),
  z.strictObject({ type: z.literal('start') }),
  z.strictObject({ type: z.literal('draft'), answers: answersSchema }),
  z.strictObject({ type: z.literal('done'), answers: answersSchema }),
  z.strictObject({ type: z.literal('vote'), rejected: z.array(votesSchema).length(2) }),
]);

/** For comparing: lower case, no accents (Ä is A, ß is SS), only letters and digits. */
export function simplify(answer: string): string {
  return answer
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

export function startsWith(answer: string, letter: string): boolean {
  return simplify(answer).startsWith(letter.toLowerCase());
}

function clean(answers: readonly string[]): string[] {
  return answers.map((answer) =>
    answer
      .replace(/[\p{Cc}\p{Cf}]/gu, '')
      .trim()
      .replace(/\s+/g, ' '),
  );
}

export function isSame(a: string, b: string): boolean {
  return simplify(a) !== '' && simplify(a) === simplify(b);
}

/**
 * Both say no: no points. Only one says no: disputed, 5 points. Otherwise 20 when the other person
 * has no answer that counts at least in part, 5 for the same answer and 10 for a different one.
 */
export function scoreRound(
  letter: string,
  answers: Pair<string[]>,
  votes: Pair<Vote>,
): RoundResult {
  const verdict = (seat: Seat, at: number): Verdict => {
    const answer = answers[seat][at] ?? '';
    if (simplify(answer) === '') return 'missing';
    if (!startsWith(answer, letter)) return 'letter';
    const other = otherSeat(seat);
    const twins = isSame(answer, answers[other][at] ?? '');
    const against = votes.filter((vote) => vote[seat][at] || (twins && vote[other][at])).length;
    return against === 2 ? 'rejected' : against === 1 ? 'disputed' : 'ok';
  };
  const verdicts: Pair<Verdict[]> = [
    answers[0].map((_, at) => verdict(0, at)),
    answers[1].map((_, at) => verdict(1, at)),
  ];
  const pointsOf = (seat: Seat) =>
    verdicts[seat].map((own, at) => {
      if (own === 'disputed') return 5;
      if (own !== 'ok') return 0;
      const other = otherSeat(seat);
      const rival = verdicts[other][at];
      if (rival !== 'ok' && rival !== 'disputed') return 20;
      return isSame(answers[seat][at] ?? '', answers[other][at] ?? '') ? 5 : 10;
    });
  return { letter, answers, verdicts, points: [pointsOf(0), pointsOf(1)] };
}

function newSheets(categories: number): Pair<Sheet> {
  const sheet = () => ({
    deadline: null,
    done: false,
    answers: Array.from({ length: categories }, () => ''),
  });
  return [sheet(), sheet()];
}

function withSheet(state: CategoriesState, seat: Seat, sheet: Sheet): CategoriesState {
  const sheets: Pair<Sheet> = [...state.sheets];
  sheets[seat] = sheet;
  const ready = sheets.every(({ done }) => done);
  return { ...state, sheets, phase: ready ? 'vote' : 'write' };
}

function totals(finished: readonly RoundResult[]): Pair<number> {
  const sum = (seat: Seat) =>
    finished.flatMap((round) => round.points[seat]).reduce((a, b) => a + b, 0);
  return [sum(0), sum(1)];
}

const engine: DuelEngine<CategoriesState, CategoriesMove, CategoriesView> = {
  options: [
    { key: 'rounds', values: ['3', '5', '7'], default: '3' },
    { key: 'seconds', values: ['60', '90', '120', '180'], default: '90' },
  ],
  moveSchema,

  setup: (options, starter, ctx: EngineContext, seen = []) => {
    const rounds = Number(options.rounds ?? 3);
    return {
      phase: 'choose',
      chooser: starter,
      seconds: Number(options.seconds ?? 90),
      rounds,
      categories: [],
      letters: drawIds(ctx.random, LETTER_IDS, rounds, seen).map((id) => ROUND_LETTERS[id]!),
      round: 0,
      sheets: newSheets(0),
      votes: [null, null],
      finished: [],
    };
  },

  active: (state) => {
    if (state.phase === 'over') return [];
    if (state.phase === 'choose') return [state.chooser];
    if (state.phase === 'write') return SEATS.filter((seat) => !state.sheets[seat].done);
    return SEATS.filter((seat) => state.votes[seat] === null);
  },

  move: (state, seat, move, ctx) => {
    if (move.type === 'choose') {
      if (state.phase !== 'choose') return { ok: false, error: 'INVALID_MOVE' };
      const categories = CATEGORY_IDS.filter((id) => move.categories.includes(id));
      if (categories.length !== move.categories.length) return { ok: false, error: 'INVALID_MOVE' };
      return {
        ok: true,
        state: { ...state, categories, phase: 'write', sheets: newSheets(categories.length) },
      };
    }

    const size = state.categories.length;
    if (move.type === 'vote') {
      const [first, second] = move.rejected;
      if (state.phase !== 'vote' || first?.length !== size || second?.length !== size) {
        return { ok: false, error: 'INVALID_MOVE' };
      }
      const votes: CategoriesState['votes'] = [...state.votes];
      votes[seat] = [first, second];
      const [a, b] = votes;
      if (!a || !b) return { ok: true, state: { ...state, votes } };
      const finished = [
        ...state.finished,
        scoreRound(
          state.letters[state.round] ?? '',
          [state.sheets[0].answers, state.sheets[1].answers],
          [a, b],
        ),
      ];
      const over = finished.length >= state.rounds;
      return {
        ok: true,
        state: {
          ...state,
          finished,
          phase: over ? 'over' : 'write',
          round: over ? state.round : state.round + 1,
          sheets: newSheets(size),
          votes: [null, null],
        },
      };
    }

    // The last draft of a phone may arrive after the time of both people has run out.
    if (state.phase === 'vote' && move.type !== 'start') return { ok: true, state };
    if (state.phase !== 'write') return { ok: false, error: 'INVALID_MOVE' };
    const sheet = state.sheets[seat];
    if (move.type === 'start') {
      if (sheet.deadline !== null) return { ok: false, error: 'INVALID_MOVE' };
      const deadline = ctx.now + state.seconds * 1000;
      return { ok: true, state: withSheet(state, seat, { ...sheet, deadline }) };
    }
    if (sheet.deadline === null || move.answers.length !== size) {
      return { ok: false, error: 'INVALID_MOVE' };
    }
    const answers = move.type === 'done' ? clean(move.answers) : move.answers;
    return {
      ok: true,
      state: withSheet(state, seat, { ...sheet, answers, done: move.type === 'done' }),
    };
  },

  view: (state, seat) => {
    const sheet = state.sheets[seat];
    const voting = state.phase === 'vote';
    return {
      phase: state.phase,
      chooser: state.chooser,
      seconds: state.seconds,
      rounds: state.rounds,
      round: state.round,
      categories: state.categories,
      letter:
        voting || (state.phase === 'write' && sheet.deadline !== null)
          ? (state.letters[state.round] ?? null)
          : null,
      deadline: sheet.done ? null : sheet.deadline,
      done: sheet.done,
      answers: sheet.answers,
      otherDone: state.sheets[otherSeat(seat)].done,
      sheets: voting ? [state.sheets[0].answers, state.sheets[1].answers] : null,
      votes: state.votes,
      last: state.finished.at(-1) ?? null,
      points: totals(state.finished),
    };
  },

  result: (state) => {
    if (state.phase !== 'over') return null;
    const score = totals(state.finished);
    return { winner: score[0] === score[1] ? 'draw' : score[0] > score[1] ? 0 : 1, score };
  },

  deadline: (state) => {
    if (state.phase !== 'write') return null;
    const running = state.sheets.flatMap(({ done, deadline }) =>
      done || deadline === null ? [] : [deadline],
    );
    return running.length > 0 ? Math.min(...running) : null;
  },

  expire: (state, ctx) =>
    SEATS.reduce((current, seat) => {
      const sheet = current.sheets[seat];
      if (sheet.done || sheet.deadline === null || ctx.now < sheet.deadline) return current;
      return withSheet(current, seat, { ...sheet, answers: clean(sheet.answers), done: true });
    }, state),
};

export default engine;
