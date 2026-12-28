import { expect, test } from 'vitest';

import { pick, seededRandom } from '../../kit/random';
import type { Seat } from '../../types';
import { greedyMove, type Style } from './bots';
import { CARD_IDS, type CardId } from './cards';
import engine from './engine';

// A quick check by default. For numbers worth tuning by, set CLASH_GAMES=2500 and --testTimeout.
const GAMES = Number(process.env.CLASH_GAMES ?? 100);

/** Bots pick at random and play sensibly. That shows what the start and each card are worth. */
function measure(games: number, first: Style, second: Style) {
  const cards = Object.fromEntries(CARD_IDS.map((id) => [id, { games: 0, wins: 0 }])) as Record<
    CardId,
    { games: number; wins: number }
  >;
  let starterWins = 0;
  let rounds = 0;
  let longest = 0;
  const lengths: number[] = [];
  let reef = 0;
  let plays = 0;
  for (let seed = 1; seed <= games; seed++) {
    const random = seededRandom(seed * 104729);
    const ctx = { random, now: 0 };
    const starter = (seed % 2) as Seat;
    let state = engine.setup({}, starter, ctx);
    while (state.phase !== 'over') {
      const seat = engine.active(state)[0]!;
      const move =
        state.phase === 'draft'
          ? { type: 'pick' as const, card: pick(random, state.offers[state.picks[seat].length]!) }
          : greedyMove(state, seat, random, seat === starter ? first : second);
      if (move.type === 'play') plays++;
      const result = engine.move(state, seat, move, ctx);
      if (!result.ok) throw new Error(result.error);
      ({ state } = result);
    }
    const winner = state.winner!;
    if (winner === starter) starterWins++;
    rounds += state.round;
    lengths.push(state.round);
    longest = Math.max(longest, state.round);
    reef += state.sides[winner].reef;
    for (const seat of [0, 1] as const) {
      for (const card of state.picks[seat]) {
        cards[card].games++;
        if (seat === winner) cards[card].wins++;
      }
    }
  }
  lengths.sort((a, b) => a - b);
  return {
    starter: starterWins / games,
    rounds: rounds / games,
    p10: lengths[Math.floor(games * 0.1)],
    p90: lengths[Math.floor(games * 0.9)],
    longest,
    reef: reef / games,
    plays: plays / games,
    cards: Object.fromEntries(
      Object.entries(cards)
        .map(([id, { games: n, wins }]) => [id, wins / n] as const)
        .sort((a, b) => b[1] - a[1]),
    ),
  };
}

test('the start and the cards are balanced', () => {
  const styles: Style[] = ['bold', 'careful'];
  const runs = styles.flatMap((first) =>
    styles.map((second) => ({ first, second, ...measure(GAMES, first, second) })),
  );
  if (process.env.CLASH_GAMES) console.log(runs);
  const starter = runs.reduce((sum, run) => sum + run.starter, 0) / runs.length;
  expect(starter).toBeGreaterThan(0.43);
  expect(starter).toBeLessThan(0.57);
  for (const id of CARD_IDS) {
    const wins = runs.reduce((sum, run) => sum + run.cards[id]!, 0) / runs.length;
    expect(wins, id).toBeGreaterThan(0.33);
    expect(wins, id).toBeLessThan(0.67);
  }
}, 120_000);
