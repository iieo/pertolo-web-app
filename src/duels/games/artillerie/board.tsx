'use client';

import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import type { BoardProps } from '../../kit/define';
import { SEAT_COLORS, SeatMark } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { usePlayback } from '../../kit/use-animation';
import { otherSeat, type Seat, SEATS } from '../../types';
import {
  BLAST_S,
  drawAim,
  drawBlast,
  drawShells,
  drawSub,
  drawTrace,
  flightEnd,
  paintSand,
  paintSea,
} from './art';
import styles from './board.module.css';
import { C } from './colors';
import type { ArtilleryMove, ArtilleryState, Shot } from './engine';
import { boardTexts } from './i18n';
import { carve, HEIGHT, restingY, WEAPONS, type Weapon, WIDTH } from './shot';

interface Aim {
  weapon: Weapon;
  angle: number;
  power: number;
}

/** The replay runs a little faster than the sum of the engine. */
const RATE = 1.3;
const lengthOf = (shot: Shot | null) =>
  shot ? Math.max(...shot.flights.map(flightEnd)) + BLAST_S + 0.15 : 0;

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  mode,
  onMove,
}: BoardProps<ArtilleryState, ArtilleryMove>) {
  const t = boardTexts[locale];
  const { last } = view;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [aims, setAims] = useState<Record<Seat, Aim>>(() => {
    const start = (who: Seat): Aim => {
      const memory = view.memory[who];
      const weapon =
        memory && view.ammo[who][memory.weapon] !== 0 ? memory.weapon : ('torpedo' as const);
      return { weapon, angle: memory?.angle ?? 55, power: memory?.power ?? 60 };
    };
    return { 0: start(0), 1: start(1) };
  });
  const aim = aims[seat];
  const weapon = view.ammo[seat][aim.weapon] === 0 ? 'torpedo' : aim.weapon;
  const change = (patch: Partial<Aim>) =>
    setAims((old) => ({ ...old, [seat]: { ...old[seat], ...patch } }));

  const sheets = useRef<{ sea?: HTMLCanvasElement; sand?: HTMLCanvasElement; key?: number[] }>({});
  /** Sea floor after each blast of the shot that plays. */
  const steps = useRef<{ number: number; terrains: number[][] }>({ number: -1, terrains: [] });

  const paint = useCallback(
    (time: number | null) => {
      const ctx = canvas.current?.getContext('2d');
      if (!ctx) return;
      const cache = sheets.current;
      cache.sea ??= paintSea();
      let { terrain, subs } = view;
      if (last && time !== null) {
        if (steps.current.number !== last.number) {
          const terrains = [last.before.terrain];
          for (const blast of last.blasts) terrains.push(carve(terrains.at(-1)!, blast));
          steps.current = { number: last.number, terrains };
        }
        const done = last.blasts.filter((blast) => blast.time + 0.1 <= time).length;
        terrain = steps.current.terrains[done]!;
        const at = (who: Seat) => ({
          x: last.before.subs[who].x,
          y: done === 0 ? last.before.subs[who].y : restingY(terrain, last.before.subs[who].x),
        });
        subs = [at(0), at(1)];
      }
      if (cache.key !== terrain) {
        cache.sand = paintSand(terrain);
        cache.key = terrain;
      }
      ctx.drawImage(cache.sea, 0, 0);

      const memory = view.memory[seat];
      if (time === null) {
        if (last && last.seat !== seat) {
          ctx.globalAlpha = 0.45;
          drawTrace(ctx, last.flights, C.hull[last.seat][1]);
          ctx.globalAlpha = 1;
        }
        if (memory) drawTrace(ctx, memory.flights, C.hull[seat][0]);
      } else if (last) drawTrace(ctx, last.flights, C.hull[last.seat][0], time);

      for (const who of SEATS) {
        const shooting = time !== null && last?.seat === who;
        const angle = shooting
          ? last.angle
          : who === seat && isActive && time === null
            ? aim.angle
            : (view.memory[who]?.angle ?? 45);
        drawSub(ctx, who, subs[who], angle, time === null && view.hp[who] === 0);
      }
      ctx.drawImage(cache.sand!, 0, 0);
      if (time !== null && last) {
        drawShells(ctx, last.flights, last.weapon, time);
        for (const blast of last.blasts) drawBlast(ctx, blast, time - blast.time);
      } else if (isActive && view.phase === 'aim') {
        drawAim(ctx, seat, subs[seat], aim.angle, aim.power);
      }
    },
    [aim.angle, aim.power, isActive, last, seat, view],
  );

  const heard = useRef(0);
  const { playing, skip } = usePlayback({
    playKey: last?.number ?? 0,
    duration: lengthOf(last) / RATE,
    onFrame: (seconds) => {
      const time = seconds * RATE;
      paint(time);
      const blasts = last?.blasts.filter((blast) => blast.time <= time).length ?? 0;
      if (blasts > heard.current) playSound('hit');
      heard.current = blasts;
    },
    onDone: () => {
      heard.current = 0;
      if (last && last.damage[otherSeat(last.seat)] > 0) playSound('good');
    },
  });
  useEffect(() => {
    if (!playing) paint(null);
  }, [paint, playing]);

  // The loser's phone waits for the server, so that only one of them ends the game
  const ends =
    view.phase === 'finale' &&
    !playing &&
    isActive &&
    (mode === 'local' || view.last?.seat === seat);
  const end = useEffectEvent(() => onMove({ type: 'end' }));
  useEffect(() => {
    if (!ends) return;
    const id = setTimeout(end, 1300);
    return () => clearTimeout(id);
  }, [ends]);

  const canAim = isActive && view.phase === 'aim' && !playing;
  const shoot = () => {
    playSound('miss');
    onMove({ type: 'fire', weapon, angle: aim.angle, power: aim.power });
  };

  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const sub = view.subs[seat];
    const x = (((e.clientX - box.left) / box.width) * WIDTH - sub.x) * (seat === 0 ? 1 : -1);
    const y = sub.y - ((e.clientY - box.top) / box.height) * HEIGHT;
    const angle = Math.round((Math.atan2(y, x) * 180) / Math.PI);
    change({
      angle: Math.max(0, Math.min(90, angle < -90 ? 90 : angle)),
      power: Math.max(10, Math.min(100, Math.round(Math.hypot(x, y) / 1.3))),
    });
  };

  const hp = playing && last ? last.before.hp : view.hp;
  const current = playing && last ? last.current : view.current;
  const memory = view.memory[seat];
  const left = view.maxShots - view.shots[seat];

  return (
    <BoardLayout
      controls={
        view.phase !== 'over' && (
          <div className="flex w-full max-w-lg flex-col gap-1.5 duel-wide:w-64 lg:duel-wide:w-80">
            <p className="min-h-5 text-center text-sm leading-tight font-semibold duel-wide:text-left">
              {memory
                ? t.memory(memory.angle, memory.power, t.current(memory.current))
                : t.shotsLeft(left)}
            </p>
            <div
              role="group"
              aria-label={t.weapon}
              className="grid grid-cols-4 gap-1.5 duel-wide:grid-cols-2"
            >
              {WEAPONS.map((key) => {
                const stock = view.ammo[seat][key];
                return (
                  <ActionButton
                    key={key}
                    variant={weapon === key ? 'primary' : 'plain'}
                    className="min-h-11 min-w-0 gap-1 px-0 text-sm"
                    aria-pressed={weapon === key}
                    aria-label={`${t.weapons[key]}, ${t.stock(stock)}`}
                    disabled={!canAim || stock === 0}
                    onClick={() => change({ weapon: key })}
                  >
                    {t.weapons[key]}
                    {stock !== null && <span className="tabular-nums">{stock}</span>}
                  </ActionButton>
                );
              })}
            </div>
            <Dial
              label={t.angle}
              shown={t.degrees(aim.angle)}
              value={aim.angle}
              min={0}
              max={90}
              less={t.less(t.angle)}
              more={t.more(t.angle)}
              disabled={!canAim}
              onChange={(angle) => change({ angle })}
            />
            <Dial
              label={t.power}
              shown={String(aim.power)}
              value={aim.power}
              min={10}
              max={100}
              less={t.less(t.power)}
              more={t.more(t.power)}
              disabled={!canAim}
              onChange={(power) => change({ power })}
            />
            <ActionButton
              className="w-full text-lg"
              disabled={!playing && !canAim}
              onClick={playing ? skip : shoot}
            >
              {playing ? t.skip : `${t.fire}: ${t.weapons[weapon]}`}
            </ActionButton>
          </div>
        )
      }
    >
      <BoardFrame ratio={WIDTH / HEIGHT} maxWidth={960}>
        <canvas
          ref={canvas}
          width={WIDTH}
          height={HEIGHT}
          role="img"
          aria-label={t.sea}
          className="absolute inset-0 h-full w-full touch-none outline-4 outline-[#221a2c] [image-rendering:pixelated]"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            if (playing) return skip();
            if (!canAim) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag(e);
          }}
          onPointerMove={(e) => {
            if (canAim && e.currentTarget.hasPointerCapture(e.pointerId)) drag(e);
          }}
        />
        <div className="pointer-events-none absolute inset-x-1 top-1 flex items-start justify-between gap-1">
          <Hull seat={0} hp={hp[0]} label={t.hull(names[0], hp[0])} />
          <Current value={current} label={t.current(current)} still={t.still} />
          <Hull seat={1} hp={hp[1]} label={t.hull(names[1], hp[1])} />
        </div>
        <p
          aria-live="polite"
          className={cn(
            'pointer-events-none absolute inset-x-2 top-14 mx-auto w-fit max-w-full px-3 py-1 text-center text-base leading-tight font-semibold text-white',
            !playing && last && 'bg-[#221a2ce6]',
          )}
        >
          {!playing && last ? outcome(last, names, t) : ''}
        </p>
      </BoardFrame>
    </BoardLayout>
  );
}

function outcome(shot: Shot, names: readonly [string, string], t: (typeof boardTexts)['de']) {
  const other = otherSeat(shot.seat);
  const parts: string[] = [];
  if (shot.damage[other] > 0) parts.push(t.hit(names[other], shot.damage[other]));
  else if (shot.blasts.length === 0) parts.push(t.gone);
  else {
    const goal = shot.before.subs[other].x;
    const near = shot.blasts.reduce((best, blast) =>
      Math.abs(blast.x - goal) < Math.abs(best.x - goal) ? blast : best,
    );
    const short = shot.seat === 0 ? near.x < goal : near.x > goal;
    parts.push(short ? t.short : t.far);
  }
  if (shot.damage[shot.seat] > 0) parts.push(t.self(shot.damage[shot.seat]));
  return parts.join('. ');
}

function Hull({ seat, hp, label }: { seat: Seat; hp: number; label: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        'flex w-[31%] items-center gap-1.5 bg-[#221a2ce6] p-1.5 text-white',
        seat === 1 && 'flex-row-reverse',
      )}
    >
      <SeatMark seat={seat} size={14} />
      <span className="h-3 min-w-0 flex-1 bg-white/25">
        <span
          className={cn('block h-full', seat === 1 && 'ml-auto')}
          style={{ width: `${hp}%`, backgroundColor: SEAT_COLORS[seat] }}
        />
      </span>
      <span className="text-base leading-none font-bold tabular-nums">{hp}</span>
    </div>
  );
}

function Current({ value, label, still }: { value: number; label: string; still: string }) {
  const size = Math.abs(value);
  return (
    <div
      role="img"
      aria-label={label}
      title={label}
      className="flex h-7 items-center gap-1 bg-[#221a2ce6] px-2 text-base leading-none font-bold text-white"
    >
      {value === 0 ? (
        still
      ) : (
        <>
          {value > 0 && <span className="tabular-nums">{size}</span>}
          <svg
            aria-hidden
            height="16"
            viewBox={`0 0 ${size * 6} 9`}
            shapeRendering="crispEdges"
            fill={C.brass}
            style={value < 0 ? { transform: 'scaleX(-1)' } : undefined}
          >
            {Array.from({ length: size }, (_, i) => (
              <path
                key={i}
                transform={`translate(${i * 6} 0)`}
                d="M0 0h2v1h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1v1h-2v-1h1v-1h1v-1h1v-1h1v-1h-1v-1h-1v-1h-1v-1h-1z"
              />
            ))}
          </svg>
          {value < 0 && <span className="tabular-nums">{size}</span>}
        </>
      )}
    </div>
  );
}

function Dial({
  label,
  shown,
  value,
  min,
  max,
  less,
  more,
  disabled,
  onChange,
}: {
  label: string;
  shown: string;
  value: number;
  min: number;
  max: number;
  less: string;
  more: string;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  const set = (next: number) => onChange(Math.max(min, Math.min(max, next)));
  const step = (by: number, name: string, sign: string) => (
    <ActionButton
      variant="plain"
      className="size-11 min-h-11 shrink-0 px-0 text-2xl"
      aria-label={name}
      disabled={disabled}
      onClick={() => set(value + by)}
    >
      {sign}
    </ActionButton>
  );
  return (
    <div className="flex items-center gap-1.5">
      <span aria-hidden className="w-16 shrink-0 text-sm leading-tight font-semibold">
        {label}
        <span className="block text-xl leading-none tabular-nums">{shown}</span>
      </span>
      {step(-1, less, '−')}
      <input
        type="range"
        aria-label={label}
        aria-valuetext={shown}
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(e) => set(Number(e.target.value))}
        className={cn(
          styles.range,
          'min-w-0 flex-1 focus-visible:outline-3 focus-visible:outline-white disabled:opacity-45',
        )}
      />
      {step(1, more, '+')}
    </div>
  );
}

export function Illustration() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const terrain = Array.from({ length: WIDTH }, (_, x) =>
      Math.round(214 - 92 * Math.exp(-(((x - 160) / 46) ** 2)) + Math.sin(x / 11) * 2),
    );
    const subs = [
      { x: 44, y: restingY(terrain, 44) },
      { x: 276, y: restingY(terrain, 276) },
    ] as const;
    const points = Array.from({ length: 33 }, (_, i) => {
      const s = i / 32;
      return [Math.round(56 + 210 * s), Math.round(196 - 640 * s * (1 - s) + 6 * s)];
    }).flat();
    ctx.drawImage(paintSea(), 0, 0);
    drawTrace(ctx, [{ start: 0, points }], C.hull[0][0]);
    drawSub(ctx, 0, subs[0], 62, false);
    drawSub(ctx, 1, subs[1], 40, false);
    ctx.drawImage(paintSand(terrain), 0, 0);
    drawBlast(ctx, { x: 264, y: 200, r: 24, damage: 0, time: 0 }, 0.18);
  }, []);
  return (
    <canvas
      ref={ref}
      aria-hidden
      width={WIDTH}
      height={HEIGHT}
      className="mx-auto block w-full max-w-96 [image-rendering:pixelated]"
    />
  );
}
