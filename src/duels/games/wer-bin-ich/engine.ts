import { z } from 'zod';

import { type DuelEngine, otherSeat, type Seat } from '../../types';
import { answerFor, PEOPLE, type Question, QUESTIONS } from './people';

type Pair<T> = [T, T];

export interface Asked {
  question: Question;
  answer: boolean;
}

export interface Guess {
  seat: Seat;
  person: number;
  right: boolean;
}

export interface FacesState {
  /** `flip`: the answer is there, whoever asked turns down cards by hand. */
  phase: 'pick' | 'ask' | 'flip' | 'over';
  auto: boolean;
  /** A wrong guess loses at once. Otherwise it costs the next turn. */
  strict: boolean;
  turn: Seat;
  secrets: Pair<number | null>;
  asked: Pair<Asked[]>;
  /** Faces each person has turned down on their own board. */
  down: Pair<number[]>;
  /** Whoever has to sit out their next turn. */
  skip: Seat | null;
  /** Whoever is asking has just had a turn, because the other person sits out. */
  again: boolean;
  lastGuess: Guess | null;
  winner: Seat | null;
}

export type FacesMove =
  | { type: 'pick'; person: number }
  | { type: 'ask'; question: Question }
  | { type: 'end'; down: number[] }
  | { type: 'guess'; person: number };

export interface FacesView {
  phase: FacesState['phase'];
  auto: boolean;
  strict: boolean;
  turn: Seat;
  mine: number | null;
  /** Only once the game is over. */
  theirs: number | null;
  asked: Asked[];
  /** Questions about my person. */
  askedByOther: Asked[];
  down: number[];
  left: Pair<number>;
  again: boolean;
  lastGuess: Guess | null;
}

const personSchema = z
  .number()
  .int()
  .min(0)
  .max(PEOPLE.length - 1);

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('pick'), person: personSchema }),
  z.strictObject({ type: z.literal('ask'), question: z.enum(QUESTIONS) }),
  z.strictObject({ type: z.literal('end'), down: z.array(personSchema).max(PEOPLE.length) }),
  z.strictObject({ type: z.literal('guess'), person: personSchema }),
]);

function replace<T>(pair: Pair<T>, seat: Seat, value: T): Pair<T> {
  return seat === 0 ? [value, pair[1]] : [pair[0], value];
}

/** The turn goes on to the other person, unless they have to sit out. */
function pass(state: FacesState, seat: Seat): FacesState {
  const other = otherSeat(seat);
  return state.skip === other
    ? { ...state, phase: 'ask', turn: seat, skip: null, again: true }
    : { ...state, phase: 'ask', turn: other, again: false };
}

const engine: DuelEngine<FacesState, FacesMove, FacesView> = {
  options: [
    { key: 'flip', values: ['auto', 'hand'], default: 'auto' },
    { key: 'wrong', values: ['lose', 'skip'], default: 'lose' },
  ],
  moveSchema,

  setup: (options, starter) => ({
    phase: 'pick',
    auto: options.flip !== 'hand',
    strict: options.wrong !== 'skip',
    turn: starter,
    secrets: [null, null],
    asked: [[], []],
    down: [[], []],
    skip: null,
    again: false,
    lastGuess: null,
    winner: null,
  }),

  active: (state) => {
    if (state.phase === 'over') return [];
    if (state.phase === 'pick') return ([0, 1] as const).filter((s) => state.secrets[s] === null);
    return [state.turn];
  },

  move: (state, seat, move) => {
    if (move.type === 'pick') {
      if (state.phase !== 'pick') return { ok: false, error: 'INVALID_MOVE' };
      const secrets = replace(state.secrets, seat, move.person);
      const ready = secrets.every((secret) => secret !== null);
      return { ok: true, state: { ...state, secrets, phase: ready ? 'ask' : 'pick' } };
    }

    const hidden = state.secrets[otherSeat(seat)];
    const person = hidden === null ? undefined : PEOPLE[hidden];
    if (!person) return { ok: false, error: 'INVALID_MOVE' };

    if (move.type === 'end') {
      if (state.phase !== 'flip') return { ok: false, error: 'INVALID_MOVE' };
      const down = [...new Set(move.down)].sort((a, b) => a - b);
      if (down.length === PEOPLE.length) return { ok: false, error: 'allDown' };
      return { ok: true, state: pass({ ...state, down: replace(state.down, seat, down) }, seat) };
    }
    if (state.phase !== 'ask') return { ok: false, error: 'INVALID_MOVE' };

    if (move.type === 'ask') {
      const { question } = move;
      if (state.asked[seat].some((old) => old.question === question)) {
        return { ok: false, error: 'alreadyAsked' };
      }
      const answer = answerFor(person, question);
      const next: FacesState = {
        ...state,
        lastGuess: null,
        asked: replace(state.asked, seat, [...state.asked[seat], { question, answer }]),
      };
      if (!state.auto) return { ok: true, state: { ...next, phase: 'flip' } };
      const down = PEOPLE.flatMap((other, at) =>
        state.down[seat].includes(at) || answerFor(other, question) !== answer ? [at] : [],
      );
      return { ok: true, state: pass({ ...next, down: replace(state.down, seat, down) }, seat) };
    }

    // By hand people make mistakes, and with every face down nothing else would be left to do.
    if (state.auto && state.down[seat].includes(move.person)) {
      return { ok: false, error: 'isDown' };
    }
    const right = move.person === hidden;
    const lastGuess = { seat, person: move.person, right };
    if (right || state.strict) {
      const winner = right ? seat : otherSeat(seat);
      return { ok: true, state: { ...state, phase: 'over', lastGuess, winner } };
    }
    const down = [...new Set([...state.down[seat], move.person])].sort((a, b) => a - b);
    const next = { ...state, again: false, lastGuess, down: replace(state.down, seat, down) };
    // Two missed turns, one on each side, cancel each other out.
    if (state.skip !== null) {
      return { ok: true, state: { ...next, turn: otherSeat(seat), skip: null } };
    }
    return { ok: true, state: { ...next, turn: otherSeat(seat), skip: seat } };
  },

  view: (state, seat) => {
    const other = otherSeat(seat);
    return {
      phase: state.phase,
      auto: state.auto,
      strict: state.strict,
      turn: state.turn,
      mine: state.secrets[seat],
      theirs: state.phase === 'over' ? state.secrets[other] : null,
      asked: state.asked[seat],
      askedByOther: state.asked[other],
      down: state.down[seat],
      left: [PEOPLE.length - state.down[0].length, PEOPLE.length - state.down[1].length],
      again: state.again,
      lastGuess: state.lastGuess,
    };
  },

  result: (state) => (state.winner === null ? null : { winner: state.winner }),
};

export default engine;
