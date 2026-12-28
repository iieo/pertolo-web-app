import { isDeepStrictEqual } from 'node:util';
import type { z } from 'zod';

import { assertPlain } from '@/duels/testing';

import { createRandom, MAX_SEED, randomInt, type SavableRandom } from './kit/random';
import { emptySave, readSave, type SaveRules, writeSave } from './kit/save';
import { STEP } from './kit/use-game-loop';

/** Test helpers for solo games. Only import them from tests. */

/** The smallest and the largest seed and 200 between them. */
export function testSeeds(): number[] {
  const random = createRandom(2026);
  return [0, MAX_SEED, ...Array.from({ length: 200 }, () => randomInt(random, MAX_SEED + 1))];
}

export function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
}

export interface RandomRuns<State> {
  start: (seed: number) => State;
  /**
   * One random action, returns the next state. Return null for an action the rules refuse, it is
   * called up to 500 times until one is allowed.
   */
  act: (state: State, random: SavableRandom) => State | null;
  isOver: (state: State) => boolean;
  /** Schema of the run. Every state is sent through JSON and has to come back the same. */
  schema?: z.ZodType<State>;
  /** Extra checks after every action. Throw or use expect. */
  check?: (state: State) => void;
  /** Default 25. */
  games?: number;
  /** Fails when a game takes longer. Default 3000. */
  maxActions?: number;
  /** Largest state as JSON, in characters. Default 200,000, localStorage is small. */
  maxSize?: number;
}

/**
 * Plays whole random games. Throws with the seed when a game never ends, gets stuck, changes its
 * input, or reaches a state that would not survive saving and loading.
 */
export function playRandomRuns<State>({
  start,
  act,
  isOver,
  schema,
  check,
  games = 25,
  maxActions = 3000,
  maxSize = 200_000,
}: RandomRuns<State>): { longest: number; largest: number; ends: State[] } {
  const summary = { longest: 0, largest: 0, ends: [] as State[] };
  for (let seed = 1; seed <= games; seed++) {
    let actions = 0;
    try {
      const random = createRandom(seed * 7919);
      const inspect = (state: State): State => {
        assertPlain(state);
        const json = JSON.stringify(state);
        summary.largest = Math.max(summary.largest, json.length);
        if (json.length > maxSize) throw new Error(`State has ${json.length} characters`);
        const copy = JSON.parse(json) as State;
        if (schema) {
          const read = schema.safeParse(copy);
          if (!read.success) throw new Error(`Schema refuses the state: ${read.error.message}`);
          if (!isDeepStrictEqual(read.data, copy)) throw new Error('Schema changes the state');
        }
        check?.(copy);
        return deepFreeze(copy);
      };
      let state = inspect(start(seed));
      while (!isOver(state)) {
        if (actions >= maxActions) throw new Error(`Not over after ${maxActions} actions`);
        let next: State | null = null;
        for (let i = 0; i < 500 && next === null; i++) next = act(state, random);
        if (next === null) throw new Error('No action is possible');
        state = inspect(next);
        actions++;
      }
      summary.ends.push(state);
      summary.longest = Math.max(summary.longest, actions);
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      throw new Error(`${text} (seed ${seed}, action ${actions})`, { cause: error });
    }
  }
  return summary;
}

/** Scripted game: applies the actions one after the other and fails when one is refused. */
export function playScript<State, Action>(
  state: State,
  apply: (state: State, action: Action) => State | null,
  actions: readonly Action[],
): State {
  return actions.reduce((now, action, i) => {
    const next = apply(deepFreeze(now), action);
    if (next === null) throw new Error(`Refused action ${i}: ${JSON.stringify(action)}`);
    return next;
  }, state);
}

/**
 * Real-time engines without a screen: steps a world that changes in place, in the same steps as
 * `useGameLoop`. `each` can press buttons and look at the world. Stops when it returns true.
 */
export function simulate<World>(
  world: World,
  step: (world: World, dt: number) => void,
  seconds: number,
  each?: (world: World, time: number) => boolean | void,
): World {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i++) {
    if (each?.(world, i * STEP)) break;
    step(world, STEP);
  }
  return world;
}

const JUNK = [
  '',
  'null',
  '[]',
  '7',
  '{',
  '{"v":1}',
  '{"v":"x","progress":7,"run":[],"best":3,"plays":-1}',
  '{"v":9999,"progress":{},"run":{}}',
];

/**
 * Proves that progress and run survive saving and loading, and that broken data never throws and
 * never costs more than it has to.
 */
export function checkSave<Progress, Run>(
  rules: SaveRules<Progress, Run>,
  { progress, run }: { progress: Progress; run: Run },
): void {
  const fail = (text: string) => {
    throw new Error(text);
  };
  const same = (a: unknown, b: unknown, what: string) => {
    if (!isDeepStrictEqual(a, b)) fail(`${what} does not survive saving`);
  };
  assertPlain(progress, 'progress');
  assertPlain(run, 'run');

  const data = { progress, run, parked: [run], best: { main: 3 }, plays: 2 };
  const text = writeSave(rules, data);
  const read = readSave(rules, text);
  if (!read.intact) fail('The schema refuses the progress');
  same(read.data, data, 'The save');
  const fresh = emptySave(rules);
  const again = readSave(rules, writeSave(rules, fresh));
  if (!again.intact) fail('The schema refuses newProgress()');
  same(again.data, fresh, 'newProgress()');

  const broken = { ...(JSON.parse(text) as object), run: { nonsense: true } };
  const saved = readSave(rules, JSON.stringify(broken));
  same(saved.data.progress, progress, 'The progress next to a broken run');
  same(saved.data.parked, [run], 'The other run next to a broken one');
  if (saved.data.run !== null) fail('The schema of the run accepts nonsense');

  for (const junk of [...JUNK, text.slice(0, -5)]) readSave(rules, junk);
}
