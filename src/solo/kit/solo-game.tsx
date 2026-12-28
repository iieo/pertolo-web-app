'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { exitFullscreen } from '@/components/game/fullscreen';
import { ActionButton } from '@/duels/kit/ui';

import type { Locale } from '../types';
import { dayKey } from './daily';
import type { SoloGame as Game, SoloResult } from './define';
import { Guard, Notice } from './guard';
import { KIT_TEXTS } from './i18n';
import { freshSeed } from './random';
import { type FinishedRun, ResultPanel } from './result-panel';
import {
  claimRun,
  ownsPlace,
  placeOf,
  type SaveData,
  savedRun,
  type SaveStore,
  saveStoreFor,
  withoutRun,
  withRun,
} from './save';
import { playSound, useCalm, useLocale } from './settings';
import { SoloShell } from './shell';
import { BrokenStart, StartScreen } from './start-screen';
import { useSaveOnLeave } from './use-snapshot';

type Store = SaveStore<unknown, unknown>;
type Data = SaveData<unknown, unknown>;

/** Entry point of every solo game: start screen, game, result. */
export function SoloGame({ game }: { game: Game }) {
  const locale = useLocale();
  const store = saveStoreFor(game.slug, game.save);
  const data = useSyncExternalStore(store.subscribe, store.get, store.initial);
  const saved = useSyncExternalStore(store.subscribe, store.isSaved, () => true);
  const [session, setSession] = useState<{ id: string; run: unknown } | null>(null);
  const [returned, setReturned] = useState(false);

  const begin = useCallback(
    (pick: (data: Data) => unknown) => {
      window.scrollTo(0, 0);
      const id = `${Date.now().toString(36)}-${freshSeed().toString(36)}`;
      let run: unknown;
      store.update((old) => {
        run = pick(old);
        return game.keepRun === false ? old : claimRun(game.save, old, run, id);
      });
      setSession({ id, run });
    },
    [game, store],
  );
  const start = useCallback((run: unknown) => begin(() => run), [begin]);
  const open = useCallback(
    (run: unknown) => begin((old) => savedRun(game.save, old, run) ?? run),
    [begin, game],
  );
  const makeRun = useCallback(
    () =>
      game.newRun({
        progress: store.get().progress,
        seed: freshSeed(),
        today: dayKey(),
        locale,
      }),
    [game, locale, store],
  );
  const onProgress = useCallback(
    (change: (old: unknown) => unknown) =>
      store.update((old) => ({ ...old, progress: change(old.progress) })),
    [store],
  );

  if (!session) {
    return (
      <Guard
        fallback={(retry) => (
          <BrokenStart
            locale={locale}
            onRetry={retry}
            onReset={() => {
              store.reset();
              retry();
            }}
          />
        )}
      >
        <StartScreen
          game={game}
          locale={locale}
          data={data}
          saved={saved}
          returned={returned}
          onProgress={onProgress}
          makeRun={makeRun}
          onOpen={open}
          onStart={start}
        />
      </Guard>
    );
  }
  return (
    <Session
      key={session.id}
      game={game}
      locale={locale}
      store={store}
      id={session.id}
      data={data}
      saved={saved}
      first={session.run}
      makeRun={makeRun}
      onOpen={open}
      onLeave={() => {
        void exitFullscreen();
        window.scrollTo(0, 0);
        setReturned(true);
        setSession(null);
      }}
    />
  );
}

function Session({
  game,
  locale,
  store,
  id,
  data,
  saved,
  first,
  makeRun,
  onOpen,
  onLeave,
}: {
  game: Game;
  locale: Locale;
  store: Store;
  id: string;
  data: Data;
  saved: boolean;
  first: unknown;
  makeRun: () => unknown;
  onOpen: (run: unknown) => void;
  onLeave: () => void;
}) {
  const calm = useCalm();
  const [run, setRunState] = useState(first);
  const [menuOpen, setMenuOpen] = useState(false);
  const [finished, setFinished] = useState<FinishedRun | null>(null);
  const [shown, setShown] = useState(false);
  const latest = useRef(first);
  const over = useRef(false);
  const snapshot = useRef<(() => unknown) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const { Play, keepRun = true, realtime = false } = game;
  const counts = realtime && game.countdown === true;
  const [counting, setCounting] = useState(() => counts && (game.save.isBegun?.(first) ?? false));

  // Fixed for the whole session, the name must not change while a run is played.
  const [place] = useState(() => placeOf(game.save, first));
  const mine = useCallback(
    (now: Data) => !keepRun || ownsPlace(now, place, id),
    [id, keepRun, place],
  );
  const elsewhere = finished === null && !mine(data);
  const saveRun = useCallback(
    (value: unknown) => {
      if (keepRun) store.update((old) => (mine(old) ? withRun(game.save, old, value) : old));
    },
    [game, keepRun, mine, store],
  );
  const setProgress = useCallback(
    (change: (old: unknown) => unknown) =>
      // A run that goes on in another tab must not pay out twice.
      store.update((old) =>
        over.current || mine(old) ? { ...old, progress: change(old.progress) } : old,
      ),
    [mine, store],
  );

  const setRun = useCallback(
    (next: unknown) => {
      const value =
        typeof next === 'function' ? (next as (old: unknown) => unknown)(latest.current) : next;
      latest.current = value;
      setRunState(value);
      if (!over.current) saveRun(value);
    },
    [saveRun],
  );

  const flush = useCallback(() => {
    if (!snapshot.current || !keepRun || over.current) return;
    const value = snapshot.current();
    latest.current = value;
    saveRun(value);
  }, [keepRun, saveRun]);

  const openMenu = useCallback(
    (open: boolean) => {
      if (open) flush();
      setMenuOpen(open);
      setCounting(counts && !open && !over.current);
    },
    [counts, flush],
  );

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState !== 'hidden') return;
      if (realtime && !over.current) openMenu(true);
      else flush();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
      clearTimeout(timer.current);
    };
  }, [flush, openMenu, realtime]);
  useSaveOnLeave(flush);

  const finish = useCallback(
    (result: SoloResult<unknown>, delay = 0) => {
      if (over.current) return;
      const board = result.board ?? 'main';
      const { score } = result;
      let before: number | undefined;
      let isBest = false;
      store.update((old) => {
        if (!mine(old)) return old;
        over.current = true;
        before = old.best[board];
        isBest =
          score !== undefined &&
          game.score !== undefined &&
          (before === undefined ||
            (game.score.better === 'high' ? score > before : score < before));
        return {
          ...(keepRun ? withoutRun(game.save, old, place) : old),
          plays: old.plays + 1,
          best: isBest ? { ...old.best, [board]: score! } : old.best,
        };
      });
      if (!over.current) return;
      if (result.outcome) playSound(result.outcome === 'won' ? 'win' : 'bad');
      setFinished({ result, before, isBest });
      if (delay > 0) timer.current = setTimeout(() => setShown(true), delay);
      else setShown(true);
    },
    [game, keepRun, mine, place, store],
  );

  const stopCounting = useCallback(() => setCounting(false), []);
  const pause = useCallback(() => openMenu(true), [openMenu]);
  const registerSnapshot = useCallback((read: (() => unknown) | null) => {
    snapshot.current = read;
  }, []);

  const again = finished?.result.again;
  const playAgain = () => {
    if (again === undefined) return onOpen(makeRun());
    onOpen(typeof again === 'function' ? again({ seed: freshSeed(), today: dayKey() }) : again);
  };
  const next = finished?.result.next;
  const t = KIT_TEXTS[locale];

  return (
    <SoloShell
      game={game}
      locale={locale}
      menuOpen={menuOpen && !shown}
      elsewhere={elsewhere}
      saved={saved}
      onMenu={openMenu}
      over={finished !== null}
      counting={counting && finished === null && !elsewhere}
      onCounted={stopCounting}
      onQuit={() => {
        flush();
        onLeave();
      }}
      result={
        finished && shown ? (
          <ResultPanel
            game={game}
            finished={finished}
            locale={locale}
            onAgain={again === null ? null : playAgain}
            onNext={next ? () => onOpen(next.run) : null}
            onLeave={onLeave}
          />
        ) : null
      }
    >
      <Guard
        fallback={() => (
          <Notice as="h2" title={t.crashedTitle} text={t.crashedText}>
            <ActionButton
              onClick={() => {
                store.update((old) => (mine(old) ? withoutRun(game.save, old, place) : old));
                onLeave();
              }}
            >
              {t.crashedButton}
            </ActionButton>
          </Notice>
        )}
      >
        <Play
          locale={locale}
          run={run}
          setRun={setRun}
          progress={data.progress}
          setProgress={setProgress}
          paused={menuOpen || shown || elsewhere || (counting && finished === null)}
          calm={calm}
          finish={finish}
          pause={pause}
          registerSnapshot={registerSnapshot}
        />
      </Guard>
    </SoloShell>
  );
}
