'use client';

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';

import { type ArenaPose, ArenaScene, type ArenaState, type ArenaThing } from '@/components/pixel';
import { cn } from '@/lib/utils';

import { BoardFrame, BoardLayout } from '../../kit/board-frame';
import { useHold } from '../../kit/board-signals';
import type { BoardProps } from '../../kit/define';
import { playSound } from '../../kit/sound';
import { ActionButton } from '../../kit/ui';
import { useAnimationLoop, usePlayback, useReducedMotion } from '../../kit/use-animation';
import { BLOCK_RAMP } from './colors';
import { type Drop, MAX_DROP_MS, type TowerMove, type TowerState } from './engine';
import { FlatTower } from './flat';
import { boardTexts } from './i18n';
import { dropping, lengthOf, type Picture, waiting } from './motion';
import { BLOCK_H, FALL_S, weakest } from './tower';

const load = () => import('./scene');
const GROUND: ArenaState['board'] = { width: 6.4, depth: 3, surface: 'cobble', rim: false };
const FRAMING: ArenaState['framing'] = {
  target: [0, 0, 0],
  width: 7.4,
  depth: 1.5,
  height: 6.3,
  pitch: 0.12,
};
const RATIO = 1.08;
const DEPTH = 1.4;
const FRONT = DEPTH / 2 + 0.05;
const FAR = -60;

type Poses = Record<string, Partial<ArenaPose>>;

/** Everything in the picture by the id of its thing. */
function posesOf({ blocks, hanging, hook, joint }: Picture): Poses {
  const poses: Poses = {
    hook: { x: hook.x, y: hook.y },
    rail: { y: hook.y },
    hanging: hanging ? { x: hanging.x, y: hanging.y } : { y: FAR },
    joint: joint ? { x: (joint.from + joint.to) / 2, y: joint.y } : { y: FAR },
    mass: joint ? { x: joint.x, y: joint.y } : { y: FAR },
  };
  blocks.forEach(({ x, y, lean }, i) => (poses[`block-${i}`] = { x, y, lean }));
  return poses;
}

function thingsOf(picture: Picture, next: TowerState['next'], turn: TowerState['turn']) {
  const poses = posesOf(picture);
  const at = (id: string) => ({ id, x: 0, z: 0, ...poses[id] });
  const { joint } = picture;
  const things: ArenaThing[] = [
    { id: 'plate', kind: 'plate', x: 0, z: 0, size: [2.8, 0.5, 1.6] },
    {
      id: 'camera',
      kind: 'block',
      size: [0.1, 0.1, 0.1],
      hidden: true,
      x: 0,
      z: 0,
      y: picture.rise,
    },
    { ...at('hook'), kind: 'hook' },
    { ...at('rail'), kind: 'rail' },
    ...picture.blocks.map((block, i) => ({
      ...at(`block-${i}`),
      kind: 'block',
      size: [block.w, BLOCK_H, DEPTH] as const,
      color: BLOCK_RAMP[block.seat],
    })),
  ];
  if (picture.hanging) {
    things.push({
      ...at('hanging'),
      kind: 'block',
      size: [next.w, BLOCK_H, DEPTH],
      color: BLOCK_RAMP[turn],
    });
  }
  if (joint) {
    const width = Math.round((joint.to - joint.from) * 16) / 16;
    things.push(
      {
        ...at('joint'),
        z: FRONT,
        kind: joint.strain > 1 ? 'joint-bad' : 'joint-good',
        size: [width, 0.1, 0.05],
      },
      { ...at('mass'), z: FRONT + 0.05, kind: 'mass', size: [0.4, 0.4, 0.05] },
    );
  }
  return things;
}

export default function Board({
  view,
  seat,
  isActive,
  locale,
  mode,
  onMove,
  pending,
}: BoardProps<TowerState, TowerMove>) {
  const t = boardTexts[locale];
  const { last, phase } = view;
  const reduced = useReducedMotion();
  const [isMissing, setMissing] = useState(false);
  // The 3D stage stands still with reduced motion, but the crane is the game
  const isFlat = isMissing || reduced;

  const dropTime = useRef(0);
  const { playing, skip } = usePlayback({
    playKey: last?.number ?? 0,
    duration: last ? lengthOf(last) : 0,
    onFrame: (time) => {
      if (last && dropTime.current < FALL_S && time >= FALL_S && last.kind !== 'missed') {
        playSound('place');
      }
      dropTime.current = time;
      if (isFlat && last) setFlatPicture(dropping(last, time));
    },
    onDone: () => {
      dropTime.current = 0;
      if (last?.kind === 'toppled' || last?.kind === 'missed') playSound('hit');
      if (last?.kind === 'full') playSound('win');
    },
  });

  useHold(playing && last !== null);

  const swings = phase === 'play' && !playing;
  /** Start of the turn on the clock of `performance.now`. */
  const began = useRef<number | null>(null);
  const seconds = useCallback(
    () => ((performance.now() - (began.current ?? performance.now())) % MAX_DROP_MS) / 1000,
    [],
  );
  const turnKey = `${view.round} ${view.blocks.length} ${isActive}`;
  useEffect(() => {
    if (!swings) return;
    began.current = performance.now();
    return () => {
      began.current = null;
    };
  }, [swings, turnKey]);

  const rest = useMemo(
    () => (phase === 'play' || !last ? waiting(view, 0) : dropping(last, lengthOf(last))),
    [last, phase, view],
  );
  const [flatPicture, setFlatPicture] = useState(rest);
  useAnimationLoop(() => setFlatPicture(waiting(view, seconds())), isFlat && swings);

  const things = useMemo(
    () => thingsOf(playing && last ? dropping(last, 0) : rest, view.next, view.turn),
    [last, playing, rest, view.next, view.turn],
  );
  const drive = useCallback(
    (_: number, set: (id: string, pose: Partial<ArenaPose>) => void) => {
      const picture = playing && last ? dropping(last, dropTime.current) : waiting(view, seconds());
      for (const [id, pose] of Object.entries(posesOf(picture))) set(id, pose);
    },
    [last, playing, seconds, view],
  );

  const canDrop = isActive && swings && !pending;
  const drop = (stamp: number) => {
    if (!canDrop || began.current === null) return;
    const ms = Math.round(stamp - began.current);
    // A tap that was meant for the picture before
    if (ms < 120) return;
    onMove({ type: 'drop', ms: ms % MAX_DROP_MS });
  };
  const dropByKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.repeat || (e.key !== ' ' && e.key !== 'Enter')) return;
    if (e.target instanceof Element && e.target.closest('button, a, input, dialog')) return;
    e.preventDefault();
    drop(e.timeStamp);
  });
  useEffect(() => {
    window.addEventListener('keydown', dropByKey);
    return () => window.removeEventListener('keydown', dropByKey);
  }, []);

  const ends = phase === 'finale' && !playing && (mode === 'local' || last?.seat === seat);
  const end = useEffectEvent(() => onMove({ type: 'end' }));
  useEffect(() => {
    if (!ends) return;
    const id = setTimeout(end, 2800);
    return () => clearTimeout(id);
  }, [ends]);

  const isOver = phase !== 'play';
  const report = !playing && isOver && last ? explain(last, t) : null;
  const balance = playing && last ? weakest(last.before) : weakest(view.blocks);
  const strain = balance?.strain ?? 0;
  const count = playing && last ? last.before.length : view.blocks.length;

  return (
    <BoardLayout
      controls={
        phase !== 'over' && (
          <div className="flex min-h-26 w-full max-w-lg flex-col gap-2 duel-wide:w-56">
            <p className="flex min-h-10 flex-col justify-center text-center text-base leading-tight font-semibold">
              <span>{t.blocks(count)}</span>
              {!isOver && count > 0 && (
                <span className="font-normal">
                  {`${strain < 0.45 ? t.steady : strain < 0.75 ? t.shaky : t.danger}.`}
                  {strain >= 0.45 &&
                    balance &&
                    ` ${balance.mass < (balance.from + balance.to) / 2 ? t.heavy.left : t.heavy.right}.`}
                </span>
              )}
            </p>
            {isOver && !playing ? (
              phase === 'roundOver' && (
                <ActionButton
                  className="min-h-14 w-full text-lg"
                  disabled={!isActive || pending}
                  onClick={() => onMove({ type: 'next' })}
                >
                  {t.next}
                </ActionButton>
              )
            ) : (
              <ActionButton
                className="min-h-14 w-full touch-manipulation text-xl duel-wide:min-h-24"
                disabled={!canDrop}
                onPointerDown={(e) => {
                  if (e.button === 0) drop(e.timeStamp);
                }}
                onKeyDown={(e) => {
                  if (e.repeat || (e.key !== ' ' && e.key !== 'Enter')) return;
                  e.preventDefault();
                  drop(e.timeStamp);
                }}
                // Screen readers and switches send a click without a pointer
                onClick={(e) => {
                  if (e.detail === 0) drop(e.timeStamp);
                }}
              >
                {t.drop}
              </ActionButton>
            )}
          </div>
        )
      }
    >
      <BoardFrame ratio={RATIO} maxWidth={820}>
        <div
          role="img"
          aria-label={t.tower}
          className="absolute inset-0 touch-manipulation overflow-hidden outline-4 outline-[#221a2c]"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            if (playing) skip();
            else drop(e.timeStamp);
          }}
        >
          {isFlat ? (
            <FlatTower
              picture={swings || playing ? flatPicture : rest}
              className="absolute inset-0 h-full w-full"
            />
          ) : (
            <ArenaScene
              board={GROUND}
              things={things}
              view="side"
              framing={FRAMING}
              daylight={0.75}
              smooth={false}
              drive={playing || swings ? drive : undefined}
              load={load}
              onStatus={(status) => setMissing(status === 'fallback')}
            />
          )}
        </div>
        <div
          aria-live="polite"
          className={cn(
            'pointer-events-none absolute inset-x-2 top-2 mx-auto w-fit px-3 py-1.5 text-center text-white',
            report && 'bg-[#221a2ce6]',
          )}
        >
          {report && (
            <>
              <strong className="block font-(family-name:--px-title) text-2xl leading-none">
                {report.title}
              </strong>
              <span className="block max-w-80 text-base leading-tight">{report.why}</span>
            </>
          )}
        </div>
      </BoardFrame>
    </BoardLayout>
  );
}

function explain({ kind, balance }: Drop, t: (typeof boardTexts)['de']) {
  if (kind === 'full') return { title: t.full, why: t.fullWhy };
  if (kind === 'missed' || !balance) return { title: t.missed, why: t.missedWhy };
  const side = balance.mass < (balance.from + balance.to) / 2 ? 'left' : 'right';
  return { title: t.toppled, why: t.toppledWhy(side, balance.level + 1) };
}

const EXAMPLE = {
  blocks: [
    { x: 0.1, w: 2.4, seat: 0 },
    { x: 0.45, w: 2.2, seat: 1 },
    { x: 0.2, w: 2.2, seat: 0 },
  ],
  next: { w: 2, side: -1 },
  turn: 1,
} as const satisfies Pick<TowerState, 'next' | 'turn'> & { blocks: readonly unknown[] };

export function Illustration() {
  return (
    <FlatTower
      picture={waiting({ ...EXAMPLE, blocks: [...EXAMPLE.blocks] }, 0.62)}
      className="mx-auto block w-full max-w-96"
    />
  );
}
