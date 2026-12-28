'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { duelInfo } from '../catalog';
import { addToSeries, applyMove, expireDue } from '../core';
import { otherSeat, type EngineContext, type Locale, type Seat } from '../types';
import { BoardSignals, useBoardSignals } from './board-signals';
import { Cover } from './cover';
import type { DuelClient } from './define';
import { BoardGuard, DuelShell } from './duel-shell';
import { KIT_TEXTS } from './i18n';
import type { LocalSession, LocalStore } from './local-store';
import { NextButton } from './next-button';
import { ResultPanel, resultTitle } from './result-panel';
import { readSeen } from './seen';
import { errorText, statusText } from './status';
import { ActionButton } from './ui';
import { useError, useErrorLine } from './use-error';
import { useVeil } from './use-veil';

/**
 * A second tap right after a turn change was meant for the turn before. Handover games do not need
 * this, there the cover comes between two turns.
 */
const TURN_LOCK_MS = 300;

/** Playing time that stands still while the page is hidden, covered or shows the rules. */
function useLocalClock(store: LocalStore, start: number, running: boolean) {
  const clock = useRef({ base: start, since: null as number | null });

  const now = useCallback(() => {
    const { base, since } = clock.current;
    return since === null ? base : base + (Date.now() - since);
  }, []);

  useEffect(() => {
    const pause = () => {
      clock.current = { base: now(), since: null };
      store.saveClock(clock.current.base);
    };
    const update = () => {
      const run = running && document.visibilityState === 'visible';
      if (!run) pause();
      else if (clock.current.since === null) {
        clock.current = { base: clock.current.base, since: Date.now() };
      }
    };
    update();
    document.addEventListener('visibilitychange', update);
    window.addEventListener('pagehide', pause);
    return () => {
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('pagehide', pause);
      pause();
    };
  }, [now, running, store]);

  return now;
}

/** One phone, two people. Runs the engine right here. */
export function LocalMatch({
  game,
  session,
  store,
  locale,
  focusFirst,
  onLeave,
}: {
  game: DuelClient;
  session: LocalSession;
  store: LocalStore;
  locale: Locale;
  /** The start button was just pressed, so the focus needs a new place. */
  focusFirst: boolean;
  onLeave: () => void;
}) {
  const t = KIT_TEXTS[locale];
  const { engine, Board } = game;
  const info = duelInfo(game.slug);
  const { state, names, acting } = session;

  /** Who is known to look at the screen. Only matters in handover games. */
  const [viewer, setViewer] = useState<Seat | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const { error, showError, clearError } = useError();
  const message = useErrorLine(error);
  const turnChangedAt = useRef(0);

  const active = engine.active(state);
  const result = engine.result(state);
  const secret = info.privacy === 'handover' && !info.sharedScreen;
  const covered = secret && !result && viewer === null;
  const reviewing = secret && !result && viewer !== null && viewer !== acting;
  const seat = secret ? (viewer ?? acting) : info.sharedScreen ? 0 : acting;

  const [veiled, liftVeil] = useVeil(secret && !result && viewer !== null);

  const playing = !covered && !reviewing && !result;
  const running = playing && !rulesOpen && !veiled;
  const clock = useLocalClock(store, session.clock, running);
  // Covers, the start button and "Revanche" take the focused button away with them.
  const statusLine = useRef<HTMLParagraphElement>(null);
  const screen = covered || veiled ? null : result ? 'over' : 'play';
  const screenBefore = useRef(focusFirst ? null : screen);
  useEffect(() => {
    if (screen && screen !== screenBefore.current && document.activeElement === document.body) {
      statusLine.current?.focus({ preventScroll: true });
    }
    screenBefore.current = screen;
  }, [screen]);

  const context = useCallback(
    (): EngineContext => ({ random: Math.random, now: clock() }),
    [clock],
  );

  const commit = useCallback(
    (current: LocalSession, next: unknown, mover: Seat) => {
      const nowActive = engine.active(next);
      const nextActing = nowActive.includes(mover) ? mover : (nowActive[0] ?? mover);
      const over = engine.result(next);
      if (nextActing !== current.acting && !secret) turnChangedAt.current = performance.now();
      if (secret && !over && nextActing !== mover) {
        if (game.skipReview?.(engine.view(next, mover), mover)) setViewer(null);
      }
      store.set({
        ...current,
        state: next,
        acting: nextActing,
        clock: clock(),
        series: over ? addToSeries(current.series, over) : current.series,
      });
    },
    [clock, engine, game, secret, store],
  );

  const onMove = useCallback(
    (move: unknown, as?: Seat) => {
      const current = store.get();
      if (!current || !running) return;
      const mover = info.sharedScreen ? (as ?? 0) : current.acting;
      if (
        !info.sharedScreen &&
        performance.now() - turnChangedAt.current < TURN_LOCK_MS &&
        turnChangedAt.current > 0
      ) {
        return;
      }
      const applied = applyMove(engine, current.state, mover, move, context());
      if (!applied.ok) {
        showError(errorText(game, locale, applied.error));
        return;
      }
      clearError();
      commit(current, applied.state, mover);
    },
    [
      clearError,
      commit,
      context,
      engine,
      game,
      info.sharedScreen,
      locale,
      running,
      showError,
      store,
    ],
  );

  const deadline = result ? null : (engine.deadline?.(state) ?? null);
  useEffect(() => {
    if (deadline === null || !running) return;
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      const current = store.get();
      if (!current) return;
      const next = expireDue(engine, current.state, context());
      if (next !== current.state) commit(current, next, current.acting);
      else timer = setTimeout(check, Math.max(50, deadline - clock()));
    };
    timer = setTimeout(check, Math.max(0, deadline - clock()));
    return () => clearTimeout(timer);
  }, [clock, commit, context, deadline, engine, running, store]);

  const { shown, spoken, signals } = useBoardSignals(session, session);
  const view = useMemo(() => engine.view(state, seat), [engine, seat, state]);
  const views = useMemo(
    () =>
      info.sharedScreen ? ([engine.view(state, 0), engine.view(state, 1)] as const) : undefined,
    [engine, info.sharedScreen, state],
  );

  const rematch = () => {
    const starter = otherSeat(session.starter);
    const next = engine.setup(session.options, starter, context(), readSeen(game.slug));
    if (!secret) turnChangedAt.current = performance.now();
    setViewer(null);
    store.set({
      ...session,
      starter,
      state: next,
      acting: engine.active(next).includes(starter) ? starter : (engine.active(next)[0] ?? starter),
      clock: clock(),
    });
  };

  if (covered) {
    return (
      <Cover
        key={acting}
        seat={acting}
        name={names[acting]}
        locale={locale}
        onReady={() => setViewer(acting)}
      />
    );
  }

  // Behind the rules or the veil a secret board stays as it is, it may hold a half typed word.
  const isActive = (secret ? playing : running) && (info.sharedScreen || active.includes(seat));
  const around = shown === session ? null : shown;
  const shownResult = around ? engine.result(around.state) : result;
  const shownActive = info.sharedScreen
    ? engine.active(shown.state)
    : [around ? around.acting : acting];
  const shownSeat = around && !secret && !info.sharedScreen ? around.acting : seat;
  const args = {
    view: around ? engine.view(around.state, shownSeat) : view,
    seat: shownSeat,
    isActive: isActive && !around,
    names,
    locale,
    mode: 'local' as const,
  };

  const status = shownResult
    ? resultTitle(shownResult, names, locale, null)
    : statusText(game, args, shownActive);

  let panel: React.ReactNode = null;
  if (shownResult) {
    panel = (
      <ResultPanel
        result={shownResult}
        names={names}
        series={shown.series}
        locale={locale}
        me={null}
        detail={game.resultDetail?.({ ...args, result: shownResult })}
        onRematch={rematch}
        onLeave={onLeave}
      />
    );
  } else if (reviewing) {
    panel = (
      <NextButton className="w-full" onClick={() => setViewer(null)}>
        {t.passTo(names[acting])}
      </NextButton>
    );
  } else if (info.passAnytime && !result && active.length === 2) {
    panel = (
      <ActionButton
        variant="plain"
        className="w-full"
        onClick={() => {
          setViewer(null);
          store.set({ ...session, acting: otherSeat(acting), clock: clock() });
        }}
      >
        {t.passTo(names[otherSeat(acting)])}
      </ActionButton>
    );
  }

  return (
    <>
      <div inert={veiled}>
        <DuelShell
          game={game}
          locale={locale}
          names={names}
          active={shownResult ? [] : shownActive}
          scores={game.scores?.(args.view) ?? null}
          status={message.visible ?? status}
          statusRef={statusLine}
          onBoardTap={message.onTap}
          quitText={t.quitLocal}
          onQuit={onLeave}
          onRulesOpenChange={setRulesOpen}
          spoken={message.spoken ?? spoken}
          hideStatus={shownResult !== null && message.visible === null}
          panel={panel}
        >
          <BoardSignals value={signals}>
            <BoardGuard locale={locale} onReset={onLeave}>
              <Board
                view={view}
                seat={seat}
                isActive={isActive}
                names={names}
                locale={locale}
                mode="local"
                onMove={onMove}
                pending={false}
                clock={clock}
                views={views}
              />
            </BoardGuard>
          </BoardSignals>
        </DuelShell>
      </div>
      {veiled && <Cover seat={seat} name={names[seat]} locale={locale} onReady={liftVeil} />}
    </>
  );
}
