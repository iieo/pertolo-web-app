'use client';

import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

import { FullscreenButton } from '@/components/game/fullscreen-button';
import { useScrollLock, useThemeColor, useWakeLock } from '@/components/game/hooks';
import { StageLoadingHint } from '@/components/pixel/loading-hint';
import { SheetDialog } from '@/duels/kit/dialog';
import { lanternClass, textButtonClass, titleOnNightClass } from '@/duels/kit/look';
import { ActionButton } from '@/duels/kit/ui';
import { cn } from '@/lib/utils';

import { soloInfo } from '../catalog';
import type { Locale } from '../types';
import type { SoloGame } from './define';
import { KIT_TEXTS } from './i18n';
import { RulesText } from './rules';
import { SettingsPanel } from './settings-panel';

/**
 * The game screen: quit, rules or pause, full screen, and the game below. Never scrolls. The game
 * fills everything and keeps its content clear of the header and the safe areas (see `PlayLayout`).
 */
export function SoloShell({
  game,
  locale,
  menuOpen,
  onMenu,
  onQuit,
  over,
  elsewhere,
  saved,
  counting,
  onCounted,
  result,
  children,
}: {
  game: SoloGame;
  locale: Locale;
  menuOpen: boolean;
  onMenu: (open: boolean) => void;
  onQuit: () => void;
  /** The run is finished, quitting needs no question. */
  over: boolean;
  /** Another tab has taken the run over, only the way out is left. */
  elsewhere: boolean;
  /** False while the phone does not keep the data. */
  saved: boolean;
  /** Shows the countdown before things move again. */
  counting: boolean;
  onCounted: () => void;
  result: React.ReactNode;
  children: React.ReactNode;
}) {
  const t = KIT_TEXTS[locale];
  const info = soloInfo(game.slug);
  const [asking, setAsking] = useState(false);
  useWakeLock();
  useScrollLock();
  useThemeColor(info.surface);

  useEffect(() => {
    if (!game.realtime || over) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      onMenu(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game.realtime, onMenu, over]);

  const area = useRef<HTMLElement>(null);
  const covered = menuOpen || asking || elsewhere || result !== null;
  useEffect(() => {
    if (covered) return;
    const target = area.current?.querySelector<HTMLElement>('[data-game-focus]');
    if (target) return target.focus({ preventScroll: true });
    const now = document.activeElement;
    if (area.current?.contains(now)) return;
    // The start button is gone, and on the pause button Space would open the pause again.
    if (game.realtime || now === null || now === document.body)
      area.current?.focus({ preventScroll: true });
  }, [covered, game.realtime]);

  const quit = () => {
    if (over || game.keepRun !== false) return onQuit();
    // Behind the question the game has to stand still as well.
    onMenu(true);
    setAsking(true);
  };
  const close = () => {
    setAsking(false);
    onMenu(false);
  };

  return (
    <div
      className={cn(
        lanternClass,
        'fixed inset-0 h-dvh touch-manipulation overflow-hidden overscroll-none text-white select-none',
      )}
      style={{ backgroundColor: info.surface }}
      lang={locale}
    >
      <main
        ref={area}
        tabIndex={-1}
        aria-label={info.title[locale]}
        className="absolute inset-0 outline-none"
        inert={result !== null}
      >
        <StageLoadingHint value={t.sceneLoading}>{children}</StageLoadingHint>
      </main>
      {counting && <Countdown onDone={onCounted} />}
      {result === null && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between pt-[calc(env(safe-area-inset-top)+0.25rem)] pr-[max(0.5rem,env(safe-area-inset-right))] pl-[max(0.5rem,env(safe-area-inset-left))]">
          <button
            type="button"
            onClick={quit}
            className={cn(textButtonClass, 'pointer-events-auto flex gap-2 no-underline')}
          >
            <X size={20} strokeWidth={3} aria-hidden />
            {t.quit}
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onMenu(true)}
              className={cn(textButtonClass, 'pointer-events-auto flex')}
            >
              {game.realtime ? t.pause : t.rules}
            </button>
            <FullscreenButton lang={locale} className="pointer-events-auto" />
          </div>
        </div>
      )}
      {result}

      <SheetDialog
        open={menuOpen && !asking && !elsewhere}
        onOpenChange={(open) => !open && !asking && !elsewhere && close()}
        title={game.realtime ? t.pause : info.title[locale]}
        locale={locale}
        footer={
          <ActionButton data-autofocus onClick={close}>
            {game.realtime ? t.keepPlaying : t.gotIt}
          </ActionButton>
        }
      >
        {!saved && <p className="mb-4 text-lg leading-snug font-bold">{t.notSaved}</p>}
        <div className={cn('flex gap-5', game.realtime ? 'flex-col-reverse' : 'flex-col')}>
          <RulesText game={game} locale={locale} full />
          <SettingsPanel locale={locale} />
        </div>
      </SheetDialog>
      <SheetDialog
        open={asking && !elsewhere}
        onOpenChange={(open) => !open && !elsewhere && close()}
        title={t.quitTitle}
        locale={locale}
        className="max-w-sm"
        footer={
          <>
            <ActionButton data-autofocus onClick={close}>
              {t.keepPlaying}
            </ActionButton>
            <ActionButton variant="plain" onClick={onQuit}>
              {t.quit}
            </ActionButton>
          </>
        }
      >
        <p className="text-lg leading-snug">{t.quitText}</p>
      </SheetDialog>
      <SheetDialog
        open={elsewhere}
        onOpenChange={(open) => !open && onQuit()}
        title={t.elsewhereTitle}
        locale={locale}
        className="max-w-sm"
        footer={
          <ActionButton data-autofocus onClick={onQuit}>
            {t.crashedButton}
          </ActionButton>
        }
      >
        <p className="text-lg leading-snug">{t.elsewhereText}</p>
      </SheetDialog>
    </div>
  );
}

const COUNT_MS = 500;

function Countdown({ onDone }: { onDone: () => void }) {
  const [left, setLeft] = useState(3);
  useEffect(() => {
    const timer = setTimeout(() => (left > 1 ? setLeft(left - 1) : onDone()), COUNT_MS);
    return () => clearTimeout(timer);
  }, [left, onDone]);
  return (
    <p
      aria-hidden
      className={cn(
        titleOnNightClass,
        'pointer-events-none absolute inset-x-0 top-[38%] z-10 text-center text-7xl leading-none',
      )}
    >
      {left}
    </p>
  );
}
