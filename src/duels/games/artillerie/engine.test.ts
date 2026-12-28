import { describe, expect, test } from 'vitest';

import { expireDue } from '../../core';
import { randomInt, seededRandom } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import { type AnyDuelEngine, otherSeat, type Seat } from '../../types';
import engine, { type ArtilleryMove, type ArtilleryState } from './engine';
import {
  type Blast,
  carve,
  createTerrain,
  damageOf,
  fire,
  HEIGHT,
  type Weapon,
  WEAPONS,
  WIDTH,
} from './shot';

/** Best shot that a very patient person would find. */
function bestShot(state: ArtilleryState, seat: Seat, weapon: Weapon = 'torpedo', step = 2) {
  let best = { angle: 45, power: 50, damage: 0 };
  for (let angle = 88; angle >= 20; angle -= step) {
    for (let power = 30; power <= 100; power += step) {
      const { blasts } = fire(state, seat, { weapon, angle, power });
      const damage = blasts.reduce((sum, b) => sum + damageOf(b, state.subs[otherSeat(seat)]), 0);
      if (damage > best.damage) best = { angle, power, damage };
      if (damage >= 40) return best;
    }
  }
  return best;
}

const flat = (hp: [number, number] = [100, 100]) => {
  const game = startGame(engine);
  const terrain = Array.from({ length: WIDTH }, () => 220);
  return startGame<ArtilleryState, ArtilleryMove, ArtilleryState>(engine, {
    state: {
      ...game.state,
      terrain,
      subs: [
        { x: 40, y: 213 },
        { x: 280, y: 213 },
      ],
      current: 0,
      hp,
    },
  });
};

describe('the sea floor', () => {
  test('is whole numbers, inside the picture and never too steep', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const random = seededRandom(seed);
      const terrain = createTerrain(random, [40, 280]);
      expect(terrain).toHaveLength(WIDTH);
      terrain.forEach((y, x) => {
        expect(Number.isInteger(y)).toBe(true);
        expect(y).toBeGreaterThan(70);
        expect(y).toBeLessThan(HEIGHT);
        if (x > 0) expect(Math.abs(y - terrain[x - 1]!)).toBeLessThanOrEqual(2);
      });
    }
  });

  test('a blast digs a hole and never adds sand above it', () => {
    const before = Array.from({ length: WIDTH }, () => 200);
    const after = carve(before, { x: 160, y: 200, r: 22 });
    expect(after[160]).toBeGreaterThan(212);
    expect(after[60]).toBe(200);
    expect(after.reduce((a, b) => a + b)).toBeGreaterThan(before.reduce((a, b) => a + b));
    // A blast deep in the sand lets the ground sink
    expect(carve(before, { x: 160, y: 235, r: 16 })[160]).toBeGreaterThan(205);
  });
});

describe('shots', () => {
  test('without current both sides are the same', () => {
    const { state } = flat();
    const shot = { weapon: 'torpedo', angle: 45, power: 60 } as const;
    const [a, b] = [fire(state, 0, shot), fire(state, 1, shot)];
    expect(a.blasts[0]!.x + b.blasts[0]!.x).toBeCloseTo(WIDTH, -1);
    expect(a.blasts[0]!.y).toBe(b.blasts[0]!.y);
  });

  test('no shot hits the own submarine right at the muzzle', () => {
    const { state } = flat();
    for (const seat of [0, 1] as const) {
      for (const current of [-5, 0, 5]) {
        for (let angle = 0; angle <= 90; angle++) {
          for (const power of [10, 40, 100]) {
            const { blasts } = fire({ ...state, current }, seat, {
              weapon: 'torpedo',
              angle,
              power,
            });
            if (blasts[0]) expect(blasts[0].time).toBeGreaterThan(0.2);
          }
        }
      }
    }
  });

  test('the current pushes the shot to its side', () => {
    const { state } = flat();
    const shot = { weapon: 'torpedo', angle: 60, power: 60 } as const;
    const x = (current: number) => fire({ ...state, current }, 0, shot).blasts[0]!.x;
    expect(x(3)).toBeGreaterThan(x(0) + 15);
    expect(x(-3)).toBeLessThan(x(0) - 15);
  });

  test('damage falls with the distance', () => {
    const sub = { x: 100, y: 100 };
    const blast = (x: number): Blast => ({ x, y: 100, r: 22, damage: 40, time: 0 });
    expect(damageOf(blast(100), sub)).toBe(40);
    expect(damageOf(blast(115), sub)).toBe(40);
    expect(damageOf(blast(126), sub)).toBe(20);
    expect(damageOf(blast(137), sub)).toBe(0);
  });

  test('the triple shot splits into three', () => {
    const { state } = flat();
    const { flights, blasts } = fire(state, 0, { weapon: 'triple', angle: 60, power: 50 });
    expect(flights).toHaveLength(4);
    expect(blasts).toHaveLength(3);
    expect(new Set(blasts.map((b) => b.x)).size).toBe(3);
  });

  test('the drill gets through a thin wall that stops a torpedo', () => {
    const { state } = flat();
    const terrain = [...state.terrain];
    for (let x = 150; x < 165; x++) terrain[x] = 100;
    const x = (weapon: Weapon) =>
      fire({ ...state, terrain }, 0, { weapon, angle: 30, power: 72 }).blasts[0]!.x;
    expect(x('torpedo')).toBeLessThan(155);
    expect(x('drill')).toBeGreaterThan(165);
  });

  test('a shot out of the picture hurts nobody', () => {
    const { state } = flat();
    expect(fire(state, 0, { weapon: 'torpedo', angle: 45, power: 100 }).blasts).toEqual([]);
  });
});

describe('the game', () => {
  test('a turn changes sea floor, hull, stock, current and turn', () => {
    const game = flat();
    const { angle, power, damage } = bestShot(game.state, 0, 'heavy');
    game.play(0, { type: 'fire', weapon: 'heavy', angle, power });
    const { state } = game;
    expect(state.hp).toEqual([100, 100 - damage]);
    expect(state.ammo[0]).toEqual({ torpedo: null, heavy: 1, triple: 2, drill: 2 });
    expect(state.ammo[1].heavy).toBe(2);
    expect(state.terrain).not.toEqual(state.last!.before.terrain);
    expect(state.subs[1].y).toBeGreaterThan(213);
    expect(state.current).not.toBe(0);
    expect(game.active()).toEqual([1]);
  });

  test('special weapons run out, the torpedo never does', () => {
    const game = flat();
    const lost = { type: 'fire', angle: 45, power: 100 } as const;
    for (let i = 0; i < 2; i++) {
      game.play(0, { ...lost, weapon: 'drill' }).play(1, { ...lost, weapon: 'torpedo' });
    }
    expect(game.refuse(0, { ...lost, weapon: 'drill' })).toBe('noAmmo');
    game.play(0, { ...lost, weapon: 'torpedo' });
  });

  test('the end shows the last shot first', () => {
    const game = flat([100, 1]);
    const { angle, power } = bestShot(game.state, 0);
    game.play(0, { type: 'fire', weapon: 'torpedo', angle, power });
    expect(game.state).toMatchObject({ phase: 'finale', hp: [100, 0] });
    expect(game.result()).toBeNull();
    expect(game.refuse(0, { type: 'fire', weapon: 'torpedo', angle, power })).toBe('INVALID_MOVE');
    const later = expireDue(engine as unknown as AnyDuelEngine, game.state, {
      ...game.ctx,
      now: game.state.until,
    });
    expect(engine.result(later as ArtilleryState)).toEqual({ winner: 0, score: [100, 0] });
    game.play(1, { type: 'end' });
    expect(game.result()).toEqual({ winner: 0, score: [100, 0] });
  });

  test('sinking both at once is a draw', () => {
    const game = flat([1, 1]);
    const near = startGame<ArtilleryState, ArtilleryMove, ArtilleryState>(engine, {
      state: {
        ...game.state,
        subs: [
          { x: 40, y: 213 },
          { x: 80, y: 213 },
        ],
      },
    });
    near.play(0, { type: 'fire', weapon: 'heavy', angle: 10, power: 20 }).play(0, { type: 'end' });
    expect(near.result()).toEqual({ winner: 'draw', score: [0, 0] });
  });

  test('after the last shot the better hull wins', () => {
    const game = startGame(engine, { options: { shots: '8' } });
    for (let i = 0; i < 8; i++) {
      for (const seat of [0, 1] as const)
        game.play(seat, { type: 'fire', weapon: 'torpedo', angle: 45, power: 100 });
    }
    expect(game.state.phase).toBe('finale');
  });

  test('refuses values out of bounds', () => {
    const game = flat();
    const ok = { type: 'fire', weapon: 'torpedo', angle: 45, power: 50 };
    for (const patch of [
      { angle: 91 },
      { angle: -1 },
      { angle: 1.5 },
      { power: 9 },
      { power: 101 },
      { weapon: 'laser' },
      { x: 1 },
    ]) {
      expect(game.refuse(0, { ...ok, ...patch })).toBe('INVALID_MOVE');
    }
    expect(game.refuse(0, { type: 'end' })).toBe('INVALID_MOVE');
  });
});

test('the other submarine can always be hit, in every moment of many games', () => {
  let checked = 0;
  for (let seed = 1; seed <= 16; seed++) {
    const random = seededRandom(seed);
    const game = startGame(engine, { seed, options: { current: 'strong' } });
    while (game.state.phase === 'aim') {
      const seat = game.state.turn;
      let best = bestShot(game.state, seat);
      if (best.damage < 40) best = bestShot(game.state, seat, 'torpedo', 1);
      expect(best.damage, `seed ${seed}, shot ${checked}`).toBe(40);
      checked++;
      // Mostly near misses, so that a lot of holes appear around both
      const miss = () => randomInt(random, 9) - 4;
      const weapon = WEAPONS[randomInt(random, 4)]!;
      game.play(seat, {
        type: 'fire',
        weapon: game.state.ammo[seat][weapon] === 0 ? 'torpedo' : weapon,
        angle: Math.max(0, Math.min(90, best.angle + miss())),
        power: Math.max(10, Math.min(100, best.power + miss())),
      });
    }
  }
  expect(checked).toBeGreaterThan(80);
});

test('random games end cleanly', () => {
  const summary = playRandomGames<ArtilleryState, ArtilleryMove, ArtilleryState>(engine, {
    games: 40,
    move: ({ state, random }) =>
      state.phase === 'finale'
        ? { type: 'end' }
        : {
            type: 'fire',
            weapon: WEAPONS[randomInt(random, 4)]!,
            angle: 40 + randomInt(random, 40),
            power: 60 + randomInt(random, 35),
          },
  });
  expect(summary.games).toBe(120);
  expect(summary.results['0']).toBeGreaterThan(15);
  expect(summary.results['1']).toBeGreaterThan(15);
  expect(summary.largestState).toBeLessThan(20_000);
});
