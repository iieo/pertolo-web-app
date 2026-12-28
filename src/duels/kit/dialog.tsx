'use client';

import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

import { cn } from '@/lib/utils';

import type { Locale } from '../types';
import { KIT_TEXTS } from './i18n';
import { sheetClass, titleClass } from './look';

/**
 * Parchment sheet above everything. A native modal, so the browser keeps the focus inside, gives it
 * back afterwards and closes on Escape and on the back gesture. Only the middle part scrolls.
 */
export function SheetDialog({
  open,
  onOpenChange,
  title,
  locale,
  footer,
  className,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  locale: Locale;
  /** Buttons, always visible. The one with `data-autofocus` gets the focus. */
  footer: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open === open) return;
    if (!open) return dialog.close();
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
  }, [open]);

  return (
    <dialog
      ref={ref}
      lang={locale}
      aria-labelledby={id}
      onClose={() => onOpenChange(false)}
      // The dialog itself fills the screen, so a click on it is a click next to the sheet.
      onClick={(e) => e.target === e.currentTarget && onOpenChange(false)}
      className="pointer-events-auto fixed inset-0 m-0 hidden size-full max-h-none max-w-none touch-manipulation place-items-center overflow-hidden overscroll-contain bg-transparent pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] backdrop:bg-[#0b0812]/80 open:grid motion-safe:open:animate-[duel-rise_200ms_ease-out]"
    >
      {open && (
        <div
          className={cn(
            sheetClass,
            'flex max-h-full min-h-0 w-full max-w-lg flex-col gap-4',
            className,
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <h1
              id={id}
              className={cn(titleClass, 'min-w-0 pt-1.5 text-2xl leading-tight wrap-break-word')}
            >
              {title}
            </h1>
            <button
              type="button"
              aria-label={KIT_TEXTS[locale].close}
              onClick={() => onOpenChange(false)}
              className="-mt-1 -mr-2 flex size-11 shrink-0 cursor-pointer items-center justify-center focus-visible:outline-3 focus-visible:outline-current"
            >
              <X size={24} strokeWidth={3} aria-hidden />
            </button>
          </div>
          <div className="-mx-2 min-h-0 overflow-y-auto overscroll-contain px-2">{children}</div>
          <div className="flex shrink-0 flex-col gap-2">{footer}</div>
        </div>
      )}
    </dialog>
  );
}
