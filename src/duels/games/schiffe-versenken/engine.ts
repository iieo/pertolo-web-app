import { z } from 'zod';

import { randomInt } from '../../kit/random';
import { otherSeat, type DuelEngine, type Seat } from '../../types';

export const SIZE = 10;

export interface Ship {
  /** Top left cell. */
  row: number;
  col: number;
  length: number;
  vertical: boolean;
}

export interface Shot {
  cell: number;
  hit: boolean;
}

export type Fleet = 'small' | 'large';

export const FLEETS: Record<Fleet, readonly number[]> = {
  small: [5, 4, 3, 3, 2],
  large: [5, 4, 4, 3, 3, 3, 2, 2, 2, 2],
};

export interface FleetState {
  fleet: Fleet;
  again: boolean;
  phase: 'place' | 'shoot' | 'over';
  turn: Seat;
  ships: [Ship[] | null, Ship[] | null];
  /** `shots[seat]`: shots this seat has fired, oldest first. */
  shots: [Shot[], Shot[]];
  /** Number of shots in the last turn of each seat, so the other person sees what happened. */
  streak: [number, number];
}

export type FleetMove = { type: 'place'; ships: Ship[] } | { type: 'shoot'; cell: number };

export interface SeaView {
  /** Shots that landed in this sea. */
  shots: Shot[];
  /** Own sea: every ship. Other sea: only sunk ships, and all of them once the game is over. */
  ships: (Ship & { sunk: boolean })[];
  /** Cells next to sunk ships. Nothing can be there. */
  empty: number[];
  /** Cells hit or missed in the last turn. */
  fresh: number[];
  shipsLeft: number;
}

export interface FleetView {
  phase: FleetState['phase'];
  fleet: Fleet;
  again: boolean;
  turn: Seat;
  /** This seat has placed its ships. */
  placed: boolean;
  own: SeaView;
  enemy: SeaView;
  winner: Seat | null;
}

const shipSchema = z.strictObject({
  row: z
    .number()
    .int()
    .min(0)
    .max(SIZE - 1),
  col: z
    .number()
    .int()
    .min(0)
    .max(SIZE - 1),
  length: z.number().int().min(2).max(5),
  vertical: z.boolean(),
});

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('place'), ships: z.array(shipSchema).min(5).max(10) }),
  z.strictObject({
    type: z.literal('shoot'),
    cell: z
      .number()
      .int()
      .min(0)
      .max(SIZE * SIZE - 1),
  }),
]);

export function shipCells(ship: Ship): number[] {
  return Array.from({ length: ship.length }, (_, i) =>
    ship.vertical ? (ship.row + i) * SIZE + ship.col : ship.row * SIZE + ship.col + i,
  );
}

export function isInside(ship: Ship): boolean {
  const end = (ship.vertical ? ship.row : ship.col) + ship.length;
  return ship.row >= 0 && ship.col >= 0 && ship.row < SIZE && ship.col < SIZE && end <= SIZE;
}

/** The cells around a ship, also diagonally, without the ship itself. */
export function cellsAround(ship: Ship): number[] {
  const height = ship.vertical ? ship.length : 1;
  const width = ship.vertical ? 1 : ship.length;
  const own = new Set(shipCells(ship));
  const cells: number[] = [];
  for (let row = Math.max(0, ship.row - 1); row <= Math.min(SIZE - 1, ship.row + height); row++) {
    for (let col = Math.max(0, ship.col - 1); col <= Math.min(SIZE - 1, ship.col + width); col++) {
      const cell = row * SIZE + col;
      if (!own.has(cell)) cells.push(cell);
    }
  }
  return cells;
}

/** Indexes of ships that leave the sea, overlap or touch another one, also at a corner. */
export function misplacedShips(ships: readonly Ship[]): Set<number> {
  const bad = new Set<number>();
  ships.forEach((ship, i) => {
    if (!isInside(ship)) {
      bad.add(i);
      return;
    }
    const taken = new Set([...shipCells(ship), ...cellsAround(ship)]);
    ships.forEach((other, j) => {
      if (i !== j && isInside(other) && shipCells(other).some((cell) => taken.has(cell))) {
        bad.add(i);
      }
    });
  });
  return bad;
}

function matchesFleet(ships: readonly Ship[], fleet: Fleet): boolean {
  const lengths = ships.map((ship) => ship.length).sort((a, b) => b - a);
  return lengths.join() === FLEETS[fleet].join();
}

export function randomFleet(fleet: Fleet, random: () => number): Ship[] {
  for (;;) {
    const ships: Ship[] = [];
    for (const length of FLEETS[fleet]) {
      for (let attempt = 0; attempt < 200; attempt++) {
        const vertical = random() < 0.5;
        const long = randomInt(random, SIZE - length + 1);
        const short = randomInt(random, SIZE);
        const ship = vertical
          ? { row: long, col: short, length, vertical }
          : { row: short, col: long, length, vertical };
        if (misplacedShips([...ships, ship]).size === 0) {
          ships.push(ship);
          break;
        }
      }
    }
    if (ships.length === FLEETS[fleet].length) return ships;
  }
}

function isSunk(ship: Ship, shots: readonly Shot[]): boolean {
  return shipCells(ship).every((cell) => shots.some((shot) => shot.cell === cell));
}

function seaView(state: FleetState, owner: Seat, showAll: boolean): SeaView {
  const shooter = otherSeat(owner);
  const shots = state.shots[shooter];
  const ships = (state.ships[owner] ?? []).map((ship) => ({ ...ship, sunk: isSunk(ship, shots) }));
  const sunk = ships.filter((ship) => ship.sunk);
  return {
    shots,
    ships: showAll ? ships : sunk,
    empty: [...new Set(sunk.flatMap(cellsAround))].filter(
      (cell) => !shots.some((shot) => shot.cell === cell),
    ),
    fresh: shots.slice(shots.length - state.streak[shooter]).map((shot) => shot.cell),
    shipsLeft: FLEETS[state.fleet].length - sunk.length,
  };
}

const engine: DuelEngine<FleetState, FleetMove, FleetView> = {
  options: [
    { key: 'fleet', values: ['small', 'large'], default: 'small' },
    { key: 'again', values: ['yes', 'no'], default: 'yes' },
  ],
  moveSchema,

  setup: (options, starter) => ({
    fleet: options.fleet === 'large' ? 'large' : 'small',
    again: options.again !== 'no',
    phase: 'place',
    turn: starter,
    ships: [null, null],
    shots: [[], []],
    streak: [0, 0],
  }),

  active: (state) => {
    if (state.phase === 'over') return [];
    if (state.phase === 'shoot') return [state.turn];
    return ([0, 1] as const).filter((seat) => state.ships[seat] === null);
  },

  move: (state, seat, move) => {
    if (move.type === 'place') {
      if (state.phase !== 'place') return { ok: false, error: 'INVALID_MOVE' };
      if (!matchesFleet(move.ships, state.fleet)) return { ok: false, error: 'wrongFleet' };
      if (misplacedShips(move.ships).size > 0) return { ok: false, error: 'misplaced' };
      const ships: FleetState['ships'] = [...state.ships];
      ships[seat] = move.ships;
      const ready = ships.every((fleet) => fleet !== null);
      return { ok: true, state: { ...state, ships, phase: ready ? 'shoot' : 'place' } };
    }

    if (state.phase !== 'shoot') return { ok: false, error: 'INVALID_MOVE' };
    const other = otherSeat(seat);
    const sea = seaView(state, other, false);
    const known =
      sea.shots.some((shot) => shot.cell === move.cell) || sea.empty.includes(move.cell);
    if (known) return { ok: false, error: 'known' };

    const target = state.ships[other] ?? [];
    const hit = target.some((ship) => shipCells(ship).includes(move.cell));
    const shots: FleetState['shots'] = [...state.shots];
    shots[seat] = [...shots[seat], { cell: move.cell, hit }];

    // The first shot of a turn follows a shot of the other person, or none at all.
    const streak: FleetState['streak'] = [...state.streak];
    streak[seat] += 1;
    streak[other] = 0;

    const won = target.every((ship) => isSunk(ship, shots[seat]));
    const stays = won || (hit && state.again);
    return {
      ok: true,
      state: {
        ...state,
        shots,
        streak,
        turn: stays ? seat : other,
        phase: won ? 'over' : 'shoot',
      },
    };
  },

  view: (state, seat) => {
    const over = state.phase === 'over';
    return {
      phase: state.phase,
      fleet: state.fleet,
      again: state.again,
      turn: state.turn,
      placed: state.ships[seat] !== null,
      own: seaView(state, seat, true),
      enemy: seaView(state, otherSeat(seat), over),
      winner: over ? state.turn : null,
    };
  },

  result: (state) => (state.phase === 'over' ? { winner: state.turn } : null),
};

export default engine;
