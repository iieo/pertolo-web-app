import { describe, expect, test } from 'vitest';

import { pick } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import type { Seat } from '../../types';
import { botMove } from './bots';
import engine, {
  connected,
  islandsOf,
  type RealmState,
  regionsOf,
  reinforcementOf,
  REGIONS_TO_WIN,
} from './engine';
import { CENTRES, islandOf, NEIGHBOURS, regionAt, REGIONS, SEA_LINKS } from './map';
import { compare, conquestChance } from './odds';

/** Letters like on the map: x is seat 0, o is seat 1, a dot is nobody. */
const land = (rows: string) =>
  [...rows.replaceAll(' ', '')].map((sign): Seat | null =>
    sign === 'x' ? 0 : sign === 'o' ? 1 : null,
  );

function realm(owners: string, rest: Partial<RealmState> = {}, seed = 1) {
  const { state } = startGame(engine);
  const full: RealmState = {
    ...state,
    phase: 'act',
    reserve: 0,
    owners: land(owners),
    troops: Array.from({ length: REGIONS }, () => 2),
    ...rest,
  };
  return startGame(engine, { seed, state: full });
}

const troops = (values: Record<number, number>) =>
  Array.from({ length: REGIONS }, (_, i) => values[i] ?? 2);

describe('map', () => {
  test('every region is one piece, holds its centre and has neighbours', () => {
    for (let i = 0; i < REGIONS; i++) {
      expect(regionAt(...(CENTRES[i] as [number, number]))).toBe(i);
      expect(NEIGHBOURS[i]!.length).toBeGreaterThanOrEqual(2);
      for (const n of NEIGHBOURS[i]!) expect(NEIGHBOURS[n]).toContain(i);
    }
  });

  test('islands only touch over the marked ways', () => {
    const across = NEIGHBOURS.flatMap((list, i) =>
      list.filter((n) => n > i && islandOf(n) !== islandOf(i)).map((n) => [i, n]),
    );
    expect(across.sort()).toEqual(SEA_LINKS.map((link) => [...link]).sort());
    expect(connected(land('xxxxxxxxxxxxxxxx'), 0)).toHaveLength(REGIONS - 1);
  });
});

describe('dice', () => {
  test('highest against highest, a tie goes to the defence', () => {
    expect(compare([6, 3, 2], [5, 3])).toEqual({ attack: 1, defend: 1 });
    expect(compare([1, 6], [6])).toEqual({ attack: 1, defend: 0 });
    expect(compare([4, 5, 1], [4, 3])).toEqual({ attack: 0, defend: 2 });
  });

  test('chances are exact', () => {
    expect(conquestChance(1, 1)).toBeCloseTo(15 / 36);
    expect(conquestChance(2, 1)).toBeCloseTo(0.5787 + 0.4213 * (15 / 36), 3);
    expect(conquestChance(0, 3)).toBe(0);
    expect(conquestChance(10, 1)).toBeGreaterThan(0.99);
  });

  test('chances agree with the engine', () => {
    let won = 0;
    const games = 3000;
    const game = realm('xo.. .... .... ...o', { troops: troops({ 0: 6, 1: 4 }) });
    for (let i = 0; i < games; i++) {
      const move = { type: 'attack', from: 0, to: 1, toEnd: true } as const;
      const result = engine.move(game.state, 0, move, game.ctx);
      if (result.ok && result.state.last?.conquered) won++;
    }
    expect(won / games).toBeCloseTo(conquestChance(5, 4), 1);
  });
});

describe('start and new troops', () => {
  test('both get one region on every island', () => {
    const { state } = startGame(engine, { starter: 1 });
    for (const seat of [0, 1] as const) {
      const own = state.owners.flatMap((owner, i) => (owner === seat ? [islandOf(i)] : []));
      expect(own).toEqual([0, 1, 2, 3]);
    }
    expect(state).toMatchObject({ phase: 'place', turn: 1, reserve: 4, round: 1, rounds: 8 });
  });

  test('all troops go to own regions, no more and no less', () => {
    const game = realm('xo.. .... .... ....', { phase: 'place', reserve: 4 });
    const place = (...list: [number, number][]) => ({
      type: 'place' as const,
      troops: list.map(([region, count]) => ({ region, count })),
    });
    expect(game.refuse(0, place([0, 3]))).toBe('placeAll');
    expect(game.refuse(0, place([0, 5]))).toBe('placeAll');
    expect(game.refuse(0, place([0, 3], [1, 1]))).toBe('notOwn');
    expect(game.refuse(0, { type: 'end' })).toBe('INVALID_MOVE');
    expect(game.refuse(1, place([1, 4]))).toBeTruthy();
    expect(game.play(0, place([0, 4])).state).toMatchObject({ phase: 'act', reserve: 0 });
    expect(game.state.troops[0]).toBe(6);
  });

  test('half the regions, at least three, two more for an island', () => {
    expect(reinforcementOf(land('x... .... .... ....'), 0)).toBe(3);
    expect(reinforcementOf(land('xxx. xxx. xx.. x...'), 0)).toBe(4);
    expect(reinforcementOf(land('xxxx .... .... ....'), 0)).toBe(5);
    expect(islandsOf(land('xxxx xxx. oooo ....'), 0)).toEqual([0]);
  });

  test('the second person gets three in the first round', () => {
    const game = realm('xxxx .... oooo ....').play(0, { type: 'end' });
    expect(game.state).toMatchObject({ phase: 'place', turn: 1, reserve: 3, round: 1 });
  });
});

describe('attack', () => {
  test('only from own regions with two troops to a neighbour', () => {
    const game = realm('xx.o .... .... ....', { troops: troops({ 1: 1 }) });
    const attack = (from: number, to: number) => ({ type: 'attack', from, to, toEnd: false });
    expect(game.refuse(0, attack(1, 3))).toBe('attack');
    expect(game.refuse(0, attack(0, 1))).toBe('attack');
    expect(game.refuse(0, attack(3, 0))).toBe('attack');
    expect(game.refuse(0, attack(0, 9))).toBe('attack');
  });

  test('one throw takes as many troops as dice are compared', () => {
    for (let seed = 1; seed < 40; seed++) {
      const game = realm('x..o .... .... ....', { troops: troops({ 0: 9, 3: 5 }) }, seed);
      game.play(0, { type: 'attack', from: 0, to: 3, toEnd: false });
      const last = game.state.last!;
      expect(last.attack).toHaveLength(3);
      expect(last.defend).toHaveLength(2);
      expect(last.lost).toEqual(compare(last.attack, last.defend));
      expect(game.state.troops[0]).toBe(9 - last.lost.attack);
      expect(game.state.troops[3]).toBe(5 - last.lost.defend);
      expect(game.state.phase).toBe('act');
    }
  });

  test('to the end means conquered or one troop left, and nobody disappears', () => {
    for (let seed = 1; seed < 60; seed++) {
      const game = realm('x..o ...o .... ....', { troops: troops({ 0: 6, 3: 3 }) }, seed);
      game.play(0, { type: 'attack', from: 0, to: 3, toEnd: true });
      const { last, owners, phase } = game.state;
      const [home, there] = [game.state.troops[0]!, game.state.troops[3]!];
      if (last!.conquered) {
        expect(owners[3]).toBe(0);
        expect(home + there).toBe(6 - last!.lost.attack);
        expect(there).toBe(1);
        expect(phase).toBe(home > 1 ? 'occupy' : 'act');
      } else {
        expect(home).toBe(1);
        expect(there).toBe(3 - last!.lost.defend);
        expect(phase).toBe('act');
      }
    }
  });

  test('after a conquest troops move in', () => {
    const game = realm('xx.. .... .... ...o', {
      phase: 'occupy',
      pending: { from: 0, to: 1 },
      troops: troops({ 0: 5, 1: 1 }),
    });
    expect(game.refuse(0, { type: 'end' })).toBe('INVALID_MOVE');
    expect(game.refuse(0, { type: 'occupy', count: 6 })).toBe('count');
    game.play(0, { type: 'occupy', count: 5 });
    expect(game.state).toMatchObject({ phase: 'act', pending: null });
    expect(game.state.troops.slice(0, 2)).toEqual([1, 5]);
  });
});

describe('moving troops', () => {
  test('goes through own land only and ends the turn', () => {
    const game = realm('xx.o x... .... ....', { troops: troops({ 0: 5 }) });
    expect(game.refuse(0, { type: 'move', from: 0, to: 3, count: 1 })).toBe('path');
    expect(game.refuse(0, { type: 'move', from: 0, to: 4, count: 5 })).toBe('count');
    game.play(0, { type: 'move', from: 0, to: 4, count: 4 });
    expect(game.state.troops[0]).toBe(1);
    expect(game.state.troops[4]).toBe(6);
    expect(game.state).toMatchObject({ turn: 1, phase: 'place' });
  });
});

describe('end', () => {
  const strong = troops({ 0: 200, 3: 1 });
  const attack = { type: 'attack', from: 0, to: 3, toEnd: true } as const;

  test('without regions the game is lost', () => {
    const game = realm('x..o .... .... ....', { troops: strong }).play(0, attack);
    expect(game.result()).toEqual({ winner: 0, score: [2, 0] });
  });

  test('twelve regions win at once', () => {
    const game = realm('xxxo xxxx xxxx oooo', { troops: strong }).play(0, attack);
    expect(regionsOf(game.state.owners, 0)).toBe(REGIONS_TO_WIN);
    expect(game.result()).toMatchObject({ winner: 0 });
  });

  test('after the last round regions count, then troops', () => {
    const last = { round: 8, turn: 1 as const };
    const end = { type: 'end' } as const;
    expect(realm('xx.o .... .... ....', last).play(1, end).result()).toMatchObject({ winner: 0 });
    const tie = 'x..o .... .... ....';
    expect(realm(tie, last).play(1, end).result()).toMatchObject({ winner: 'draw' });
    const more = { ...last, troops: troops({ 3: 7 }) };
    expect(realm(tie, more).play(1, end).result()).toMatchObject({ winner: 1 });
  });
});

test('random games always end', () => {
  const summary = playRandomGames(engine, {
    games: 40,
    move: ({ state, seat, random }) =>
      state.phase === 'act' && random() < 0.3
        ? pick(random, [
            { type: 'end' } as const,
            { type: 'move', from: 0, to: 1, count: 1 } as const,
          ])
        : botMove(state, seat, random, random() < 0.5 ? 'bold' : 'careful'),
    check: (state) => {
      if (state.troops.some((n) => n < 1)) throw new Error('Empty region');
    },
  });
  expect(summary.results['0']).toBeGreaterThan(20);
  expect(summary.results['1']).toBeGreaterThan(20);
});
