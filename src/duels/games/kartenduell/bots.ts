import { cardDef } from './cards';
import engine, { type ClashMove, type ClashState, LANES, type Lanes, targetsOf } from './engine';
import { otherSeat, type Seat } from '../../types';

/** Simple players for the balance test. Not part of the game. */

type Random = () => number;

/** `bold` goes for the reef, `careful` for the animals. */
export type Style = 'bold' | 'careful';

const REEF_WORTH: Record<Style, number> = { bold: 1.4, careful: 0.7 };

const lanesValue = (lanes: Lanes) =>
  lanes.reduce((sum, unit) => {
    if (!unit) return sum;
    const def = cardDef(unit.card);
    const traits = def.kind === 'animal' ? def : null;
    const extra =
      (traits?.poison ? 2 : 0) +
      (traits?.leap ? 1.5 : 0) +
      (traits?.shield ? 1.5 : 0) +
      (traits?.sweep ? 2 : 0) +
      (traits?.tend ? 2 : 0) +
      (traits?.regrow ? 1 : 0);
    return sum + unit.attack * 1.3 + Math.min(unit.health, 8) * 0.7 + extra + 0.5;
  }, 0);

function score(state: ClashState, seat: Seat, style: Style): number {
  const other = otherSeat(seat);
  if (state.winner !== null) return state.winner === seat ? 1000 : -1000;
  const own = state.sides[seat];
  const enemy = state.sides[other];
  // What will hit us next turn when nothing changes.
  let threat = 0;
  for (let lane = 0; lane < LANES; lane++) {
    const unit = enemy.lanes[lane];
    if (!unit || unit.stunned) continue;
    const def = cardDef(unit.card);
    const leaps = def.kind === 'animal' && def.leap;
    if (!own.lanes[lane] || leaps) threat += unit.attack;
  }
  if (threat >= own.reef) return -500 - threat;
  return (
    lanesValue(own.lanes) -
    lanesValue(enemy.lanes) +
    own.reef * 0.8 -
    enemy.reef * REEF_WORTH[style] -
    threat * 0.6 +
    own.hand.length * 1.6 -
    enemy.hand.length * 1.6
  );
}

const quiet = { random: () => 0.5, now: 0 };

function apply(state: ClashState, seat: Seat, move: ClashMove): ClashState | null {
  const result = engine.move(state, seat, move, quiet);
  return result.ok ? result.state : null;
}

export function legalPlays(state: ClashState, seat: Seat): ClashMove[] {
  const own = state.sides[seat];
  const enemy = state.sides[otherSeat(seat)];
  const moves: ClashMove[] = [];
  own.hand.forEach((card, index) => {
    if (cardDef(card).cost > own.energy || own.hand.indexOf(card) !== index) return;
    const targets = targetsOf(card, own.lanes, enemy.lanes);
    if (targets === null) moves.push({ type: 'play', index });
    else targets.forEach((lane) => moves.push({ type: 'play', index, lane }));
  });
  return moves;
}

const ended = (state: ClashState, seat: Seat, style: Style) =>
  score(apply(state, seat, { type: 'end' })!, seat, style);

/** Tries every card, looks at the board after the attack and takes the best, one card at a time. */
export function greedyMove(
  state: ClashState,
  seat: Seat,
  random: Random,
  style: Style = 'careful',
): ClashMove {
  let best: ClashMove = { type: 'end' };
  let bestScore = ended(state, seat, style) + 0.2;
  for (const move of legalPlays(state, seat)) {
    const next = apply(state, seat, move);
    if (!next) continue;
    // A little noise, so the bots do not always play the same way.
    const value = ended(next, seat, style) + random() * 0.6;
    if (value > bestScore) {
      best = move;
      bestScore = value;
    }
  }
  return best;
}
