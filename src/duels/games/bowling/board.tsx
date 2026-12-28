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
import { AWAY, LIFT } from '../../kit/shot/away';
import { ShotSlider } from '../../kit/shot/controls';
import { type Drive, ShotScene } from '../../kit/shot/shot-scene';
import { useShot } from '../../kit/shot/use-shot';
import { drawBowlingThing, FlatLane } from './art';
import { type BowlingMove, type BowlingState, frameOf } from './engine';
import { boardTexts } from './i18n';
import {
  ALL_PINS,
  BACK_Y,
  BALL_R,
  FRONT_Y,
  GUTTER_W,
  LANE_W,
  MAX_ANGLE,
  MAX_X,
  PINS,
  START_Y,
} from './lane';
import { roll } from './roll';
import { marks, running } from './score';

const load = () => import('./scene');
const BOARD = {
  width: (LANE_W + GUTTER_W) * 2 + 0.8,
  depth: Math.max(FRONT_Y, -BACK_Y) * 2,
  surface: 'planks',
  rim: false,
} as const;
const FRAMING = { width: 6.8, depth: 16.4, pitch: 0.82, height: 1.2 };
const DOTS = 7;
const TOP = 0.12;

interface Aim {
  key: string;
  x: number;
  /** Degrees, 0 is straight up the lane, positive to the right. */
  angle: number;
  power: number;
  spin: number;
}

const vector = (angle: number) => {
  const a = (angle * Math.PI) / 180;
  return { dx: Math.sin(a), dy: -Math.cos(a) };
};
const within = (value: number, max: number, step: number) =>
  Math.round(Math.min(max, Math.max(-max, value)) / step) * step;

export default function Board({
  view,
  isActive,
  names,
  locale,
  onMove,
  pending,
}: BoardProps<BowlingState, BowlingMove>) {
  const t = boardTexts[locale];
  const { shot } = view;

  const replay = useMemo(() => (shot ? roll(shot, true) : null), [shot]);
  const { playing, skip, time } = useShot({
    shotId: shot?.id ?? 0,
    duration: (replay?.time ?? 0) + 0.35,
    knocks: replay?.knocks ?? [],
    settled: view.phase !== 'roll',
    isActive,
    sending: pending,
    onSettle: () => shot && onMove({ type: 'settle', shot: shot.id }),
  });

  const canAim = isActive && view.phase === 'aim' && !playing;
  // Everybody finds the own last throw again, small corrections are half of the game
  const [stored, setStored] = useState<readonly [Aim, Aim]>([
    { key: '', x: 0.5, angle: 0, power: 0.55, spin: -0.3 },
    { key: '', x: 0.5, angle: 0, power: 0.55, spin: -0.3 },
  ]);
  const aim = stored[view.turn];
  const change = (next: Partial<Aim>) =>
    setStored((old) =>
      view.turn === 0 ? [{ ...old[0], ...next }, old[1]] : [old[0], { ...old[1], ...next }],
    );

  const bowl = () => {
    if (!canAim) return;
    onMove({ type: 'bowl', x: aim.x, ...vector(aim.angle), power: aim.power, spin: aim.spin });
  };

  const grip = useRef<'ball' | 'line' | null>(null);
  const onPointer = (p: StagePointer) => {
    if (p.phase === 'down') {
      if (playing) skip();
      grip.current = !canAim ? null : p.z > START_Y - 1.4 ? 'ball' : 'line';
    }
    if (grip.current && canAim && p.phase !== 'cancel') {
      if (grip.current === 'ball') change({ x: within(p.x, MAX_X, 0.02) });
      else if (p.z < START_Y - 1)
        change({
          angle: within((Math.atan2(p.x - aim.x, START_Y - p.z) * 180) / Math.PI, MAX_ANGLE, 0.1),
        });
    }
    if (p.phase === 'up' || p.phase === 'cancel') grip.current = null;
  };

  const direction = vector(aim.angle);
  const showing = playing || view.phase === 'roll';
  const standing =
    showing && shot ? shot.standing.filter((pin) => !shot.down.includes(pin)) : view.standing;
  const bowler = showing && shot ? shot.seat : view.turn;
  const things: ArenaThing[] = [
    { id: 'lane', kind: 'lane', x: 0, y: LIFT, z: 0 },
    ...ALL_PINS.map((pin) => {
      const up = standing.includes(pin);
      return {
        id: `pin-${pin}`,
        kind: 'pin',
        size: [0.42, 1.5, 0.42] as const,
        x: up ? PINS[pin]!.x : AWAY + pin,
        y: TOP,
        z: up ? PINS[pin]!.y : 0,
        turn: 0,
        roll: 0,
      };
    }),
    ...SEATS.map((seat) => ({
      id: `bowl-${seat}`,
      kind: `bowl-${seat}`,
      size: [0.7, 0.7, 0.7] as const,
      x: seat === bowler && !showing && view.phase === 'aim' ? aim.x : AWAY + 12 + seat,
      y: TOP + BALL_R,
      z: START_Y,
      highlighted: canAim && seat === bowler,
    })),
    ...Array.from({ length: DOTS }, (_, i) => {
      const reach = 1 + i * 0.75;
      return {
        id: `dot-${i}`,
        kind: 'dot',
        x: canAim ? aim.x + direction.dx * reach : AWAY,
        y: LIFT,
        z: START_Y + direction.dy * reach,
      };
    }),
  ];

  const drive = useCallback<Drive>(
    (_, set) => {
      if (!shot || !replay) return;
      const now = Math.min(time.current, replay.time);
      const frame = frameAt(replay.frames, now);
      const ball = frame[0]!;
      const low = Math.abs(ball.x) > LANE_W + 0.1 ? -0.1 : 0;
      set(`bowl-${shot.seat}`, {
        x: ball.out ? AWAY : ball.x,
        y: TOP + BALL_R + low,
        z: ball.out ? 0 : ball.y,
        roll: -(START_Y - ball.y) / BALL_R,
        lean: -shot.spin * now * 3,
      });
      shot.standing.forEach((pin, i) => {
        const at = frame[i + 1]!;
        const fall = replay.falls.find((f) => f.pin === pin);
        const since = fall ? time.current - fall.time : -1;
        if (since < 0) {
          set(`pin-${pin}`, { x: at.x, y: TOP, z: at.y, turn: 0, roll: 0 });
          return;
        }
        const later = frameAt(replay.frames, fall!.time + 0.12)[i + 1]!;
        const from = frameAt(replay.frames, fall!.time)[i + 1]!;
        const share = Math.min(1, since / 0.42);
        // Tips over the edge slowly at first, then drops and lies on its side
        const tilt = share * share * 1.52;
        set(`pin-${pin}`, {
          x: at.out ? AWAY + pin : at.x,
          y: TOP + 0.21 * Math.sin(tilt),
          z: at.out ? 0 : at.y,
          turn: Math.atan2(later.x - from.x, later.y - from.y) + since * ((pin % 3) - 1) * 0.5,
          roll: tilt,
        });
      });
      for (let i = 0; i < DOTS; i++) set(`dot-${i}`, { x: AWAY, z: 0 });
    },
    [replay, shot, time],
  );
  const aimDrive: Drive = (_, set) => {
    for (const { id, x, y = 0, z } of things)
      if (id !== 'lane') set(id, { x, y, z, turn: 0, roll: 0, lean: 0 });
  };

  const percent = (value: number) => Math.round(value * 100);
  return (
    <BoardLayout
      controls={
        <div className="flex w-full max-w-xl flex-col gap-2 duel-wide:w-60 lg:duel-wide:w-80">
          <Sheets view={view} names={names} locale={locale} />
          <div className={cn('relative', view.phase === 'over' && 'hidden')}>
            <div className={cn('grid grid-cols-6 gap-x-3 gap-y-2', !canAim && 'invisible')}>
              <ShotSlider
                className="col-span-3"
                label={t.place}
                value={percent(aim.x / MAX_X)}
                min={-100}
                max={100}
                step={2}
                text={t.placed(percent(aim.x / MAX_X))}
                disabled={false}
                onChange={(value) => change({ x: (value / 100) * MAX_X })}
              />
              <ShotSlider
                className="col-span-3"
                label={t.direction}
                value={aim.angle}
                min={-MAX_ANGLE}
                max={MAX_ANGLE}
                step={0.2}
                text={t.angle(Math.round(aim.angle * 10) / 10)}
                disabled={false}
                onChange={(angle) => change({ angle })}
              />
              <ShotSlider
                className="col-span-2 duel-wide:col-span-3"
                label={t.spin}
                value={percent(aim.spin)}
                min={-100}
                max={100}
                step={5}
                shown={t.side(percent(aim.spin))}
                text={t.spun(percent(aim.spin))}
                disabled={false}
                onChange={(value) => change({ spin: value / 100 })}
              />
              <ShotSlider
                className="col-span-2 duel-wide:col-span-3"
                label={t.power}
                value={percent(aim.power)}
                min={0}
                max={100}
                step={5}
                shown={String(percent(aim.power))}
                text={t.percent(percent(aim.power))}
                disabled={false}
                onChange={(value) => change({ power: value / 100 })}
              />
              <ActionButton
                className="col-span-2 self-end px-2 duel-wide:col-span-6"
                onClick={bowl}
              >
                {t.roll}
              </ActionButton>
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
        daylight={0.8}
        rolling={playing}
        drive={playing ? drive : canAim ? aimDrive : undefined}
        onPointer={onPointer}
        margin={0.2}
        ground={<FlatLane />}
        draw={drawBowlingThing}
      />
    </BoardLayout>
  );
}

function Sheets({
  view,
  names,
  locale,
}: Pick<BoardProps<BowlingState, BowlingMove>, 'view' | 'names' | 'locale'>) {
  const t = boardTexts[locale];
  return (
    <div className={cn(panelClass, 'flex w-full flex-col gap-1 px-1 py-1')}>
      {SEATS.map((seat) => {
        const frames = view.frames[seat];
        const sums = running(frames, view.length);
        const now = view.phase !== 'over' && seat === view.turn ? frameOf(view, seat) : -1;
        return (
          <table
            key={seat}
            className="w-full table-fixed border-collapse text-center text-xs leading-4 tabular-nums"
          >
            <caption className="sr-only">{t.sheet(names[seat])}</caption>
            <colgroup>
              <col className="w-5" />
            </colgroup>
            <tbody>
              <tr>
                <th scope="row" rowSpan={2} className="w-4">
                  <SeatMark seat={seat} size={12} />
                  <span className="sr-only">{names[seat]}</span>
                </th>
                {Array.from({ length: view.length }, (_, i) => {
                  const isLast = i === view.length - 1;
                  const signs = marks(frames[i] ?? []);
                  return (
                    <td
                      key={i}
                      aria-current={i === now ? 'step' : undefined}
                      className={cn(
                        'h-4 border border-b-0 border-[#c69560]/60 p-0 font-semibold whitespace-nowrap',
                        isLast && 'w-[13%]',
                        i === now && 'bg-[#fffdf2] text-[#221a2c]',
                      )}
                    >
                      <span className="sr-only">
                        {t.roundShort} {i + 1}: {signs.map((s) => t.marks[s] ?? s).join(', ')}
                      </span>
                      <span aria-hidden className="flex justify-evenly">
                        {signs.map((sign, k) => (
                          <span key={k}>{sign}</span>
                        ))}
                      </span>
                    </td>
                  );
                })}
              </tr>
              <tr>
                {sums.map((sum, i) => (
                  <td key={i} className="h-4 border border-t-0 border-[#c69560]/60 p-0">
                    {sum ?? ''}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        );
      })}
    </div>
  );
}
