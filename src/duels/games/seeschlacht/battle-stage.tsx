'use client';

import { PixelStage } from '@/components/pixel';
import { cn } from '@/lib/utils';

import { BeastPicture } from './art';
import type { BeastId, BeastType } from './beasts';
import { SEA_DEEP, SEA_LIGHT } from './colors';
import css from './seeschlacht.module.css';

export interface StageAct {
  /** Running number, so that the same act can be played again. */
  n: number;
  kind: 'attack' | 'self' | 'enter' | 'faint' | 'hurt';
  /** Place on the stage: 0 in front on the left, 1 at the back on the right. */
  seat: 0 | 1;
  tint: BeastType;
  /** Only attacks: the other animal loses life. */
  hurts: boolean;
  seconds: number;
}

export interface StageState {
  beasts: readonly [BeastId | null, BeastId | null];
  fallen: readonly [boolean, boolean];
  act: StageAct | null;
}

const load = () => import('./scene');

/** Sea floor with both animals. While it loads and without WebGL the same as flat pictures. */
export function BattleStage({ state }: { state: StageState }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <PixelStage
        load={load}
        state={state}
        daylight={0.02}
        fallback={<FlatStage state={state} />}
      />
    </div>
  );
}

function FlatStage({ state }: { state: StageState }) {
  const { act } = state;
  return (
    <>
      <FlatSea />
      {([1, 0] as const).map((place) => {
        const id = state.beasts[place];
        const acts = act?.seat === place;
        const isHit = act?.kind === 'attack' && !acts && act.hurts;
        return (
          id && (
            <div
              key={place}
              className={cn(
                'absolute w-[42%]',
                place === 0 ? 'bottom-[26%] left-[3%]' : 'right-[3%] bottom-[40%]',
              )}
            >
              <div
                key={act?.n ?? 'rest'}
                className={cn(
                  acts && css[`${act.kind}${place}`],
                  isHit && css.hit,
                  state.fallen[place] && !acts && 'rotate-45 opacity-50',
                )}
              >
                <BeastPicture id={id} flip={place === 1} className="w-full" />
              </div>
            </div>
          )
        );
      })}
    </>
  );
}

function FlatSea() {
  return (
    <svg
      viewBox="0 0 64 40"
      preserveAspectRatio="xMidYMax slice"
      shapeRendering="crispEdges"
      className="absolute inset-0 h-full w-full"
    >
      <rect width={64} height={40} fill={SEA_DEEP} />
      <rect y={8} width={64} height={12} fill="#1b4d70" />
      <rect y={18} width={64} height={12} fill={SEA_LIGHT} opacity={0.6} />
      <path d="M0 30h8v-1h14v1h16v-1h12v1h14v10H0z" fill="#8d7a6d" />
      <path d="M0 33h20v-1h24v1h20v7H0z" fill="#c09a72" />
      {[5, 12, 47, 56].map((x, i) => (
        <path
          key={x}
          d={`M${x} ${30 - (i % 2)}v-9h1v3h1v-5h1v11z`}
          fill={i % 2 ? '#a63148' : '#33703f'}
        />
      ))}
    </svg>
  );
}
