import { z } from 'zod';

import { shuffled } from '../../kit/random';
import { type DuelEngine, otherSeat, type Seat, SEATS } from '../../types';
import { avoidSchema, drawIds } from '../../kit/draw';
import { cleanText } from '../../kit/text';
import { type Kind, KINDS, QUESTIONS, questionsFor } from './questions';

/** Questions per person and round: two to choose from, one to write. */
export const PER_ROUND = 3;
const WITH_ANSWERS = 2;
export const MAX_TEXT = 60;

/** Number of the chosen answer or a text people wrote. */
export type Answer = number | string;

type Pair<T> = [T, T];

export interface FriendState {
  kind: Kind;
  rounds: number;
  round: number;
  phase: 'play' | 'reveal' | 'over';
  /** Every question that came up in this game. */
  asked: number[];
  /** `questions[seat]` are about this seat. */
  questions: Pair<number[]>;
  answers: Pair<Answer[]>;
  /** `guesses[seat]` are the guesses of this seat about the other one. */
  guesses: Pair<Answer[]>;
  /** Whether the guess of this seat was right. Null until the other person has decided. */
  verdicts: Pair<(boolean | null)[]>;
  history: Solved[][];
}

export interface Solved {
  about: Seat;
  question: number;
  answer: Answer;
  guess: Answer;
  right: boolean;
}

export type FriendMove =
  | { type: 'answer'; round: number; index: number; value: Answer }
  | { type: 'back'; round: number }
  | { type: 'swap'; round: number; index: number; avoid: number[] }
  | { type: 'guess'; round: number; index: number; value: Answer }
  | { type: 'judge'; round: number; index: number; right: boolean }
  | { type: 'next'; round: number; avoid: number[] };

export type Task = 'answer' | 'guess' | 'judge' | 'wait';

export interface FriendView {
  rounds: number;
  round: number;
  phase: FriendState['phase'];
  /** What this seat has to do now. */
  task: Task;
  /** Which question of this round the task is about, from 0. */
  index: number;
  question: number | null;
  /** Only while judging: what this person answered and what the other one guessed. */
  judging: { answer: Answer; guess: Answer } | null;
  /** What the other person still has to do in this round, for the waiting text. */
  otherTask: Task;
  score: Pair<number>;
  /** Score without the round that is being solved right now. */
  scoreBefore: Pair<number>;
  /** Finished rounds. */
  solved: Solved[][];
}

const round = z.number().int().min(0).max(20);
const index = z
  .number()
  .int()
  .min(0)
  .max(PER_ROUND - 1);
const value = z.union([z.number().int().min(0).max(3), z.string().max(MAX_TEXT * 2)]);

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('answer'), round, index, value }),
  z.strictObject({ type: z.literal('back'), round }),
  z.strictObject({ type: z.literal('swap'), round, index, avoid: avoidSchema }),
  z.strictObject({ type: z.literal('guess'), round, index, value }),
  z.strictObject({ type: z.literal('judge'), round, index, right: z.boolean() }),
  z.strictObject({ type: z.literal('next'), round, avoid: avoidSchema }),
]);

type Random = () => number;

/** New questions. Whoever has seen them all gets old ones again, but none of `used`. */
function draw(
  random: Random,
  ids: readonly number[],
  count: number,
  avoid: readonly number[],
  asked: readonly number[],
  used: readonly number[],
): number[] {
  const fresh = drawIds(random, ids, count, avoid, asked);
  return fresh.length === count ? fresh : drawIds(random, ids, count, avoid, used);
}

const usedIn = (history: readonly Solved[][]) => history.flat().map((solved) => solved.question);

function deal(
  random: Random,
  kind: Kind,
  asked: readonly number[],
  avoid: readonly number[],
  used: readonly number[],
): Pick<FriendState, 'questions' | 'asked' | 'answers' | 'guesses' | 'verdicts'> {
  const choose = draw(random, questionsFor(kind, true), WITH_ANSWERS * 2, avoid, asked, used);
  const write = draw(random, questionsFor(kind, false), 2, avoid, asked, used);
  const hand = (seat: Seat) => [
    ...shuffled(random, choose.slice(seat * WITH_ANSWERS, (seat + 1) * WITH_ANSWERS)),
    write[seat]!,
  ];
  return {
    questions: [hand(0), hand(1)],
    asked: [...new Set([...asked, ...choose, ...write])],
    answers: [[], []],
    guesses: [[], []],
    verdicts: [[], []],
  };
}

function put<T>(pair: Pair<T>, seat: Seat, item: T): Pair<T> {
  return seat === 0 ? [item, pair[1]] : [pair[0], item];
}

/** The value as it is stored, or an error key. */
function check(question: number, raw: Answer): { value: Answer } | { error: string } {
  if (QUESTIONS[question]?.answers) {
    return typeof raw === 'number' ? { value: raw } : { error: 'INVALID_MOVE' };
  }
  if (typeof raw === 'number') return { error: 'INVALID_MOVE' };
  const text = cleanText(raw);
  if (text === '') return { error: 'empty' };
  return text.length > MAX_TEXT ? { error: 'tooLong' } : { value: text };
}

const bare = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** Equal answers need nobody to decide. Different texts do. */
function compare(answer: Answer, guess: Answer): boolean | null {
  if (typeof answer === 'number' || typeof guess === 'number') return answer === guess;
  if (answer === guess) return true;
  return bare(answer) !== '' && bare(answer) === bare(guess) ? true : null;
}

function taskOf(state: FriendState, seat: Seat): { task: Task; index: number } {
  const other = otherSeat(seat);
  if (state.phase !== 'play') return { task: 'wait', index: 0 };
  const answered = state.answers[seat].length;
  if (answered < PER_ROUND) return { task: 'answer', index: answered };
  if (state.answers[other].length < PER_ROUND) return { task: 'wait', index: 0 };
  const guessed = state.guesses[seat].length;
  if (guessed < PER_ROUND) return { task: 'guess', index: guessed };
  const undecided = state.verdicts[other].indexOf(null);
  return undecided >= 0 ? { task: 'judge', index: undecided } : { task: 'wait', index: 0 };
}

/** Ends the round once everything is guessed and decided. */
function settle(state: FriendState): FriendState {
  const done = state.verdicts.every(
    (list) => list.length === PER_ROUND && list.every((right) => right !== null),
  );
  if (!done) return state;
  const solved = SEATS.flatMap((about) =>
    state.questions[about].map(
      (question, i): Solved => ({
        about,
        question,
        answer: state.answers[about][i]!,
        guess: state.guesses[otherSeat(about)][i]!,
        right: state.verdicts[otherSeat(about)][i] === true,
      }),
    ),
  );
  return { ...state, phase: 'reveal', history: [...state.history, solved] };
}

function scoreOf(history: readonly Solved[][]): Pair<number> {
  const score: Pair<number> = [0, 0];
  for (const { about, right } of history.flat()) if (right) score[otherSeat(about)] += 1;
  return score;
}

const refused = { ok: false, error: 'INVALID_MOVE' } as const;

const engine: DuelEngine<FriendState, FriendMove, FriendView> = {
  options: [
    { key: 'kind', values: KINDS, default: 'friends' },
    { key: 'rounds', values: ['2', '3', '4'], default: '3' },
  ],
  moveSchema,

  setup: (options, _starter, ctx, seen = []) => {
    const kind = KINDS.find((k) => k === options.kind) ?? 'friends';
    return {
      kind,
      rounds: Number(options.rounds ?? 3),
      round: 0,
      phase: 'play',
      ...deal(ctx.random, kind, [], seen, []),
      history: [],
    };
  },

  active: (state) => {
    if (state.phase === 'over') return [];
    if (state.phase === 'reveal') return SEATS;
    return SEATS.filter((seat) => taskOf(state, seat).task !== 'wait');
  },

  move: (state, seat, move, ctx) => {
    if (move.type === 'next') {
      // On two phones both tap. The second tap changes nothing.
      if (move.round < state.round) return { ok: true, state };
      if (state.phase !== 'reveal' || move.round !== state.round) return refused;
      if (state.round + 1 >= state.rounds) return { ok: true, state: { ...state, phase: 'over' } };
      return {
        ok: true,
        state: {
          ...state,
          round: state.round + 1,
          phase: 'play',
          ...deal(ctx.random, state.kind, state.asked, move.avoid, usedIn(state.history)),
        },
      };
    }

    const other = otherSeat(seat);
    const now = taskOf(state, seat);
    if (move.round !== state.round) return refused;

    if (move.type === 'back') {
      const own = state.answers[seat];
      if (now.task !== 'answer' || own.length === 0) return refused;
      return { ok: true, state: { ...state, answers: put(state.answers, seat, own.slice(0, -1)) } };
    }

    const wanted = move.type === 'swap' ? 'answer' : move.type;
    if (now.task !== wanted || move.index !== now.index) return refused;

    if (move.type === 'swap') {
      const old = state.questions[seat][move.index]!;
      const ids = questionsFor(state.kind, Boolean(QUESTIONS[old]?.answers));
      const used = [...state.questions.flat(), ...usedIn(state.history)];
      const [fresh] = draw(ctx.random, ids, 1, move.avoid, state.asked, used);
      if (fresh === undefined) return refused;
      const hand = state.questions[seat].map((id, i) => (i === move.index ? fresh : id));
      return {
        ok: true,
        state: {
          ...state,
          questions: put(state.questions, seat, hand),
          asked: [...new Set([...state.asked, fresh])],
        },
      };
    }

    if (move.type === 'answer') {
      const checked = check(state.questions[seat][move.index]!, move.value);
      if ('error' in checked) return { ok: false, error: checked.error };
      const answers = put(state.answers, seat, [...state.answers[seat], checked.value]);
      return { ok: true, state: { ...state, answers } };
    }

    if (move.type === 'guess') {
      const checked = check(state.questions[other][move.index]!, move.value);
      if ('error' in checked) return { ok: false, error: checked.error };
      const right = compare(state.answers[other][move.index]!, checked.value);
      return {
        ok: true,
        state: settle({
          ...state,
          guesses: put(state.guesses, seat, [...state.guesses[seat], checked.value]),
          verdicts: put(state.verdicts, seat, [...state.verdicts[seat], right]),
        }),
      };
    }

    const verdicts = state.verdicts[other].map((right, i) =>
      i === move.index ? move.right : right,
    );
    return {
      ok: true,
      state: settle({ ...state, verdicts: put(state.verdicts, other, verdicts) }),
    };
  },

  view: (state, seat) => {
    const other = otherSeat(seat);
    const { task, index: at } = taskOf(state, seat);
    const about = task === 'guess' ? other : seat;
    const score = scoreOf(state.history);
    return {
      rounds: state.rounds,
      round: state.round,
      phase: state.phase,
      task,
      index: at,
      question: task === 'wait' ? null : state.questions[about][at]!,
      judging:
        task === 'judge'
          ? { answer: state.answers[seat][at]!, guess: state.guesses[other][at]! }
          : null,
      otherTask: taskOf(state, other).task,
      score,
      scoreBefore: state.phase === 'reveal' ? scoreOf(state.history.slice(0, -1)) : score,
      solved: state.history,
    };
  },

  result: (state) => {
    if (state.phase !== 'over') return null;
    const score = scoreOf(state.history);
    if (score[0] === score[1]) return { winner: 'draw', score };
    return { winner: score[0] > score[1] ? 0 : 1, score };
  },
};

export default engine;
