'use client';

import { useCallback, useMemo, useRef, useState } from 'react';

import type { ArenaThing, StagePointer } from '@/components/pixel';
import { cn } from '@/lib/utils';

import { BoardLayout } from '../../kit/board-frame';
import { choiceClass, panelClass } from '../../kit/look';
import type { BoardProps } from '../../kit/define';
import { frameAt } from '../../kit/physics';
import { SeatMark, SeatShape } from '../../kit/seats';
import { ActionButton } from '../../kit/ui';
import { SEATS } from '../../types';
import { AWAY, LIFT } from '../../kit/shot/away';
import { ShotSlider } from '../../kit/shot/controls';
import { type Drive, ShotScene } from '../../kit/shot/shot-scene';
import { useShot } from '../../kit/shot/use-shot';
import { drawCurlingThing, FlatSheet } from './art';
import { type CurlingMove, type CurlingState, totalOf } from './engine';
import { type Curl, glide, reachOf } from './glide';
import { boardTexts } from './i18n';
import {
  centimetres,
  counting,
  HALF_D,
  HALF_W,
  HOG_Y,
  HOUSE,
  nearest,
  RINGS,
  START,
  STONES_EACH,
} from './sheet';

const load = () => import('./scene');
const BOARD = {
  width: HALF_W * 2 + 0.7,
  depth: HALF_D * 2 + 0.7,
  surface: 'ice',
  rim: false,
} as const;
const FRAMING = { width: 8.4, depth: 16.4, pitch: 1.12, height: 0.3 };
const DOTS = 8;
const MAX_ANGLE = 16;
const ICE_Y = 0.02;

interface Aim {
  key: string;
  /** Degrees, 0 is straight up the ice, positive to the right. */
  angle: number;
  power: number;
  curl: Curl;
}

const vector = (angle: number) => {
  const a = (angle * Math.PI) / 180;
  return { dx: Math.sin(a), dy: -Math.cos(a) };
};
const limit = (angle: number) =>
  Math.round(Math.min(MAX_ANGLE, Math.max(-MAX_ANGLE, angle)) * 10) / 10;

function reachName(power: number) {
  const y = START.y - reachOf(power);
  if (y > HOG_Y - 0.4) return 'short';
  if (y > HOUSE.y + RINGS[0]) return 'guard';
  if (y > HOUSE.y - RINGS[0]) return 'house';
  return power < 0.75 ? 'through' : 'hard';
}

export default function Board({
  view,
  isActive,
  names,
  locale,
  onMove,
  pending,
}: BoardProps<CurlingState, CurlingMove>) {
  const t = boardTexts[locale];
  const { shot } = view;

  const replay = useMemo(() => (shot ? glide({ ...shot, stones: shot.from }, true) : null), [shot]);
  const { playing, skip, time } = useShot({
    shotId: shot?.id ?? 0,
    duration: (replay?.time ?? 0) + 0.2,
    knocks: replay?.knocks ?? [],
    settled: view.phase !== 'roll',
    isActive,
    sending: pending,
    onSettle: () => shot && onMove({ type: 'settle', shot: shot.id }),
  });

  const canAim = isActive && view.phase === 'aim' && !playing;
  const aimKey = `${view.scores.length} ${view.thrown}`;
  const [stored, setStored] = useState<Aim>({ key: '', angle: 0, power: 0.44, curl: 'right' });
  const aim: Aim =
    stored.key === aimKey
      ? stored
      : { key: aimKey, angle: stored.curl === 'right' ? -3 : 3, power: 0.44, curl: stored.curl };
  const change = (next: Partial<Aim>) => setStored({ ...aim, ...next });

  const throwStone = () => {
    if (!canAim) return;
    onMove({ type: 'throw', ...vector(aim.angle), power: aim.power, curl: aim.curl });
  };

  const down = useRef(false);
  const onPointer = (p: StagePointer) => {
    if (p.phase === 'down') {
      if (playing) skip();
      down.current = canAim;
    }
    if (down.current && canAim && p.phase !== 'cancel' && p.z < START.y - 1) {
      change({ angle: limit((Math.atan2(p.x - START.x, START.y - p.z) * 180) / Math.PI) });
    }
    if (p.phase === 'up' || p.phase === 'cancel') down.current = false;
  };

  // Only the beginning of the way. Where the stone stops is for the person to find out.
  const way = useMemo(() => {
    if (!canAim) return [];
    const { frames } = glide(
      { stones: [], ...vector(aim.angle), power: aim.power, curl: aim.curl },
      true,
    );
    const dots: { x: number; y: number }[] = [];
    for (const { bodies } of frames) {
      const at = bodies[0]!;
      if (START.y - at.y >= (dots.length + 1) * 0.62 && dots.length < DOTS) dots.push(at);
    }
    return dots;
  }, [canAim, aim.angle, aim.power, aim.curl]);

  const showing = playing || view.phase === 'roll';
  const stones = showing && shot ? shot.end : view.stones;
  const counts = showing ? [] : counting(stones);
  const things: ArenaThing[] = [
    { id: 'sheet', kind: 'sheet', x: 0, y: LIFT, z: 0 },
    ...Array.from({ length: STONES_EACH * 2 }, (_, id) => {
      const seat = id % 2 === 0 ? view.first : view.first === 0 ? 1 : 0;
      const lying = stones.find((stone) => stone.id === id);
      const ready = canAim && id === view.thrown;
      const at = lying ?? (ready ? START : null);
      return {
        id: `stone-${id}-${seat}`,
        kind: `stone-${seat}`,
        size: [0.62, 0.4, 0.62] as const,
        x: at?.x ?? AWAY + id,
        y: ICE_Y,
        z: at?.y ?? 0,
        highlighted: ready || counts.some((stone) => stone.id === id),
      };
    }),
    ...Array.from({ length: DOTS }, (_, i) => ({
      id: `dot-${i}`,
      kind: 'dot',
      x: way[i]?.x ?? AWAY,
      y: LIFT,
      z: way[i]?.y ?? 0,
    })),
  ];

  const drive = useCallback<Drive>(
    (_, set) => {
      if (!shot || !replay) return;
      const now = Math.min(time.current, replay.time);
      const frame = frameAt(replay.frames, now);
      const own = shot.from.length;
      const last = shot.from.length;
      const thrown = view.phase === 'roll' ? view.thrown : view.thrown - 1;
      frame.forEach((at, i) => {
        const stone = i === last ? { id: thrown, seat: shot.seat } : shot.from[i]!;
        // Real stones turn two or three times on their way
        const spin = i === own ? (shot.curl === 'right' ? -1 : 1) * now * 1.6 : 0;
        set(`stone-${stone.id}-${stone.seat}`, {
          x: at.out ? AWAY + i : at.x,
          y: ICE_Y,
          z: at.out ? 0 : at.y,
          turn: spin,
        });
      });
      for (let i = 0; i < DOTS; i++) set(`dot-${i}`, { x: AWAY, z: 0 });
    },
    [replay, shot, time, view.phase, view.thrown],
  );
  const aimDrive: Drive = (_, set) => {
    for (const { id, x, y = 0, z } of things) if (id !== 'sheet') set(id, { x, y, z });
  };

  const between = view.phase === 'endOver' || view.phase === 'over';
  const over = view.phase === 'over';
  return (
    <BoardLayout
      controls={
        <div className="flex w-full max-w-xl flex-col gap-2 duel-wide:w-56 lg:duel-wide:w-72">
          <Sides view={view} names={names} locale={locale} />
          <div className="relative">
            <div className={cn('flex flex-col gap-2', !canAim && 'invisible', over && 'hidden')}>
              <ShotSlider
                label={t.direction}
                value={aim.angle}
                min={-MAX_ANGLE}
                max={MAX_ANGLE}
                step={0.1}
                fine={0.2}
                less={t.moreLeft}
                more={t.moreRight}
                text={t.angle(Math.round(aim.angle * 10) / 10)}
                disabled={false}
                onChange={(angle) => change({ angle: limit(angle) })}
              />
              <ShotSlider
                label={t.power}
                value={Math.round(aim.power * 200) / 2}
                min={0}
                max={100}
                step={0.5}
                fine={0.5}
                less={t.softer}
                more={t.harder}
                shown={t.reach[reachName(aim.power)]}
                text={t.reach[reachName(aim.power)]}
                disabled={false}
                onChange={(value) => change({ power: value / 100 })}
              />
              <div className="flex gap-2">
                <div role="radiogroup" aria-label={t.curl} className="flex gap-1">
                  {(['left', 'right'] as const).map((curl) => (
                    <button
                      key={curl}
                      type="button"
                      aria-label={t[curl]}
                      title={t[curl]}
                      role="radio"
                      aria-checked={aim.curl === curl}
                      className={cn(choiceClass, 'flex h-12 w-14 items-center justify-center p-0')}
                      onClick={() => change({ curl })}
                    >
                      <CurlMark curl={curl} />
                    </button>
                  ))}
                </div>
                <ActionButton className="flex-1" onClick={throwStone}>
                  {t.throw}
                </ActionButton>
              </div>
            </div>
            {!canAim && (
              <div
                className={cn(
                  'flex flex-col items-center justify-center gap-3 px-2 text-center text-base text-white',
                  !over && 'absolute inset-0',
                )}
              >
                {between && !playing ? (
                  <>
                    <ScoreTable view={view} names={names} locale={locale} />
                    {view.phase === 'endOver' && (
                      <ActionButton
                        className="w-full"
                        disabled={!isActive || pending}
                        onClick={() => onMove({ type: 'next' })}
                      >
                        {view.scores.length >= view.ends ? t.extra : t.next}
                      </ActionButton>
                    )}
                  </>
                ) : (
                  <p>{playing ? t.skip : isActive ? '' : t.wait}</p>
                )}
              </div>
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
        daylight={0.95}
        rolling={playing}
        drive={playing ? drive : canAim ? aimDrive : undefined}
        onPointer={onPointer}
        margin={0.2}
        ground={<FlatSheet />}
        draw={(thing) => (
          <>
            {thing.highlighted && (
              <circle r="0.54" fill="none" stroke="#221a2c" strokeWidth="0.1" />
            )}
            {drawCurlingThing(thing)}
          </>
        )}
      />
    </BoardLayout>
  );
}

function CurlMark({ curl }: { curl: Curl }) {
  return (
    <svg
      aria-hidden
      width="30"
      height="30"
      viewBox="0 0 30 30"
      style={{ transform: curl === 'left' ? 'scaleX(-1)' : undefined }}
    >
      <path d="M10 27C9 18 12 11 20 9" fill="none" stroke="currentColor" strokeWidth="4" />
      <path d="M18 2l10 6l-9 8z" fill="currentColor" />
    </svg>
  );
}

type Shown = Pick<BoardProps<CurlingState, CurlingMove>, 'view' | 'names' | 'locale'>;

/** Stones each person still has, and how near the best one lies. */
function Sides({ view, names, locale }: Shown) {
  const t = boardTexts[locale];
  return (
    <div className="grid grid-cols-2 gap-2 duel-wide:grid-cols-1">
      {SEATS.map((seat) => {
        const gone = view.thrown + (view.phase === 'roll' ? 1 : 0);
        const used = seat === view.first ? Math.ceil(gone / 2) : Math.floor(gone / 2);
        const left = STONES_EACH - used;
        const best = nearest(view.stones, seat);
        return (
          <div key={seat} className={cn(panelClass, 'flex h-8 min-w-0 items-center gap-1 px-2')}>
            <SeatMark seat={seat} size={12} />
            <span className="sr-only">
              {names[seat]}: {t.stonesLeft(left)}
              {best && `, ${t.best(centimetres(best))}`}
            </span>
            <svg
              aria-hidden
              viewBox="0 0 88 11"
              preserveAspectRatio="xMinYMid meet"
              className="h-[11px] min-w-0 flex-1"
            >
              {Array.from({ length: left }, (_, i) => (
                <g key={i} transform={`translate(${5.5 + i * 11} 5.5)`}>
                  <SeatShape seat={seat} r={4.4} />
                </g>
              ))}
            </svg>
            {best && (
              <span aria-hidden className="shrink-0 text-sm font-semibold tabular-nums">
                {centimetres(best)} cm
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ScoreTable({ view, names, locale }: Shown) {
  const t = boardTexts[locale];
  return (
    <div className={cn(panelClass, 'w-full px-2 py-1')}>
      <table className="w-full table-fixed text-center text-sm leading-6 tabular-nums">
        <caption className="sr-only">{t.table}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-20 text-left font-semibold">
              {t.round}
            </th>
            {Array.from({ length: Math.max(view.ends, view.scores.length) }, (_, i) => (
              <th key={i} scope="col" className="font-normal">
                {i + 1}
              </th>
            ))}
            <th scope="col" className="w-8">
              <span className="sr-only">{t.total}</span>
              <span aria-hidden>=</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {SEATS.map((seat) => (
            <tr key={seat} className="font-semibold">
              <th scope="row" className="text-left">
                <span className="flex items-center gap-1">
                  <SeatMark seat={seat} size={12} />
                  <span className="truncate">{names[seat]}</span>
                </span>
              </th>
              {Array.from({ length: Math.max(view.ends, view.scores.length) }, (_, i) => (
                <td key={i}>{view.scores[i]?.[seat] ?? ''}</td>
              ))}
              <td>{totalOf(view, seat)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
