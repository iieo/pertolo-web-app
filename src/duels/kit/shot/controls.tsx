'use client';

import { useId } from 'react';

import { ActionButton } from '../ui';

export function Arrow({ to }: { to: 'left' | 'right' | 'up' | 'down' }) {
  const turn = { right: 0, down: 90, left: 180, up: 270 }[to];
  return (
    <svg aria-hidden width="20" height="20" viewBox="0 0 10 10" shapeRendering="crispEdges">
      <path
        d="M3 1h2v1h1v1h1v1h1v2h-1v1h-1v1h-1v1h-2v-2h1v-1h1v-2h-1v-1h-1z"
        fill="currentColor"
        transform={`rotate(${turn} 5 5)`}
      />
    </svg>
  );
}

/** Slider with a name. `fine` adds a small button at each end that also repeats. */
export function ShotSlider({
  label,
  value,
  min,
  max,
  step,
  fine,
  text,
  shown,
  less,
  more,
  disabled,
  onChange,
  className = '',
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /** Step of the two buttons. */
  fine?: number;
  /** What a screen reader says for the value. */
  text: string;
  /** Written next to the name. */
  shown?: string;
  /** Names of the two buttons. */
  less?: string;
  more?: string;
  disabled: boolean;
  onChange: (value: number) => void;
  className?: string;
}) {
  const id = useId();
  const change = (by: number) => onChange(Math.min(max, Math.max(min, value + by)));
  return (
    <div className={`flex min-w-0 flex-col ${className}`}>
      <div className="flex items-baseline justify-between gap-2 px-1 text-sm font-semibold text-white">
        <label htmlFor={id}>{label}</label>
        {shown && <span className="tabular-nums">{shown}</span>}
      </div>
      <div className="flex items-center gap-2">
        {fine && (
          <ActionButton
            variant="plain"
            aria-label={less}
            disabled={disabled}
            onClick={() => change(-fine)}
            className="min-h-11 w-11 shrink-0 px-0"
          >
            <Arrow to="left" />
          </ActionButton>
        )}
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={text}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-11 w-full min-w-0 cursor-pointer touch-none accent-[#f0ca66] focus-visible:outline-3 focus-visible:outline-white disabled:opacity-45"
        />
        {fine && (
          <ActionButton
            variant="plain"
            aria-label={more}
            disabled={disabled}
            onClick={() => change(fine)}
            className="min-h-11 w-11 shrink-0 px-0"
          >
            <Arrow to="right" />
          </ActionButton>
        )}
      </div>
    </div>
  );
}
