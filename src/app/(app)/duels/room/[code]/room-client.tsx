'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import { errorKeyOrNetwork } from '@/duels/kit/online-errors';
import { useLocale } from '@/duels/kit/locale';
import { readSeen } from '@/duels/kit/seen';
import type { JoinedRoom } from '@/duels/server/room-view';
import type { Result } from '@/util/types';

import { leaveRoom, playMove, requestRematch } from '../actions';
import { GAME_CLIENTS } from './game-clients';
import { GoneScreen, JoinScreen, LoadingScreen, WaitingScreen } from './lobby';
import { useRoom } from './use-room';

const ERROR_MS = 3500;

export function RoomClient({ code }: { code: string }) {
  const locale = useLocale();
  const router = useRouter();
  const { state, connectionLost, accept, refresh, clock } = useRoom(code);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{ key: string } | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), ERROR_MS);
    return () => clearTimeout(timer);
  }, [error]);

  const run = useCallback(
    async (action: () => Promise<Result<JoinedRoom>>) => {
      if (busy.current) return;
      busy.current = true;
      setPending(true);
      setError(null);
      try {
        const result = await action();
        if (result.success) accept(result.data);
        else {
          setError({ key: result.error });
          refresh();
        }
      } catch (thrown) {
        setError({ key: errorKeyOrNetwork(thrown) });
        refresh();
      } finally {
        busy.current = false;
        setPending(false);
      }
    },
    [accept, refresh],
  );

  const quit = () => {
    void leaveRoom(code).catch(() => {});
    router.push('/duels');
  };

  if (state.kind === 'loading') {
    return <LoadingScreen locale={locale} connectionLost={connectionLost} />;
  }
  if (state.kind === 'gone') return <GoneScreen locale={locale} />;
  if (state.kind === 'visitor') {
    return <JoinScreen locale={locale} room={state.room} onJoined={refresh} />;
  }

  const { room } = state;
  const [host, guest] = room.names;
  if (guest === null) {
    return (
      <WaitingScreen
        locale={locale}
        code={room.code}
        slug={room.slug}
        connectionLost={connectionLost}
        onQuit={quit}
      />
    );
  }

  const Game = GAME_CLIENTS[room.slug];
  return (
    <Game
      room={{
        room: { ...room, names: [host, guest] },
        pending,
        error: error?.key ?? null,
        connectionLost,
        clock,
        onMove: (move) => void run(() => playMove(code, room.version, move)),
        onRematch: () =>
          void run(() => requestRematch(code, room.seat === 0 ? readSeen(room.slug) : [])),
        onQuit: quit,
      }}
    />
  );
}
