import { expect, test } from 'vitest';

import { seededRandom, shuffled } from '../../kit/random';
import { SEATS } from '../../types';
import { BEAST_IDS, type BeastId } from './beasts';
import { botChoice } from './bot';
import engine, { type SeaMove, type SeaState, TEAM_SIZE } from './engine';

const GAMES = Number(process.env.BALANCE_GAMES ?? 2400);

/** Random teams, both sides played by the same bot. Run with BALANCE_GAMES=12000 after changes. */
test('no animal is too strong or too weak', { timeout: 600_000 }, () => {
  const random = seededRandom(20);
  const ctx = { random, now: 0 };
  const play = (state: SeaState, seat: 0 | 1, move: SeaMove) => {
    const result = engine.move(state, seat, move, ctx);
    if (!result.ok) throw new Error(result.error);
    return result.state;
  };
  const won = new Map<BeastId, { games: number; points: number }>(
    BEAST_IDS.map((id) => [id, { games: 0, points: 0 }]),
  );
  const seatPoints = [0, 0];
  const lengths: number[] = [];

  for (let game = 0; game < GAMES; game++) {
    const teams = SEATS.map(() => shuffled(random, BEAST_IDS).slice(0, TEAM_SIZE));
    let state = engine.setup({}, 0, ctx);
    for (const seat of SEATS) state = play(state, seat, { type: 'team', beasts: teams[seat]! });
    while (state.winner === null) {
      const seat = engine.active(state)[0]!;
      state = play(state, seat, botChoice(state, seat, random));
    }
    lengths.push(state.round - 1);
    for (const seat of SEATS) {
      const points = state.winner === 'draw' ? 0.5 : state.winner === seat ? 1 : 0;
      seatPoints[seat]! += points;
      for (const id of teams[seat]!) {
        const entry = won.get(id)!;
        entry.games += 1;
        entry.points += points;
      }
    }
  }

  const rates = [...won].map(([id, { games, points }]) => [id, (100 * points) / games] as const);
  if (process.env.BALANCE_GAMES) {
    const median = lengths.sort((a, b) => a - b)[GAMES >> 1];
    const text = rates.map(([id, rate]) => `${id} ${rate.toFixed(1)}`).join(', ');
    process.stdout.write(`${text}, median ${median} rounds\n`);
  }
  for (const [id, rate] of rates) {
    expect(rate, id).toBeGreaterThan(42);
    expect(rate, id).toBeLessThan(58);
  }
  expect(Math.abs(seatPoints[0]! / GAMES - 0.5)).toBeLessThan(0.04);
});
