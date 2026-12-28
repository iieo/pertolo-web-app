'use client';

import { useEffect, useRef, useState } from 'react';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import { useSpoken } from '../../kit/board-signals';
import type { BoardProps } from '../../kit/define';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { useGridNav } from '../../kit/use-grid-nav';
import { otherSeat, type Seat } from '../../types';
import { Slide, useBottomSeat } from '../../kit/motion';
import {
  BOARD,
  cornerAt,
  cornerXY,
  EDGE,
  Floor,
  LastFrame,
  Pawn,
  PITCH,
  squareXY,
  Target,
  WallArt,
} from './art';
import {
  distance,
  goalRow,
  legalSteps,
  type MauerMove,
  type MauerState,
  SIZE,
  type Wall,
  wallError,
} from './engine';
import texts, { boardTexts, type Side, squareName } from './i18n';

const SEATS = [0, 1] as const;
/** Finger movement in px that still counts as a tap. */
const TAP = 8;

const clamp = (value: number) => Math.min(SIZE - 2, Math.max(0, value));

/** Right in front of the other person, or the closest place to that which works. */
function firstWall(view: MauerState, seat: Seat): Wall {
  const other = otherSeat(seat);
  const row = Math.floor(view.pawns[other] / SIZE);
  const wish: Wall = {
    row: clamp(other === 0 ? row : row - 1),
    col: clamp(view.pawns[other] % SIZE),
    dir: 'h',
  };
  const all = (['h', 'v'] as const).flatMap((dir) =>
    Array.from({ length: (SIZE - 1) ** 2 }, (_, i) => ({
      row: Math.floor(i / (SIZE - 1)),
      col: i % (SIZE - 1),
      dir,
    })),
  );
  const far = (wall: Wall) => Math.abs(wall.row - wish.row) + Math.abs(wall.col - wish.col);
  return (
    all.sort((a, b) => far(a) - far(b)).find((wall) => wallError(view, seat, wall) === null) ?? wish
  );
}

/**
 * Lies over the whole board while a wall is being placed. Dragging pushes the preview from where it
 * is, so the thumb never covers it. A tap moves it there, a tap on the preview turns it.
 */
function WallHandle({
  wall,
  bottom,
  label,
  onChange,
  onPlace,
  onCancel,
}: {
  wall: Wall;
  bottom: Seat;
  label: string;
  onChange: (wall: Wall) => void;
  onPlace: () => void;
  onCancel: () => void;
}) {
  const element = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; from: Wall; moved: boolean } | null>(
    null,
  );
  useEffect(() => element.current?.focus({ preventScroll: true }), []);

  const turned = (): Wall => ({ ...wall, dir: wall.dir === 'h' ? 'v' : 'h' });
  const push = (across: number, up: number) => {
    const sign = bottom === 1 ? -1 : 1;
    onChange({
      ...wall,
      row: clamp(wall.row + up * sign),
      col: clamp(wall.col + across * sign),
    });
  };

  return (
    <button
      ref={element}
      type="button"
      aria-label={label}
      className="absolute inset-0 z-10 cursor-move touch-none select-none focus-visible:outline-3 focus-visible:outline-white"
      onPointerDown={(e) => {
        if (!e.isPrimary) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          from: wall,
          moved: false,
        };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (!d.moved && Math.hypot(dx, dy) < TAP) return;
        d.moved = true;
        const scale = BOARD / e.currentTarget.clientWidth;
        const [x, y] = cornerXY(d.from, bottom);
        const to = cornerAt(x + dx * scale, y + dy * scale, bottom);
        if (to.row !== wall.row || to.col !== wall.col) onChange({ ...wall, ...to });
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (!d || d.id !== e.pointerId || d.moved) return;
        const box = e.currentTarget.getBoundingClientRect();
        const scale = BOARD / box.width;
        const x = (e.clientX - box.left) * scale;
        const y = (e.clientY - box.top) * scale;
        const [cx, cy] = cornerXY(wall, bottom);
        const along = Math.abs(wall.dir === 'h' ? x - cx : y - cy);
        const across = Math.abs(wall.dir === 'h' ? y - cy : x - cx);
        if (along <= PITCH && across <= PITCH / 2) onChange(turned());
        else onChange({ ...wall, ...cornerAt(x, y, bottom) });
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onClick={(e) => {
        // Fingers and mouse are handled above, this is the keyboard.
        if (e.detail === 0) onPlace();
      }}
      onKeyDown={(e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === 'ArrowLeft') push(-1, 0);
        else if (e.key === 'ArrowRight') push(1, 0);
        else if (e.key === 'ArrowUp') push(0, 1);
        else if (e.key === 'ArrowDown') push(0, -1);
        else if (e.key === 'r' || e.key === 'R') onChange(turned());
        else if (e.key === 'Escape') onCancel();
        else return;
        e.preventDefault();
      }}
    />
  );
}

/** Sides of a square with a wall, as seen on the screen. */
function wallSides(walls: readonly Wall[], square: number, bottom: Seat): Side[] {
  const row = Math.floor(square / SIZE);
  const col = square % SIZE;
  const has = (dir: Wall['dir'], r: number, c: number) =>
    walls.some(
      (wall) =>
        wall.dir === dir &&
        (dir === 'h'
          ? wall.row === r && (wall.col === c || wall.col === c - 1)
          : wall.col === c && (wall.row === r || wall.row === r - 1)),
    );
  const turned = bottom === 1;
  const found: [boolean, Side][] = [
    [has('h', row, col), turned ? 'down' : 'up'],
    [has('h', row - 1, col), turned ? 'up' : 'down'],
    [has('v', row, col - 1), turned ? 'right' : 'left'],
    [has('v', row, col), turned ? 'left' : 'right'],
  ];
  return found.filter(([there]) => there).map(([, side]) => side);
}

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  mode,
  onMove,
}: BoardProps<MauerState, MauerMove>) {
  const t = boardTexts[locale];
  const { pawns, walls, last, left } = view;
  const bottom = useBottomSeat(seat, mode, view.turning, 0);
  const [draft, setDraft] = useState<{ ply: number; wall: Wall } | null>(null);
  const { cellProps } = useGridNav(SIZE, SIZE, [SIZE - 1, 4]);
  const controls = useRef<HTMLDivElement>(null);

  const wall = isActive && draft?.ply === view.ply ? draft.wall : null;
  const error = wall && wallError(view, seat, wall);
  const goals = isActive && !wall ? legalSteps(view, seat) : [];

  const change = (next: Wall) => setDraft({ ply: view.ply, wall: next });
  const cancel = () => {
    setDraft(null);
    requestAnimationFrame(() => controls.current?.querySelector('button')?.focus());
  };
  const place = () => {
    if (!wall || error) return;
    playSound('place');
    setDraft(null);
    onMove({ type: 'wall', ...wall });
  };

  const at = (square: number) => `translate(${squareXY(square, bottom).join(' ')})`;
  const way = (s: Seat, extra: readonly Wall[]) =>
    distance([...walls, ...extra], pawns[s], goalRow(s)) ?? 0;

  const problem = error ? (texts[locale].errors?.[error] ?? '') : null;
  const ways = wall
    ? [otherSeat(seat), seat].map((s) => t.way(names[s], way(s, []), way(s, [wall])))
    : [];
  useSpoken(wall && `${t.wall(wall)} ${problem ?? `${ways.join('. ')}.`}`);

  const label = (square: number) => {
    const row = Math.floor(square / SIZE);
    const here = SEATS.filter((s) => pawns[s] === square);
    const goalOf = SEATS.filter((s) => goalRow(s) === row);
    const sides = wallSides(walls, square, bottom);
    return [
      squareName(square),
      ...(here.length > 0 ? here.map((s) => t.piece(names[s])) : [t.empty]),
      ...goalOf.map((s) => t.goalOf(names[s])),
      ...(sides.length > 0 ? [t.wallsAt(sides)] : []),
      ...(goals.includes(square) ? [t.canGo] : []),
    ].join(', ');
  };

  return (
    <BoardLayout
      controls={
        view.winner === null && (
          <div
            ref={controls}
            className="flex min-h-[7rem] w-full max-w-md flex-col justify-end gap-2 duel-wide:w-52 duel-wide:justify-center"
          >
            {wall && (
              <>
                <div className="text-center text-base leading-snug text-white">
                  {error ? (
                    <p className="font-semibold text-[#ffb4a6]">{problem}</p>
                  ) : (
                    ways.map((text) => <p key={text}>{text}</p>)
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 duel-wide:grid-cols-1">
                  <ActionButton variant="plain" onClick={cancel}>
                    {t.cancel}
                  </ActionButton>
                  <ActionButton
                    variant="plain"
                    onClick={() => change({ ...wall, dir: wall.dir === 'h' ? 'v' : 'h' })}
                  >
                    {t.turn}
                  </ActionButton>
                  <ActionButton disabled={error !== null} onClick={place}>
                    {t.place}
                  </ActionButton>
                </div>
              </>
            )}
            {isActive && !wall && (
              <>
                <p className="text-center text-base leading-snug text-balance text-white">
                  {left[seat] > 0 ? t.hint : t.hintNoWalls}
                </p>
                <ActionButton
                  variant="plain"
                  disabled={left[seat] === 0}
                  onClick={() => change(firstWall(view, seat))}
                >
                  {t.build(left[seat])}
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
          <Floor bottom={bottom} />
          {last?.type === 'step' && (
            <g transform={at(last.from)}>
              <LastFrame />
            </g>
          )}
          {goals.map((square) => (
            <g key={square} transform={at(square)}>
              <Target />
            </g>
          ))}
          {walls.map((built, i) => (
            <WallArt
              key={i}
              wall={built}
              seat={bottom}
              look={last?.type === 'wall' && i === walls.length - 1 ? 'last' : 'built'}
            />
          ))}
          {SEATS.map((s) => {
            const moved = last?.type === 'step' && last.seat === s;
            const [x, y] = squareXY(pawns[s], bottom);
            const [fromX, fromY] = moved ? squareXY(last.from, bottom) : [x, y];
            return (
              <g key={s} transform={at(pawns[s])}>
                <Slide playKey={moved ? view.ply : null} path={[[fromX - x, fromY - y]]}>
                  <Pawn seat={s} />
                </Slide>
              </g>
            );
          })}
          {wall && <WallArt wall={wall} seat={bottom} look={error ? 'bad' : 'good'} />}
        </svg>
        <div role="group" aria-label={t.board} inert={wall !== null}>
          {Array.from({ length: SIZE * SIZE }, (_, i) => {
            const row = Math.floor(i / SIZE);
            const col = i % SIZE;
            const square =
              bottom === 1 ? row * SIZE + (SIZE - 1 - col) : (SIZE - 1 - row) * SIZE + col;
            return (
              <button
                key={i}
                type="button"
                {...cellProps(row, col)}
                aria-label={label(square)}
                aria-disabled={!goals.includes(square)}
                onClick={() => {
                  if (!isActive || pawns[seat] === square) return;
                  if (goals.includes(square)) playSound('place');
                  onMove({ type: 'step', to: square });
                }}
                className="absolute aspect-square touch-manipulation focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-white"
                style={{
                  left: `${((EDGE + col * PITCH - 2) / BOARD) * 100}%`,
                  top: `${((EDGE + row * PITCH - 2) / BOARD) * 100}%`,
                  width: `${(PITCH / BOARD) * 100}%`,
                }}
              />
            );
          })}
        </div>
        {wall && (
          <WallHandle
            wall={wall}
            bottom={bottom}
            label={`${t.preview} ${t.wall(wall)}`}
            onChange={change}
            onPlace={place}
            onCancel={cancel}
          />
        )}
      </BoardFrame>
    </BoardLayout>
  );
}
