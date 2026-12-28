'use client';

import { useState, useSyncExternalStore } from 'react';

import { EMPTY_SERIES, engineVersion } from '../core';
import type { DuelOptions, Seat } from '../types';
import type { DuelClient } from './define';
import { DuelSetup } from './duel-setup';
import { LocalMatch } from './local-match';
import { localStoreFor } from './local-store';
import { useLocale } from './locale';
import { type OnlineRoom, OnlineMatch } from './online-match';
import { readSeen } from './seen';

export interface DuelGameProps {
  /** Set by the room page. Without it the game runs on this phone. */
  room?: OnlineRoom;
}

/** Entry point of every game: setup and game on one phone, or the match inside an online room. */
export function DuelGame({ game, room }: DuelGameProps & { game: DuelClient }) {
  return room ? <OnlineMatch game={game} room={room} /> : <LocalGame game={game} />;
}

function LocalGame({ game }: { game: DuelClient }) {
  const locale = useLocale();
  const { engine } = game;
  const store = localStoreFor(game.slug, engine);
  const session = useSyncExternalStore(store.subscribe, store.get, () => null);

  /** Somebody started or left a game here, so the focus was on a button that is gone. */
  const [moved, setMoved] = useState(false);

  const start = (names: readonly [string, string], options: DuelOptions) => {
    const starter: Seat = Math.random() < 0.5 ? 0 : 1;
    const now = Date.now();
    const state = engine.setup(options, starter, { random: Math.random, now }, readSeen(game.slug));
    const active = engine.active(state);
    window.scrollTo(0, 0);
    setMoved(true);
    store.set({
      v: 1,
      engine: engineVersion(engine),
      names,
      options,
      starter,
      series: EMPTY_SERIES,
      state,
      acting: active.includes(starter) ? starter : (active[0] ?? starter),
      clock: now,
    });
  };

  if (!session) {
    return <DuelSetup game={game} locale={locale} focusFirst={moved} onStart={start} />;
  }
  return (
    <LocalMatch
      game={game}
      session={session}
      store={store}
      locale={locale}
      focusFirst={moved}
      onLeave={() => {
        setMoved(true);
        store.set(null);
      }}
    />
  );
}
