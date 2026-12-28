import { describe, expect, test } from 'vitest';

import { pick } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import engine, {
  type DameState,
  isDark,
  legalRoutes,
  type Piece,
  QUIET_LIMIT,
  SQUARES,
} from './engine';

const at = (name: string) => 'abcdefgh'.indexOf(name[0]!) + (Number(name[1]) - 1) * 8;
const move = (...names: string[]) => ({ type: 'move' as const, path: names.map(at) });

/** Seat 0 moves up. Capital letters are kings: `{ a: 'c3 D4', b: 'e5' }`. */
function board(pieces: { a: string; b: string }, extra: Partial<DameState> = {}) {
  const cells: (Piece | null)[] = Array.from({ length: SQUARES }, () => null);
  (['a', 'b'] as const).forEach((side, index) => {
    for (const name of pieces[side].split(' ')) {
      const king = name !== name.toLowerCase();
      cells[at(name.toLowerCase())] = { seat: index === 0 ? 0 : 1, king };
    }
  });
  return startGame(engine, { state: { ...startGame(engine).state, cells, seen: [], ...extra } });
}

const count = (state: DameState, seat: number) =>
  state.cells.filter((piece) => piece?.seat === seat).length;

test('start: twelve men each on dark squares, a1 is dark', () => {
  const { state } = startGame(engine, { starter: 1 });
  expect(isDark(at('a1')) && !isDark(at('h1'))).toBe(true);
  expect([count(state, 0), count(state, 1)]).toEqual([12, 12]);
  expect(state.cells.every((piece, square) => !piece || isDark(square))).toBe(true);
  expect(state.cells[at('a1')]).toEqual({ seat: 1, king: false });
  expect(legalRoutes(state, 1)).toHaveLength(7);
});

describe('men', () => {
  test('move one square forward only', () => {
    const game = board({ a: 'c3 a1', b: 'h8' });
    expect(game.refuse(0, move('c3', 'b2'))).toBe('INVALID_MOVE');
    expect(game.refuse(0, move('c3', 'e5'))).toBe('INVALID_MOVE');
    expect(game.refuse(0, move('c3', 'c4'))).toBe('INVALID_MOVE');
    expect(game.refuse(0, move('h8', 'g7'))).toBe('INVALID_MOVE');
    game.play(0, move('c3', 'd4')).play(1, move('h8', 'g7'));
  });

  test('must capture forward and never capture backward', () => {
    const game = board({ a: 'c3 h2', b: 'd4 h8' });
    expect(game.refuse(0, move('h2', 'g3'))).toBe('mustCapture');
    game.play(0, move('c3', 'e5'));
    expect(game.state.cells[at('d4')]).toBeNull();
    const back = board({ a: 'e5 h2', b: 'd4 h8' });
    expect(legalRoutes(back.state, 0).every((route) => route.captures.length === 0)).toBe(true);
  });

  test('a capture has to be finished in one move, any chain may be chosen', () => {
    const game = board({ a: 'c1 h2', b: 'd2 f4 f6 b2 h8' });
    expect(game.refuse(0, move('c1', 'e3'))).toBe('keepCapturing');
    const paths = legalRoutes(game.state, 0).map((route) => route.path);
    expect(paths).toContainEqual(['c1', 'a3'].map(at));
    expect(paths).toContainEqual(['c1', 'e3', 'g5', 'e7'].map(at));
    game.play(0, move('c1', 'e3', 'g5', 'e7'));
    expect(count(game.state, 1)).toBe(2);
    expect(game.state.last?.captures).toHaveLength(3);
  });

  test('become a king on the last row, and that ends the move', () => {
    // After b8 a king could go on over d6.
    const game = board({ a: 'd6 h2', b: 'c7 e5 h8' });
    game.play(0, move('d6', 'b8'));
    expect(game.state.cells[at('b8')]).toEqual({ seat: 0, king: true });
    expect(game.state.last).toMatchObject({ crowned: true });
    expect(game.state.turn).toBe(1);
  });
});

describe('kings', () => {
  test('fly in every direction and land on any free square behind', () => {
    const game = board({ a: 'A1', b: 'd4 h2' });
    const paths = legalRoutes(game.state, 0).map((route) => route.path[1]);
    expect(paths.sort()).toEqual(['e5', 'f6', 'g7', 'h8'].map(at).sort());
    expect(game.refuse(0, move('a1', 'b2'))).toBe('mustCapture');
  });

  test('cannot jump two pieces in a row or their own', () => {
    const free = (b: string, a = 'A1') => legalRoutes(board({ a, b }).state, 0);
    expect(free('d4 e5').every((route) => route.captures.length === 0)).toBe(true);
    expect(free('e5', 'A1 c3').filter((r) => r.path[0] === 0 && r.captures.length)).toEqual([]);
  });

  test('never jump the same piece twice, captured pieces block until the end', () => {
    const game = board({ a: 'A1', b: 'b2 h8' });
    for (const route of legalRoutes(game.state, 0)) {
      expect(new Set(route.captures).size).toBe(route.captures.length);
    }
    // c3 stays on the board until the move is over, so the way back over it is closed.
    const loop = board({ a: 'A1', b: 'c3 e5' });
    expect(legalRoutes(loop.state, 0).map((r) => r.path)).toContainEqual(
      ['a1', 'd4', 'f6'].map(at),
    );
    expect(legalRoutes(loop.state, 0).every((r) => r.captures.length === 2)).toBe(true);
  });

  test('may cross their own start square while capturing', () => {
    const game = board({ a: 'D2', b: 'e3 g3 g5 e5 c3 h8' }, {});
    const routes = legalRoutes(game.state, 0);
    expect(routes.length).toBeGreaterThan(0);
    expect(routes.every((route) => new Set(route.captures).size === route.captures.length)).toBe(
      true,
    );
  });
});

describe('the end', () => {
  test('without pieces', () => {
    const game = board({ a: 'c3', b: 'd4' }).play(0, move('c3', 'e5'));
    expect(game.result()).toEqual({ winner: 0 });
    expect(game.state.reason).toBe('captured');
  });

  test('without a move', () => {
    const game = board({ a: 'b4 c3 g1', b: 'a5' });
    // a5 can neither go to b4 nor jump over it.
    game.play(0, move('g1', 'h2'));
    expect(game.result()).toEqual({ winner: 0 });
    expect(game.state.reason).toBe('blocked');
  });

  test('threefold repetition', () => {
    const game = board({ a: 'A1', b: 'H2' });
    const round = () => {
      game.play(0, move('a1', 'b2')).play(1, move('h2', 'g1'));
      game.play(0, move('b2', 'a1')).play(1, move('g1', 'h2'));
    };
    round();
    round();
    expect(game.result()).toBeNull();
    game.play(0, move('a1', 'b2'));
    expect(game.state).toMatchObject({ winner: 'draw', reason: 'repetition' });
  });

  test('a long time without progress', () => {
    const game = board({ a: 'A1 c1', b: 'H2' }, { quiet: QUIET_LIMIT - 1 });
    const other = board({ a: 'A1 c1', b: 'H2' }, { quiet: QUIET_LIMIT - 1 });
    game.play(0, move('a1', 'b2'));
    expect(game.state).toMatchObject({ winner: 'draw', reason: 'quiet' });
    other.play(0, move('c1', 'd2'));
    expect(other.state).toMatchObject({ winner: null, quiet: 0 });
  });
});

test('random games end cleanly', () => {
  const reasons = new Set<string>();
  const summary = playRandomGames(engine, {
    games: 80,
    move: ({ view, seat, random }) => ({
      type: 'move',
      path: pick(random, legalRoutes(view, seat)).path,
    }),
    check: (state) => {
      if (state.reason) reasons.add(state.reason);
    },
  });
  expect(summary.games).toBe(160);
  expect(reasons.size).toBeGreaterThanOrEqual(2);
});
