import { randomInt } from '../../kit/random';
import { otherSeat, type Seat, SEATS } from '../../types';
import { BEASTS } from './beasts';
import engine, { type Choice, type SeaState } from './engine';

/** Plays for the balance test: looks one round ahead against everything the other seat could do. */

export function legalChoices(state: SeaState, seat: Seat): Choice[] {
  const team = state.teams[seat]!;
  const me = team[state.front[seat]]!;
  const bench = team.flatMap((f, to): Choice[] =>
    f.life > 0 && to !== state.front[seat] ? [{ type: 'switch', to }] : [],
  );
  if (state.phase === 'replace') return bench;
  const attacks = me.uses.flatMap((left, slot): Choice[] =>
    left === 0 ? [] : [{ type: 'attack', slot }],
  );
  return [...attacks, ...bench];
}

function worth(state: SeaState, seat: Seat): number {
  let total = 0;
  for (const s of SEATS) {
    const sign = s === seat ? 1 : -1;
    state.teams[s]!.forEach((f, i) => {
      if (f.life === 0) return;
      const front = i === state.front[s];
      let value = 0.35 + f.life / BEASTS[f.id].life;
      if (f.status) value -= f.status.kind === 'poison' ? 0.14 : 0.1;
      if (f.charged) value += 0.13;
      if (front) {
        const foe = state.teams[otherSeat(s)]![state.front[otherSeat(s)]]!;
        const best = Math.max(
          ...BEASTS[f.id].attacks.map((a) => a.power * matchup(a.type, BEASTS[foe.id].type)),
        );
        value += best / 320;
      }
      total += sign * value;
    });
  }
  return total;
}

const matchup = (a: string, b: string) => FACTOR.get(`${a}>${b}`) ?? 1;
const FACTOR = new Map<string, number>();
for (const [a, b] of [
  ['jaw', 'shell'],
  ['shell', 'spark'],
  ['spark', 'wave'],
  ['wave', 'venom'],
  ['venom', 'jaw'],
] as const) {
  FACTOR.set(`${a}>${b}`, 1.5);
  FACTOR.set(`${b}>${a}`, 0.7);
}

function outcome(
  state: SeaState,
  seat: Seat,
  mine: Choice,
  theirs: Choice | null,
  random: () => number,
): number {
  const ctx = { random, now: 0 };
  let next = state;
  if (theirs) {
    const first = engine.move(next, otherSeat(seat), theirs, ctx);
    if (first.ok) next = first.state;
  }
  const second = engine.move(next, seat, mine, ctx);
  return second.ok ? worth(second.state, seat) : -Infinity;
}

const sum = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);

/** A sensible, not perfectly predictable choice. */
export function botChoice(state: SeaState, seat: Seat, random: () => number): Choice {
  const mine = legalChoices(state, seat);
  if (random() < 0.04) return mine[randomInt(random, mine.length)]!;
  const open: SeaState = { ...state, choices: [null, null] };
  const theirs = engine.active(open).includes(otherSeat(seat))
    ? legalChoices(open, otherSeat(seat))
    : [null];
  const table = theirs.map((their) => mine.map((my) => outcome(open, seat, my, their, random)));
  // The other seat rather takes what is bad for this one on average.
  const weights = table.map((row) => Math.exp((-5 * sum(row)) / row.length));
  const scores = mine.map(
    (_, i) => sum(table.map((row, t) => row[i]! * weights[t]!)) / sum(weights),
  );
  const best = Math.max(...scores);
  const soft = scores.map((score) => Math.exp((score - best) * 22));
  let rest = random() * sum(soft);
  for (let i = 0; i < soft.length; i++) {
    rest -= soft[i]!;
    if (rest <= 0) return mine[i]!;
  }
  return mine[scores.indexOf(best)]!;
}
