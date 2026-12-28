/** The rules of chess on a plain position. The game around it (clock, draws, seats) is in engine.ts. */

export type Side = 'w' | 'b';
export type Kind = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type Promotion = 'q' | 'r' | 'b' | 'n';

export interface Position {
  /** 64 letters from a1 to h8, upper case is white, "." is empty. */
  board: string;
  turn: Side;
  /** Some of KQkq, as in FEN. */
  castling: string;
  /** Square behind a pawn that has just moved two squares. */
  ep: number | null;
}

export interface ChessMove {
  from: number;
  to: number;
  promotion?: Promotion;
}

export const START: Position = {
  board: `RNBQKBNR${'P'.repeat(8)}${'.'.repeat(32)}${'p'.repeat(8)}rnbqkbnr`,
  turn: 'w',
  castling: 'KQkq',
  ep: null,
};

export const otherSide = (side: Side): Side => (side === 'w' ? 'b' : 'w');
export const squareName = (square: number) =>
  `${'abcdefgh'[square % 8]}${Math.floor(square / 8) + 1}`;

export function sideOf(piece: string | undefined): Side | null {
  if (!piece || piece === '.') return null;
  return piece === piece.toUpperCase() ? 'w' : 'b';
}

export const kindOf = (piece: string) => piece.toLowerCase() as Kind;

type Direction = readonly [number, number];
const STRAIGHT: readonly Direction[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
const DIAGONAL: readonly Direction[] = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];
const ALL = [...STRAIGHT, ...DIAGONAL];
const KNIGHT: readonly Direction[] = [
  [1, 2],
  [2, 1],
  [-1, 2],
  [-2, 1],
  [1, -2],
  [2, -1],
  [-1, -2],
  [-2, -1],
];

function step(square: number, [dRow, dCol]: Direction): number | null {
  const row = (square >> 3) + dRow;
  const col = (square & 7) + dCol;
  return row < 0 || col < 0 || row > 7 || col > 7 ? null : row * 8 + col;
}

type Board = readonly string[];

function isAttacked(board: Board, square: number, by: Side): boolean {
  const has = (at: number | null, kinds: string) =>
    at !== null && sideOf(board[at]) === by && kinds.includes(kindOf(board[at]!));
  const pawnRow = by === 'w' ? -1 : 1;
  if (has(step(square, [pawnRow, 1]), 'p') || has(step(square, [pawnRow, -1]), 'p')) return true;
  if (KNIGHT.some((d) => has(step(square, d), 'n'))) return true;
  if (ALL.some((d) => has(step(square, d), 'k'))) return true;
  const seenBy = (directions: readonly Direction[], kinds: string) =>
    directions.some((d) => {
      let at = step(square, d);
      while (at !== null && board[at] === '.') at = step(at, d);
      return has(at, kinds);
    });
  return seenBy(STRAIGHT, 'rq') || seenBy(DIAGONAL, 'bq');
}

const kingSquare = (board: Board, side: Side) => board.indexOf(side === 'w' ? 'K' : 'k');

export function isCheck(position: Position, side: Side = position.turn): boolean {
  const board = position.board.split('');
  return isAttacked(board, kingSquare(board, side), otherSide(side));
}

const PROMOTIONS: readonly Promotion[] = ['q', 'r', 'b', 'n'];

function pseudoMoves(board: Board, { turn, castling, ep }: Position): ChessMove[] {
  const moves: ChessMove[] = [];
  const enemy = otherSide(turn);
  const forward = turn === 'w' ? 1 : -1;
  const pawnTo = (from: number, to: number) => {
    const row = to >> 3;
    if (row === 0 || row === 7)
      for (const promotion of PROMOTIONS) moves.push({ from, to, promotion });
    else moves.push({ from, to });
  };

  board.forEach((piece, from) => {
    if (sideOf(piece) !== turn) return;
    const kind = kindOf(piece);
    if (kind === 'p') {
      const one = step(from, [forward, 0]);
      if (one !== null && board[one] === '.') {
        pawnTo(from, one);
        const two = step(one, [forward, 0]);
        if (from >> 3 === (turn === 'w' ? 1 : 6) && two !== null && board[two] === '.') {
          moves.push({ from, to: two });
        }
      }
      for (const side of [1, -1]) {
        const to = step(from, [forward, side]);
        if (to !== null && (sideOf(board[to]) === enemy || to === ep)) pawnTo(from, to);
      }
      return;
    }
    const slides = kind === 'b' || kind === 'r' || kind === 'q';
    const directions =
      kind === 'n' ? KNIGHT : kind === 'b' ? DIAGONAL : kind === 'r' ? STRAIGHT : ALL;
    for (const direction of directions) {
      let to = step(from, direction);
      while (to !== null && sideOf(board[to]) !== turn) {
        moves.push({ from, to });
        if (!slides || board[to] !== '.') break;
        to = step(to, direction);
      }
    }
  });

  const king = turn === 'w' ? 4 : 60;
  const safe = (...squares: number[]) => squares.every((at) => !isAttacked(board, at, enemy));
  const empty = (...squares: number[]) => squares.every((at) => board[at] === '.');
  if (castling.includes(turn === 'w' ? 'K' : 'k')) {
    if (empty(king + 1, king + 2) && safe(king, king + 1, king + 2)) {
      moves.push({ from: king, to: king + 2 });
    }
  }
  if (castling.includes(turn === 'w' ? 'Q' : 'q')) {
    if (empty(king - 1, king - 2, king - 3) && safe(king, king - 1, king - 2)) {
      moves.push({ from: king, to: king - 2 });
    }
  }
  return moves;
}

function moved(board: Board, { from, to, promotion }: ChessMove, ep: number | null): string[] {
  const next = [...board];
  const piece = board[from]!;
  const kind = kindOf(piece);
  next[from] = '.';
  next[to] = promotion ? (sideOf(piece) === 'w' ? promotion.toUpperCase() : promotion) : piece;
  if (kind === 'p' && to === ep) next[(from & 56) | (to & 7)] = '.';
  if (kind === 'k' && Math.abs(to - from) === 2) {
    const [rookFrom, rookTo] = to > from ? [to + 1, to - 1] : [to - 2, to + 1];
    next[rookTo] = next[rookFrom]!;
    next[rookFrom] = '.';
  }
  return next;
}

export function legalMoves(position: Position): ChessMove[] {
  const board = position.board.split('');
  const enemy = otherSide(position.turn);
  return pseudoMoves(board, position).filter((move) => {
    const after = moved(board, move, position.ep);
    return !isAttacked(after, kingSquare(after, position.turn), enemy);
  });
}

/** What a refused tap runs into, as error keys. `to` is `from` for a piece that was only picked. */
export type Refusal =
  | 'pickOwn'
  | 'whiteTurn'
  | 'blackTurn'
  | 'inCheck'
  | 'cannotHelp'
  | 'exposesKing'
  | 'stuck'
  | 'notThere';

export function whyNot(position: Position, from: number, to: number): Refusal {
  const { board, turn } = position;
  const side = sideOf(board[from]);
  if (side === null) return 'pickOwn';
  if (side !== turn) return turn === 'w' ? 'whiteTurn' : 'blackTurn';
  const ways = pseudoMoves(board.split(''), position).filter((move) => move.from === from);
  const canMove = legalMoves(position).some((move) => move.from === from);
  if (isCheck(position)) return canMove ? 'inCheck' : 'cannotHelp';
  if (!canMove) return ways.length > 0 ? 'exposesKing' : 'stuck';
  return ways.some((move) => move.to === to) ? 'exposesKing' : 'notThere';
}

/** Rights that are gone once a piece leaves or lands on this square. */
const RIGHTS: Readonly<Record<number, string>> = {
  0: 'Q',
  4: 'KQ',
  7: 'K',
  56: 'q',
  60: 'kq',
  63: 'k',
};

/** Plays a legal move. */
export function play(position: Position, move: ChessMove): Position {
  const board = position.board.split('');
  const isPawn = kindOf(board[move.from]!) === 'p';
  const gone = `${RIGHTS[move.from] ?? ''}${RIGHTS[move.to] ?? ''}`;
  return {
    board: moved(board, move, position.ep).join(''),
    turn: otherSide(position.turn),
    castling: [...position.castling].filter((right) => !gone.includes(right)).join(''),
    ep: isPawn && Math.abs(move.to - move.from) === 16 ? (move.from + move.to) / 2 : null,
  };
}

/** The square of the piece a move takes, also en passant. */
export function capturedSquare({ board, ep }: Position, { from, to }: ChessMove): number | null {
  if (board[to] !== '.') return to;
  return kindOf(board[from]!) === 'p' && to === ep ? (from & 56) | (to & 7) : null;
}

/** Nobody can give mate any more: bare kings, one minor piece, or bishops of one square colour. */
export function isDeadPosition(board: string): boolean {
  const rest = [...board].flatMap((piece, square) =>
    piece === '.' || kindOf(piece) === 'k' ? [] : [{ kind: kindOf(piece), square }],
  );
  if (rest.length === 0) return true;
  if (rest.length === 1) return rest[0]!.kind === 'n' || rest[0]!.kind === 'b';
  const colors = new Set(rest.map(({ square }) => ((square >> 3) + (square & 7)) % 2));
  return rest.every(({ kind }) => kind === 'b') && colors.size === 1;
}

/**
 * Two positions are the same for the repetition rule if the same moves are possible. An en passant
 * square only counts when a pawn could really take there.
 */
export function positionKey(position: Position): string {
  const { board, turn, castling, ep } = position;
  const takes =
    ep !== null &&
    legalMoves(position).some((move) => move.to === ep && kindOf(board[move.from]!) === 'p');
  return `${board}${turn}${castling}${takes ? ep : ''}`;
}
