'use client';

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';

import { type ArenaPose, ArenaScene, type ArenaState, type ArenaThing } from '@/components/pixel';
import { cn } from '@/lib/utils';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import { useHold } from '../../kit/board-signals';
import type { BoardProps } from '../../kit/define';
import { SEAT_COLORS, SeatMark } from '../../kit/seats';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { usePlayback } from '../../kit/use-animation';
import { otherSeat, type Seat, SEATS } from '../../types';
import { C } from './colors';
import {
  COLUMNS,
  type Field,
  goalsOf,
  type Kick,
  ODDS,
  type PenaltyMove,
  type PenaltyView,
  type Risk,
  RISKS,
  ROWS,
} from './engine';
import { FlatPitch, FLAT_GOAL } from './flat';
import { GOAL, keeperOf, kickTime, lengthOf, REST, type Scene, sceneAt, SPOT_Z } from './flight';
import { boardTexts } from './i18n';

const load = () => import('./scene');
const CHALK = [0.96, 0.94, 0.88, 0.85] as const;
const line = (x: number, z: number, rx: number, rz: number) => ({
  x,
  z,
  rx,
  rz,
  kind: 'square' as const,
  color: CHALK,
});
const PITCH: ArenaState['board'] = {
  width: 9,
  depth: 8,
  surface: 'grass',
  rim: false,
  marks: [
    line(0, GOAL.z, 4.5, 0.05),
    line(0, -1.5, 3.9, 0.05),
    line(-3.9, (GOAL.z - 1.5) / 2, 0.05, 0.85),
    line(3.9, (GOAL.z - 1.5) / 2, 0.05, 0.85),
    { ...line(0, SPOT_Z, 0.16, 0.16), kind: 'disc' },
  ],
};
const FRAMING: ArenaState['framing'] = {
  target: [0, 0, 0],
  width: 8.4,
  depth: 6.6,
  height: 3.6,
  pitch: 0.3,
};
const MARKER = { kind: 'block', size: [0.1, 0.1, 0.1] as const, hidden: true };
const RATIO = 1.4;

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}
const share = (v: number) => `${v * 100}%`;
const FLAT_BOX = {
  left: share(FLAT_GOAL.left),
  top: share(FLAT_GOAL.top),
  width: share(FLAT_GOAL.right - FLAT_GOAL.left),
  height: share(FLAT_GOAL.bottom - FLAT_GOAL.top),
};

export default function Board({
  view,
  seat,
  isActive,
  names,
  locale,
  mode,
  onMove,
  pending,
}: BoardProps<PenaltyView, PenaltyMove>) {
  const t = boardTexts[locale];
  const count = view.kicks.length;
  const kick = view.kicks[count - 1];
  const [pick, setPick] = useState<{ kick: number; field: Field } | null>(null);
  const [risk, setRisk] = useState<Risk>('safe');
  /** Kicks that people have looked at. A board that appears later does not play the old ones. */
  const [seen, setSeen] = useState(count);
  const [isFlat, setFlat] = useState(false);
  const [flatTime, setFlatTime] = useState(0);
  const [box, setBox] = useState<Box | null>(null);

  const time = useRef(0);
  const { playing, skip } = usePlayback({
    playKey: count,
    duration: kick ? lengthOf(kick) : 0,
    onFrame: (now) => {
      if (time.current < kickTime && now >= kickTime) playSound('place');
      time.current = now;
      if (isFlat) setFlatTime(now);
    },
    onDone: () => {
      time.current = 0;
      if (kick) playSound(kick.outcome === 'goal' ? 'good' : 'bad');
    },
  });
  useHold(playing && kick !== undefined);
  const watching = kick !== undefined && (playing || seen < count || view.phase !== 'choose');
  const shown = playing ? view.kicks.slice(0, -1) : view.kicks;
  const shooter = watching ? kick.shooter : view.shooter;
  const keeper = otherSeat(shooter);

  const drive = useCallback(
    (_: number, set: (id: string, pose: Partial<ArenaPose>) => void) => {
      if (!kick) return;
      const scene = sceneAt(kick, time.current);
      set('ball', scene.ball);
      set('keeper', scene.keeper);
      set('shooter', scene.shooter);
    },
    [kick],
  );
  const still = useMemo(
    () => (watching && !playing ? sceneAt(kick, lengthOf(kick)) : REST),
    [kick, playing, watching],
  );
  const things = useMemo<ArenaThing[]>(
    () => [
      { id: 'goal', kind: 'goal', x: 0, z: GOAL.z, size: [0.1, GOAL.height, 0.1] },
      { id: 'low', x: -GOAL.half, y: 0, z: GOAL.z, ...MARKER },
      { id: 'high', x: GOAL.half, y: GOAL.height, z: GOAL.z, ...MARKER },
      { id: 'keeper', kind: `keeper-${keeper}`, size: [1.1, 2.4, 0.3], ...still.keeper },
      { id: 'shooter', kind: `shooter-${shooter}`, size: [1, 2.4, 0.3], ...still.shooter },
      { id: 'ball', kind: 'football', size: [0.4, 0.5, 0.3], ...still.ball },
    ],
    [keeper, shooter, still],
  );
  const flatScene: Scene = playing && kick ? sceneAt(kick, flatTime) : still;

  const ends = view.phase === 'finale' && !playing && (mode === 'local' || kick?.shooter === seat);
  const end = useEffectEvent(() => onMove({ type: 'end' }));
  useEffect(() => {
    if (!ends) return;
    const id = setTimeout(end, 2600);
    return () => clearTimeout(id);
  }, [ends]);

  const shoots = view.shooter === seat;
  const sent = shoots ? view.shot : view.dive;
  const field = sent ?? (pick?.kick === count ? pick.field : null);
  const choosing = !watching && view.phase === 'choose';
  const canPick = choosing && isActive && !sent;
  const confirm = () => {
    if (!field || !canPick || pending) return;
    onMove(
      shoots
        ? { type: 'shoot', col: field.col, row: field.row, risk }
        : { type: 'dive', col: field.col, row: field.row },
    );
  };
  const nameOf = ({ col, row }: Field) => `${t.columns[col]!} ${t.rows[row]!}`;
  const prompt = sent
    ? t.chosen
    : mode === 'online'
      ? shoots
        ? t.youShoot
        : t.youKeep
      : shoots
        ? t.shoots(names[seat])
        : t.keeps(names[seat]);
  const shownRisk = view.shot?.risk ?? risk;
  const level = view.goals[0] === view.goals[1];
  const isSudden = count >= view.target * 2 && count % 2 === 0 && level;

  return (
    <BoardLayout
      controls={
        view.phase !== 'over' && (
          <div className="flex min-h-42 w-full max-w-lg flex-col justify-end gap-2 duel-wide:w-40 duel-wide:justify-center min-[800px]:duel-wide:w-52 lg:duel-wide:w-72">
            {watching ? (
              <>
                {!playing && isSudden && (
                  <p className="text-center text-base leading-tight font-semibold">{t.sudden}</p>
                )}
                {(playing || view.phase === 'choose') && (
                  <ActionButton
                    className="w-full"
                    variant={playing ? 'plain' : 'primary'}
                    onClick={playing ? skip : () => setSeen(count)}
                  >
                    {playing ? t.skip : t.next}
                  </ActionButton>
                )}
              </>
            ) : (
              <>
                <p className="text-center text-lg leading-tight font-bold">{prompt}</p>
                {shoots && (
                  <>
                    <div role="group" aria-label={t.risk} className="grid grid-cols-2 gap-2">
                      {RISKS.map((key) => (
                        <ActionButton
                          key={key}
                          variant={shownRisk === key ? 'primary' : 'plain'}
                          className="min-h-11 min-w-0 px-1"
                          aria-pressed={shownRisk === key}
                          disabled={!canPick}
                          onClick={() => setRisk(key)}
                        >
                          {t.risks[key]}
                        </ActionButton>
                      ))}
                    </div>
                    <Odds risk={shownRisk} t={t} />
                  </>
                )}
                <ActionButton
                  className="w-full"
                  disabled={!canPick || !field || pending}
                  onClick={confirm}
                >
                  {!field ? t.pick : `${shoots ? t.shoot : t.dive}: ${nameOf(field)}`}
                </ActionButton>
              </>
            )}
          </div>
        )
      }
    >
      <BoardFrame ratio={RATIO} maxWidth={900}>
        <div className="absolute inset-0 overflow-hidden outline-4 outline-[#221a2c]">
          <ArenaScene
            board={PITCH}
            things={things}
            view="lane"
            framing={FRAMING}
            daylight={0.8}
            smooth={false}
            drive={playing ? drive : undefined}
            load={load}
            onStatus={(status) => setFlat(status === 'fallback')}
            onAnchors={({ low, high }) => {
              if (!low || !high) return;
              const next = {
                left: Math.round(low.x),
                top: Math.round(high.y),
                width: Math.round(high.x - low.x),
                height: Math.round(low.y - high.y),
              };
              setBox((old) => (old && sameBox(old, next) ? old : next));
            }}
            fallback={
              <FlatPitch
                scene={flatScene}
                shooter={shooter}
                className="absolute inset-0 h-full w-full"
              />
            }
          />
        </div>
        <div className="pointer-events-none absolute inset-x-1 top-1 flex justify-between gap-1">
          {SEATS.map((who) => (
            <Marks key={who} seat={who} name={names[who]} view={view} kicks={shown} t={t} />
          ))}
        </div>
        {choosing && (
          <div
            role="group"
            aria-label={t.goal}
            className="absolute grid grid-cols-3 grid-rows-2 gap-1"
            style={isFlat || !box ? FLAT_BOX : box}
          >
            {ROWS.map((row) =>
              COLUMNS.map((col) => {
                const isPicked = field?.col === col && field.row === row;
                return (
                  <button
                    key={`${col}${row}`}
                    type="button"
                    aria-label={nameOf({ col, row })}
                    aria-pressed={isPicked}
                    disabled={!canPick}
                    onClick={() => {
                      playSound('flip');
                      setPick({ kick: count, field: { col, row } });
                    }}
                    className={cn(
                      // The goal is small on a phone held sideways, so the outer edges react further out.
                      'relative flex items-center justify-center border-3 before:absolute before:content-[""] focus-visible:outline-4 focus-visible:outline-offset-0 focus-visible:outline-white',
                      row === 0
                        ? 'before:-top-7 before:-bottom-0.5'
                        : 'before:-top-0.5 before:-bottom-7',
                      col === 0 ? 'before:-left-5' : 'before:-left-0.5',
                      col === 2 ? 'before:-right-5' : 'before:-right-0.5',
                      isPicked
                        ? 'border-[#221a2c]'
                        : 'border-white/70 bg-[#221a2c40] not-disabled:hover:bg-white/25',
                    )}
                    style={isPicked ? { backgroundColor: `${SEAT_COLORS[seat]}e6` } : undefined}
                  >
                    {isPicked && <Target keeper={!shoots} />}
                  </button>
                );
              }),
            )}
          </div>
        )}
        <div
          aria-live="polite"
          className={cn(
            'pointer-events-none absolute inset-x-2 bottom-2 mx-auto w-fit px-3 py-1 text-center text-white',
            watching && !playing && 'bg-[#221a2ce6]',
          )}
        >
          {watching && !playing && (
            <>
              <strong className="block font-(family-name:--px-title) text-3xl leading-none">
                {t.outcome[kick.outcome]}
              </strong>
              <span className="text-sm leading-tight font-semibold">
                {t.story(
                  names[kick.shooter],
                  nameOf(kick.shot).toLowerCase(),
                  kick.shot.risk,
                  names[keeperOf(kick)],
                  nameOf(kick.dive).toLowerCase(),
                )}
              </span>
            </>
          )}
        </div>
      </BoardFrame>
    </BoardLayout>
  );
}

const sameBox = (a: Box, b: Box) =>
  a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;

function Odds({ risk, t }: { risk: Risk; t: (typeof boardTexts)['de'] }) {
  const { goal } = ODDS[risk];
  return (
    <div className="text-center leading-tight">
      <p aria-hidden className="text-sm font-semibold">
        {t.oddsShort}
      </p>
      <dl aria-label={t.oddsTitle} className="grid grid-cols-3 gap-x-2">
        {(['otherSide', 'otherHeight', 'exact'] as const).map((key) => (
          <div key={key} className="flex flex-col-reverse justify-end">
            <dt className="text-sm">{t.odds[key]}</dt>
            <dd className="text-base font-bold tabular-nums">{goal[key]} / 10</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Crosshair for the shot, glove for the keeper. */
function Target({ keeper }: { keeper: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="h-[70%] max-h-12"
      fill={C.ink}
    >
      {keeper ? (
        <path d="M4 1h2v6h1V0h2v7h1V1h2v7h1V5h2v6h-1v2h-1v3H5v-2H4v-2H3V8h1z" />
      ) : (
        <path
          d="M7 0h2v5h-2zM7 11h2v5h-2zM0 7h5v2H0zM11 7h5v2h-5zM5 2h6v1h2v2h1v6h-1v2h-2v1H5v-1H3v-2H2V5h1V3h2zM5 4v1H4v6h1v1h6v-1h1V5h-1V4z"
          fillRule="evenodd"
        />
      )}
    </svg>
  );
}

function Marks({
  seat,
  name,
  view,
  kicks,
  t,
}: {
  seat: Seat;
  name: string;
  view: PenaltyView;
  kicks: readonly Kick[];
  t: (typeof boardTexts)['de'];
}) {
  const own = kicks.filter((kick) => kick.shooter === seat);
  const goals = goalsOf(kicks)[seat];
  const slots = Math.max(view.target, own.length);
  // In sudden death only the latest ones have room
  const from = slots - view.target;
  return (
    <div
      role="img"
      aria-label={t.taken(name, goals, own.length)}
      className={cn(
        'flex items-center gap-1.5 bg-[#221a2ce6] px-2 py-1.5 text-white',
        seat === 1 && 'flex-row-reverse',
      )}
    >
      <SeatMark seat={seat} size={14} />
      <span className="text-xl leading-none font-bold tabular-nums">{goals}</span>
      <svg
        aria-hidden
        className="@max-[290px]:hidden"
        height="14"
        viewBox={`0 0 ${view.target * 12 - 2} 10`}
        shapeRendering="crispEdges"
      >
        {Array.from({ length: view.target }, (_, i) => {
          const kick = own[from + i];
          return (
            <g key={i} transform={`translate(${i * 12} 0)`}>
              {!kick ? (
                <path d="M3 4h4v2H3z" fill="#ffffff" opacity="0.5" />
              ) : kick.outcome === 'goal' ? (
                <path d="M3 0h4v1h2v2h1v4h-1v2h-2v1H3v-1H1V7H0V3h1V1h2z" fill={C.good} />
              ) : (
                <path
                  d="M0 0h2v1h1v1h1v1h2V2h1V1h1V0h2v2H9v1H8v1H7v2h1v1h1v1h1v2H8V9H7V8H6V7H4v1H3v1H2v1H0V8h1V7h1V6h1V4H2V3H1V2H0z"
                  fill={C.bad}
                />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const PICTURE: Kick = {
  shooter: 0,
  shot: { col: 0, row: 0, risk: 'safe' },
  dive: { col: 2, row: 0 },
  outcome: 'goal',
};

export function Illustration() {
  return (
    <FlatPitch
      scene={sceneAt(PICTURE, kickTime + 0.58)}
      shooter={0}
      className="mx-auto block w-full max-w-96"
    />
  );
}
