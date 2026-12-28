import { describe, expect, test } from 'vitest';

import { pick, randomInt } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import engine, {
  distance,
  goalRow,
  legalSteps,
  type MauerState,
  type Wall,
  WALLS,
  wallError,
} from './engine';

const sq = (row: number, col: number) => row * 9 + col;
const step = (row: number, col: number) => ({ type: 'step' as const, to: sq(row, col) });
const wall = (dir: 'h' | 'v', row: number, col: number): Wall => ({ dir, row, col });
const build = (dir: 'h' | 'v', row: number, col: number) => ({
  type: 'wall' as const,
  ...wall(dir, row, col),
});

const board = (pawns: [number, number], walls: Wall[] = [], extra: Partial<MauerState> = {}) =>
  startGame(engine, { state: { ...startGame(engine).state, pawns, walls, ...extra } });
const steps = (pawns: [number, number], walls: Wall[] = []) =>
  [...legalSteps({ pawns, walls }, 0)].sort((a, b) => a - b);
const sorted = (...squares: number[]) => squares.sort((a, b) => a - b);

describe('steps', () => {
  test('one square, not diagonally and not through walls', () => {
    const game = startGame(engine);
    expect(game.refuse(0, step(1, 5))).toBe('badStep');
    expect(game.refuse(0, step(2, 4))).toBe('badStep');
    game.play(0, step(1, 4));
    expect(steps([sq(4, 4), sq(8, 0)], [wall('h', 4, 3), wall('v', 3, 4)])).toEqual(
      sorted(sq(3, 4), sq(4, 3)),
    );
    expect(steps([sq(4, 4), sq(8, 0)], [wall('h', 3, 4), wall('v', 4, 3)])).toEqual(
      sorted(sq(5, 4), sq(4, 5)),
    );
  });

  test('jumps straight over the other person', () => {
    expect(steps([sq(4, 4), sq(5, 4)])).toEqual(sorted(sq(6, 4), sq(3, 4), sq(4, 3), sq(4, 5)));
  });

  test('goes past them sideways only when the straight jump is closed', () => {
    const behind = [wall('h', 5, 4)];
    expect(steps([sq(4, 4), sq(5, 4)], behind)).toEqual(
      sorted(sq(5, 3), sq(5, 5), sq(3, 4), sq(4, 3), sq(4, 5)),
    );
    expect(steps([sq(4, 4), sq(5, 4)], [...behind, wall('v', 5, 4)])).not.toContain(sq(5, 5));
    // The edge of the board counts as closed too.
    expect(steps([sq(4, 7), sq(4, 8)])).toEqual(
      sorted(sq(5, 8), sq(3, 8), sq(5, 7), sq(3, 7), sq(4, 6)),
    );
  });

  test('a wall between the two stops the jump', () => {
    expect(steps([sq(4, 4), sq(5, 4)], [wall('h', 4, 4)])).toEqual(
      sorted(sq(3, 4), sq(4, 3), sq(4, 5)),
    );
  });
});

describe('walls', () => {
  test('may not overlap or cross, but touch end to end', () => {
    const game = startGame(engine).play(0, build('h', 3, 3));
    for (const [dir, row, col] of [
      ['h', 3, 3],
      ['h', 3, 2],
      ['h', 3, 4],
      ['v', 3, 3],
    ] as const) {
      expect(game.refuse(1, build(dir, row, col))).toBe('wallThere');
    }
    for (const w of [wall('h', 3, 1), wall('h', 3, 5), wall('v', 4, 3), wall('v', 3, 4)]) {
      expect(wallError(game.state, 1, w)).toBeNull();
    }
  });

  test('ten each', () => {
    const game = startGame(engine).play(0, build('h', 3, 3));
    expect(game.state.left).toEqual([WALLS - 1, WALLS]);
    const none = board([4, 76], [], { left: [0, 10] });
    expect(none.refuse(0, build('h', 0, 0))).toBe('noWalls');
  });

  test('never close the last way, for either person', () => {
    const row = [0, 2, 4, 6].map((col) => wall('h', 3, col));
    expect(distance(row, 4, goalRow(0))).toBe(12);
    // Column 8 is the only gap in the row, and an upright wall makes it a corridor.
    const walls = [...row, wall('v', 4, 7)];
    const game = board([4, 76], walls);
    expect(game.refuse(0, build('h', 5, 7))).toBe('wallCloses');
    expect(wallError(game.state, 0, wall('h', 6, 7))).toBeNull();
    const past = board([sq(6, 0), 76], walls);
    expect(past.refuse(0, build('h', 5, 7))).toBe('wallCloses');
    expect(past.refuse(0, { ...build('h', 7, 7), row: 8 })).toBe('INVALID_MOVE');
  });
});

describe('the end', () => {
  test('reaching the other side wins, also with a jump', () => {
    const game = board([sq(7, 0), sq(5, 5)]).play(0, step(8, 0));
    expect(game.result()).toEqual({ winner: 0 });
    expect(game.active()).toEqual([]);
    const jump = board([sq(6, 3), sq(7, 3)]).play(0, step(8, 3));
    expect(jump.result()).toEqual({ winner: 0 });
    const other = board([sq(4, 4), sq(1, 1)], [], { turn: 1 }).play(1, step(0, 1));
    expect(other.result()).toEqual({ winner: 1 });
  });

  test('the same position for the third time is a draw', () => {
    const game = startGame(engine);
    const round = () => {
      game.play(0, step(1, 4)).play(1, step(7, 4)).play(0, step(0, 4)).play(1, step(8, 4));
    };
    round();
    expect(game.result()).toBeNull();
    round();
    expect(game.result()).toEqual({ winner: 'draw' });
  });
});

test('random games end cleanly and both always have a way', () => {
  const summary = playRandomGames(engine, {
    games: 60,
    move: ({ view, seat, random }) => {
      if (random() < 0.4 && view.left[seat] > 0) {
        const dir = random() < 0.5 ? 'h' : 'v';
        return build(dir, randomInt(random, 8), randomInt(random, 8));
      }
      const legal = legalSteps(view, seat);
      return { type: 'step', to: pick(random, legal) };
    },
    check: (state) => {
      expect(legalSteps(state, state.turn).length).toBeGreaterThan(0);
      expect(distance(state.walls, state.pawns[0], goalRow(0))).not.toBeNull();
      expect(distance(state.walls, state.pawns[1], goalRow(1))).not.toBeNull();
    },
  });
  expect(summary.games).toBe(120);
});
