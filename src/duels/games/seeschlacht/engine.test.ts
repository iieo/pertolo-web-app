import { describe, expect, test } from 'vitest';

import { pick, shuffled } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import { otherSeat } from '../../types';
import { BEAST_IDS, BEAST_TYPES, BEASTS, beats, type BeastId } from './beasts';
import engine, {
  CHARGE,
  damageOf,
  GUARD,
  POISON,
  type SeaState,
  STATUS_ROUNDS,
  STORM_ROUND,
  STORM_STEP,
} from './engine';

const team = (...beasts: BeastId[]) => ({ type: 'team', beasts }) as const;
const attack = (slot: number) => ({ type: 'attack', slot }) as const;
const change = (to: number) => ({ type: 'switch', to }) as const;

function fight(a: BeastId[], b: BeastId[]) {
  return startGame(engine)
    .play(0, team(...a))
    .play(1, team(...b));
}
const front = (state: SeaState, seat: 0 | 1) => state.teams[seat]![state.front[seat]]!;
const steps = (game: ReturnType<typeof fight>, seat: 0 | 1 = 0) =>
  game.view(seat).news!.steps.map((s) => s.type);

describe('animals', () => {
  test('fifteen animals, three of each type, all with own speed', () => {
    expect(BEAST_IDS).toHaveLength(15);
    for (const type of BEAST_TYPES) {
      expect(BEAST_IDS.filter((id) => BEASTS[id].type === type)).toHaveLength(3);
    }
    expect(new Set(BEAST_IDS.map((id) => BEASTS[id].speed)).size).toBe(15);
    const ids = BEAST_IDS.flatMap((id) => BEASTS[id].attacks.map((a) => a.id));
    expect(new Set(ids).size).toBe(60);
  });

  test('every animal can always attack and has a second type to attack with', () => {
    for (const id of BEAST_IDS) {
      const attacks = BEASTS[id].attacks;
      expect(attacks.some((a) => a.power > 0 && a.uses === undefined)).toBe(true);
      expect(new Set(attacks.map((a) => a.type)).size).toBeGreaterThan(1);
    }
  });

  test('the types form one ring', () => {
    let type = BEAST_TYPES[0] as (typeof BEAST_TYPES)[number];
    const seen = new Set();
    for (let i = 0; i < 5; i++) {
      seen.add(type);
      type = beats(type);
    }
    expect(seen.size).toBe(5);
    expect(type).toBe(BEAST_TYPES[0]);
  });
});

describe('teams', () => {
  test('both choose in secret, then everything is open', () => {
    const game = startGame(engine).play(1, team('crab', 'ray', 'orca'));
    expect(game.active()).toEqual([0]);
    expect(game.view(0).enemy).toEqual([]);
    expect(game.view(0).otherReady).toBe(true);
    expect(game.refuse(0, team('crab', 'crab', 'orca'))).toBe('twice');
    expect(game.refuse(0, { type: 'team', beasts: ['crab', 'ray'] })).toBe('INVALID_MOVE');
    game.play(0, team('crab', 'jelly', 'orca'));
    expect(game.view(0).enemy.map((f) => f.id)).toEqual(['crab', 'ray', 'orca']);
    expect(game.active()).toEqual([0, 1]);
  });

  test('dealt teams share no animal', () => {
    const game = startGame(engine, { options: { team: 'random' } });
    const ids = game.state.teams.flatMap((t) => t!.map((f) => f.id));
    expect(new Set(ids).size).toBe(6);
  });
});

describe('a round', () => {
  test('the choice stays secret until both have chosen', () => {
    const game = fight(['shark', 'ray', 'orca'], ['crab', 'jelly', 'whale']);
    const before = JSON.stringify(game.view(1));
    game.play(0, attack(1));
    const after = game.view(1);
    expect(after.otherReady).toBe(true);
    expect(JSON.stringify({ ...after, otherReady: false })).toBe(before);
    expect(game.refuse(0, attack(0))).toBe('NOT_YOUR_TURN');
  });

  test('the faster one attacks first, strong and weak count', () => {
    const game = fight(['shark', 'ray', 'orca'], ['crab', 'jelly', 'whale']);
    game.play(1, attack(0)).play(0, attack(0));
    const news = game.view(0).news!.steps;
    expect(news[0]).toMatchObject({ type: 'attack', seat: 0, effect: 'strong', damage: 39 });
    expect(news[1]).toMatchObject({ type: 'attack', seat: 1, effect: 'weak', damage: 20 });
    expect(front(game.state, 1).life).toBe(BEASTS.crab.life - 39);
  });

  test('a quick attack comes before a fast animal', () => {
    const game = fight(['dolphin', 'ray', 'orca'], ['crab', 'jelly', 'whale']);
    game.play(0, attack(0)).play(1, attack(2));
    expect(game.view(0).news!.steps[0]).toMatchObject({ seat: 1, slot: 2 });
  });

  test('switching happens before every attack and ends effects', () => {
    const game = fight(['shark', 'ray', 'orca'], ['jelly', 'crab', 'whale']);
    game.play(0, attack(3)).play(1, attack(1));
    expect(front(game.state, 0)).toMatchObject({ status: { kind: 'poison' }, charged: true });
    game.play(0, change(1)).play(1, attack(0));
    expect(steps(game)).toEqual(['enter', 'attack']);
    expect(game.state.teams[0]![0]).toMatchObject({ status: null, charged: false });
    expect(front(game.state, 0).id).toBe('ray');
    expect(game.refuse(0, change(1))).toBe('alreadyIn');
  });

  test('guard softens the attack and keeps effects away', () => {
    const game = fight(['jelly', 'ray', 'orca'], ['crab', 'shark', 'whale']);
    game.play(0, attack(0)).play(1, attack(3));
    expect(game.view(0).news!.steps[0]).toMatchObject({ type: 'self', seat: 1 });
    expect(front(game.state, 1).life).toBe(BEASTS.crab.life - Math.round(27 * GUARD));
    game.play(0, attack(1)).play(1, attack(3));
    expect(front(game.state, 1).status).toBeNull();
  });

  test('charging makes exactly the next attack stronger', () => {
    const game = fight(['ray', 'shark', 'orca'], ['jelly', 'crab', 'whale']);
    game.play(0, attack(3)).play(1, attack(3));
    const [me, foe] = [front(game.state, 0), front(game.state, 1)];
    const shock = BEASTS.ray.attacks[0];
    expect(damageOf(shock, me, foe)).toBe(Math.round(shock.power * CHARGE));
    game.play(0, attack(0)).play(1, attack(3));
    expect(front(game.state, 0).charged).toBe(false);
  });

  test('poison hurts for three rounds, then it is over', () => {
    const game = fight(['jelly', 'shark', 'orca'], ['turtle', 'crab', 'whale']);
    game.play(0, attack(1)).play(1, attack(0));
    let life = front(game.state, 1).life;
    for (let i = 1; i < STATUS_ROUNDS + 1; i++) {
      game.play(0, attack(3 - (i > 2 ? 3 : 0))).play(1, attack(i === 1 ? 2 : 1));
      if (i <= 2) expect(front(game.state, 1).life).toBe(life - POISON);
      life = front(game.state, 1).life;
    }
    expect(front(game.state, 1).status).toBeNull();
    expect(steps(game)).toContain('over');
  });

  test('used up attacks are refused', () => {
    const game = fight(['shark', 'ray', 'orca'], ['turtle', 'crab', 'whale']);
    game.play(0, attack(3)).play(1, attack(2)).play(0, attack(3)).play(1, attack(2));
    expect(game.refuse(0, attack(3))).toBe('usedUp');
    expect(game.refuse(1, attack(2))).toBe('usedUp');
  });
});

describe('fainting', () => {
  /** Weak animals in front, so that one more hit is enough. */
  function almost(life: [number, number], alive: [number, number] = [3, 3]) {
    const game = fight(['shark', 'ray', 'orca'], ['turtle', 'crab', 'whale']);
    const state = structuredClone(game.state) as SeaState;
    for (const seat of [0, 1] as const) {
      state.teams[seat]![0]!.life = life[seat];
      for (let i = alive[seat]; i < 3; i++) state.teams[seat]![i]!.life = 0;
    }
    return startGame(engine, { state });
  }

  test('whoever fainted does not strike back and sends in another animal', () => {
    const game = almost([60, 5]);
    game.play(0, attack(0)).play(1, attack(0));
    expect(steps(game)).toEqual(['attack', 'faint']);
    expect(front(game.state, 0).life).toBe(60);
    expect(game.active()).toEqual([1]);
    expect(game.view(1).mustReplace).toBe(true);
    expect(game.refuse(1, attack(0))).toBe('INVALID_MOVE');
    expect(game.refuse(1, change(0))).toBe('alreadyIn');
    game.play(1, change(2));
    expect(game.active()).toEqual([0, 1]);
    // Seat 0 still has not seen the round, seat 1 has.
    expect(steps(game, 0)).toEqual(['attack', 'faint', 'enter']);
    expect(steps(game, 1)).toEqual(['enter']);
  });

  test('the last animal comes in by itself', () => {
    const game = almost([60, 5], [3, 2]);
    game.play(0, attack(0)).play(1, attack(0));
    expect(steps(game)).toEqual(['attack', 'faint', 'enter']);
    expect(game.active()).toEqual([0, 1]);
  });

  test('without animals the game is over', () => {
    const game = almost([60, 5], [2, 1]);
    game.play(0, attack(0)).play(1, attack(0));
    expect(game.result()).toEqual({ winner: 0, score: [2, 0] });
  });

  test('both can fall in the same round: draw', () => {
    const game = almost([5, 5], [1, 1]);
    game.play(0, attack(1)).play(1, attack(0));
    expect(game.result()).toEqual({ winner: 'draw', score: [0, 0] });
  });

  test('both replace in secret', () => {
    const game = almost([5, 5]);
    game.play(0, attack(1)).play(1, attack(0));
    expect(game.active()).toEqual([0, 1]);
    game.play(0, change(2));
    expect(game.view(1).front).toEqual([0, 0]);
    expect(JSON.stringify(game.view(1))).not.toContain('"to"');
    game.play(1, change(1));
    expect(game.state.front).toEqual([2, 1]);
  });

  test('the storm ends games in which nobody wants to attack', () => {
    const game = fight(['shark', 'ray', 'orca'], ['turtle', 'crab', 'whale']);
    const state = structuredClone(game.state) as SeaState;
    state.round = STORM_ROUND;
    const late = startGame(engine, { state });
    late.play(0, change(1)).play(1, change(1));
    expect(front(late.state, 0).life).toBe(BEASTS.ray.life - STORM_STEP);
    expect(front(late.state, 1).life).toBe(BEASTS.crab.life - STORM_STEP);
  });
});

test('random games end and keep secrets', () => {
  const summary = playRandomGames(engine, {
    games: 120,
    maxMoves: 200,
    move: ({ view, seat, random }) => {
      if (view.phase === 'pick') {
        return { type: 'team', beasts: shuffled(random, BEAST_IDS).slice(0, 3) };
      }
      const bench = view.own!.flatMap((f, i) => (f.life > 0 && i !== view.front[seat] ? [i] : []));
      if (view.mustReplace) return change(pick(random, bench));
      return random() < 0.2 && bench.length > 0
        ? change(pick(random, bench))
        : attack(Math.floor(random() * 4));
    },
    scramble: (state, seat, random) => {
      const other = otherSeat(seat);
      if (state.phase === 'pick') {
        if (!state.teams[other]) return null;
        const teams: SeaState['teams'] = [...state.teams];
        teams[other] = [...teams[other]!].reverse();
        return { ...state, teams };
      }
      if (!state.choices[other]) return null;
      const choices: SeaState['choices'] = [...state.choices];
      choices[other] = pick(random, [attack(0), change(1), change(2)]);
      return { ...state, choices };
    },
  });
  expect(summary.games).toBe(240);
  expect(summary.results['0']).toBeGreaterThan(40);
  expect(summary.results['1']).toBeGreaterThan(40);
});
