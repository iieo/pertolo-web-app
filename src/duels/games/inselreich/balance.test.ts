import { expect, test } from 'vitest';

import { seededRandom } from '../../kit/random';
import type { Seat } from '../../types';
import { type BotStyle, botMove } from './bots';
import engine, { troopsOf } from './engine';

// A quick check by default. For numbers worth tuning by, set REALM_GAMES=2000 and --testTimeout.
const GAMES = Number(process.env.REALM_GAMES ?? 100);

function measure(rounds: string, first: BotStyle, second: BotStyle) {
  let starter = 0;
  let early = 0;
  let turns = 0;
  let actions = 0;
  let troops = 0;
  for (let seed = 1; seed <= GAMES; seed++) {
    const random = seededRandom(seed * 15485863);
    const ctx = { random, now: 0 };
    const begins = (seed % 2) as Seat;
    let state = engine.setup({ rounds }, begins, ctx);
    while (state.phase !== 'over') {
      const move = botMove(state, state.turn, random, state.turn === begins ? first : second);
      const result = engine.move(state, state.turn, move, ctx);
      if (!result.ok) throw new Error(`${result.error} ${JSON.stringify(move)}`);
      ({ state } = result);
      actions++;
    }
    starter += state.winner === 'draw' ? 0.5 : state.winner === begins ? 1 : 0;
    if (state.round < state.rounds) early++;
    turns += state.round;
    troops += troopsOf(state, 0) + troopsOf(state, 1);
  }
  return {
    starter: starter / GAMES,
    early: early / GAMES,
    rounds: turns / GAMES,
    actions: actions / GAMES,
    troops: troops / GAMES,
  };
}

test.each(['6', '8', '10'])('going first is worth little with %s rounds', (rounds) => {
  const styles: BotStyle[] = ['bold', 'careful'];
  const runs = styles.flatMap((first) =>
    styles.map((second) => ({ first, second, ...measure(rounds, first, second) })),
  );
  if (process.env.REALM_GAMES) console.table(runs);
  const even = runs.filter((run) => run.first === run.second);
  const starter = even.reduce((sum, run) => sum + run.starter, 0) / even.length;
  expect(starter).toBeGreaterThan(0.42);
  expect(starter).toBeLessThan(0.58);
});
