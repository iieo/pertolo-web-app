import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

import { PixelBackdrop } from '@/components/pixel';
import { cn } from '@/lib/utils';

import type { Locale } from '../types';
import { lanternClass, textButtonClass } from './look';

/** Scrolling page of the duels that is not a game screen. */
export function NightPage({
  locale,
  className,
  children,
}: {
  locale: Locale;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      lang={locale}
      className={cn(
        lanternClass,
        'min-h-dvh bg-[length:100%_40rem] bg-no-repeat pt-[calc(env(safe-area-inset-top)+0.25rem)] pr-[max(0.75rem,env(safe-area-inset-right))] pl-[max(0.75rem,env(safe-area-inset-left))] md:pr-[max(2rem,env(safe-area-inset-right))] md:pl-[max(2rem,env(safe-area-inset-left))]',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** One message or a short form in front of the village at night. */
export function VillagePage({
  locale,
  top,
  wide = false,
  children,
}: {
  locale: Locale;
  top?: React.ReactNode;
  /** Two columns on wide, low screens. */
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div lang={locale} className="relative isolate flex min-h-dvh flex-col overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <PixelBackdrop skyline={0.62} />
      </div>
      <div className="flex min-h-14 items-center pt-[calc(env(safe-area-inset-top)+0.25rem)] pl-[max(0.5rem,env(safe-area-inset-left))]">
        {top}
      </div>
      <main
        className={cn(
          'mx-auto flex w-full max-w-lg flex-1 flex-col justify-center gap-4 pt-2 pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))]',
          wide && 'duel-wide:max-w-3xl',
        )}
      >
        {children}
      </main>
    </div>
  );
}

export function BackTo({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn(textButtonClass, 'flex w-fit gap-2 no-underline')}>
      <ArrowLeft size={20} strokeWidth={3} aria-hidden />
      {children}
    </Link>
  );
}
