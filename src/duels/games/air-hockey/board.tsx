'use client';

import { type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { ArenaThing, ScreenPoint } from '@/components/pixel';

import { BoardLayout, useSize } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { titleClass } from '../../kit/look';
import { playSound, useSound } from '../../kit/sound';
import { useReducedMotion } from '../../kit/use-animation';
import { type Seat, SEATS } from '../../types';
import { AWAY, LIFT } from '../../kit/shot/away';
import { type Drive, ShotScene } from '../../kit/shot/shot-scene';
import { knock } from '../../kit/shot/sound';
import { drawHockeyThing, FlatTable } from './art';
import { COLORS } from './colors';
import type { HockeyMove, HockeyState } from './engine';
import { boardTexts } from './i18n';
import {
  HALF_D,
  HALF_W,
  newRink,
  puckFor,
  reachable,
  type Rink,
  sideOf,
  STEP,
  stepPaddles,
  stepRink,
} from './sim';
import { apply, fromView, mapping, samePoints, type Spot, toView } from './view';

const load = () => import('./scene');
const LONG = HALF_D * 2 + 0.9;
const SHORT = HALF_W * 2 + 0.9;
const BOARDS = {
  upright: { width: SHORT, depth: LONG, surface: 'planks', rim: false },
  wide: { width: LONG, depth: SHORT, surface: 'planks', rim: false },
} as const;
const FRAMINGS = {
  upright: { width: SHORT + 0.1, depth: LONG + 0.1, pitch: 1.5, height: 0.2 },
  wide: { width: LONG + 0.1, depth: SHORT + 0.1, pitch: 1.5, height: 0.2 },
};
const STUDS: readonly Spot[] = [
  { x: -HALF_W, y: -HALF_D },
  { x: HALF_W, y: -HALF_D },
  { x: HALF_W, y: HALF_D },
  { x: -HALF_W, y: HALF_D },
];
/** Seconds between a goal and the next puck, and before the puck may move after a break. */
const AFTER_GOAL = 0.7;
const AFTER_BREAK = 0.6;
/** Units per second with the keyboard. */
const KEY_SPEED = 12;
/** The paddle lies a little ahead of a finger, so that it can be seen. */
const AHEAD = 0.45;

/** Keys as places on the keyboard, so that they work on every layout. To the right and down. */
const KEYS: Record<string, readonly [Seat, number, number]> = {
  KeyW: [0, 0, -1],
  KeyA: [0, -1, 0],
  KeyS: [0, 0, 1],
  KeyD: [0, 1, 0],
  ArrowUp: [1, 0, -1],
  ArrowLeft: [1, -1, 0],
  ArrowDown: [1, 0, 1],
  ArrowRight: [1, 1, 0],
};

export default function Board({
  view,
  isActive,
  names,
  locale,
  onMove,
}: BoardProps<HockeyState, HockeyMove>) {
  const t = boardTexts[locale];
  const box = useRef<HTMLDivElement>(null);
  const size = useSize(box);
  return (
    <BoardLayout
      controls={
        <p className="hidden text-center text-base text-white [@media(hover:hover)]:block duel-wide:max-w-40">
          {t.keys(names[0], names[1])}
        </p>
      }
    >
      <div ref={box} className="relative h-full min-h-0 w-full min-w-0">
        {size.width > 0 && (
          <Table
            key={size.width > size.height ? 'wide' : 'upright'}
            wide={size.width > size.height}
            view={view}
            isActive={isActive}
            onMove={onMove}
          />
        )}
      </div>
    </BoardLayout>
  );
}

function Table({
  wide,
  view,
  isActive,
  onMove,
}: Pick<BoardProps<HockeyState, HockeyMove>, 'view' | 'isActive' | 'onMove'> & { wide: boolean }) {
  const sound = useSound();
  const reduced = useReducedMotion();
  const rink = useRef<Rink | null>(null);
  const [corners, setCorners] = useState<readonly ScreenPoint[]>([]);
  const count = view.goals[0] + view.goals[1];

  const onAnchors = useCallback((anchors: Record<string, ScreenPoint>) => {
    const next = STUDS.map((_, i) => anchors[`stud-${i}`]).filter((p) => p !== undefined);
    if (next.length === 4) setCorners((old) => (samePoints(old, next) ? old : next));
  }, []);
  const maps = useMemo(() => {
    if (corners.length < 4) return null;
    const toTable = mapping(corners, STUDS);
    const toScreen = mapping(STUDS, corners);
    return toTable && toScreen ? { toTable, toScreen } : null;
  }, [corners]);

  const latest = useRef({ onMove, sound, serve: view.serve });
  useEffect(() => {
    latest.current = { onMove, sound, serve: view.serve };
  });

  const keys = useRef(new Set<string>());
  useEffect(() => {
    if (!isActive) return;
    const pressed = keys.current;
    const change = (e: KeyboardEvent) => {
      if (!KEYS[e.code] || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.type === 'keydown') pressed.add(e.code);
      else pressed.delete(e.code);
      e.preventDefault();
    };
    const clear = () => pressed.clear();
    window.addEventListener('keydown', change);
    window.addEventListener('keyup', change);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', change);
      window.removeEventListener('keyup', change);
      window.removeEventListener('blur', clear);
      clear();
    };
  }, [isActive]);

  // The game itself. It runs apart from React, `drive` below only reads where things are.
  const hidden = useRef(false);
  useEffect(() => {
    if (!isActive) return;
    const table = (rink.current ??= newRink(latest.current.serve));
    let wait = hidden.current ? AFTER_GOAL : AFTER_BREAK;
    let last: number | null = null;
    let left = 0;
    let scored = false;
    let id = requestAnimationFrame(function frame(now) {
      const dt = Math.min(0.05, last === null ? 0 : (now - last) / 1000);
      last = now;
      for (const code of keys.current) {
        const [seat, right, down] = KEYS[code]!;
        const paddle = table.paddles[seat];
        const way = fromView({ x: right * KEY_SPEED * dt, z: down * KEY_SPEED * dt }, wide);
        paddle.to = reachable({ x: paddle.to.x + way.x, y: paddle.to.y + way.y }, seat);
      }
      left += dt;
      for (; left >= STEP; left -= STEP) {
        if (wait > 0 || scored) {
          wait -= STEP;
          stepPaddles(table);
          if (wait <= 0 && hidden.current && !scored) {
            hidden.current = false;
            table.puck = puckFor(latest.current.serve);
          }
          continue;
        }
        stepRink(table, (event) => {
          if (event.type === 'goal') {
            scored = true;
            hidden.current = true;
            playSound('good');
            latest.current.onMove({ type: 'goal', by: event.by, nth: count + 1 }, event.by);
          } else {
            knock(latest.current.sound, event.type === 'wall' ? 'wall' : 'puck', event.strength);
          }
        });
      }
      id = requestAnimationFrame(frame);
    });
    return () => cancelAnimationFrame(id);
  }, [isActive, count, wide]);

  const drive = useCallback<Drive>(
    (_, set) => {
      const table = rink.current;
      if (!table) return;
      for (const seat of SEATS) set(`paddle-${seat}`, toView(table.paddles[seat], wide));
      set('puck', hidden.current ? { x: AWAY, z: 0 } : toView(table.puck, wide));
    },
    [wide],
  );

  const things = useMemo<ArenaThing[]>(() => {
    const start = newRink(0);
    return [
      { id: 'table', kind: wide ? 'table-wide' : 'table', x: 0, y: LIFT, z: 0 },
      ...STUDS.map((stud, i) => ({
        id: `stud-${i}`,
        kind: 'stud',
        size: [0.1, 0.1, 0.1] as const,
        y: 0.1,
        ...toView(stud, wide),
      })),
      ...SEATS.map((seat) => ({
        id: `paddle-${seat}`,
        kind: `paddle-${seat}`,
        size: [1.1, 0.6, 1.1] as const,
        y: 0.03,
        ...toView(start.paddles[seat], wide),
      })),
      { id: 'puck', kind: 'puck', size: [0.66, 0.2, 0.66], y: 0.03, x: AWAY, z: 0 },
    ];
  }, [wide]);

  const holders = useRef(new Map<number, Seat>());
  const point = (e: PointerEvent<HTMLDivElement>): Spot | null => {
    if (!maps) return null;
    const { left, top } = e.currentTarget.getBoundingClientRect();
    return apply(maps.toTable, { x: e.clientX - left, y: e.clientY - top });
  };
  const follow = (e: PointerEvent<HTMLDivElement>, seat: Seat, at: Spot) => {
    const paddle = rink.current?.paddles[seat];
    if (!paddle) return;
    const ahead = e.pointerType === 'mouse' ? 0 : AHEAD;
    paddle.to = reachable({ x: at.x, y: at.y - sideOf(seat) * ahead }, seat);
  };
  const release = (e: PointerEvent) => holders.current.delete(e.pointerId);

  return (
    <ShotScene
      board={wide ? BOARDS.wide : BOARDS.upright}
      framing={wide ? FRAMINGS.wide : FRAMINGS.upright}
      things={things}
      load={load}
      daylight={0.95}
      smooth={false}
      drive={drive}
      onAnchors={onAnchors}
      margin={0.1}
      flat={reduced}
      ground={<FlatTable wide={wide} />}
      draw={drawHockeyThing}
    >
      {maps &&
        SEATS.map((seat) => {
          const at = apply(maps.toScreen, {
            x: -sideOf(seat) * (HALF_W - 0.6),
            y: sideOf(seat) * 0.75,
          });
          return (
            <span
              key={seat}
              aria-hidden
              className={`${titleClass} pointer-events-none absolute text-4xl leading-none`}
              style={{
                left: at.x,
                top: at.y,
                color: COLORS.night,
                transform: `translate(-50%, -50%) rotate(${!wide && seat === 1 ? 180 : 0}deg)`,
              }}
            >
              {view.goals[seat]}
            </span>
          );
        })}
      <div
        aria-hidden
        className="absolute inset-0 touch-none select-none"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          const at = point(e);
          if (!at) return;
          const seat: Seat = at.y > 0 ? 0 : 1;
          // A second finger on the same half takes over, for example after a lost touch
          for (const [id, holder] of holders.current)
            if (holder === seat) holders.current.delete(id);
          holders.current.set(e.pointerId, seat);
          e.currentTarget.setPointerCapture(e.pointerId);
          follow(e, seat, at);
        }}
        onPointerMove={(e) => {
          const seat = holders.current.get(e.pointerId);
          const at = seat === undefined ? null : point(e);
          if (at) follow(e, seat!, at);
        }}
        onPointerUp={release}
        onPointerCancel={release}
      />
    </ShotScene>
  );
}
