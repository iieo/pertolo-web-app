'use client';

import { useCallback, useMemo, useRef, useState } from 'react';

import type { ArenaThing, StagePointer } from '@/components/pixel';
import { cn } from '@/lib/utils';

import { BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { panelClass, textFieldClass } from '../../kit/look';
import { frameAt } from '../../kit/physics';
import { SeatMark } from '../../kit/seats';
import { ActionButton } from '../../kit/ui';
import { type Seat, SEATS } from '../../types';
import { AWAY, LIFT } from '../../kit/shot/away';
import { Arrow, ShotSlider } from '../../kit/shot/controls';
import { type Drive, ShotScene } from '../../kit/shot/shot-scene';
import { useShot } from '../../kit/shot/use-shot';
import { BallMark, drawPoolThing, FlatTable } from './art';
import { COLORS } from './colors';
import { groupOfSeat, mustCall, type PoolMove, type PoolState, targets } from './engine';
import { boardTexts } from './i18n';
import { Rolling } from './roll';
import { lookAhead, strike } from './strike';
import {
  BALL_R,
  type Balls,
  EIGHT,
  freeSpot,
  groupOf,
  HALF_D,
  HALF_W,
  POCKETS,
  type Point,
} from './table';

const load = () => import('./scene');
const BOARD = {
  width: HALF_W * 2 + 2.2,
  depth: HALF_D * 2 + 2.2,
  surface: 'cobble',
  rim: false,
} as const;
const FRAMING = { width: 12, depth: 20, pitch: 1.2, height: 0.4 };
const DOTS = 7;
const STUB = [0.5, 0.85, 1.2];
const REST_Y = BALL_R + 0.03;
const NUMBERS = Array.from({ length: 16 }, (_, n) => n);

interface Aim {
  key: string;
  /** Degrees, 0 is up the table, positive to the right. */
  angle: number;
  power: number;
  cue: Point | null;
  placing: boolean;
  pocket: number | null;
}

const toAngle = (x: number, z: number) => (Math.atan2(x, -z) * 180) / Math.PI;
const vector = (angle: number) => {
  const a = (angle * Math.PI) / 180;
  return { dx: Math.sin(a), dy: -Math.cos(a) };
};
const wrap = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180;
const tenth = (angle: number) => Math.round(wrap(angle) * 10) / 10;

/** Direction to the nearest ball this person may hit, as a start for aiming. */
function firstAngle(balls: Balls, allowed: readonly number[]): number {
  const cue = balls[0];
  if (!cue) return 0;
  let best = Infinity;
  let angle = 0;
  for (const n of allowed) {
    const ball = balls[n];
    if (!ball) continue;
    const distance = Math.hypot(ball.x - cue.x, ball.y - cue.y);
    if (distance >= best) continue;
    best = distance;
    angle = toAngle(ball.x - cue.x, ball.y - cue.y);
  }
  return tenth(angle);
}

/** The pocket that lies best on the way of the ball that is hit. */
function likelyPocket(target: Point, push: Point): number {
  let best = -Infinity;
  let pocket = 0;
  POCKETS.forEach((p, i) => {
    const length = Math.hypot(p.x - target.x, p.y - target.y);
    const fit = ((p.x - target.x) * push.x + (p.y - target.y) * push.y) / length;
    if (fit > best) {
      best = fit;
      pocket = i;
    }
  });
  return pocket;
}

export default function Board({
  view,
  isActive,
  names,
  locale,
  onMove,
  pending,
}: BoardProps<PoolState, PoolMove>) {
  const t = boardTexts[locale];
  const { shot } = view;

  const replay = useMemo(
    () =>
      shot ? strike({ balls: shot.from, dx: shot.dx, dy: shot.dy, power: shot.power }, true) : null,
    [shot],
  );
  const { playing, skip, time } = useShot({
    shotId: shot?.id ?? 0,
    duration: (replay?.time ?? 0) + 0.45,
    knocks: replay?.knocks ?? [],
    settled: view.phase !== 'roll',
    isActive,
    sending: pending,
    onSettle: () => shot && onMove({ type: 'settle', shot: shot.id }),
  });

  const canAim = isActive && view.phase === 'aim' && !playing;
  const allowed = targets(view, view.turn);
  const aimKey = `${view.turn} ${shot?.id ?? 0} ${view.phase}`;
  const [stored, setStored] = useState<Aim>({
    key: '',
    angle: 0,
    power: 0.45,
    cue: null,
    placing: false,
    pocket: null,
  });
  const aim: Aim =
    stored.key === aimKey
      ? stored
      : {
          key: aimKey,
          angle: view.isBreak ? 0 : firstAngle(view.balls, allowed),
          power: view.isBreak ? 0.95 : stored.power > 0.9 ? 0.45 : stored.power,
          cue: null,
          placing: view.hand === 'table',
          pocket: null,
        };
  const change = (next: Partial<Aim>) => setStored({ ...aim, ...next });

  const balls: Balls =
    view.phase === 'roll' && shot
      ? shot.end
      : aim.cue
        ? [aim.cue, ...view.balls.slice(1)]
        : view.balls;
  const cue = balls[0] ?? null;
  const direction = vector(aim.angle);
  const aiming = canAim && !aim.placing;
  const ahead = canAim ? lookAhead(balls, direction.dx, direction.dy) : null;
  const allowedHit = ahead?.ball === null || (ahead?.ball != null && allowed.includes(ahead.ball));

  const calls = canAim && mustCall(view, view.turn);
  const target = ahead?.ball != null ? balls[ahead.ball] : null;
  const pocket = calls
    ? (aim.pocket ?? (target && ahead?.push ? likelyPocket(target, ahead.push) : 0))
    : view.phase === 'roll' || playing
      ? (shot?.pocket ?? null)
      : null;

  const shoot = () => {
    if (!aiming) return;
    onMove({
      type: 'shoot',
      ...direction,
      power: aim.power,
      ...(aim.cue ? { cue: aim.cue } : {}),
      ...(calls && pocket !== null ? { pocket } : {}),
    });
  };

  const place = (to: Point) => {
    if (!view.hand) return;
    change({ cue: freeSpot(view.balls, to, view.hand) });
  };

  const drag = useRef<{
    x: number;
    z: number;
    angle: number;
    cue: Point;
    moved: boolean;
    placing: boolean;
  } | null>(null);
  const onPointer = (p: StagePointer) => {
    if (p.phase === 'down') {
      if (playing) skip();
      drag.current =
        canAim && cue
          ? {
              x: p.x,
              z: p.z,
              angle: aim.angle,
              cue,
              moved: false,
              placing:
                aim.placing || (view.hand !== null && Math.hypot(p.x - cue.x, p.z - cue.y) < 0.9),
            }
          : null;
      return;
    }
    const start = drag.current;
    if (!start || !canAim || !cue) return;
    if (p.phase === 'cancel') {
      drag.current = null;
      return;
    }
    if (Math.hypot(p.x - start.x, p.z - start.z) > 0.3) start.moved = true;
    if (start.placing) {
      if (start.moved) place({ x: start.cue.x + p.x - start.x, y: start.cue.y + p.z - start.z });
    } else if (start.moved) {
      // Turns with the finger around the white ball: the further away, the finer
      const near = (x: number, z: number) => Math.hypot(x - cue.x, z - cue.y) < 0.8;
      if (!near(p.x, p.z) && !near(start.x, start.z)) {
        const turned =
          toAngle(p.x - cue.x, p.z - cue.y) - toAngle(start.x - cue.x, start.z - cue.y);
        change({ angle: tenth(start.angle + turned) });
      }
    } else if (p.phase === 'up') {
      const called = calls ? POCKETS.findIndex((q) => Math.hypot(q.x - p.x, q.y - p.z) < 1.2) : -1;
      if (called >= 0) change({ pocket: called });
      else {
        const hit = balls.find(
          (ball, n) => n > 0 && ball && Math.hypot(ball.x - p.x, ball.y - p.z) < 0.6,
        );
        const to = hit ?? { x: p.x, y: p.z };
        if (Math.hypot(to.x - cue.x, to.y - cue.y) > 0.6)
          change({ angle: tenth(toAngle(to.x - cue.x, to.y - cue.y)) });
      }
    }
    if (p.phase === 'up') drag.current = null;
  };

  const stick = cue && aiming ? { angle: aim.angle, back: 0.1 + aim.power * 1.7 } : null;
  const things: ArenaThing[] = [
    { id: 'table', kind: 'table', x: 0, y: LIFT, z: 0 },
    ...NUMBERS.map((n) => {
      const ball = balls[n];
      return {
        id: `ball-${n}`,
        kind: `pool-${n}`,
        size: [0.5, 0.5, 0.5] as const,
        x: ball?.x ?? AWAY + n,
        y: REST_Y,
        z: ball?.y ?? 0,
        highlighted: n === 0 && canAim && aim.placing,
      };
    }),
    {
      id: 'cue',
      kind: 'cue',
      x: stick && cue ? cue.x - direction.dx * stick.back : AWAY,
      y: LIFT,
      z: stick && cue ? cue.y - direction.dy * stick.back : 0,
      turn: Math.atan2(-direction.dx, -direction.dy),
    },
    ...['ghost', 'cross'].map((kind) => {
      const shown = aiming && ahead && (kind === 'cross' ? !allowedHit : allowedHit);
      return {
        id: kind,
        kind,
        x: shown ? ahead.at.x : AWAY,
        y: LIFT,
        z: shown ? ahead.at.y : 0,
      };
    }),
    ...Array.from({ length: DOTS }, (_, i) => {
      const way = ((ahead?.distance ?? 0) * (i + 1)) / (DOTS + 0.6);
      const shown = aiming && cue && way > BALL_R * 1.4;
      return {
        id: `dot-${i}`,
        kind: 'dot',
        x: shown ? cue.x + direction.dx * way : AWAY,
        y: LIFT,
        z: shown ? cue.y + direction.dy * way : 0,
      };
    }),
    ...STUB.map((way, i) => {
      const shown = aiming && target && ahead?.push && allowedHit;
      return {
        id: `stub-${i}`,
        kind: 'dot',
        x: shown ? target.x + ahead.push!.x * way : AWAY,
        y: LIFT + 0.3,
        z: shown ? target.y + ahead.push!.y * way : 0,
      };
    }),
    {
      id: 'called',
      kind: 'called',
      x: pocket === null ? AWAY : POCKETS[pocket]!.x,
      y: LIFT,
      z: pocket === null ? 0 : POCKETS[pocket]!.y,
    },
  ];

  const rolling = useRef<{
    shot: number;
    balls: { x: number; y: number; roll: Rolling; sunk: number }[];
  } | null>(null);
  const replayDrive = useCallback<Drive>(
    (dt, set) => {
      if (!shot || !replay) return;
      if (rolling.current?.shot !== shot.id) {
        rolling.current = {
          shot: shot.id,
          balls: shot.from.map((ball) => ({
            x: ball?.x ?? 0,
            y: ball?.y ?? 0,
            roll: new Rolling(),
            sunk: 0,
          })),
        };
      }
      const now = time.current;
      const frame = frameAt(replay.frames, now);
      const old = rolling.current.balls;
      shot.from.forEach((start, n) => {
        const last = old[n]!;
        if (!start) return;
        const at = frame[n]!;
        if (at.out) {
          last.sunk += dt;
          const pot = replay.pots.find((p) => p.ball === n);
          const hole = POCKETS[pot?.pocket ?? 0]!;
          const gone = last.sunk > 0.22;
          set(`ball-${n}`, {
            x: gone ? AWAY + n : hole.x,
            y: gone ? REST_Y : REST_Y + 0.25 - last.sunk * 2.4,
            z: gone ? 0 : hole.y,
          });
          return;
        }
        const pose = last.roll.move(at.x - last.x, at.y - last.y, BALL_R, dt);
        last.x = at.x;
        last.y = at.y;
        set(`ball-${n}`, { x: at.x, y: REST_Y, z: at.y, ...pose });
      });
      // The stick follows through and leaves
      const push = Math.min(1, now / 0.07);
      const back = (0.1 + shot.power * 1.7) * (1 - push) - 0.25 * push;
      const white = shot.from[0]!;
      const length = Math.hypot(shot.dx, shot.dy);
      set('cue', {
        x: now > 0.35 ? AWAY : white.x - (shot.dx / length) * back,
        z: now > 0.35 ? 0 : white.y - (shot.dy / length) * back,
        turn: Math.atan2(-shot.dx, -shot.dy),
      });
      for (const id of HELPERS) set(id, { x: AWAY, z: 0 });
    },
    [replay, shot, time],
  );
  // While aiming everything follows the finger without gliding
  const aimDrive: Drive = (_, set) => {
    for (const { id, x, z, turn = 0 } of things)
      if (id !== 'table') set(id, { x, z, turn, lean: 0, roll: 0 });
  };

  const degrees = Math.round(aim.angle);
  const step = 0.25;
  const nudge = (dx: number, dy: number) => cue && place({ x: cue.x + dx, y: cue.y + dy });
  const said = ahead?.ball != null ? t.aimsAt(t.ball(ahead.ball)) : t.aimsWall;

  return (
    <BoardLayout
      controls={
        <div className="flex w-full max-w-xl flex-col gap-2 duel-wide:w-56 lg:duel-wide:w-72">
          <Racks view={view} names={names} locale={locale} />
          <div className={cn('relative', view.phase === 'over' && 'hidden')}>
            <div
              className={cn(
                'flex flex-col justify-end gap-2',
                view.call === 'off' ? 'min-h-36' : 'min-h-49',
                !canAim && 'invisible',
              )}
            >
              {aim.placing && canAim ? (
                <>
                  <p className="text-center text-sm text-white">{t.placeHint}</p>
                  <div className="flex justify-center gap-2">
                    {(
                      [
                        ['left', -step, 0],
                        ['up', 0, -step],
                        ['down', 0, step],
                        ['right', step, 0],
                      ] as const
                    ).map(([way, dx, dy]) => (
                      <ActionButton
                        key={way}
                        variant="plain"
                        aria-label={t[way]}
                        className="w-12 px-0"
                        onClick={() => nudge(dx, dy)}
                      >
                        <Arrow to={way} />
                      </ActionButton>
                    ))}
                  </div>
                  <ActionButton
                    className="w-full"
                    onClick={() =>
                      change({ placing: false, angle: firstAngle(balls, allowed), cue })
                    }
                  >
                    {t.placeDone}
                  </ActionButton>
                </>
              ) : (
                <>
                  <ShotSlider
                    label={t.direction}
                    value={aim.angle}
                    min={-180}
                    max={180}
                    step={0.1}
                    fine={0.2}
                    less={t.moreLeft}
                    more={t.moreRight}
                    text={t.angle(degrees, said)}
                    disabled={false}
                    onChange={(angle) => change({ angle: tenth(angle) })}
                  />
                  {view.call !== 'off' && (
                    <label
                      className={cn(
                        'flex min-w-0 items-center gap-2 text-sm font-semibold text-white',
                        !calls && 'invisible',
                      )}
                    >
                      {t.pocket}
                      <select
                        className={cn(textFieldClass, 'h-11 min-w-0 px-2 text-base')}
                        value={pocket ?? 0}
                        onChange={(e) => change({ pocket: Number(e.target.value) })}
                      >
                        {t.pockets.map((name, i) => (
                          <option key={name} value={i} className="text-black">
                            {name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <div className="flex items-end gap-3 duel-wide:flex-col duel-wide:items-stretch duel-wide:gap-2">
                    <ShotSlider
                      className="flex-1"
                      label={t.power}
                      value={Math.round(aim.power * 100)}
                      min={2}
                      max={100}
                      step={1}
                      shown={String(Math.round(aim.power * 100))}
                      text={t.percent(Math.round(aim.power * 100))}
                      disabled={false}
                      onChange={(value) => change({ power: value / 100 })}
                    />
                    <div className="flex gap-2">
                      {view.hand && (
                        <ActionButton
                          variant="plain"
                          aria-label={t.move}
                          title={t.move}
                          className="w-13 shrink-0 px-0"
                          onClick={() => change({ placing: true })}
                        >
                          <MoveMark />
                        </ActionButton>
                      )}
                      <ActionButton className="min-w-32 flex-1" onClick={shoot}>
                        {t.shoot}
                      </ActionButton>
                    </div>
                  </div>
                </>
              )}
            </div>
            {!canAim && (
              <p className="absolute inset-0 flex items-center justify-center px-2 text-center text-base text-white">
                {playing ? t.skip : isActive ? '' : t.wait}
              </p>
            )}
          </div>
        </div>
      }
    >
      <ShotScene
        board={BOARD}
        framing={FRAMING}
        things={things}
        load={load}
        daylight={0.9}
        rolling={playing}
        drive={playing ? replayDrive : canAim ? aimDrive : undefined}
        onPointer={onPointer}
        margin={0.2}
        ground={<FlatTable />}
        draw={drawPoolThing}
      />
    </BoardLayout>
  );
}

const HELPERS = [
  'ghost',
  'cross',
  ...Array.from({ length: DOTS }, (_, i) => `dot-${i}`),
  ...STUB.map((_, i) => `stub-${i}`),
];

/** What each person still has to pot. */
function Racks({
  view,
  names,
  locale,
}: Pick<BoardProps<PoolState, PoolMove>, 'view' | 'names' | 'locale'>) {
  const t = boardTexts[locale];
  return (
    <div className="grid grid-cols-2 gap-2 duel-wide:grid-cols-1">
      {SEATS.map((seat: Seat) => {
        const group = groupOfSeat(view, seat);
        const left = group ? NUMBERS.filter((n) => groupOf(n) === group && view.balls[n]) : [];
        const shown = group && left.length === 0 && view.balls[EIGHT] ? [EIGHT] : left;
        const label = !group
          ? t.open
          : left.length === 0
            ? t.eightNow
            : `${t[group]}: ${left.length}`;
        return (
          <div key={seat} className={cn(panelClass, 'flex h-8 min-w-0 items-center gap-2 px-2')}>
            <SeatMark seat={seat} size={12} />
            <p className={cn('text-sm font-semibold', group && 'sr-only')}>
              <span className="sr-only">{names[seat]}: </span>
              {label}
            </p>
            {group && (
              <svg
                aria-hidden
                viewBox="0 0 126 18"
                className="h-[18px] min-w-0 flex-1"
                preserveAspectRatio="xMinYMid meet"
              >
                {shown.map((n, i) => (
                  <g key={n} transform={`translate(${9 + i * 18} 9)`}>
                    <BallMark ball={n} r={7.5} />
                  </g>
                ))}
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** White ball with arrows. */
function MoveMark() {
  return (
    <svg aria-hidden width="28" height="28" viewBox="0 0 28 28">
      <circle cx="14" cy="14" r="5" fill={COLORS.cream} stroke={COLORS.night} strokeWidth="2" />
      <path d="M14 1l4 4h-8zM14 27l4-4h-8zM1 14l4-4v8zM27 14l-4-4v8z" fill="currentColor" />
    </svg>
  );
}
