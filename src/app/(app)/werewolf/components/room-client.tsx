'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { exitFullscreen } from '@/components/game/fullscreen';
import { useWakeLock } from '@/components/game/hooks';
import { looksFor, pixelButtonClass, PixelPanel } from '@/components/pixel';
import type { Result } from '@/util/types';

import { leaveGame } from '../actions';
import type { Dictionary } from '../i18n';
import { toVillageScene } from '../lib/scene';
import type { JoinedView, View } from '../lib/view';
import { DayScreen } from './day';
import { EndScreen } from './end';
import { HunterTurn } from './hunter';
import { JoinForm } from './join-form';
import { Lobby } from './lobby';
import { useI18n } from './locale';
import { MyRoleButton } from './my-role';
import { NightScreen } from './night';
import { RevealScreen } from './reveal';
import { RoomContext, type RoomContextValue } from './room-context';
import { ShortScene, useShortScene } from './short-scene';
import { StageProvider } from './stage';
import { PageShell, Root, storeLastGame } from './ui';
import { useNarration } from './use-narration';
import { VoteResultScreen, VoteScreen } from './vote';

const POLL_MS = 1500;
/** Night and vote wait for single taps, so they poll faster. */
const FAST_POLL_MS = 1000;
/** A tap that came a moment too late. */
const MOVED_ON = ['WRONG_PHASE', 'NOT_PLAYING'];

type RoomState =
  | { kind: 'loading' }
  | { kind: 'gone' }
  | { kind: 'ready'; view: View; clockOffset: number };

function useRoomState(gameId: string) {
  const [state, setState] = useState<RoomState>({ kind: 'loading' });
  const [offline, setOffline] = useState(false);
  const phase = state.kind === 'ready' && state.view.joined ? state.view.game?.phase : undefined;
  const pollMs = phase === 'night' || phase === 'vote' ? FAST_POLL_MS : POLL_MS;
  const stopped = useRef(false);
  const again = useRef(false);
  const loop = useRef<Promise<void> | null>(null);

  const fetchOnce = useCallback(async () => {
    try {
      const res = await fetch(`/werewolf/${encodeURIComponent(gameId)}/state`, {
        cache: 'no-store',
      });
      if (stopped.current) return;
      if (res.status === 404 || res.status === 400) {
        stopped.current = true;
        storeLastGame(null);
        setState({ kind: 'gone' });
        return;
      }
      if (!res.ok) {
        setOffline(true);
        return;
      }
      const view = (await res.json()) as View;
      if (stopped.current) return;
      setOffline(false);
      setState({
        kind: 'ready',
        view,
        clockOffset: view.joined ? view.serverNow - Date.now() : 0,
      });
    } catch {
      if (!stopped.current) setOffline(true);
    }
  }, [gameId]);

  // Requests never overlap: a call during a running request schedules one more round.
  const refresh = useCallback(() => {
    again.current = true;
    if (!loop.current) {
      loop.current = (async () => {
        while (again.current && !stopped.current) {
          again.current = false;
          await fetchOnce();
        }
        loop.current = null;
      })();
    }
    return loop.current;
  }, [fetchOnce]);

  const stop = useCallback(() => {
    stopped.current = true;
  }, []);

  useEffect(() => {
    stopped.current = false;
    void refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      stopped.current = true;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [refresh]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void refresh();
    }, pollMs);
    return () => clearInterval(timer);
  }, [refresh, pollMs]);

  return { state, offline, refresh, stop };
}

export function RoomClient({ gameId }: { gameId: string }) {
  const { locale, t } = useI18n();
  const { state, offline, refresh, stop } = useRoomState(gameId);

  const view = state.kind === 'ready' && state.view.joined ? state.view : null;
  const scene = useMemo(() => view && toVillageScene(view), [view]);

  return (
    <Root lang={locale}>
      <StageProvider scene={scene}>
        {state.kind === 'loading' && <Splash text={t.loading} />}
        {state.kind === 'gone' && <GoneScreen />}
        {state.kind === 'ready' &&
          (state.view.joined ? (
            <JoinedRoom
              gameId={gameId}
              view={state.view}
              clockOffset={state.clockOffset}
              refresh={refresh}
              stop={stop}
            />
          ) : (
            <JoinForm gameId={gameId} view={state.view} onJoined={refresh} />
          ))}
        {offline && (
          <p
            role="status"
            className="fixed inset-x-0 top-0 z-40 bg-[#f4e3bf] px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 text-center text-lg font-bold text-[#36232a]"
          >
            {t.connectionLost}
          </p>
        )}
      </StageProvider>
    </Root>
  );
}

function JoinedRoom({
  gameId,
  view,
  clockOffset,
  refresh,
  stop,
}: {
  gameId: string;
  view: JoinedView;
  clockOffset: number;
  refresh: () => Promise<void>;
  stop: () => void;
}) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);
  const game = view.game;
  const narration = useNarration(view, t, locale);
  // Phones that lock at night miss their turn, and a locked host phone stops the narration.
  useWakeLock();

  useEffect(() => storeLastGame(gameId), [gameId]);

  const screenKey = `${view.status}:${game?.phase}:${game?.round}:${game?.turn?.kind ?? ''}`;
  const [errorKey, setErrorKey] = useState(screenKey);
  if (errorKey !== screenKey) {
    setErrorKey(screenKey);
    setError(null);
  }

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screenKey]);

  const run = useCallback(
    async (fn: () => Promise<Result<unknown>>) => {
      if (busyRef.current) return false;
      busyRef.current = true;
      setBusy(true);
      setError(null);
      try {
        const result = await fn();
        // The game moved on in the meantime, and the refresh below shows where it is.
        if (!result.success && !MOVED_ON.includes(result.error)) setError(result.error);
        return result.success;
      } catch {
        setError('NETWORK');
        return false;
      } finally {
        busyRef.current = false;
        setBusy(false);
        void refresh();
      }
    },
    [refresh],
  );

  const quit = useCallback(async () => {
    stop();
    storeLastGame(null);
    try {
      await leaveGame(gameId);
    } catch {}
    await exitFullscreen();
    router.push('/werewolf');
  }, [gameId, router, stop]);

  const short = useShortScene(view);
  const names = JSON.stringify(view.players.map((p) => p.name));
  const looks = useMemo(() => {
    const seeds = JSON.parse(names) as string[];
    const found = looksFor(seeds);
    return new Map(seeds.map((seed, i) => [seed, found[i]!]));
  }, [names]);

  const value = useMemo<RoomContextValue>(() => {
    const byId = new Map(view.players.map((p) => [p.id, p]));
    return {
      gameId,
      view,
      game,
      t,
      locale,
      clockOffset,
      busy,
      error,
      run,
      refresh,
      player: (id) => (id ? byId.get(id) : undefined),
      name: (id) => (id ? (byId.get(id)?.name ?? '') : ''),
      quit,
      looks,
      roleButton: <MyRoleButton />,
      narration,
    };
  }, [
    gameId,
    view,
    game,
    t,
    locale,
    clockOffset,
    busy,
    error,
    run,
    refresh,
    quit,
    looks,
    narration,
  ]);

  return (
    <RoomContext.Provider value={value}>
      <p className="sr-only" role="status">
        {phaseText(view, t)}
      </p>
      {short.kind ? <ShortScene kind={short.kind} onDone={short.done} /> : renderScreen(view)}
      {narration.blocked && (
        <button
          type="button"
          onClick={narration.unblock}
          className="fixed inset-x-0 bottom-0 z-30 min-h-14 bg-[#f4e3bf] px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-lg font-bold text-[#36232a] focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-current"
        >
          {t.soundBlocked}
        </button>
      )}
    </RoomContext.Provider>
  );
}

/**
 * Announced to screen readers whenever the screen changes. Never names a role, and at night never
 * says whose turn it is, because the phone would say it out loud.
 */
function phaseText(view: JoinedView, t: Dictionary) {
  const game = view.game;
  if (view.status === 'lobby' || !game) return '';
  if (game.turn?.kind === 'hunter') return t.yourTurn;
  switch (game.phase) {
    case 'reveal':
      return t.revealTitle;
    case 'night':
      return t.nightTitle;
    case 'day':
      return t.dayTitle;
    case 'vote':
      return game.vote?.second ? t.secondVoteTitle : t.voteTitle;
    case 'voteResult':
      return t.resultTitle;
    case 'end':
      return game.end ? t.winTitles[game.end.winner] : '';
  }
}

function renderScreen(view: JoinedView) {
  const game = view.game;
  if (view.status === 'lobby' || !game) return <Lobby />;
  if (game.turn?.kind === 'hunter') return <HunterTurn turn={game.turn} />;
  switch (game.phase) {
    case 'reveal':
      return <RevealScreen />;
    case 'night':
      return <NightScreen />;
    case 'day':
      return <DayScreen />;
    case 'vote':
      return <VoteScreen />;
    case 'voteResult':
      return <VoteResultScreen />;
    case 'end':
      return <EndScreen />;
  }
}

function Splash({ text }: { text: string }) {
  return <div className="flex min-h-dvh items-center justify-center text-xl">{text}</div>;
}

function GoneScreen() {
  const { t } = useI18n();
  return (
    <PageShell title={t.gameGoneTitle}>
      <PixelPanel className="flex flex-col gap-3">
        <p className="text-xl leading-snug">{t.gameGoneText}</p>
        <Link href="/werewolf" className={pixelButtonClass()} onClick={() => exitFullscreen()}>
          {t.backToStart}
        </Link>
      </PixelPanel>
    </PageShell>
  );
}
