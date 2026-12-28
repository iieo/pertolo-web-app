'use client';

import { panelClass, titleClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

import { controlsClass } from './day-panel';
import type { GameTexts } from './i18n';
import { Sprite } from './picture';
import { useKeptFocus } from './use-kept-focus';

/** What the panels show of the night. Changes a few times per second, never per frame. */
export interface Hud {
  wood: number;
  oil: number;
  /** Seconds the oil still lasts, null when nothing burns it. */
  lasts: number | null;
  lamps: number;
  charges: number;
  max: number;
  charge: number;
  dogs: number;
  dogCount: number;
  dogRest: number;
  bell: number;
  bellPart: number;
  dawn: number;
  lesson: number;
  homes: number;
}

export function NightStatus({ title, hud, t }: { title: string; hud: Hud; t: GameTexts }) {
  const low = hud.oil === 0 || (hud.lasts !== null && hud.lasts < 12);
  return (
    <div className={cn(panelClass, 'flex min-h-13 flex-col justify-center gap-1 px-3 py-1')}>
      <div className="flex items-center gap-x-3 duel-wide:flex-wrap">
        <span className={cn(titleClass, 'mr-auto text-lg whitespace-nowrap')}>{title}</span>
        <span className="flex items-center gap-1 text-lg font-bold tabular-nums">
          <Sprite name="wood" />
          <span className="sr-only">{t.wood}: </span>
          {hud.wood}
        </span>
        <span
          className={cn(
            'flex items-center gap-1 text-lg font-bold tabular-nums',
            low && 'text-(--px-honey)',
          )}
        >
          <Sprite name="oil" />
          <span className="sr-only">{t.oil}: </span>
          {hud.oil}
          <span className="min-w-18 text-base font-normal whitespace-nowrap">
            {hud.oil > 0 &&
              hud.lamps > 0 &&
              (hud.lasts === null ? t.oilSaved : t.oilLasts(hud.lasts))}
          </span>
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={t.untilDawn}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hud.dawn * 100)}
        className="relative h-2 bg-(--px-night)"
      >
        <span
          className="absolute inset-y-0 left-0 bg-(--px-honey)"
          style={{ width: `${hud.dawn * 100}%` }}
        />
      </div>
    </div>
  );
}

export function NightPanel({
  hud,
  line,
  t,
  armed,
  speed,
  onUse,
  onSpeed,
}: {
  hud: Hud | null;
  line: string | null;
  t: GameTexts;
  armed: 'torch' | 'dog';
  speed: 1 | 2;
  onUse: (what: 'torch' | 'dog' | 'bell') => void;
  onSpeed: () => void;
}) {
  const box = useKeptFocus<HTMLDivElement>('night');
  return (
    <div ref={box} className={controlsClass}>
      <div className="flex flex-1 items-stretch gap-2">
        <p
          role="status"
          className={cn(
            panelClass,
            'flex min-w-0 flex-1 items-center px-3 py-1 text-base leading-tight text-pretty',
          )}
        >
          {line ?? t.hintTorch}
        </p>
        <button
          type="button"
          aria-label={t.speed(speed)}
          aria-pressed={speed === 2}
          onClick={onSpeed}
          className={cn(
            titleClass,
            'min-h-12 w-14 shrink-0 cursor-pointer border-[3px] border-(--px-wood-dark) bg-(--px-wood) text-xl text-(--px-on-wood) focus-visible:outline-3 focus-visible:outline-(--px-moon)',
            speed === 2 && 'border-(--px-honey)',
          )}
        >
          {speed}x
        </button>
      </div>
      <div className="grid h-27 shrink-0 grid-cols-3 gap-2">
        <Tool
          icon="torch"
          scale={1.6}
          name={t.torch}
          active={armed === 'torch'}
          open={(hud?.charges ?? 0) > 0}
          part={hud && hud.charges < hud.max ? hud.charge : 1}
          state={`${hud?.charges ?? 0}/${hud?.max ?? 0}`}
          onClick={() => onUse('torch')}
        />
        <Tool
          icon="wolf:dog:run"
          scale={1.4}
          name={t.dog}
          active={armed === 'dog'}
          open={(hud?.dogs ?? 0) > 0}
          part={hud && hud.dogs === 0 ? hud.dogRest : 1}
          state={
            hud && hud.dogCount > 1 ? `${hud.dogs}/${hud.dogCount}` : hud?.dogs ? t.ready : '...'
          }
          onClick={() => onUse('dog')}
        />
        <Tool
          icon="bell"
          scale={1.6}
          name={t.bell}
          open={hud?.bell === 0}
          part={hud?.bellPart ?? 1}
          state={hud?.bell ? t.seconds(hud.bell) : t.ready}
          onClick={() => onUse('bell')}
        />
      </div>
    </div>
  );
}

/** `active` is left out for the bell, it rings at once and is never chosen. */
function Tool({
  icon,
  scale,
  name,
  active,
  open,
  part,
  state,
  onClick,
}: {
  icon: string;
  scale: number;
  name: string;
  active?: boolean;
  open: boolean;
  part: number;
  state: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      data-game-focus={icon === 'torch' ? '' : undefined}
      aria-pressed={active}
      aria-disabled={!open}
      onClick={onClick}
      className={cn(
        'relative flex cursor-pointer touch-manipulation flex-col items-center justify-center gap-0.5 overflow-hidden border-[3px] border-(--px-wood-dark) bg-(--px-wood) text-(--px-on-wood) focus-visible:outline-3 focus-visible:outline-(--px-moon)',
        active && 'border-(--px-honey)',
      )}
    >
      {part < 1 && (
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 bg-(--px-wood-dark)"
          style={{ height: `${(1 - part) * 100}%` }}
        />
      )}
      <span className={cn('relative flex h-10 items-center', !open && 'opacity-50')}>
        <Sprite name={icon} scale={scale} />
      </span>
      <span className={cn(titleClass, 'relative text-lg leading-none')}>{name}</span>
      <span className="relative text-base leading-none tabular-nums">{state}</span>
    </button>
  );
}
