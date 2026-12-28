'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { looksFor } from './art/people';
import { PixelBackdrop } from './PixelBackdrop';
import { PixelPerson } from './PixelPerson';
import { PixelStage, type StageStatus } from './PixelStage';
import { planSeats } from './scenes/seats';
import type { VillagePace, VillagePlayer, VillageState } from './scenes/village';
import type { Inset, ScreenPoint, StageStats } from './types';
import { NamePlate } from './ui/PixelUi';
import css from './ui/pixel.module.css';

const load = () => import('./scenes/village');

export interface VillageSceneProps {
  players: readonly (VillagePlayer & {
    /** Cannot be chosen right now. */
    disabled?: boolean;
  })[];
  /** 0 night, 0.5 dusk, 1 day. */
  daylight?: number;
  inset?: Inset;
  /** How much the village moves: `lively`, `quiet` to save the battery, `still` for no motion. */
  pace?: VillagePace;
  /** Stops drawing while something lies on top of the village. */
  covered?: boolean;
  /** Turns the figures into buttons. */
  onSelect?: (id: string) => void;
  /** Accessible name of the group. */
  label: string;
  /** Text for screen readers, for example with "asleep" or "has voted". The name is the default. */
  describe?: (player: VillagePlayer) => string;
  onStatus?: (status: StageStatus) => void;
  onStats?: (stats: StageStats) => void;
}

/**
 * A village square with the players around a fire. Every figure is covered by a real button (or
 * plain text without `onSelect`), so the picture is never the only way.
 */
export function VillageScene({
  players,
  daylight = 1,
  inset,
  pace = 'lively',
  covered = false,
  onSelect,
  label,
  describe,
  onStatus,
  onStats,
}: VillageSceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [anchors, setAnchors] = useState<Record<string, ScreenPoint>>({});
  const [status, setStatus] = useState<StageStatus>('loading');
  const { top = 0, right = 0, bottom = 0, left = 0 } = inset ?? {};
  const state = useMemo<VillageState>(
    () => ({ players, daylight, pace, covered }),
    [players, daylight, pace, covered],
  );

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    const observer = new ResizeObserver(() => setSize({ w: box.clientWidth, h: box.clientHeight }));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const plan = useMemo(
    () =>
      planSeats(
        players.length,
        Math.max(60, size.w - left - right),
        Math.max(60, size.h - top - bottom),
      ),
    [players.length, size, top, right, bottom, left],
  );
  const looks = useMemo(() => looksFor(players.map((p) => p.seed ?? p.name)), [players]);
  const middle = size.h
    ? {
        x: (left + (size.w - left - right) / 2) / size.w,
        y: (top + (size.h - top - bottom) / 2 + 20) / size.h,
      }
    : undefined;
  const wide = plan.names ? Math.max(48, 1.45 * plan.unit) : 44;
  const tall = Math.max(48, 2.3 * plan.unit);
  const choosing = onSelect !== undefined;

  return (
    <div ref={host} className={css.stage}>
      <PixelStage
        load={load}
        state={state}
        daylight={daylight}
        inset={inset}
        onAnchors={setAnchors}
        onStatus={(s) => {
          setStatus(s);
          onStatus?.(s);
        }}
        onStats={onStats}
        fallback={<PixelBackdrop daylight={daylight} skyline={0.1} fire={middle} />}
      />
      {size.w > 0 && (
        <div role="group" aria-label={label}>
          {players.map((player, i) => {
            const seat = plan.seats[i]!;
            const at = (status === 'ready' && anchors[player.id]) || {
              x: left + seat.px,
              y: top + seat.py,
            };
            const gone = player.alive === false;
            const name = describe?.(player) ?? player.name;
            const tone = player.highlighted ? (player.tone ?? 'honey') : undefined;
            const plate = player.name !== '' && (plan.names || tone !== undefined);
            const inner = (
              <>
                {status === 'fallback' && (
                  <PixelPerson
                    seed={player.seed ?? player.name}
                    look={looks[i]}
                    alive={!gone}
                    asleep={player.asleep}
                    voted={player.voted}
                    figure={player.figure}
                    scale={plan.unit > 38 ? 2 : 1.5}
                  />
                )}
                {plate && (
                  <NamePlate
                    tone={tone}
                    gone={gone}
                    aria-hidden="true"
                    style={{
                      opacity: choosing && !gone && player.disabled ? 0.55 : undefined,
                      maxWidth: plan.names ? undefined : 'none',
                    }}
                  >
                    {player.name}
                  </NamePlate>
                )}
              </>
            );
            const style = {
              left: at.x,
              top: at.y + (plate ? 23 : 0),
              width: plan.names
                ? Math.max(
                    44,
                    Math.min(
                      Math.max(wide, Math.min(84, size.w / 4.4)),
                      2 * Math.min(at.x, size.w - at.x) - 8,
                    ),
                  )
                : wide,
              height: tall + (plate ? 23 : 0),
              zIndex: !plan.names && tone ? 1 : undefined,
            };
            return onSelect && !plan.tight && !gone && !player.disabled ? (
              <button
                key={player.id}
                type="button"
                className={css.seat}
                style={style}
                aria-label={name}
                aria-pressed={player.highlighted ?? false}
                onClick={() => onSelect(player.id)}
              >
                {inner}
              </button>
            ) : (
              <div key={player.id} className={css.seat} style={style}>
                <span className="sr-only">{name}</span>
                {inner}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
