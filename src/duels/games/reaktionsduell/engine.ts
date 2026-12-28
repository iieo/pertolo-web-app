import { z } from 'zod';

import { randomInt } from '../../kit/random';
import { type DuelEngine, otherSeat, type Seat, SEATS } from '../../types';
import { type Decoy, DECOY_MS, type Sign, SIGNS } from './signs';

/** Nobody sees and taps faster than this, so it was a guess. */
export const GUESS_MS = 100;
/** Closer than this is the same moment, touch screens do not measure better. */
export const SAME_MS = 5;
/** Whoever has not tapped by then was too slow. The board says so by itself. */
export const SLOW_MS = 3000;
/** Upper limit in case a phone went to sleep. */
const GIVE_UP_MS = 12_000;
/** Two early taps within this time are the same moment. */
const GRACE_MS = 120;
const FIRST_MS = 1800;
const LAST_MS = 9000;

export interface RoundResult {
  round: number;
  winner: Seat | null;
  reason: 'faster' | 'early' | 'slow' | 'same';
  /** Measured by the phone in ms. null: no valid tap. */
  times: [number | null, number | null];
  early: [boolean, boolean];
}

export interface ReactionState {
  target: 3 | 5 | 7;
  tricky: boolean;
  phase: 'ready' | 'wait' | 'grace' | 'go' | 'over';
  round: number;
  ready: [boolean, boolean];
  sign: Sign;
  decoys: Decoy[];
  waitSince: number;
  signalAt: number;
  /** When the signal was given out, or the end of the short wait after an early tap. */
  until: number;
  /** 'open' has not tapped yet. */
  taps: [number | 'slow' | 'open', number | 'slow' | 'open'];
  early: [boolean, boolean];
  wins: [number, number];
  last: RoundResult | null;
  best: [number | null, number | null];
}

export type ReactionMove =
  | { type: 'ready' }
  | { type: 'early' }
  | { type: 'tap'; ms: number }
  | { type: 'slow' };

/** The moment of the signal is not in here, on two phones nobody can look it up. */
export interface ReactionView {
  target: number;
  tricky: boolean;
  phase: ReactionState['phase'];
  round: number;
  ready: [boolean, boolean];
  sign: Sign;
  decoys: Decoy[];
  waitSince: number;
  tapped: [boolean, boolean];
  /** Own time as soon as there is one. The other one comes with the result. */
  ownTime: number | null;
  wins: [number, number];
  last: RoundResult | null;
  best: [number | null, number | null];
}

function nextRound(state: ReactionState, random: () => number): ReactionState {
  const signs = SIGNS.filter((sign) => sign !== state.sign);
  return {
    ...state,
    phase: 'ready',
    round: state.round + 1,
    ready: [false, false],
    sign: signs[randomInt(random, signs.length)]!,
    decoys: [],
    taps: ['open', 'open'],
    early: [false, false],
  };
}

/**
 * Constant chance per moment: having waited long says nothing about how much longer it takes.
 * Wrong signs are planned past the latest signal, so their number gives nothing away either.
 */
function startWait(state: ReactionState, random: () => number, now: number): ReactionState {
  const wait = Math.min(LAST_MS, FIRST_MS - Math.log(1 - random() * 0.999) * 2400);
  const decoys: Decoy[] = [];
  if (state.tricky) {
    const wrong = SIGNS.filter((sign) => sign !== state.sign);
    let at = 700 + randomInt(random, 1800);
    while (at < LAST_MS) {
      decoys.push({ at, sign: wrong[randomInt(random, wrong.length)]! });
      at += DECOY_MS + 400 + randomInt(random, 2200);
    }
  }
  return { ...state, phase: 'wait', decoys, waitSince: now, signalAt: now + Math.round(wait) };
}

function finishRound(state: ReactionState, random: () => number): ReactionState {
  const times = state.taps.map((tap) => (typeof tap === 'number' ? tap : null)) as [
    number | null,
    number | null,
  ];
  const [a, b] = times;
  let winner: Seat | null = null;
  let reason: RoundResult['reason'];
  if (state.early[0] || state.early[1]) {
    reason = 'early';
    if (!(state.early[0] && state.early[1])) winner = state.early[0] ? 1 : 0;
  } else if (a === null || b === null) {
    reason = 'slow';
    if (a !== null) winner = 0;
    if (b !== null) winner = 1;
  } else if (Math.abs(a! - b!) < SAME_MS) {
    reason = 'same';
  } else {
    reason = 'faster';
    winner = a! < b! ? 0 : 1;
  }
  const wins: [number, number] = [...state.wins];
  if (winner !== null) wins[winner]++;
  const best = SEATS.map((seat) => {
    const time = times[seat]!;
    const old = state.best[seat];
    if (state.early[seat] || time === null) return old;
    return old === null ? time : Math.min(old, time);
  }) as [number | null, number | null];
  const done: ReactionState = {
    ...state,
    wins,
    best,
    last: { round: state.round, winner, reason, times, early: state.early },
  };
  if (winner !== null && wins[winner] >= state.target) return { ...done, phase: 'over' };
  return nextRound(done, random);
}

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('ready') }),
  z.strictObject({ type: z.literal('early') }),
  z.strictObject({ type: z.literal('tap'), ms: z.number().int().min(0).max(SLOW_MS) }),
  z.strictObject({ type: z.literal('slow') }),
]);

const engine: DuelEngine<ReactionState, ReactionMove, ReactionView> = {
  options: [
    { key: 'target', values: ['3', '5', '7'], default: '5' },
    { key: 'signs', values: ['tricky', 'plain'], default: 'tricky' },
  ],
  moveSchema,

  setup: (options, _starter, ctx) =>
    nextRound(
      {
        target: options.target === '3' ? 3 : options.target === '7' ? 7 : 5,
        tricky: options.signs !== 'plain',
        phase: 'ready',
        round: 0,
        ready: [false, false],
        sign: SIGNS[randomInt(ctx.random, SIGNS.length)]!,
        decoys: [],
        waitSince: 0,
        signalAt: 0,
        until: 0,
        taps: ['open', 'open'],
        early: [false, false],
        wins: [0, 0],
        last: null,
        best: [null, null],
      },
      ctx.random,
    ),

  active(state) {
    if (state.phase === 'ready') return SEATS.filter((seat) => !state.ready[seat]);
    if (state.phase === 'wait') return SEATS;
    if (state.phase === 'grace') return SEATS.filter((seat) => !state.early[seat]);
    if (state.phase === 'go') return SEATS.filter((seat) => state.taps[seat] === 'open');
    return [];
  },

  move(state, seat, move, ctx) {
    if (move.type === 'ready') {
      if (state.phase !== 'ready') return { ok: false, error: 'INVALID_MOVE' };
      const ready: [boolean, boolean] = [...state.ready];
      ready[seat] = true;
      const next = { ...state, ready };
      return {
        ok: true,
        state: ready[0] && ready[1] ? startWait(next, ctx.random, ctx.now) : next,
      };
    }
    if (state.phase === 'ready') return { ok: false, error: 'tooLate' };

    const guessed = move.type === 'tap' && move.ms < GUESS_MS;
    if (move.type === 'early' || guessed) {
      const early: [boolean, boolean] = [...state.early];
      early[seat] = true;
      const next: ReactionState = { ...state, early };
      const other = otherSeat(seat);
      if (!early[other] && state.taps[other] === 'open') {
        return { ok: true, state: { ...next, phase: 'grace', until: ctx.now + GRACE_MS } };
      }
      // During the signal this phone had not shown it yet, or the tap was a guess
      return { ok: true, state: finishRound(next, ctx.random) };
    }

    // In the short wait after a false start the other person may still tap in time
    if (state.phase === 'wait') return { ok: false, error: 'INVALID_MOVE' };
    const taps: ReactionState['taps'] = [...state.taps];
    taps[seat] = move.type === 'tap' ? move.ms : 'slow';
    const next = { ...state, taps };
    return {
      ok: true,
      state: state.phase === 'go' && taps.includes('open') ? next : finishRound(next, ctx.random),
    };
  },

  view(state, seat) {
    const own = state.taps[seat];
    return {
      target: state.target,
      tricky: state.tricky,
      phase: state.phase,
      round: state.round,
      ready: state.ready,
      sign: state.sign,
      decoys: state.decoys,
      waitSince: state.waitSince,
      tapped: [state.taps[0] !== 'open', state.taps[1] !== 'open'],
      ownTime: typeof own === 'number' ? own : null,
      wins: state.wins,
      last: state.last,
      best: state.best,
    };
  },

  result(state) {
    if (state.phase !== 'over') return null;
    return { winner: state.wins[0] > state.wins[1] ? 0 : 1, score: state.wins };
  },

  deadline(state) {
    if (state.phase === 'wait') return state.signalAt;
    if (state.phase === 'grace') return state.until;
    if (state.phase === 'go') return state.until + GIVE_UP_MS;
    return null;
  },

  expire(state, ctx) {
    if (state.phase === 'wait') return { ...state, phase: 'go', until: ctx.now };
    return finishRound(state, ctx.random);
  },
};

export default engine;
