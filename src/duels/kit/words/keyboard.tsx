'use client';

import { useEffect, useRef } from 'react';

import { cn } from '@/lib/utils';

import { COLORS } from './colors';
import { isLetter, KEY_ROWS, type Mark, type WordLanguage } from './letters';
import { MarkSign, markStyle } from './tile';

const keyClass =
  'relative flex h-11 min-w-0 flex-1 touch-manipulation items-center justify-center text-lg font-bold select-none focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-white active:translate-y-0.5 motion-reduce:active:translate-y-0 lg:h-12';

/**
 * Own keyboard, so umlauts are always there and the phone never suggests the secret word. Also
 * listens to a real keyboard.
 */
export function Keyboard({
  language,
  marks = {},
  markText,
  disabled = false,
  isBlocked,
  label,
  onLetter,
  onDelete,
  onEnter,
  deleteLabel,
  enterLabel,
  className,
}: {
  language: WordLanguage;
  marks?: Readonly<Record<string, Mark>>;
  markText?: Record<Mark, string>;
  disabled?: boolean;
  /** Letters that can't be chosen any more. */
  isBlocked?: (letter: string) => boolean;
  label: string;
  onLetter: (letter: string) => void;
  onDelete?: () => void;
  onEnter?: () => void;
  deleteLabel?: string;
  enterLabel?: string;
  className?: string;
}) {
  const latest = useRef({ onLetter, onDelete, onEnter, disabled, isBlocked });
  useEffect(() => {
    latest.current = { onLetter, onDelete, onEnter, disabled, isBlocked };
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const now = latest.current;
      if (now.disabled || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (target?.closest('input, textarea, [role="dialog"]')) return;
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === 'Enter') {
        // A focused button takes Enter for itself.
        if (target?.closest('button, a')) return;
        now.onEnter?.();
        return;
      }
      if (e.key === 'Backspace') {
        now.onDelete?.();
        return;
      }
      const letter = e.key.toUpperCase();
      if (isLetter(letter, language) && !now.isBlocked?.(letter)) now.onLetter(letter);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [language]);

  const special = { ...markStyle(null), backgroundColor: COLORS.wood, color: COLORS.cream };
  // Keeps the focus where it is when a mouse is used, so Enter still means "enter".
  const keepFocus = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div role="group" aria-label={label} className={cn('flex w-full flex-col gap-1', className)}>
      {KEY_ROWS[language].map((row, index) => (
        <div
          key={row}
          className={cn('flex gap-[3px]', index === 1 && language === 'en' && 'px-[5%]')}
        >
          {index === 2 && onEnter && (
            <button
              type="button"
              aria-disabled={disabled}
              onMouseDown={keepFocus}
              onClick={() => !disabled && onEnter()}
              className={cn(keyClass, 'flex-[1.9] text-base', disabled && 'opacity-60')}
              style={special}
            >
              {enterLabel}
            </button>
          )}
          {index === 2 && !onEnter && <span aria-hidden className="flex-1" />}
          {[...row].map((letter) => {
            const mark = marks[letter] ?? null;
            const blocked = disabled || (isBlocked?.(letter) ?? false);
            return (
              <button
                key={letter}
                type="button"
                aria-label={mark && markText ? `${letter}, ${markText[mark]}` : letter}
                aria-disabled={blocked}
                onMouseDown={keepFocus}
                onClick={() => !blocked && onLetter(letter)}
                className={cn(keyClass, disabled && !mark && 'opacity-60')}
                style={markStyle(mark)}
              >
                {letter}
                {mark && <MarkSign mark={mark} className="absolute top-0.5 right-0.5 size-2.5" />}
              </button>
            );
          })}
          {index === 2 && onDelete && (
            <button
              type="button"
              aria-label={deleteLabel}
              aria-disabled={disabled}
              onMouseDown={keepFocus}
              onClick={() => !disabled && onDelete()}
              className={cn(keyClass, 'flex-[1.9]', disabled && 'opacity-60')}
              style={special}
            >
              <svg aria-hidden viewBox="0 0 14 9" shapeRendering="crispEdges" className="w-7">
                <path
                  fill="currentColor"
                  d="M4 0h10v9H4V8H3V7H2V6H1V5H0V4h1V3h1V2h1V1h1zM6 2v1h1v1h1v1H7v1H6v1h1V6h1V5h1v1h1v1h1V6h-1V5H9V4h1V3h1V2h-1v1H9v1H8V3H7V2z"
                />
              </svg>
            </button>
          )}
          {index === 2 && !onDelete && <span aria-hidden className="flex-1" />}
        </div>
      ))}
    </div>
  );
}
