import { pick } from '../../kit/random';
import type { Seat } from '../../types';
import { canAttack, connected, type RealmMove, type RealmState, reinforcementOf } from './engine';
import { islandOf, NEIGHBOURS, REGIONS } from './map';
import { conquestChance } from './odds';

/** Simple opponents for the balance test. */
export type BotStyle = 'bold' | 'careful';

const ALL = Array.from({ length: REGIONS }, (_, i) => i);

/** How much it is worth to take a region, times the chance to get it. */
function gain(state: RealmState, seat: Seat, from: number, to: number, troops: number): number {
  const chance = conquestChance(troops - 1, state.troops[to]!);
  const owners = state.owners.with(to, seat);
  const enemyIsland = ALL.filter((i) => islandOf(i) === islandOf(to) && i !== to).every(
    (i) => state.owners[i] !== null && state.owners[i] !== seat,
  );
  const worth =
    1 +
    (reinforcementOf(owners, seat) - reinforcementOf(state.owners, seat)) +
    (state.owners[to] === null ? 0 : 0.7) +
    (enemyIsland ? 1.5 : 0);
  return chance * worth;
}

export function botMove(
  state: RealmState,
  seat: Seat,
  random: () => number,
  style: BotStyle,
): RealmMove {
  const own = ALL.filter((i) => state.owners[i] === seat);
  const enemies = (i: number) => NEIGHBOURS[i]!.filter((n) => state.owners[n] !== seat);

  if (state.phase === 'place') {
    let best = { region: pick(random, own), value: -1 };
    for (const from of own) {
      for (const to of enemies(from)) {
        const value =
          gain(state, seat, from, to, state.troops[from]! + state.reserve) + random() * 0.05;
        if (value > best.value) best = { region: from, value };
      }
    }
    return { type: 'place', troops: [{ region: best.region, count: state.reserve }] };
  }

  if (state.phase === 'occupy') {
    const { from, to } = state.pending!;
    const free = state.troops[from]! - 1;
    if (enemies(from).length === 0) return { type: 'occupy', count: free + 1 };
    return { type: 'occupy', count: enemies(to).length === 0 ? 1 : Math.ceil(free / 2) + 1 };
  }

  const limit = style === 'bold' ? 0.5 : 0.7;
  const lastRound = state.round === state.rounds;
  let best: { from: number; to: number; value: number } | null = null;
  for (const from of own) {
    for (const to of enemies(from)) {
      if (!canAttack(state, seat, from, to)) continue;
      const chance = conquestChance(state.troops[from]! - 1, state.troops[to]!);
      if (chance < (lastRound ? 0.3 : limit)) continue;
      const value = gain(state, seat, from, to, state.troops[from]!);
      if (!best || value > best.value) best = { from, to, value };
    }
  }
  if (best) return { type: 'attack', from: best.from, to: best.to, toEnd: true };

  const idle = own
    .filter((i) => enemies(i).length === 0 && state.troops[i]! > 1)
    .sort((a, b) => state.troops[b]! - state.troops[a]!)[0];
  if (idle !== undefined) {
    const front = connected(state.owners, idle)
      .filter((i) => enemies(i).length > 0)
      .sort((a, b) => state.troops[b]! - state.troops[a]!)[0];
    if (front !== undefined) {
      return { type: 'move', from: idle, to: front, count: state.troops[idle]! - 1 };
    }
  }
  return { type: 'end' };
}
