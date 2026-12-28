'use client';

import { useId, useRef } from 'react';

import { LOCALES } from '@/components/game/locale';

import type { Locale } from '../types';
import { choiceClass } from './look';

const ARROW_STEPS: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/** A setting with a few values on wood. Works as a radio group, also with the arrow keys. */
export function Choice<T extends string>({
  label,
  description,
  value,
  options,
  onChange,
}: {
  label: string;
  description?: string;
  value: T;
  options: readonly { value: T; label: string; lang?: string }[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const step = ARROW_STEPS[e.key];
    if (!step) return;
    e.preventDefault();
    const next = (index + step + options.length) % options.length;
    onChange(options[next]!.value);
    buttons.current[next]?.focus();
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t-2 border-(--px-wood-dark) py-2 first:border-t-0">
      <div className="min-w-0">
        <span id={id} className="block text-lg leading-tight font-bold">
          {label}
        </span>
        {description && (
          <span id={`${id}-text`} className="block text-base leading-snug text-(--px-on-wood-soft)">
            {description}
          </span>
        )}
      </div>
      <div
        role="radiogroup"
        aria-labelledby={id}
        aria-describedby={description ? `${id}-text` : undefined}
        className="flex flex-wrap gap-1"
      >
        {options.map((option, index) => (
          <button
            key={option.value}
            ref={(el) => {
              buttons.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            tabIndex={option.value === value ? 0 : -1}
            lang={option.lang}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={choiceClass}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const LANGUAGES = LOCALES.map((locale) => ({
  value: locale,
  label: locale.toUpperCase(),
  lang: locale,
}));

export function LanguageChoice({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Locale;
  onChange: (locale: Locale) => void;
}) {
  return <Choice label={label} value={value} options={LANGUAGES} onChange={onChange} />;
}
