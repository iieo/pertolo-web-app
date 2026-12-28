import { isDeepStrictEqual } from 'node:util';

import { applyMove, engineVersion, expireDue, normalizeOptions } from './core';
import { randomInt, seededRandom } from './kit/random';
import {
  type AnyDuelEngine,
  type DuelEngine,
  type DuelOptions,
  type DuelResult,
  type EngineContext,
  type Seat,
  SEATS,
} from './types';

/** Test helper for engines. Only import it from tests. */

export interface RandomPlay<State, Move, View> {
  /**
   * A random move for this seat. Illegal ones are fine as long as legal ones come up often enough:
   * it is called up to 500 times per turn. Return null when this seat has nothing to do.
   */
  move: (args: { state: State; view: View; seat: Seat; random: () => number }) => Move | null;
  /** Games per combination of options. Default 25. */
  games?: number;
  /** Fails when a game takes longer. Default 3000. */
  maxMoves?: number;
  /** Option sets to play. Default: every value of every option once. */
  options?: readonly DuelOptions[];
  /**
   * Values this seat must not see right now, for example the cards of the other person. The test
   * fails when one of them appears anywhere in the view. Give distinctive values, not single numbers.
   */
  secrets?: (state: State, seat: Seat) => readonly unknown[];
  /**
   * Stronger check: the same state with other secrets this seat cannot know, for example the hidden
   * cards dealt again. The view of the seat must stay exactly the same. Return null to skip.
   */
  scramble?: (state: State, seat: Seat, random: () => number) => State | null;
  /** Extra checks after every move. Throw or use expect. */
  check?: (state: State) => void;
  /** Default 60,000 bytes of JSON. */
  maxStateBytes?: number;
  /** Upper limit of one move as JSON. Default 8,000 bytes. */
  maxMoveBytes?: number;
}

export interface RandomPlaySummary {
  games: number;
  /** How often each result came up: "0", "1", "draw", "won", "lost". */
  results: Record<string, number>;
  longest: number;
  largestState: number;
}

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}

/** Throws for everything JSON would change without a word: Map, Date, NaN, functions, holes. */
export function assertPlain(value: unknown, path = 'state'): void {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`${path} is ${value}`);
    return;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) assertPlain(value[i], `${path}[${i}]`);
    return;
  }
  if (typeof value === 'object') {
    const prototype: unknown = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new Error(`${path} is not a plain object`);
    }
    for (const [key, inner] of Object.entries(value)) {
      if (inner !== undefined) assertPlain(inner, `${path}.${key}`);
    }
    return;
  }
  throw new Error(`${path} is ${typeof value}`);
}

export function containsValue(haystack: unknown, needle: unknown): boolean {
  if (typeof haystack === 'string') {
    return typeof needle === 'string' && needle !== '' && haystack.includes(needle);
  }
  if (typeof haystack !== 'object' || haystack === null) return haystack === needle;
  const inner = Object.values(haystack);
  if (
    typeof needle === 'object' &&
    needle !== null &&
    Object.keys(needle).length === inner.length &&
    isDeepStrictEqual(haystack, needle)
  ) {
    return true;
  }
  return inner.some((value) => containsValue(value, needle));
}

function optionSets(engine: AnyDuelEngine): DuelOptions[] {
  const defaults = normalizeOptions(engine, null);
  const others = (engine.options ?? []).flatMap((option) =>
    option.values
      .filter((value) => value !== option.default)
      .map((value) => ({ ...defaults, [option.key]: value })),
  );
  return [defaults, ...others];
}

function resultKey(result: DuelResult): string {
  return 'team' in result ? result.team : String(result.winner);
}

/**
 * Plays whole random games and throws with the seed when something is wrong: a game that never
 * ends, a mutated input, a state JSON cannot carry, `active` and `result` that disagree, a schema
 * that lets unknown keys through, or a view that shows secrets.
 */
export function playRandomGames<State, Move, View>(
  typed: DuelEngine<State, Move, View>,
  play: NoInfer<RandomPlay<State, Move, View>>,
): RandomPlaySummary {
  const engine = typed as unknown as AnyDuelEngine;
  const { games = 25, maxMoves = 3000, maxStateBytes = 60_000, maxMoveBytes = 8_000 } = play;
  const summary: RandomPlaySummary = { games: 0, results: {}, longest: 0, largestState: 0 };
  engineVersion(engine);

  for (const options of play.options ?? optionSets(engine)) {
    for (let seed = 1; seed <= games; seed++) {
      const where = `options ${JSON.stringify(options)}, seed ${seed}`;
      let moves = 0;
      try {
        const random = seededRandom(seed * 7919);
        const ctx: EngineContext = { random, now: 1_700_000_000_000 };

        const inspect = (state: unknown): State => {
          assertPlain(state);
          const json = JSON.stringify(state);
          summary.largestState = Math.max(summary.largestState, Buffer.byteLength(json));
          if (Buffer.byteLength(json) > maxStateBytes) {
            throw new Error(`State has ${Buffer.byteLength(json)} bytes`);
          }
          const copy = deepFreeze(JSON.parse(json) as State);
          const active = engine.active(copy);
          const result = engine.result(copy);
          if ((active.length === 0) !== (result !== null)) {
            throw new Error('active() must be empty exactly when there is a result');
          }
          if (new Set(active).size !== active.length) throw new Error('active() repeats a seat');
          for (const seat of SEATS) {
            const view = engine.view(copy, seat);
            assertPlain(view, 'view');
            for (const secret of play.secrets?.(copy, seat) ?? []) {
              if (containsValue(view, secret)) {
                throw new Error(`Seat ${seat} sees the secret ${JSON.stringify(secret)}`);
              }
            }
            const scrambled = play.scramble?.(copy, seat, random);
            if (scrambled) {
              const other = engine.view(deepFreeze(scrambled), seat);
              if (JSON.stringify(other) !== JSON.stringify(view)) {
                throw new Error(`The view of seat ${seat} depends on secrets of the other seat`);
              }
            }
          }
          play.check?.(copy);
          return copy;
        };

        const starter = (seed % 2) as Seat;
        let state = inspect(engine.setup(deepFreeze({ ...options }), starter, { ...ctx }));

        while (!engine.result(state)) {
          if (moves >= maxMoves) throw new Error(`Not over after ${maxMoves} moves`);
          ctx.now += randomInt(random, 4000);
          const deadline = engine.deadline?.(state) ?? null;
          if (deadline !== null && (ctx.now >= deadline || random() < 0.05)) {
            ctx.now = Math.max(ctx.now, deadline);
            const expired = expireDue(engine, state, ctx);
            if (expired === state) throw new Error('expire() changed nothing');
            state = inspect(expired);
            moves++;
            continue;
          }

          let next: State | null = null;
          let lastError = 'no move offered';
          for (let attempt = 0; attempt < 500 && next === null; attempt++) {
            const active = engine.active(state);
            const seat = active[randomInt(random, active.length)]!;
            const view = engine.view(state, seat) as View;
            const move = play.move({ state, view, seat, random });
            if (move === null) continue;
            if (Buffer.byteLength(JSON.stringify(move)) > maxMoveBytes) {
              throw new Error('Move is too large');
            }
            const result = applyMove(engine, state, seat, deepFreeze(move), ctx);
            if (result.ok) {
              const open = { ...(move as object), unknownKey: 1 };
              if (engine.moveSchema.safeParse(open).success) {
                throw new Error('moveSchema accepts unknown keys, use z.strictObject');
              }
              next = inspect(result.state);
            } else lastError = result.error;
          }
          if (next === null) throw new Error(`No legal move found (${lastError})`);
          state = next;
          moves++;
        }
        const key = resultKey(engine.result(state)!);
        summary.results[key] = (summary.results[key] ?? 0) + 1;
        summary.longest = Math.max(summary.longest, moves);
        summary.games++;
      } catch (error) {
        const text = error instanceof Error ? error.message : String(error);
        throw new Error(`${text} (${where}, move ${moves})`, { cause: error });
      }
    }
  }
  return summary;
}

export interface TestGame<State, Move, View> {
  state: State;
  /** Context for the next move. Change `now` to let time pass. */
  ctx: EngineContext;
  /** Plays a move and fails when it is refused. Returns the game for chaining. */
  play: (seat: Seat, move: Move) => TestGame<State, Move, View>;
  /** Returns the error of a move that must be refused. */
  refuse: (seat: Seat, move: unknown) => string;
  view: (seat: Seat) => View;
  active: () => readonly Seat[];
  result: () => DuelResult | null;
}

/** A game for scripted tests: `startGame(engine).play(0, { type: 'drop', col: 3 })`. */
export function startGame<State, Move, View>(
  engine: DuelEngine<State, Move, View>,
  {
    options = {},
    starter = 0,
    seed = 1,
    state,
  }: { options?: DuelOptions; starter?: Seat; seed?: number; state?: State } = {},
): TestGame<State, Move, View> {
  const any = engine as unknown as AnyDuelEngine;
  const ctx: EngineContext = { random: seededRandom(seed), now: 1_700_000_000_000 };
  const game: TestGame<State, Move, View> = {
    state: deepFreeze(state ?? engine.setup(normalizeOptions(any, options), starter, ctx)),
    ctx,
    play(seat, move) {
      const result = applyMove(any, game.state, seat, move, ctx);
      if (!result.ok) throw new Error(`Refused ${JSON.stringify(move)}: ${result.error}`);
      game.state = deepFreeze(result.state as State);
      return game;
    },
    refuse(seat, move) {
      const result = applyMove(any, game.state, seat, move, ctx);
      if (result.ok) throw new Error(`Accepted ${JSON.stringify(move)}`);
      return result.error;
    },
    view: (seat) => engine.view(game.state, seat),
    active: () => engine.active(game.state),
    result: () => engine.result(game.state),
  };
  return game;
}
