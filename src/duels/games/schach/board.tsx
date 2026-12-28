'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardFrame } from '../../kit/board-frame';
import { useSecondsLeft } from '../../kit/countdown';
import type { BoardProps } from '../../kit/define';
import { panelClass } from '../../kit/look';
import { SeatMark } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { useGridNav } from '../../kit/use-grid-nav';
import { otherSeat, type Seat } from '../../types';
import { Slide, useBottomSeat } from '../../kit/motion';
import {
  BOARD,
  BoardArt,
  CELL,
  CheckGround,
  Corners,
  EDGE,
  LastFrame,
  PieceArt,
  PieceIcon,
  Target,
} from './art';
import { BOARD_COLORS } from './colors';
import { type SchachMove, type SchachState, turnOf } from './engine';
import { boardTexts, PROMOTIONS } from './i18n';
import {
  capturedSquare,
  kindOf,
  legalMoves,
  otherSide,
  type Promotion,
  type Side,
  sideOf,
  squareName,
} from './rules';

type Texts = (typeof boardTexts)['de' | 'en'];

const LOW_SECONDS = 30;
const CAPTURABLE = ['q', 'r', 'b', 'n', 'p'] as const;

function ClockFace({
  label,
  left,
  deadline,
  clock,
}: {
  label: string;
  left: number;
  deadline: number | null;
  clock: () => number;
}) {
  const running = useSecondsLeft(deadline, clock);
  const seconds = running ?? Math.ceil(left / 1000);
  return (
    <span
      role="timer"
      aria-label={label}
      className={cn(
        'ml-auto text-xl font-bold tabular-nums',
        seconds <= LOW_SECONDS ? 'text-[#ffb4a6]' : 'text-white',
        deadline === null && 'opacity-75',
      )}
    >
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
    </span>
  );
}

/** Colour, captured pieces and clock of one person, next to their side of the board. */
function Strip({
  seat,
  side,
  view,
  name,
  t,
  clock,
  className,
}: {
  seat: Seat;
  side: Side;
  view: SchachState;
  name: string;
  t: Texts;
  clock: () => number;
  className: string;
}) {
  const taken = CAPTURABLE.map((kind) => {
    const letter = side === 'w' ? kind : kind.toUpperCase();
    return { kind, count: [...view.taken].filter((piece) => piece === letter).length };
  }).filter(({ count }) => count > 0);
  const runs = view.clock?.since != null && view.winner === null && turnOf(view) === seat;
  return (
    <div
      className={cn(
        'flex min-h-7 min-w-0 items-center gap-2 text-white duel-wide:flex-wrap duel-wide:gap-y-1',
        className,
      )}
    >
      <SeatMark seat={seat} size={16} />
      <span className="text-base font-semibold">{t.side[side]}</span>
      <span
        className="flex min-w-0 flex-1 duel-wide:order-last duel-wide:min-h-5 duel-wide:basis-full"
        aria-hidden
      >
        {taken.length > 0 && (
          <span className="flex bg-[#c99a6c] px-0.5 text-sm font-bold text-[#221a2c]">
            {taken.map(({ kind, count }) => (
              <span key={kind} className="flex items-center">
                <PieceIcon side={otherSide(side)} kind={kind} className="h-5 w-5" />
                {count > 1 && count}
              </span>
            ))}
          </span>
        )}
      </span>
      {taken.length > 0 && (
        <span className="sr-only">
          {t.taken(name, taken.map(({ kind, count }) => `${count} ${t.kinds[kind]}`).join(', '))}
        </span>
      )}
      {view.clock && (
        <ClockFace
          label={t.clock(name)}
          left={view.clock.left[seat]}
          deadline={runs ? view.clock.since! + view.clock.left[seat] : null}
          clock={clock}
        />
      )}
    </div>
  );
}

function PromotionPanel({
  side,
  t,
  onChoose,
  onCancel,
}: {
  side: Side;
  t: Texts;
  onChoose: (kind: Promotion) => void;
  onCancel: () => void;
}) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 p-2">
      <div
        role="dialog"
        aria-label={t.promote}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onCancel();
        }}
        className={cn(panelClass, 'flex w-full max-w-sm flex-col gap-3')}
      >
        <p className="text-center text-lg font-bold">{t.promote}</p>
        <div className="grid grid-cols-4 gap-2">
          {PROMOTIONS.map((kind, i) => (
            <button
              key={kind}
              ref={i === 0 ? first : undefined}
              type="button"
              onClick={() => onChoose(kind)}
              className="flex min-w-0 touch-manipulation flex-col items-center gap-1 bg-[#a4714f] p-1 pb-2 text-sm font-semibold text-white hover:bg-[#8f6044] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-current"
            >
              <PieceIcon side={side} kind={kind} className="w-full max-w-16" />
              {t.kinds[kind]}
            </button>
          ))}
        </div>
        <ActionButton variant="plain" onClick={onCancel}>
          {t.cancel}
        </ActionButton>
      </div>
    </div>
  );
}

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  mode,
  onMove,
  clock,
}: BoardProps<SchachState, SchachMove>) {
  const t = boardTexts[locale];
  const { position, last, white } = view;
  const { board, turn } = position;
  const bottom = useBottomSeat(seat, mode, view.turning, white);
  const flipped = bottom !== white;
  const [picked, setPicked] = useState<{ ply: number; from: number } | null>(null);
  const [promoting, setPromoting] = useState<{ ply: number; from: number; to: number } | null>(
    null,
  );
  const [resigning, setResigning] = useState<number | null>(null);
  const { cellProps } = useGridNav(8, 8, [6, 4]);
  const cells = useRef<HTMLDivElement>(null);

  const moves = useMemo(() => (isActive ? legalMoves(position) : []), [isActive, position]);
  const selected = isActive && picked?.ply === view.ply ? picked.from : null;
  const goals = new Map(
    moves
      .filter((move) => move.from === selected)
      .map((move) => [move.to, capturedSquare(position, move)] as const),
  );

  const send = (from: number, to: number, promotion?: Promotion) => {
    playSound(goals.get(to) == null ? 'place' : 'hit');
    setPicked(null);
    setPromoting(null);
    setResigning(null);
    onMove({ type: 'move', from, to, ...(promotion && { promotion }) });
  };

  const tap = (square: number) => {
    if (!isActive) return;
    if (selected !== null && goals.has(square)) {
      const promotes = moves.some(
        (move) => move.from === selected && move.to === square && move.promotion,
      );
      if (promotes) setPromoting({ ply: view.ply, from: selected, to: square });
      else send(selected, square);
      return;
    }
    if (square === selected) {
      setPicked(null);
      return;
    }
    const own = sideOf(board[square]) === turn;
    if (own && moves.some((move) => move.from === square)) {
      setPicked({ ply: view.ply, from: square });
      return;
    }
    // The engine refuses it and says why. The picked piece stays picked after a tap next to a dot.
    if (own) setPicked(null);
    onMove({ type: 'move', from: own ? square : (selected ?? square), to: square });
  };

  /** Which square lies at this place on the screen, and the other way round. */
  const squareAt = (row: number, col: number) =>
    flipped ? row * 8 + 7 - col : (7 - row) * 8 + col;
  const xy = (square: number) => {
    const row = square >> 3;
    const col = square & 7;
    return [
      EDGE + (flipped ? 7 - col : col) * CELL,
      EDGE + (flipped ? row : 7 - row) * CELL,
    ] as const;
  };
  const at = (square: number) => `translate(${xy(square).join(' ')})`;
  const order = Array.from({ length: 64 }, (_, i) => squareAt(i >> 3, i & 7));

  /** Where the piece on this square came from with the last move. The rook moves along in castling. */
  const origin = (square: number) => {
    if (!last) return null;
    if (square === last.to) return last.from;
    if (!last.castled) return null;
    const short = last.to > last.from;
    if (square !== (short ? last.to - 1 : last.to + 1)) return null;
    return short ? last.to + 1 : last.to - 2;
  };

  const label = (square: number) => {
    const piece = board[square]!;
    const side = sideOf(piece);
    return [
      squareName(square),
      side === null ? t.empty : t.piece(side, kindOf(piece)),
      ...(square === selected ? [t.selected] : []),
      ...(goals.has(square) ? [goals.get(square) == null ? t.canGo : t.canCapture] : []),
      ...(view.check && kindOf(piece) === 'k' && side === turn ? [t.inCheck] : []),
    ].join(', ');
  };

  const strip = (s: Seat, className: string) => (
    <Strip
      seat={s}
      side={s === white ? 'w' : 'b'}
      view={view}
      name={names[s]}
      t={t}
      clock={clock}
      className={className}
    />
  );

  const offeredByOther = view.offer === otherSeat(seat);
  const asksResign = isActive && resigning === view.ply;
  const choosing = isActive && promoting?.ply === view.ply ? promoting : null;

  return (
    <div className="h-full w-full [container-type:inline-size] duel-wide:[container-type:normal]">
      <div className="mx-auto grid h-full w-full max-w-[720px] [grid-template-areas:'top'_'board'_'bottom'_'controls'] content-center gap-y-1 [grid-template-rows:auto_minmax(0,min(100cqw,720px))_auto_auto] duel-wide:max-w-none duel-wide:content-stretch duel-wide:gap-x-4 duel-wide:[grid-template-areas:'board_top'_'board_controls'_'board_bottom'] duel-wide:[grid-template-columns:minmax(0,1fr)_10.5rem] duel-wide:[grid-template-rows:auto_minmax(0,1fr)_auto] lg:duel-wide:[grid-template-columns:minmax(0,1fr)_15rem]">
        {strip(otherSeat(bottom), '[grid-area:top] duel-wide:mt-24')}
        <div className="relative min-h-0 min-w-0 [grid-area:board]">
          <BoardFrame ratio={1}>
            <svg
              aria-hidden
              viewBox={`0 0 ${BOARD} ${BOARD}`}
              className="absolute inset-0 h-full w-full"
            >
              <BoardArt />
              <g fontSize="4" fontWeight="700">
                {Array.from({ length: 8 }, (_, i) => (
                  <g key={i}>
                    <text
                      x={EDGE + 0.8}
                      y={EDGE + i * CELL + 4}
                      fill={i % 2 === 0 ? BOARD_COLORS.onLight : BOARD_COLORS.onDark}
                    >
                      {flipped ? i + 1 : 8 - i}
                    </text>
                    <text
                      x={EDGE + (i + 1) * CELL - 0.8}
                      y={BOARD - EDGE - 1}
                      textAnchor="end"
                      fill={i % 2 === 0 ? BOARD_COLORS.onDark : BOARD_COLORS.onLight}
                    >
                      {'abcdefgh'[flipped ? 7 - i : i]}
                    </text>
                  </g>
                ))}
              </g>
              {last &&
                [last.from, last.to].map((square) => (
                  <g key={square} transform={at(square)}>
                    <LastFrame />
                  </g>
                ))}
              {view.check && (
                <g transform={at(board.indexOf(turn === 'w' ? 'K' : 'k'))}>
                  <CheckGround />
                </g>
              )}
              {[...order]
                .sort((a, b) => Number(a === last?.to) - Number(b === last?.to))
                .map((square) => {
                  const piece = board[square]!;
                  if (piece === '.') return null;
                  const from = origin(square);
                  const [x, y] = xy(square);
                  const [fromX, fromY] = xy(from ?? square);
                  return (
                    <g key={square} transform={at(square)}>
                      <Slide
                        playKey={from === null ? null : view.ply}
                        path={[[fromX - x, fromY - y]]}
                      >
                        <PieceArt piece={piece} />
                      </Slide>
                    </g>
                  );
                })}
              {selected !== null && (
                <g transform={at(selected)}>
                  <Corners kind="select" />
                </g>
              )}
              {[...goals].map(([square, captured]) => (
                <g key={square} transform={at(square)}>
                  {captured === square ? <Corners kind="capture" /> : <Target />}
                </g>
              ))}
            </svg>
            <div ref={cells} role="group" aria-label={t.board} inert={choosing !== null}>
              {order.map((square, i) => {
                const row = i >> 3;
                const col = i & 7;
                const own = isActive && sideOf(board[square]) === turn;
                return (
                  <button
                    key={i}
                    type="button"
                    {...cellProps(row, col)}
                    aria-label={label(square)}
                    aria-disabled={!own && !goals.has(square)}
                    onClick={() => tap(square)}
                    className="absolute aspect-square touch-manipulation focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-white"
                    style={{
                      left: `${((EDGE + col * CELL) / BOARD) * 100}%`,
                      top: `${((EDGE + row * CELL) / BOARD) * 100}%`,
                      width: `${(CELL / BOARD) * 100}%`,
                    }}
                  />
                );
              })}
            </div>
          </BoardFrame>
          {choosing && (
            <PromotionPanel
              side={turn}
              t={t}
              onChoose={(kind) => send(choosing.from, choosing.to, kind)}
              onCancel={() => {
                setPromoting(null);
                requestAnimationFrame(() =>
                  cells.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus(),
                );
              }}
            />
          )}
        </div>
        {strip(bottom, '[grid-area:bottom]')}
        {view.winner === null && (
          <div className="grid min-h-12 grid-cols-2 content-start gap-2 pt-1 [grid-area:controls] duel-wide:grid-cols-1 duel-wide:content-center">
            {isActive && asksResign && (
              <>
                <ActionButton onClick={() => onMove({ type: 'resign' })}>
                  {t.resignSure}
                </ActionButton>
                <ActionButton variant="plain" onClick={() => setResigning(null)}>
                  {t.keepPlaying}
                </ActionButton>
              </>
            )}
            {isActive && !asksResign && (
              <>
                {offeredByOther ? (
                  <ActionButton onClick={() => onMove({ type: 'accept' })}>{t.accept}</ActionButton>
                ) : (
                  <ActionButton
                    variant="plain"
                    disabled={view.offer === seat}
                    onClick={() => onMove({ type: 'offer' })}
                  >
                    {t.offer}
                  </ActionButton>
                )}
                <ActionButton variant="plain" onClick={() => setResigning(view.ply)}>
                  {t.resign}
                </ActionButton>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
