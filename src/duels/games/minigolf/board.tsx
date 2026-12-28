'use client';

import { useCallback, useMemo, useRef, useState } from 'react';

import type { ArenaThing, StagePointer } from '@/components/pixel';
import { cn } from '@/lib/utils';

import { BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { panelClass } from '../../kit/look';
import { frameAt } from '../../kit/physics';
import { SeatMark } from '../../kit/seats';
import { ActionButton } from '../../kit/ui';
import { SEATS } from '../../types';
import { gateX, heightAt, type Hole, HOLES, LANE_D, LANE_W } from './course';
import { COLORS } from './colors';
import { type GolfMove, type GolfState, total } from './engine';
import { drawGolfThing, FlatHole } from './flat';
import { boardTexts } from './i18n';
import { putt } from './putt';
import { AWAY, LIFT } from '../../kit/shot/away';
import { ShotSlider } from '../../kit/shot/controls';
import { type Drive, ShotScene } from '../../kit/shot/shot-scene';
import { useShot } from '../../kit/shot/use-shot';

const load = () => import('./scene');
const BOARD = { width: LANE_W, depth: LANE_D, surface: 'green' } as const;
const FRAMING = { pitch: 1, height: 0.6 };
/** Length of a drag for full power, in units. */
const FULL_DRAG = 5.5;
const DOTS = 7;
const BALL_COLORS = ['honey', 'sky'] as const;

interface Aim {
  key: string;
  /** Degrees, 0 is away from the tee, positive to the right. */
  angle: number;
  power: number;
}

const vector = (angle: number) => {
  const a = (angle * Math.PI) / 180;
  return { dx: Math.sin(a), dy: -Math.cos(a) };
};
const round = (value: number, step: number) => Math.round(value / step) * step;

export default function Board({
  view,
  isActive,
  names,
  locale,
  onMove,
  pending,
}: BoardProps<GolfState, GolfMove>) {
  const t = boardTexts[locale];
  const { shot } = view;

  const replay = useMemo(() => (shot ? putt(HOLES[shot.hole]!, shot, true) : null), [shot]);
  const { playing, skip, time } = useShot({
    shotId: shot?.id ?? 0,
    duration: (replay?.time ?? 0) + 0.15,
    knocks: replay?.knocks ?? [],
    settled: view.phase !== 'roll',
    isActive,
    sending: pending,
    onSettle: () => shot && onMove({ type: 'settle', shot: shot.id }),
  });

  // The other person's phone may still show a shot that is settled already
  const past = shot !== null && (playing || view.phase === 'roll');
  const hole: Hole = HOLES[past ? shot.hole : view.course[view.at]!]!;
  const owner = past ? shot.seat : view.turn;
  const canAim = isActive && view.phase === 'aim' && !playing;

  const aimKey = `${view.at} ${view.turn} ${shot?.id ?? 0}`;
  const [stored, setStored] = useState<Aim>({ key: '', angle: 0, power: 0.5 });
  const aim: Aim = stored.key === aimKey ? stored : { key: aimKey, angle: 0, power: stored.power };
  const change = (next: Partial<Aim>) => setStored({ ...aim, ...next });

  const shoot = (angle: number, power: number) => {
    if (!canAim) return;
    onMove({ type: 'putt', ...vector(angle), power });
  };

  const drag = useRef<{ x: number; z: number; live: boolean } | null>(null);
  const onPointer = (p: StagePointer) => {
    if (p.phase === 'down') {
      if (playing) skip();
      drag.current = canAim ? { x: p.x, z: p.z, live: false } : null;
      return;
    }
    const start = drag.current;
    if (!start || !canAim) return;
    if (p.phase === 'cancel') {
      drag.current = null;
      return;
    }
    const x = start.x - p.x;
    const z = start.z - p.z;
    const length = Math.hypot(x, z);
    const angle = round((Math.atan2(x, -z) * 180) / Math.PI, 0.1);
    const power = Math.min(1, length / FULL_DRAG);
    if (p.phase === 'move') {
      if (length > 0.35) start.live = true;
      if (start.live) change(length > 0.35 ? { angle, power } : { power: 0 });
      return;
    }
    drag.current = null;
    if (!start.live) return;
    if (length > 0.35) shoot(angle, power);
    else change({ power: 0.5 });
  };

  const ball = view.phase !== 'aim' && shot ? shot.end : view.ball;
  const sunk = view.phase !== 'aim' && !playing && shot && shot.outcome !== 'rest' ? -0.5 : 0;
  const clock = past && shot ? shot.endClock : view.clock;
  const direction = vector(aim.angle);

  const things: ArenaThing[] = [
    { id: `hole-${hole.key}`, kind: `hole-${hole.key}`, x: 0, y: LIFT, z: 0 },
    { id: 'flag', kind: 'golfFlag', x: hole.cup.x, z: hole.cup.y },
    {
      id: `ball-${owner}`,
      kind: 'ball',
      color: BALL_COLORS[owner],
      size: [0.44, 0.44, 0.44],
      x: ball.x,
      y: heightAt(hole, ball.x, ball.y) + sunk,
      z: ball.y,
      highlighted: canAim,
    },
    ...(hole.gate
      ? [
          {
            id: 'gate',
            kind: 'gate',
            size: [hole.gate.w, 0.6, hole.gate.d] as const,
            x: gateX(hole.gate, clock),
            z: hole.gate.y,
          },
        ]
      : []),
    ...Array.from({ length: DOTS }, (_, i) => {
      const reach = 0.45 + (i + 1) * (0.1 + aim.power * 0.42);
      const x = view.ball.x + direction.dx * reach;
      const z = view.ball.y + direction.dy * reach;
      return {
        id: `dot-${i}`,
        kind: 'dot',
        x: canAim ? x : AWAY,
        y: LIFT + heightAt(hole, x, z),
        z,
      };
    }),
  ];

  const drive = useCallback<Drive>(
    (_, set) => {
      if (!shot || !replay) return;
      const lane = HOLES[shot.hole]!;
      const now = Math.min(time.current, replay.time);
      const at = frameAt(replay.frames, now)[0]!;
      const late = time.current - replay.time;
      const drop = replay.outcome !== 'rest' && late > 0 ? -late * 4 : 0;
      set(`ball-${shot.seat}`, { x: at.x, y: heightAt(lane, at.x, at.y) + drop, z: at.y });
      if (lane.gate) set('gate', { x: gateX(lane.gate, shot.clock + now), z: lane.gate.y });
      for (let i = 0; i < DOTS; i++) set(`dot-${i}`, { x: AWAY, z: 0 });
    },
    [replay, shot, time],
  );

  const degrees = Math.round(aim.angle);
  return (
    <BoardLayout
      controls={
        <div className="flex w-full max-w-xl flex-col gap-2 duel-wide:w-56 lg:duel-wide:w-72">
          <ScoreCard view={view} names={names} locale={locale} />
          <div className={cn('relative', view.phase === 'over' && 'hidden')}>
            <div className={cn('flex flex-col gap-2', !canAim && 'invisible')}>
              <ShotSlider
                label={t.direction}
                value={aim.angle}
                min={-180}
                max={180}
                step={0.5}
                fine={0.5}
                less={t.moreLeft}
                more={t.moreRight}
                text={t.angle(degrees)}
                disabled={false}
                onChange={(angle) => change({ angle })}
              />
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
                <ActionButton
                  className="min-w-32"
                  onClick={() => shoot(aim.angle, Math.max(0.02, aim.power))}
                >
                  {t.shoot}
                </ActionButton>
              </div>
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
        daylight={1}
        rolling={playing}
        drive={playing ? drive : undefined}
        onPointer={onPointer}
        ground={<FlatHole hole={hole} />}
        draw={drawGolfThing}
      />
    </BoardLayout>
  );
}

function ScoreCard({
  view,
  names,
  locale,
}: Pick<BoardProps<GolfState, GolfMove>, 'view' | 'names' | 'locale'>) {
  const t = boardTexts[locale];
  const { course, cards } = view;
  const now = view.phase === 'over' ? -1 : view.at;
  return (
    <div className={cn(panelClass, 'w-full px-2 py-1')}>
      <table className="w-full table-fixed text-center text-sm leading-5 tabular-nums">
        <caption className="sr-only">{t.card}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-14 text-left font-semibold">
              {t.hole}
            </th>
            {course.map((_, i) => (
              <th
                key={i}
                scope="col"
                aria-current={i === now ? 'step' : undefined}
                className={i === now ? 'font-bold underline underline-offset-2' : 'font-normal'}
              >
                {i + 1}
              </th>
            ))}
            <th scope="col" className="w-8 font-semibold">
              <span className="sr-only">{t.total}</span>
              <span aria-hidden>=</span>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row" className="text-left font-normal">
              Par
            </th>
            {course.map((hole, i) => (
              <td key={i}>{HOLES[hole]!.par}</td>
            ))}
            <td>{total(course.map((hole) => HOLES[hole]!.par))}</td>
          </tr>
          {SEATS.map((seat) => (
            <tr key={seat} className="font-semibold">
              <th scope="row" className="text-left">
                <span className="flex items-center gap-1">
                  <SeatMark seat={seat} size={12} />
                  <span className="truncate">{names[seat]}</span>
                </span>
              </th>
              {course.map((_, i) => (
                <td key={i}>
                  {cards[seat][i] ??
                    (i === now && seat === view.turn && view.strokes > 0 ? (
                      <span className="font-normal">({view.strokes})</span>
                    ) : (
                      ''
                    ))}
                </td>
              ))}
              <td>{total(cards[seat])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Illustration() {
  const hole = HOLES[0]!;
  return (
    <svg
      aria-hidden
      viewBox="-4.6 -7 9.2 14"
      className="mx-auto max-h-72 w-full"
      preserveAspectRatio="xMidYMid meet"
    >
      <FlatHole hole={hole} />
      <path d="M0 0V-1.5L0.9 -1.15L0 -0.8" transform="translate(0 -4.6)" fill={COLORS.flag} />
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x="-0.1"
          y={3.2 - i * 0.7}
          width="0.2"
          height="0.2"
          fill={COLORS.cream}
          shapeRendering="crispEdges"
        />
      ))}
      <path
        d="M0 4.6V6.2M-0.4 5.8L0 6.3L0.4 5.8"
        stroke={COLORS.cream}
        strokeWidth="0.16"
        fill="none"
      />
      <circle cy="4.2" r="0.36" fill={COLORS.balls[0]} stroke={COLORS.night} strokeWidth="0.1" />
    </svg>
  );
}
