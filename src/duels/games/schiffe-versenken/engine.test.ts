import { describe, expect, test } from 'vitest';

import { pick, seededRandom } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import { otherSeat } from '../../types';
import engine, {
  cellsAround,
  FLEETS,
  misplacedShips,
  randomFleet,
  type Ship,
  shipCells,
} from './engine';

const ship = (row: number, col: number, length: number, vertical = false): Ship => ({
  row,
  col,
  length,
  vertical,
});

/** Rows 0, 2, 4, 6 and 8, all from the left edge. */
const FLEET = [ship(0, 0, 5), ship(2, 0, 4), ship(4, 0, 3), ship(6, 0, 3), ship(8, 0, 2)];

function battle(options = {}) {
  return startGame(engine, { options })
    .play(0, { type: 'place', ships: FLEET })
    .play(1, { type: 'place', ships: FLEET });
}

describe('placing', () => {
  test('both place at the same time, in any order', () => {
    const game = startGame(engine);
    expect(game.active()).toEqual([0, 1]);
    game.play(1, { type: 'place', ships: FLEET });
    expect(game.active()).toEqual([0]);
    expect(game.refuse(1, { type: 'place', ships: FLEET })).toBe('NOT_YOUR_TURN');
    game.play(0, { type: 'place', ships: FLEET });
    expect(game.active()).toEqual([0]);
  });

  test('ships may not leave the sea, overlap or touch, also at a corner', () => {
    expect(misplacedShips(FLEET).size).toBe(0);
    expect(misplacedShips([ship(0, 6, 5)])).toEqual(new Set([0]));
    expect(misplacedShips([ship(6, 0, 5, true)])).toEqual(new Set([0]));
    expect(misplacedShips([ship(0, 0, 3), ship(0, 2, 2)]).size).toBe(2);
    expect(misplacedShips([ship(0, 0, 3), ship(1, 3, 2)]).size).toBe(2);
    expect(misplacedShips([ship(0, 0, 3), ship(2, 3, 2)]).size).toBe(0);
  });

  test('refuses wrong fleets', () => {
    const game = startGame(engine);
    const place = (ships: Ship[]) => game.refuse(0, { type: 'place', ships });
    expect(place([...FLEET.slice(0, 4), ship(8, 0, 3)])).toBe('wrongFleet');
    expect(place([...FLEET, ship(8, 5, 2)])).toBe('wrongFleet');
    expect(place([...FLEET.slice(0, 4), ship(7, 0, 2)])).toBe('misplaced');
    expect(place(FLEET.slice(1))).toBe('INVALID_MOVE');
    expect(game.refuse(0, { type: 'shoot', cell: 0 })).toBe('INVALID_MOVE');
  });

  test('random fleets always fit', () => {
    const random = seededRandom(1);
    for (const fleet of ['small', 'large'] as const) {
      for (let i = 0; i < 100; i++) {
        const ships = randomFleet(fleet, random);
        expect(ships.map((s) => s.length)).toEqual(FLEETS[fleet]);
        expect(misplacedShips(ships).size).toBe(0);
      }
    }
  });
});

describe('shooting', () => {
  test('a hit shoots again, a miss passes the turn', () => {
    const game = battle();
    game.play(0, { type: 'shoot', cell: 0 });
    expect(game.active()).toEqual([0]);
    game.play(0, { type: 'shoot', cell: 99 });
    expect(game.active()).toEqual([1]);
    expect(game.view(1).own.fresh).toEqual([0, 99]);
    game.play(1, { type: 'shoot', cell: 99 });
    expect(game.view(1).own.fresh).toEqual([]);
    expect(game.view(0).own.fresh).toEqual([99]);
  });

  test('without the extra shot every shot passes the turn', () => {
    expect(battle({ again: 'no' }).play(0, { type: 'shoot', cell: 0 }).active()).toEqual([1]);
  });

  test('known cells are refused, also the water around a sunk ship', () => {
    const game = battle();
    game.play(0, { type: 'shoot', cell: 80 });
    expect(game.refuse(0, { type: 'shoot', cell: 80 })).toBe('known');
    expect(game.view(0).enemy.ships).toEqual([]);
    game.play(0, { type: 'shoot', cell: 81 });
    expect(game.view(0).enemy.ships).toEqual([{ ...ship(8, 0, 2), sunk: true }]);
    expect(game.view(0).enemy.shipsLeft).toBe(4);
    for (const cell of cellsAround(ship(8, 0, 2))) {
      expect(game.refuse(0, { type: 'shoot', cell })).toBe('known');
    }
  });

  test('sinking everything wins, and then all ships are shown', () => {
    const game = battle();
    const cells = FLEET.flatMap(shipCells);
    cells.forEach((cell) => game.play(0, { type: 'shoot', cell }));
    expect(game.result()).toEqual({ winner: 0 });
    expect(game.active()).toEqual([]);
    expect(game.view(1).enemy.ships).toHaveLength(5);
  });
});

test('the view never tells where ships are', () => {
  const game = battle();
  const before = JSON.stringify(game.view(0).enemy);
  expect(before).not.toContain('row');
  const waiting = startGame(engine).play(1, { type: 'place', ships: FLEET });
  expect(JSON.stringify(waiting.view(0))).not.toContain('row');
});

test('random games end cleanly and keep the secrets', () => {
  const summary = playRandomGames(engine, {
    games: 15,
    move: ({ view, random }) => {
      if (view.phase === 'place') return { type: 'place', ships: randomFleet(view.fleet, random) };
      const known = new Set([...view.enemy.empty, ...view.enemy.shots.map((shot) => shot.cell)]);
      const open = Array.from({ length: 100 }, (_, cell) => cell).filter((c) => !known.has(c));
      return { type: 'shoot', cell: pick(random, open) };
    },
    secrets: (state, seat) => {
      if (state.phase === 'over') return [];
      const other = otherSeat(seat);
      const hit = new Set(state.shots[seat].map((shot) => shot.cell));
      return (state.ships[other] ?? []).filter((s) => !shipCells(s).every((c) => hit.has(c)));
    },
    // Another fleet for the enemy while nothing has been shot yet: the view must not change.
    scramble: (state, seat, random) => {
      const other = otherSeat(seat);
      if (!state.ships[other] || state.shots[seat].length > 0) return null;
      const ships: typeof state.ships = [...state.ships];
      ships[other] = randomFleet(state.fleet, random);
      return { ...state, ships };
    },
  });
  expect(summary.games).toBe(45);
  expect(summary.largestState).toBeLessThan(10_000);
});
