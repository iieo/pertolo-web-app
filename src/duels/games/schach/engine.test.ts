import { describe, expect, test } from 'vitest';

import { pick } from '../../kit/random';
import { playRandomGames, startGame } from '../../testing';
import engine, { type SchachMove, type SchachState } from './engine';
import {
  isCheck,
  isDeadPosition,
  legalMoves,
  play,
  type Position,
  positionKey,
  START,
} from './rules';

const at = (name: string) => 'abcdefgh'.indexOf(name[0]!) + (Number(name[1]) - 1) * 8;

function fromFen(fen: string): Position {
  const [rows = '', turn, castling = '-', ep = '-'] = fen.split(' ');
  return {
    board: rows
      .split('/')
      .reverse()
      .join('')
      .replace(/\d/g, (n) => '.'.repeat(Number(n))),
    turn: turn === 'b' ? 'b' : 'w',
    castling: castling === '-' ? '' : castling,
    ep: ep === '-' ? null : at(ep),
  };
}

function perft(position: Position, depth: number): number {
  const moves = legalMoves(position);
  if (depth === 1) return moves.length;
  return moves.reduce((sum, move) => sum + perft(play(position, move), depth - 1), 0);
}

/** `e2e4`, `e7e8q`. */
function uci(text: string): SchachMove {
  const promotion = text[4] as 'q' | undefined;
  return {
    type: 'move',
    from: at(text.slice(0, 2)),
    to: at(text.slice(2, 4)),
    ...(promotion && { promotion }),
  };
}

function setUp(fen: string, extra: Partial<SchachState> = {}) {
  const position = fromFen(fen);
  const state = startGame(engine).state;
  return startGame(engine, {
    state: { ...state, position, check: isCheck(position), seen: [], ...extra },
  });
}

/** White is seat 0. */
function line(game: ReturnType<typeof setUp>, moves: string) {
  for (const text of moves.split(' ')) game.play(game.active()[0]!, uci(text));
  return game;
}

const names = (fen: string, from: string) =>
  legalMoves(fromFen(fen))
    .filter((move) => move.from === at(from))
    .map((move) => move.to);

describe('move generation against known numbers', () => {
  test.each([
    ['start', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', [20, 400, 8902, 197281]],
    [
      'Kiwipete',
      'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq -',
      [48, 2039, 97862],
    ],
    ['position 3', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - -', [14, 191, 2812, 43238]],
    ['position 4', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq -', [6, 264, 9467]],
    ['position 5', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ -', [44, 1486, 62379]],
  ])(
    '%s',
    (_name, fen, counts) => {
      const position = fromFen(fen);
      counts.forEach((count, i) => expect(perft(position, i + 1)).toBe(count));
    },
    120_000,
  );

  test('the start position is the usual one', () => {
    expect(START).toEqual(fromFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -'));
  });
});

describe('castling', () => {
  test('both sides, the rook jumps over', () => {
    const game = line(setUp('r3k2r/8/8/8/8/8/8/R3K2R w KQkq -'), 'e1g1 e8c8');
    expect(game.state.position.board.slice(0, 8)).toBe('R....RK.');
    expect(game.state.position.board.slice(56)).toBe('..kr...r');
    expect(game.state.position.castling).toBe('');
    expect(game.state.last?.castled).toBe(true);
  });

  test.each([
    ['in check', '4k3/8/8/8/4r3/8/8/R3K2R w KQ -', [false, false]],
    ['through check', '4k3/8/8/8/5r2/8/8/R3K2R w KQ -', [false, true]],
    ['into check', '4k3/8/8/8/6r1/8/8/R3K2R w KQ -', [false, true]],
    ['rook attacked', '4k3/8/8/8/7r/8/8/R3K2R w KQ -', [true, true]],
    ['b1 attacked is fine', '4k3/8/8/8/1r6/8/8/R3K2R w KQ -', [true, true]],
    ['piece between', '4k3/8/8/8/8/8/8/RN2K1NR w KQ -', [false, false]],
    ['rights gone', '4k3/8/8/8/8/8/8/R3K2R w - -', [false, false]],
  ])('%s', (_name, fen, [short, long]) => {
    const to = names(fen, 'e1');
    expect(to.includes(at('g1'))).toBe(short);
    expect(to.includes(at('c1'))).toBe(long);
  });

  test('a rook that moved and came back does not castle', () => {
    const game = line(setUp('4k3/8/8/8/8/8/8/R3K2R w KQ -'), 'h1h2 e8e7 h2h1 e7e8');
    expect(game.state.position.castling).toBe('Q');
    expect(game.refuse(0, uci('e1g1'))).toBe('notThere');
    game.play(0, uci('e1c1'));
  });

  test('a captured rook takes the right with it', () => {
    const game = line(setUp('4k3/8/8/8/8/8/6b1/R3K2R b KQ -'), 'g2h1');
    expect(game.state.position.castling).toBe('Q');
  });
});

test('en passant only right away and not when it uncovers the king', () => {
  const game = line(setUp('4k3/3p4/8/4P3/8/8/8/4K3 b - -'), 'd7d5 e5d6');
  expect(game.state.position.board[at('d5')]).toBe('.');
  expect(game.state).toMatchObject({ taken: 'p', last: { captured: 'p' } });
  const late = line(setUp('4k3/3p4/8/4P3/8/8/8/4K3 b - -'), 'd7d5 e1e2 e8e7');
  expect(late.refuse(0, uci('e5d6'))).toBe('notThere');
  expect(names('8/8/8/K2pP2r/8/8/8/4k3 w - d6', 'e5')).toEqual([at('e6')]);
});

test('promotion needs a choice', () => {
  const game = setUp('7k/P7/8/8/8/8/8/K7 w - -');
  expect(game.refuse(0, uci('a7a8'))).toBe('choosePromotion');
  expect(game.refuse(0, { ...uci('a7a8'), promotion: 'k' })).toBe('INVALID_MOVE');
  expect(game.refuse(0, { ...uci('a1a2'), promotion: 'q' })).toBe('choosePromotion');
  game.play(0, uci('a7a8n'));
  expect(game.state.position.board[at('a8')]).toBe('N');
});

describe('the end', () => {
  test('mate', () => {
    const game = line(startGame(engine), 'f2f3 e7e5 g2g4 d8h4');
    expect(game.result()).toEqual({ winner: 1 });
    expect(game.state).toMatchObject({ reason: 'mate', check: true });
  });

  test('check has to be answered', () => {
    const game = line(startGame(engine), 'e2e4 f7f6 d1h5');
    expect(game.state.check).toBe(true);
    expect(game.refuse(1, uci('a7a6'))).toBe('cannotHelp');
    game.play(1, uci('g7g6'));
    expect(game.state.check).toBe(false);
  });

  test('stalemate', () => {
    const game = line(setUp('7k/8/8/6Q1/8/8/8/K7 w - -'), 'g5g6');
    expect(game.state).toMatchObject({ winner: 'draw', reason: 'stalemate' });
  });

  test('threefold repetition, also from the start position', () => {
    const game = line(startGame(engine), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1');
    expect(game.result()).toBeNull();
    line(game, 'f6g8');
    expect(game.state).toMatchObject({ winner: 'draw', reason: 'repetition' });
  });

  test('lost castling rights make another position', () => {
    const fen = 'r3k3/p7/8/8/8/8/7P/4K2R w Kq -';
    const game = setUp(fen, { seen: [positionKey(fromFen(fen))] });
    line(game, 'h1g1 a8b8 g1h1 b8a8 h1g1 a8b8 g1h1 b8a8 h1g1');
    expect(game.result()).toBeNull();
    line(game, 'a8b8');
    expect(game.state.reason).toBe('repetition');
  });

  test('fifty moves without progress', () => {
    const quiet = () => setUp('4k3/7p/8/8/8/8/P7/R3K3 w - -', { quiet: 99 });
    expect(line(quiet(), 'a1b1').state).toMatchObject({ winner: 'draw', reason: 'quiet' });
    expect(line(quiet(), 'a2a3').state).toMatchObject({ winner: null, quiet: 0 });
    const mate = setUp('7k/8/6K1/8/8/8/p7/1R6 w - -', { quiet: 99 });
    expect(line(mate, 'b1b8').state).toMatchObject({ winner: 0, reason: 'mate' });
  });

  test.each([
    ['4k3/8/8/8/8/8/8/4K3', true],
    ['4k3/8/8/8/8/8/8/4KN2', true],
    ['4kb2/8/8/8/8/8/8/4K3', true],
    ['4kb2/8/8/8/8/8/8/2B1K3', true],
    ['4kb2/8/8/8/8/8/8/4KB2', false],
    ['4kn2/8/8/8/8/8/8/4KN2', false],
    ['4k3/8/8/8/8/8/8/3NKN2', false],
    ['4k3/8/8/8/8/8/P7/4K3', false],
  ])('nobody can give mate: %s', (fen, dead) => {
    expect(isDeadPosition(fromFen(`${fen} w - -`).board)).toBe(dead);
  });

  test('capturing the last piece is a draw', () => {
    const game = line(setUp('8/8/8/8/8/5k2/8/r3K3 b - - '), 'a1a2');
    expect(game.result()).toBeNull();
    const last = line(setUp('4k3/8/8/8/8/8/3r4/3K4 w - -'), 'd1d2');
    expect(last.state).toMatchObject({ winner: 'draw', reason: 'material' });
  });
});

describe('draw offers and giving up', () => {
  test('an offer stands until the other person has moved', () => {
    const game = startGame(engine).play(0, { type: 'offer' });
    expect(game.active()).toEqual([0]);
    expect(game.refuse(0, { type: 'offer' })).toBe('offerOpen');
    expect(game.refuse(0, { type: 'accept' })).toBe('INVALID_MOVE');
    line(game, 'e2e4');
    expect(game.state.offer).toBe(0);
    expect(game.refuse(1, { type: 'offer' })).toBe('offerOpen');
    line(game, 'e7e5');
    expect(game.state.offer).toBeNull();
    game.play(0, { type: 'offer' });
    line(game, 'g1f3').play(1, { type: 'accept' });
    expect(game.state).toMatchObject({ winner: 'draw', reason: 'agreed' });
  });

  test('giving up', () => {
    const game = startGame(engine, { starter: 1 }).play(1, { type: 'resign' });
    expect(game.result()).toEqual({ winner: 0 });
  });
});

describe('clock', () => {
  const start = () => startGame(engine, { options: { clock: '5' } });
  const minute = 60_000;

  test('starts with the first move and only runs for the person to move', () => {
    const game = start();
    expect(engine.deadline?.(game.state)).toBeNull();
    game.ctx.now += 10 * minute;
    line(game, 'e2e4');
    expect(engine.deadline?.(game.state)).toBe(game.ctx.now + 5 * minute);
    game.ctx.now += minute;
    line(game, 'e7e5');
    game.ctx.now += 2 * minute;
    line(game, 'g1f3');
    expect(game.state.clock?.left).toEqual([3 * minute, 4 * minute]);
  });

  test('an offer does not stop it', () => {
    const game = line(start(), 'e2e4 e7e5');
    const deadline = engine.deadline?.(game.state);
    game.ctx.now += minute;
    game.play(0, { type: 'offer' });
    expect(engine.deadline?.(game.state)).toBe(deadline);
  });

  test('time over loses, but a bare king cannot win', () => {
    const game = line(start(), 'e2e4');
    const ctx = { ...game.ctx, now: game.ctx.now + 5 * minute };
    const over = engine.expire!(game.state, ctx);
    expect(over).toMatchObject({ winner: 0, reason: 'time', clock: { left: [5 * minute, 0] } });
    const clock = { left: [1000, 1000] as [number, number], since: ctx.now };
    const bare = setUp('4k3/8/8/8/8/8/8/Q3K3 w - -', { clock });
    expect(engine.expire!(bare.state, { ...ctx, now: ctx.now + 1000 })).toMatchObject({
      winner: 'draw',
      reason: 'timeDraw',
    });
  });

  test('without a clock there is no deadline', () => {
    expect(engine.deadline?.(line(startGame(engine), 'e2e4').state)).toBeNull();
  });
});

test('random games end cleanly', () => {
  const reasons = new Set<string>();
  playRandomGames(engine, {
    games: 12,
    move: ({ view, seat, random }) => {
      if (view.offer !== null && view.offer !== seat && random() < 0.05) return { type: 'accept' };
      if (view.offer === null && random() < 0.02) return { type: 'offer' };
      return { type: 'move', ...pick(random, legalMoves(view.position)) };
    },
    check: (state) => {
      if (state.reason) reasons.add(state.reason);
    },
  });
  expect(reasons.size).toBeGreaterThanOrEqual(2);
}, 120_000);

describe('says why a tap is refused', () => {
  const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq';
  // The rook on e2 is pinned, the knight on a1 is free, the pawn on h2 is blocked.
  const pinned = 'k3r3/8/8/8/8/7p/4R2P/N3K3 w';
  const check = 'k3r3/8/8/8/8/7p/R6P/N3K3 w';

  test.each([
    [start, 'e4e4', 'pickOwn'],
    [start, 'e7e7', 'whiteTurn'],
    [start.replace(' w ', ' b '), 'e2e2', 'blackTurn'],
    [start, 'a1a1', 'stuck'],
    [start, 'e2e5', 'notThere'],
    [pinned, 'e2d2', 'exposesKing'],
    [pinned, 'h2h2', 'stuck'],
    [check, 'a1a1', 'cannotHelp'],
    [check, 'a2a3', 'inCheck'],
  ])('%s %s', (fen, move, reason) => {
    const game = setUp(fen);
    expect(game.refuse(game.active()[0]!, uci(move))).toBe(reason);
  });

  test('a king next to an attacked square', () => {
    const game = setUp('k4r2/8/8/8/8/8/8/4K3 w');
    expect(game.refuse(0, uci('e1f1'))).toBe('exposesKing');
    expect(game.refuse(0, uci('e1e3'))).toBe('notThere');
  });
});
