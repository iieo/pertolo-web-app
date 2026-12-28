'use client';

import { useId, useRef, useState } from 'react';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import type { Locale } from '../../types';
import {
  type Fleet,
  isInside,
  misplacedShips,
  randomFleet,
  type SeaView,
  type Ship,
  SIZE,
} from './engine';
import { boardTexts, cellName } from './i18n';
import { Sea, ShipShape, Stripes } from './sea';

const EMPTY: SeaView = { shots: [], ships: [], empty: [], fresh: [], shipsLeft: 0 };
/** Movement in px before a tap counts as a drag. */
const DRAG_START = 6;

const KEYS: Record<string, readonly [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
};

function clampInside(ship: Ship): Ship {
  const maxRow = SIZE - (ship.vertical ? ship.length : 1);
  const maxCol = SIZE - (ship.vertical ? 1 : ship.length);
  return {
    ...ship,
    row: Math.max(0, Math.min(maxRow, ship.row)),
    col: Math.max(0, Math.min(maxCol, ship.col)),
  };
}

export function Placement({
  fleet,
  locale,
  disabled,
  onDone,
}: {
  fleet: Fleet;
  locale: Locale;
  disabled: boolean;
  onDone: (ships: Ship[]) => void;
}) {
  const t = boardTexts[locale];
  const id = useId();
  const [ships, setShips] = useState(() => randomFleet(fleet, Math.random));
  const field = useRef<HTMLDivElement>(null);
  const drag = useRef<{ index: number; x: number; y: number; from: Ship; moved: boolean } | null>(
    null,
  );
  const bad = misplacedShips(ships);

  const place = (index: number, ship: Ship) => {
    const next = clampInside(ship);
    if (!isInside(next)) return;
    setShips((old) => old.map((other, i) => (i === index ? next : other)));
  };

  const turn = (index: number) => {
    const ship = ships[index]!;
    playSound('flip');
    place(index, { ...ship, vertical: !ship.vertical });
  };

  return (
    <BoardLayout
      controls={
        <div className="flex w-full max-w-md flex-col gap-2 duel-wide:w-40 lg:duel-wide:w-64">
          <p role="status" className="min-h-6 text-center text-base leading-tight">
            {bad.size > 0 ? t.misplaced : t.place}
          </p>
          <div className="grid grid-cols-2 gap-2 duel-wide:grid-cols-1">
            <ActionButton
              variant="plain"
              disabled={disabled}
              onClick={() => {
                playSound('roll');
                setShips(randomFleet(fleet, Math.random));
              }}
            >
              {t.shuffle}
            </ActionButton>
            <ActionButton disabled={disabled || bad.size > 0} onClick={() => onDone(ships)}>
              {t.done}
            </ActionButton>
          </div>
        </div>
      }
    >
      <BoardFrame>
        <div ref={field} className="absolute inset-0">
          <Sea sea={EMPTY}>
            <defs>
              <Stripes id={`${id}-bad`} />
            </defs>
            {ships.map((ship, index) => (
              <ShipShape key={index} ship={ship} bad={bad.has(index)} stripes={`${id}-bad`} />
            ))}
          </Sea>
          {ships.map((ship, index) => (
            <button
              key={index}
              type="button"
              disabled={disabled}
              aria-label={t.ship(ship.length, cellName(ship.row * SIZE + ship.col), ship.vertical)}
              className="absolute cursor-grab touch-none focus-visible:outline-4 focus-visible:outline-white active:cursor-grabbing"
              style={{
                left: `${ship.col * SIZE}%`,
                top: `${ship.row * SIZE}%`,
                width: `${(ship.vertical ? 1 : ship.length) * SIZE}%`,
                height: `${(ship.vertical ? ship.length : 1) * SIZE}%`,
              }}
              onPointerDown={(e) => {
                if (e.button !== 0 || drag.current) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = { index, x: e.clientX, y: e.clientY, from: ship, moved: false };
              }}
              onPointerMove={(e) => {
                const active = drag.current;
                if (active?.index !== index || !field.current) return;
                const dx = e.clientX - active.x;
                const dy = e.clientY - active.y;
                if (!active.moved && Math.max(Math.abs(dx), Math.abs(dy)) < DRAG_START) return;
                active.moved = true;
                const cell = field.current.getBoundingClientRect().width / SIZE;
                place(index, {
                  ...active.from,
                  row: active.from.row + Math.round(dy / cell),
                  col: active.from.col + Math.round(dx / cell),
                });
              }}
              onLostPointerCapture={() => {
                // Runs before the click, which must know whether this was a drag.
                const { current } = drag;
                setTimeout(() => {
                  if (drag.current === current) drag.current = null;
                }, 0);
              }}
              onClick={() => {
                if (drag.current?.moved) return;
                turn(index);
              }}
              onKeyDown={(e) => {
                const step = KEYS[e.key];
                if (!step) return;
                e.preventDefault();
                place(index, { ...ship, row: ship.row + step[0], col: ship.col + step[1] });
              }}
            />
          ))}
        </div>
      </BoardFrame>
    </BoardLayout>
  );
}
