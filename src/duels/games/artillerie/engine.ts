import { z } from 'zod';

import { randomInt } from '../../kit/random';
import { type DuelEngine, otherSeat, type Seat, SEATS } from '../../types';
import {
  type Blast,
  carve,
  createTerrain,
  damageOf,
  fire,
  type Flight,
  FULL_HP,
  MAX_CURRENT,
  restingY,
  type Sub,
  WEAPON_DATA,
  WEAPONS,
  type Weapon,
  WIDTH,
} from './shot';

/** The phone that fired ends the last picture by itself. This is for the case that it is gone. */
const FINALE_MS = 20_000;

export interface Shot {
  /** Counts all shots, the board plays each one once. */
  number: number;
  seat: Seat;
  weapon: Weapon;
  angle: number;
  power: number;
  current: number;
  flights: Flight[];
  blasts: Blast[];
  damage: [number, number];
  before: { terrain: number[]; subs: [Sub, Sub]; hp: [number, number] };
}

/** What people want to remember of their last shot. */
export type Memory = Pick<Shot, 'weapon' | 'angle' | 'power' | 'current' | 'flights'>;

export type Ammo = Record<Weapon, number | null>;

export interface ArtilleryState {
  phase: 'aim' | 'finale' | 'over';
  strength: number;
  maxShots: number;
  terrain: number[];
  subs: [Sub, Sub];
  hp: [number, number];
  ammo: [Ammo, Ammo];
  shots: [number, number];
  turn: Seat;
  /** Whole number, positive pushes to the right. */
  current: number;
  last: Shot | null;
  memory: [Memory | null, Memory | null];
  until: number;
}

export type ArtilleryMove =
  | { type: 'fire'; weapon: Weapon; angle: number; power: number }
  | { type: 'end' };

const moveSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('fire'),
    weapon: z.enum(WEAPONS),
    angle: z.number().int().min(0).max(90),
    power: z.number().int().min(10).max(100),
  }),
  z.strictObject({ type: z.literal('end') }),
]);

function newCurrent(random: () => number, strength: number, old: number): number {
  let next: number;
  do next = randomInt(random, strength * 2 + 1) - strength;
  while (next === old);
  return next;
}

function winnerOf({ hp }: Pick<ArtilleryState, 'hp'>): Seat | 'draw' {
  return hp[0] === hp[1] ? 'draw' : hp[0] > hp[1] ? 0 : 1;
}

const engine: DuelEngine<ArtilleryState, ArtilleryMove, ArtilleryState> = {
  options: [
    { key: 'current', values: ['light', 'strong'], default: 'light' },
    { key: 'shots', values: ['8', '12'], default: '12' },
  ],
  moveSchema,

  setup(options, starter, ctx) {
    const places: [number, number] = [
      28 + randomInt(ctx.random, 24),
      WIDTH - 52 + randomInt(ctx.random, 24),
    ];
    const terrain = createTerrain(ctx.random, places);
    const strength = options.current === 'strong' ? MAX_CURRENT : 2;
    const ammo = () =>
      Object.fromEntries(WEAPONS.map((weapon) => [weapon, WEAPON_DATA[weapon].count])) as Ammo;
    return {
      phase: 'aim',
      strength,
      maxShots: options.shots === '8' ? 8 : 12,
      terrain,
      subs: [
        { x: places[0], y: restingY(terrain, places[0]) },
        { x: places[1], y: restingY(terrain, places[1]) },
      ],
      hp: [FULL_HP, FULL_HP],
      ammo: [ammo(), ammo()],
      shots: [0, 0],
      turn: starter,
      current: newCurrent(ctx.random, strength, 99),
      last: null,
      memory: [null, null],
      until: 0,
    };
  },

  active(state) {
    if (state.phase === 'over') return [];
    return state.phase === 'finale' ? SEATS : [state.turn];
  },

  move(state, seat, move, ctx) {
    if (move.type === 'end') {
      if (state.phase !== 'finale') return { ok: false, error: 'INVALID_MOVE' };
      return { ok: true, state: { ...state, phase: 'over' } };
    }
    if (state.phase !== 'aim') return { ok: false, error: 'INVALID_MOVE' };
    const { weapon, angle, power } = move;
    const left = state.ammo[seat][weapon];
    if (left === 0) return { ok: false, error: 'noAmmo' };

    const { flights, blasts } = fire(state, seat, move);
    let { terrain } = state;
    const damage: [number, number] = [0, 0];
    for (const blast of blasts) {
      for (const who of SEATS) damage[who] += damageOf(blast, state.subs[who]);
      terrain = carve(terrain, blast);
    }
    const hp: [number, number] = [
      Math.max(0, state.hp[0] - damage[0]),
      Math.max(0, state.hp[1] - damage[1]),
    ];
    const ammo: [Ammo, Ammo] = [...state.ammo];
    ammo[seat] = { ...ammo[seat], [weapon]: left === null ? null : left - 1 };
    const shots: [number, number] = [...state.shots];
    shots[seat]++;
    const memory: ArtilleryState['memory'] = [...state.memory];
    memory[seat] = { weapon, angle, power, current: state.current, flights };
    const over =
      hp[0] === 0 || hp[1] === 0 || (shots[0] >= state.maxShots && shots[1] >= state.maxShots);
    return {
      ok: true,
      state: {
        ...state,
        phase: over ? 'finale' : 'aim',
        terrain,
        subs: [
          { x: state.subs[0].x, y: restingY(terrain, state.subs[0].x) },
          { x: state.subs[1].x, y: restingY(terrain, state.subs[1].x) },
        ],
        hp,
        ammo,
        shots,
        turn: over ? seat : otherSeat(seat),
        current: over ? state.current : newCurrent(ctx.random, state.strength, state.current),
        last: {
          number: (state.last?.number ?? 0) + 1,
          seat,
          weapon,
          angle,
          power,
          current: state.current,
          flights,
          blasts,
          damage,
          before: { terrain: state.terrain, subs: state.subs, hp: state.hp },
        },
        memory,
        until: ctx.now + FINALE_MS,
      },
    };
  },

  view: (state) => state,
  result: (state) => (state.phase === 'over' ? { winner: winnerOf(state), score: state.hp } : null),
  deadline: (state) => (state.phase === 'finale' ? state.until : null),
  expire: (state) => ({ ...state, phase: 'over' }),
};

export default engine;
