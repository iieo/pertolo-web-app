'use client';

import { Component, useState } from 'react';
import { X } from 'lucide-react';

import { exitFullscreen } from '@/components/game/fullscreen';
import { FullscreenButton } from '@/components/game/fullscreen-button';
import { useScrollLock, useThemeColor, useWakeLock } from '@/components/game/hooks';
import { cn } from '@/lib/utils';

import type { Locale, Seat } from '../types';
import type { DuelClient } from './define';
import { SheetDialog } from './dialog';
import { KIT_TEXTS } from './i18n';
import { lanternClass, surfaceOf, textButtonClass, titleOnNightClass } from './look';
import { RulesDialog } from './rules';
import { TurnBar } from './turn-bar';
import { ActionButton } from './ui';

/**
 * The game screen of both hosts: names and status, the board in the remaining space and an optional
 * panel for the result or for passing the phone. Never scrolls.
 */
export function DuelShell({
  game,
  locale,
  names,
  active,
  scores,
  status,
  statusRef,
  onBoardTap,
  quitText,
  onQuit,
  onRulesOpenChange,
  spoken,
  hideStatus,
  panel,
  children,
}: {
  game: DuelClient;
  locale: Locale;
  names: readonly [string, string];
  active: readonly Seat[];
  scores: readonly [number | string, number | string] | null;
  status: string;
  statusRef?: React.Ref<HTMLParagraphElement>;
  /** Every click on the board, before the board handles it. */
  onBoardTap?: (e: React.MouseEvent) => void;
  quitText: string;
  onQuit: () => void;
  onRulesOpenChange?: (open: boolean) => void;
  /** Read out instead of the status, see `useSpoken`. */
  spoken?: string | null;
  /** The panel already says it. Screen readers still hear the status. */
  hideStatus?: boolean;
  panel?: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = KIT_TEXTS[locale];
  const [rulesOpen, setRulesOpen] = useState(false);
  const openRules = (open: boolean) => {
    setRulesOpen(open);
    onRulesOpenChange?.(open);
  };
  const surface = game.surface ?? surfaceOf(game.slug);
  useWakeLock();
  useScrollLock();
  useThemeColor(surface);

  return (
    <div
      className={cn(
        lanternClass,
        'fixed inset-0 h-dvh touch-manipulation overflow-hidden overscroll-none text-white select-none',
      )}
      style={{ backgroundColor: surface }}
    >
      <main
        lang={locale}
        className="relative flex h-full w-full flex-col gap-2 pt-[calc(env(safe-area-inset-top)+3.5rem)] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] duel-wide:flex-row duel-wide:gap-4 duel-wide:pt-[calc(env(safe-area-inset-top)+0.75rem)] duel-wide:pr-[calc(env(safe-area-inset-right)+5rem)]"
      >
        <div className="group/side contents duel-wide:flex duel-wide:w-52 duel-wide:has-data-result:w-72 duel-wide:shrink-0 duel-wide:flex-col duel-wide:gap-2 duel-wide:overflow-y-auto duel-wide:pt-12 lg:duel-wide:w-72">
          <div className="mx-auto w-full max-w-2xl shrink-0">
            <TurnBar
              names={names}
              active={active}
              scores={scores}
              status={status}
              statusRef={statusRef}
              spoken={spoken}
              hideStatus={hideStatus}
            />
          </div>
          {panel && (
            <div className="order-3 mx-auto flex w-full max-w-2xl shrink-0 flex-col duel-wide:min-h-0 duel-wide:has-data-result:shrink motion-safe:animate-[duel-rise_250ms_ease-out]">
              {panel}
            </div>
          )}
        </div>
        <div className="order-2 min-h-0 min-w-0 flex-1" onClickCapture={onBoardTap}>
          {children}
        </div>
      </main>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between pt-[calc(env(safe-area-inset-top)+0.25rem)] pr-[max(0.5rem,env(safe-area-inset-right))] pl-[max(0.5rem,env(safe-area-inset-left))] duel-wide:items-start">
        <QuitButton locale={locale} text={quitText} onQuit={onQuit} />
        <div className="flex items-center gap-1 duel-wide:flex-col-reverse duel-wide:items-end">
          <button
            type="button"
            onClick={() => openRules(true)}
            className={cn(textButtonClass, 'pointer-events-auto flex')}
          >
            {t.rules}
          </button>
          <FullscreenButton
            lang={locale}
            className="pointer-events-auto focus-visible:outline-solid"
          />
        </div>
      </div>
      <RulesDialog game={game} locale={locale} open={rulesOpen} onOpenChange={openRules} />
    </div>
  );
}

function QuitButton({
  locale,
  text,
  onQuit,
}: {
  locale: Locale;
  text: string;
  onQuit: () => void;
}) {
  const t = KIT_TEXTS[locale];
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(textButtonClass, 'pointer-events-auto flex gap-2 no-underline')}
      >
        <X size={20} strokeWidth={3} aria-hidden />
        {t.quit}
      </button>
      <SheetDialog
        open={open}
        onOpenChange={setOpen}
        title={t.quitTitle}
        locale={locale}
        className="max-w-sm"
        footer={
          <>
            <ActionButton data-autofocus onClick={() => setOpen(false)}>
              {t.keepPlaying}
            </ActionButton>
            <ActionButton
              variant="plain"
              onClick={() => {
                setOpen(false);
                void exitFullscreen();
                onQuit();
              }}
            >
              {t.quit}
            </ActionButton>
          </>
        }
      >
        <p className="text-lg leading-snug">{text}</p>
      </SheetDialog>
    </>
  );
}

/** Keeps a broken board from taking the whole page down for good. */
export class BoardGuard extends Component<
  { locale: Locale; onReset: () => void; children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[duels] board failed', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const t = KIT_TEXTS[this.props.locale];
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
        <h2 className={cn(titleOnNightClass, 'text-2xl')}>{t.crashedTitle}</h2>
        <p className="max-w-sm text-lg">{t.crashedText}</p>
        <ActionButton
          onClick={() => {
            this.setState({ failed: false });
            this.props.onReset();
          }}
        >
          {t.crashedButton}
        </ActionButton>
      </div>
    );
  }
}
