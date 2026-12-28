'use client';

import { useMemo, useState } from 'react';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { useGridNav } from '../../kit/use-grid-nav';
import { otherSeat } from '../../types';
import { Slide, useBottomSeat } from '../../kit/motion';
import { BOARD, BoardArt, CELL, Corners, EDGE, LastFrame, PieceArt, Target } from './art';
import styles from './board.module.css';
import { BOARD_COLORS } from './colors';
import { type DameMove, type DameState, isDark, legalRoutes, type Route, SIZE } from './engine';
import { boardTexts, squareName } from './i18n';

const STEP_MS = 240;

const startsWith = (route: Route, path: readonly number[]) =>
  path.every((square, i) => route.path[i] === square);

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  mode,
  onMove,
}: BoardProps<DameState, DameMove>) {
  const t = boardTexts[locale];
  const { cells, last, first } = view;
  const bottom = useBottomSeat(seat, mode, view.turning, first);
  /** The part of the move that has been chosen so far. */
  const [draft, setDraft] = useState<{ ply: number; path: number[] } | null>(null);
  const { cellProps } = useGridNav(SIZE, SIZE, [5, 2]);

  const routes = useMemo(
    () => (isActive ? legalRoutes({ cells, first }, seat) : []),
    [isActive, cells, first, seat],
  );
  const forced = (routes[0]?.captures.length ?? 0) > 0;
  const path = isActive && draft?.ply === view.ply ? draft.path : [];
  const start = path[0];
  const here = path[path.length - 1];
  const open = path.length > 0 ? routes.filter((route) => startsWith(route, path)) : [];
  const goals = new Set(open.flatMap((route) => route.path[path.length] ?? []));
  const drafted = open[0]?.captures.slice(0, path.length - 1) ?? [];
  const next = new Set(open.flatMap((route) => route.captures[path.length - 1] ?? []));

  const send = (chosen: number[]) => {
    const taken = routes.find((route) => startsWith(route, chosen))?.captures.length ?? 0;
    playSound(taken > 0 ? 'hit' : 'place');
    setDraft(null);
    onMove({ type: 'move', path: chosen });
  };

  /** Goes on by itself as long as there is only one way. */
  const extend = (from: number[]) => {
    let chosen = from;
    for (;;) {
      const left = routes.filter((route) => startsWith(route, chosen));
      const options = new Set(left.flatMap((route) => route.path[chosen.length] ?? []));
      const [only] = options;
      if (only === undefined) return send(chosen);
      if (options.size > 1) return setDraft({ ply: view.ply, path: chosen });
      chosen = [...chosen, only];
    }
  };

  const tap = (square: number) => {
    if (!isActive) return;
    if (goals.has(square)) return extend([...path, square]);
    if (path.length > 1) return;
    if (cells[square]?.seat !== seat) return setDraft(null);
    if (square === start) return setDraft(null);
    if (routes.some((route) => route.path[0] === square)) {
      return setDraft({ ply: view.ply, path: [square] });
    }
    // Refused by the engine, which explains the duty to capture.
    if (forced) onMove({ type: 'move', path: [square, square] });
  };

  const flipped = bottom !== first;
  const place = (square: number) => {
    const row = Math.floor(square / SIZE);
    const col = square % SIZE;
    return flipped ? { row, col: SIZE - 1 - col } : { row: SIZE - 1 - row, col };
  };
  const xy = (square: number) => {
    const { row, col } = place(square);
    return [EDGE + col * CELL, EDGE + row * CELL] as const;
  };
  const at = (square: number) => `translate(${xy(square).join(' ')})`;
  const squareAt = (row: number, col: number) =>
    flipped ? row * SIZE + SIZE - 1 - col : (SIZE - 1 - row) * SIZE + col;
  const order = Array.from({ length: SIZE * SIZE }, (_, i) =>
    squareAt(Math.floor(i / SIZE), i % SIZE),
  );

  const end = last?.path[last.path.length - 1];
  const slide = (square: number) => {
    if (!last || square !== end) return [];
    const [x, y] = xy(square);
    return last.path.slice(0, -1).map((step) => {
      const [fromX, fromY] = xy(step);
      return [fromX - x, fromY - y] as const;
    });
  };

  const label = (square: number) => {
    if (!isDark(square)) return `${squareName(square)}, ${t.light}`;
    const piece = square === start && path.length > 1 ? null : cells[square];
    const movable = routes.some((route) => route.path[0] === square);
    return [
      squareName(square),
      piece ? t.piece(names[piece.seat], piece.king ? t.king : t.man) : t.empty,
      ...(square === here ? [t.selected] : []),
      ...(forced && movable ? [t.mustCapture] : []),
      ...(goals.has(square) ? [t.canGo] : []),
      ...(drafted.includes(square) ? [t.captured] : []),
    ].join(', ');
  };

  const letters = [...'abcdefgh'];

  return (
    <BoardLayout
      controls={
        // Always there while playing, so the board does not move under the finger.
        view.winner === null && (
          <div className="flex min-h-20 w-full max-w-sm flex-col items-center gap-2 duel-wide:w-40">
            {path.length > 1 && (
              <>
                <p className="text-center text-base font-semibold">{t.choose}</p>
                <ActionButton variant="plain" className="w-full" onClick={() => setDraft(null)}>
                  {t.undo}
                </ActionButton>
              </>
            )}
          </div>
        )
      }
    >
      <BoardFrame ratio={1}>
        <svg
          aria-hidden
          viewBox={`0 0 ${BOARD} ${BOARD}`}
          className="absolute inset-0 h-full w-full"
        >
          <BoardArt />
          <g fill={BOARD_COLORS.text} fontSize="4.8" fontWeight="700" textAnchor="middle">
            {letters.map((letter, i) => (
              <g key={letter}>
                <text x={EDGE + (flipped ? 7.5 - i : i + 0.5) * CELL} y={BOARD - 2.2}>
                  {letter}
                </text>
                <text x={4} y={EDGE + (flipped ? i + 0.5 : 7.5 - i) * CELL + 1.8}>
                  {i + 1}
                </text>
              </g>
            ))}
          </g>
          {last?.path.map((square, i) =>
            i === 0 || i === last.path.length - 1 ? (
              <g key={square} transform={at(square)}>
                <LastFrame />
              </g>
            ) : null,
          )}
          {last?.captures.map((square, i) => (
            <g key={`${view.ply}-${square}`} transform={at(square)}>
              <g
                className={styles.taken}
                style={{ '--wait': `${(i + 0.6) * STEP_MS}ms` } as React.CSSProperties}
              >
                <PieceArt seat={otherSeat(last.seat)} king={last.kings[i] === true} />
              </g>
            </g>
          ))}
          {order.map((square) => {
            const piece = cells[square];
            if (!piece || (square === start && path.length > 1)) return null;
            const isLast = square === end;
            const movable = forced && routes.some((route) => route.path[0] === square);
            return (
              <g key={square} transform={at(square)} opacity={drafted.includes(square) ? 0.45 : 1}>
                <Slide playKey={isLast ? view.ply : null} path={slide(square)} stepMs={STEP_MS}>
                  <g
                    key={isLast && last?.crowned ? view.ply : 'still'}
                    className={isLast && last?.crowned ? styles.crowned : undefined}
                  >
                    <PieceArt seat={piece.seat} king={piece.king} />
                  </g>
                </Slide>
                {square === start && <Corners kind="select" />}
                {movable && path.length === 0 && (
                  <g className={styles.pulse}>
                    <Corners kind="select" />
                  </g>
                )}
                {next.has(square) && <Corners kind="capture" />}
              </g>
            );
          })}
          {here !== undefined && start !== undefined && path.length > 1 && cells[start] && (
            <g transform={at(here)}>
              <PieceArt seat={cells[start].seat} king={cells[start].king} />
              <Corners kind="select" />
            </g>
          )}
          {[...goals].map((square) => (
            <g key={square} transform={at(square)}>
              <Target />
            </g>
          ))}
        </svg>
        <div role="group" aria-label={t.board}>
          {order.map((square, i) => {
            const row = Math.floor(i / SIZE);
            const col = i % SIZE;
            const allowed =
              goals.has(square) ||
              (path.length < 2 && routes.some((route) => route.path[0] === square));
            return (
              <button
                key={i}
                type="button"
                {...cellProps(row, col)}
                aria-label={label(square)}
                aria-disabled={!allowed}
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
    </BoardLayout>
  );
}
