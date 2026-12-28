'use client';

import { ChevronRight } from 'lucide-react';

import { titleClass } from '@/duels/kit/look';
import { cn } from '@/lib/utils';

/**
 * One way to begin in your own part of the start screen, for example the puzzle of the day. Goes
 * inside of a `panelClass`. Without `onClick` it only shows its state, for example that it is done.
 */
export function EntryButton({
  title,
  text,
  icon,
  aside,
  onClick,
  className,
}: {
  title: string;
  text: string;
  icon?: React.ReactNode;
  /** In place of the arrow, for example stars. */
  aside?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      disabled={!onClick}
      onClick={onClick}
      className={cn(
        'flex min-h-16 w-full items-center gap-3 px-3 py-2 text-left focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-(--px-moon)',
        onClick
          ? 'cursor-pointer bg-(--px-parchment) text-(--px-ink) active:translate-y-0.5'
          : 'bg-(--px-wood-dark) text-(--px-on-wood)',
        className,
      )}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className={cn(titleClass, 'block text-xl leading-tight')}>{title}</span>
        <span className="block text-base leading-tight">{text}</span>
      </span>
      {aside ?? (onClick && <ChevronRight size={24} strokeWidth={3} aria-hidden />)}
    </button>
  );
}
