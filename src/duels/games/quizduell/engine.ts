import { z } from 'zod';

import { shuffled } from '../../kit/random';
import {
  otherSeat,
  type DuelEngine,
  type EngineContext,
  type Locale,
  type Seat,
  SEATS,
} from '../../types';
import { CATEGORIES, type Category, questionId, QUESTIONS } from './questions';
import { avoidSchema, drawIds } from '../../kit/draw';

export const PER_ROUND = 3;
const OFFERED = 3;
/** Picked when the time ran out. */
export const NO_PICK = -1;

interface Asked {
  /** Index in the category. */
  index: number;
  /** `order[place]`: which answer of the question stands there. 0 is the right one. */
  order: number[];
}

export interface QuizState {
  rounds: number;
  /** Seconds per question, 0 without a limit. */
  seconds: number;
  round: number;
  phase: 'choose' | 'answer' | 'reveal' | 'over';
  chooser: Seat;
  offer: Category[];
  category: Category | null;
  asked: Asked[];
  /** Places picked by each seat in this round. */
  picks: [number[], number[]];
  /** When the current question of a seat began, only with a time limit. */
  since: [number | null, number | null];
  /** Finished rounds with what each seat got right. */
  history: { category: Category; right: [boolean[], boolean[]] }[];
  /** The last finished round, kept for the solution on two phones. */
  last: { round: number; category: Category; asked: Asked[]; picks: [number[], number[]] } | null;
}

export type QuizMove =
  | { type: 'choose'; category: Category; avoid: number[] }
  | { type: 'begin' }
  | { type: 'answer'; question: number; place: number }
  | { type: 'next'; round: number };

export interface ShownQuestion {
  text: Record<Locale, string>;
  answers: Record<Locale, string[]>;
}

export interface QuizView {
  rounds: number;
  seconds: number;
  round: number;
  phase: QuizState['phase'];
  chooser: Seat;
  offer: Category[];
  category: Category | null;
  /** How many questions of this round this seat has answered. */
  answered: number;
  otherDone: boolean;
  /** This seat has to start its own time first. */
  mustBegin: boolean;
  question: ShownQuestion | null;
  deadline: number | null;
  score: [number, number];
  /** Score without the round that is being solved right now. */
  scoreBefore: [number, number];
  history: QuizState['history'];
  solution: {
    round: number;
    category: Category;
    questions: (ShownQuestion & { id: number; right: number; picks: [number, number] })[];
  } | null;
}

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('choose'),
    category: z.enum(CATEGORIES),
    avoid: avoidSchema,
  }),
  z.strictObject({ type: z.literal('begin') }),
  z.strictObject({
    type: z.literal('answer'),
    question: z
      .number()
      .int()
      .min(0)
      .max(PER_ROUND - 1),
    place: z.number().int().min(0).max(3),
  }),
  z.strictObject({ type: z.literal('next'), round: z.number().int().min(0).max(20) }),
]);

function offerFor(history: QuizState['history'], ctx: EngineContext): Category[] {
  const played = history.map((round) => round.category);
  const open = CATEGORIES.filter((category) => !played.includes(category));
  return shuffled(ctx.random, open).slice(0, OFFERED);
}

function isRight(asked: Asked, place: number): boolean {
  return asked.order[place] === 0;
}

function shown(category: Category, asked: Asked): ShownQuestion {
  const question = QUESTIONS[category][asked.index]!;
  return {
    text: { de: question.de, en: question.en },
    answers: {
      de: asked.order.map((i) => question.answers.de[i]!),
      en: asked.order.map((i) => question.answers.en[i]!),
    },
  };
}

function scoreOf(history: QuizState['history']): [number, number] {
  const count = (seat: Seat) =>
    history.reduce((sum, round) => sum + round.right[seat].filter(Boolean).length, 0);
  return [count(0), count(1)];
}

function addPick(state: QuizState, seat: Seat, place: number, now: number): QuizState {
  const picks: QuizState['picks'] = [...state.picks];
  picks[seat] = [...picks[seat], place];
  const since: QuizState['since'] = [...state.since];
  since[seat] = state.seconds > 0 && picks[seat].length < PER_ROUND ? now : null;
  const next = { ...state, picks, since };
  if (!picks.every((list) => list.length === PER_ROUND) || state.category === null) return next;

  const { asked, category, round } = state;
  const right = SEATS.map((s) => asked.map((a, i) => isRight(a, picks[s][i]!))) as [
    boolean[],
    boolean[],
  ];
  return {
    ...next,
    phase: 'reveal',
    history: [...state.history, { category, right }],
    last: { round, category, asked, picks },
  };
}

function deadlineOf(state: QuizState, seat: Seat): number | null {
  const since = state.since[seat];
  return since === null ? null : since + state.seconds * 1000;
}

const engine: DuelEngine<QuizState, QuizMove, QuizView> = {
  options: [
    { key: 'rounds', values: ['2', '4', '6'], default: '4' },
    { key: 'time', values: ['off', '20'], default: 'off' },
  ],
  moveSchema,

  setup: (options, starter, ctx) => ({
    rounds: Number(options.rounds ?? 4),
    seconds: options.time === '20' ? 20 : 0,
    round: 0,
    phase: 'choose',
    chooser: starter,
    offer: offerFor([], ctx),
    category: null,
    asked: [],
    picks: [[], []],
    since: [null, null],
    history: [],
    last: null,
  }),

  active: (state) => {
    if (state.phase === 'over') return [];
    if (state.phase === 'choose') return [state.chooser];
    if (state.phase === 'reveal') return SEATS;
    return SEATS.filter((seat) => state.picks[seat].length < PER_ROUND);
  },

  move: (state, seat, move, ctx) => {
    if (move.type === 'next') {
      // On two phones both tap. The second tap changes nothing.
      if (move.round < state.round) return { ok: true, state };
      if (state.phase !== 'reveal' || move.round !== state.round) {
        return { ok: false, error: 'INVALID_MOVE' };
      }
      if (state.round + 1 >= state.rounds) return { ok: true, state: { ...state, phase: 'over' } };
      return {
        ok: true,
        state: {
          ...state,
          round: state.round + 1,
          phase: 'choose',
          chooser: otherSeat(state.chooser),
          offer: offerFor(state.history, ctx),
          category: null,
          asked: [],
          picks: [[], []],
          since: [null, null],
        },
      };
    }

    if (move.type === 'choose') {
      if (state.phase !== 'choose' || !state.offer.includes(move.category)) {
        return { ok: false, error: 'INVALID_MOVE' };
      }
      const { category } = move;
      const ids = QUESTIONS[category].map((_, index) => questionId(category, index));
      const asked = drawIds(ctx.random, ids, PER_ROUND, move.avoid).map((id) => ({
        index: ids.indexOf(id),
        order: shuffled(ctx.random, [0, 1, 2, 3]),
      }));
      return { ok: true, state: { ...state, phase: 'answer', category, asked } };
    }

    if (state.phase !== 'answer') return { ok: false, error: 'INVALID_MOVE' };
    const waiting = state.seconds > 0 && state.since[seat] === null;
    if (move.type === 'begin') {
      if (!waiting) return { ok: false, error: 'INVALID_MOVE' };
      const since: QuizState['since'] = [...state.since];
      since[seat] = ctx.now;
      return { ok: true, state: { ...state, since } };
    }

    if (waiting) return { ok: false, error: 'INVALID_MOVE' };
    if (move.question !== state.picks[seat].length) return { ok: false, error: 'tooLate' };
    return { ok: true, state: addPick(state, seat, move.place, ctx.now) };
  },

  view: (state, seat) => {
    const { category, last } = state;
    const answered = state.picks[seat].length;
    const answering = state.phase === 'answer' && answered < PER_ROUND;
    const mustBegin = answering && state.seconds > 0 && state.since[seat] === null;
    const current = answering && !mustBegin ? state.asked[answered] : undefined;
    const score = scoreOf(state.history);
    return {
      rounds: state.rounds,
      seconds: state.seconds,
      round: state.round,
      phase: state.phase,
      chooser: state.chooser,
      offer: state.phase === 'choose' ? state.offer : [],
      category,
      answered,
      otherDone: state.phase === 'answer' && state.picks[otherSeat(seat)].length === PER_ROUND,
      mustBegin,
      question: current && category ? shown(category, current) : null,
      deadline: deadlineOf(state, seat),
      score,
      scoreBefore: state.phase === 'reveal' ? scoreOf(state.history.slice(0, -1)) : score,
      history: state.history,
      solution: last && {
        round: last.round,
        category: last.category,
        questions: last.asked.map((asked, i) => ({
          ...shown(last.category, asked),
          id: questionId(last.category, asked.index),
          right: asked.order.indexOf(0),
          picks: [last.picks[0][i]!, last.picks[1][i]!],
        })),
      },
    };
  },

  result: (state) => {
    if (state.phase !== 'over') return null;
    const score = scoreOf(state.history);
    if (score[0] === score[1]) return { winner: 'draw', score };
    return { winner: score[0] > score[1] ? 0 : 1, score };
  },

  deadline: (state) => {
    if (state.phase !== 'answer') return null;
    const times = SEATS.map((seat) => deadlineOf(state, seat)).filter((time) => time !== null);
    return times.length > 0 ? Math.min(...times) : null;
  },

  expire: (state, ctx) =>
    SEATS.reduce((current, seat) => {
      const deadline = deadlineOf(current, seat);
      return deadline !== null && ctx.now >= deadline
        ? addPick(current, seat, NO_PICK, ctx.now)
        : current;
    }, state),
};

export default engine;
