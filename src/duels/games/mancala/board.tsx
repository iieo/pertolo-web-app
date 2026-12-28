'use client';

import { useRef, useState } from 'react';

import { BoardLayout, useSize } from '../../kit/board-frame';
import { useHold } from '../../kit/board-signals';
import type { BoardProps } from '../../kit/define';
import { playSound } from '../../kit/sound';
import { usePlayback } from '../../kit/use-animation';
import { useGridNav } from '../../kit/use-grid-nav';
import type { Seat } from '../../types';
import {
  isStore,
  type MancalaMove,
  type MancalaState,
  ownerOf,
  pathFrom,
  PITS,
  RING,
  type Sowing,
} from './engine';
import { boxOf, sizeOf, slotOf } from './geometry';
import { boardTexts } from './i18n';
import { Table } from './table';

export { Illustration } from './table';

/** Seconds per stone. Large piles go faster. */
const paceOf = (last: Sowing) => Math.min(0.24, 2.8 / last.path.length);

/** The board after `drops` stones of a move. */
function during(last: Sowing, drops: number): number[] {
  const board = [...last.before];
  board[last.from] = 0;
  for (const place of last.path.slice(0, drops)) board[place]! += 1;
  return board;
}

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  mode,
  onMove,
}: BoardProps<MancalaState, MancalaMove>) {
  const t = boardTexts[locale];
  const near: Seat = mode === 'online' ? seat : 0;
  const { last } = view;
  const box = useRef<HTMLDivElement>(null);
  const size = useSize(box);
  const wide = size.width > size.height;
  const { width, height } = sizeOf(wide);
  const scale = Math.min(size.width / width, size.height / height, 2.7);
  const nav = useGridNav(wide ? 2 : PITS, wide ? PITS : 2);
  const [aimed, setAimed] = useState<number | null>(null);

  const [frame, setFrame] = useState({ move: view.moves, drops: 0 });
  const pace = last ? paceOf(last) : 0;
  const total = last?.path.length ?? 0;
  const { playing, skip } = usePlayback({
    playKey: view.moves,
    // The last stone rests for a moment before a capture.
    duration: last ? pace * total + (last.captured || last.swept ? 0.7 : 0.25) : 0,
    onFrame: (time) => {
      const drops = Math.min(total, Math.floor(time / pace) + 1);
      if (frame.move === view.moves && frame.drops === drops) return;
      setFrame({ move: view.moves, drops });
      playSound('place');
    },
    onDone: () => {
      if (last?.captured || last?.again) playSound('good');
    },
  });
  useHold(playing && last !== null);
  const drops = frame.move === view.moves ? frame.drops : 0;
  const show = playing && last ? last : null;
  const board = show ? during(show, drops) : view.board;

  const canPlay = (place: number) =>
    isActive && !isStore(place) && ownerOf(place) === view.turn && view.board[place]! > 0;
  const playable = playing ? [] : board.flatMap((_, place) => (canPlay(place) ? [place] : []));
  const hint =
    !playing && aimed !== null && canPlay(aimed)
      ? (pathFrom(view.board, aimed).at(-1) ?? null)
      : null;

  const nameOf = (place: number) =>
    isStore(place)
      ? t.store(names[ownerOf(place)])
      : t.pit((place % (PITS + 1)) + 1, names[ownerOf(place)]);

  const tap = (place: number) => {
    if (playing) return skip();
    setAimed(null);
    if (!isActive) return;
    onMove({ type: 'sow', pit: place % (PITS + 1) });
  };

  return (
    <BoardLayout>
      <div
        ref={box}
        className="relative flex min-h-0 min-w-0 flex-1 items-center justify-center"
        onClick={playing ? skip : undefined}
      >
        {size.width > 0 && (
          <div className="absolute" style={{ width: width * scale, height: height * scale }}>
            <Table
              wide={wide}
              board={board}
              near={near}
              playable={playable}
              hint={hint}
              current={
                show
                  ? drops > 0
                    ? show.path[drops - 1]!
                    : show.from
                  : last && !view.over && !last.captured
                    ? last.path[total - 1]!
                    : null
              }
              hand={show ? total - drops : 0}
              marked={!show && last?.captured && !view.over ? last.captured.pits : []}
            />
            <div role="group" aria-label={t.board}>
              {Array.from({ length: RING }, (_, place) => {
                const slot = slotOf(place, near);
                const area = boxOf(wide, slot);
                const style = {
                  left: `${(area.x / width) * 100}%`,
                  top: `${(area.y / height) * 100}%`,
                  width: `${(area.width / width) * 100}%`,
                  height: `${(area.height / height) * 100}%`,
                };
                const count = view.board[place]!;
                const label = `${nameOf(place)}: ${t.stones(count)}`;
                if (isStore(place)) {
                  return (
                    <div
                      key={place}
                      role="img"
                      aria-label={label}
                      className="absolute"
                      style={style}
                    />
                  );
                }
                const row = slot < PITS ? 0 : 1;
                const index = row === 0 ? slot : RING - 2 - slot;
                const cell = wide ? nav.cellProps(1 - row, index) : nav.cellProps(index, row);
                const usable = canPlay(place);
                const end = usable ? pathFrom(view.board, place).at(-1) : undefined;
                return (
                  <button
                    key={place}
                    type="button"
                    {...cell}
                    aria-label={end === undefined ? label : `${label}, ${t.lands(nameOf(end))}`}
                    aria-disabled={!usable}
                    onClick={(event) => {
                      event.stopPropagation();
                      if (playing || ownerOf(place) === view.turn) tap(place);
                    }}
                    onPointerEnter={(e) => e.pointerType === 'mouse' && setAimed(place)}
                    onPointerLeave={() => setAimed(null)}
                    onFocus={(e) => {
                      cell.onFocus();
                      if (e.currentTarget.matches(':focus-visible')) setAimed(place);
                    }}
                    onBlur={() => setAimed(null)}
                    className="absolute touch-manipulation focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
                    style={style}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </BoardLayout>
  );
}
