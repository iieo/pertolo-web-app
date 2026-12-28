/** Chances of an attack, worked out from all throws of the dice. */

export const MAX_ATTACK_DICE = 3;
export const MAX_DEFEND_DICE = 2;

export interface Losses {
  attack: number;
  defend: number;
}

/** Highest against highest, then second against second. The defender wins a tie. */
export function compare(attack: readonly number[], defend: readonly number[]): Losses {
  const a = attack.toSorted((x, y) => y - x);
  const d = defend.toSorted((x, y) => y - x);
  const losses = { attack: 0, defend: 0 };
  for (let i = 0; i < Math.min(a.length, d.length); i++) {
    if (a[i]! > d[i]!) losses.defend++;
    else losses.attack++;
  }
  return losses;
}

function throws(dice: number): number[][] {
  if (dice === 0) return [[]];
  return throws(dice - 1).flatMap((rest) => [1, 2, 3, 4, 5, 6].map((value) => [...rest, value]));
}

type Outcome = Losses & { chance: number };
const outcomes = new Map<string, Outcome[]>();

function outcomesOf(attackDice: number, defendDice: number): Outcome[] {
  const key = `${attackDice}${defendDice}`;
  const known = outcomes.get(key);
  if (known) return known;
  const counts = new Map<number, number>();
  const defences = throws(defendDice);
  const attacks = throws(attackDice);
  for (const attack of attacks) {
    for (const defend of defences) {
      const lost = compare(attack, defend).attack;
      counts.set(lost, (counts.get(lost) ?? 0) + 1);
    }
  }
  const compared = Math.min(attackDice, defendDice);
  const list = [...counts].map(([lost, count]) => ({
    attack: lost,
    defend: compared - lost,
    chance: count / (attacks.length * defences.length),
  }));
  outcomes.set(key, list);
  return list;
}

const chances = new Map<string, number>();

/** Chance to conquer when the attack goes on to the end. `attackers` does not count the one who stays. */
export function conquestChance(attackers: number, defenders: number): number {
  if (defenders <= 0) return 1;
  if (attackers <= 0) return 0;
  const key = `${attackers}-${defenders}`;
  const known = chances.get(key);
  if (known !== undefined) return known;
  const chance = outcomesOf(
    Math.min(MAX_ATTACK_DICE, attackers),
    Math.min(MAX_DEFEND_DICE, defenders),
  ).reduce(
    (sum, outcome) =>
      sum + outcome.chance * conquestChance(attackers - outcome.attack, defenders - outcome.defend),
    0,
  );
  chances.set(key, chance);
  return chance;
}
