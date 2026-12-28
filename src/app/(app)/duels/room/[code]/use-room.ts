import { useCallback, useEffect, useRef, useState } from 'react';

import type { JoinedRoom, RoomResponse, VisitorRoom } from '@/duels/server/room-view';

const FAST_MS = 1500;
/** While it is only the own turn, nothing but the presence of the other person can change. */
const OWN_TURN_MS = 4000;
const IDLE_MS = 5000;
const IDLE_AFTER_MS = 3 * 60_000;

export type RoomState =
  | { kind: 'loading' }
  | { kind: 'gone' }
  | { kind: 'visitor'; room: VisitorRoom }
  | { kind: 'joined'; room: JoinedRoom };

function pollDelay(state: RoomState, changedAt: number) {
  if (Date.now() - changedAt > IDLE_AFTER_MS) return IDLE_MS;
  if (state.kind !== 'joined') return FAST_MS;
  const { active, seat, result } = state.room;
  return !result && active.length === 1 && active[0] === seat ? OWN_TURN_MS : FAST_MS;
}

/** Keeps the room up to date by polling. Stops while the page is hidden. */
export function useRoom(code: string) {
  const [state, setState] = useState<RoomState>({ kind: 'loading' });
  const [connectionLost, setConnectionLost] = useState(false);
  const latest = useRef<RoomState>(state);
  const clockOffset = useRef(0);
  const changedAt = useRef(0);
  const poll = useRef<() => void>(() => {});

  const apply = useCallback((next: RoomState) => {
    latest.current = next;
    changedAt.current = Date.now();
    setState(next);
  }, []);

  const accept = useCallback(
    (room: RoomResponse) => {
      setConnectionLost(false);
      if (room.joined) clockOffset.current = room.serverNow - Date.now();
      const { current } = latest;
      if ('unchanged' in room) {
        if (current.kind === 'joined' && current.room.away !== room.away) {
          latest.current = { kind: 'joined', room: { ...current.room, away: room.away } };
          setState(latest.current);
        }
        return;
      }
      if (!room.joined) {
        if (current.kind !== 'visitor' || current.room.version !== room.version) {
          apply({ kind: 'visitor', room });
        }
        return;
      }
      // An answer that was overtaken by a newer one is dropped.
      if (current.kind === 'joined' && room.version < current.room.version) return;
      apply({ kind: 'joined', room });
    },
    [apply],
  );

  useEffect(() => {
    let stopped = false;
    let running = false;
    let again = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const load = async () => {
      if (stopped) return;
      if (running) {
        again = true;
        return;
      }
      clearTimeout(timer);
      running = true;
      try {
        const { current } = latest;
        const since = current.kind === 'joined' ? `?since=${current.room.version}` : '';
        const response = await fetch(`/duels/room/${encodeURIComponent(code)}/state${since}`, {
          cache: 'no-store',
          signal: AbortSignal.timeout(10_000),
        });
        if (stopped) return;
        if (response.status === 404 || response.status === 400) {
          stopped = true;
          apply({ kind: 'gone' });
          return;
        }
        if (response.ok) accept((await response.json()) as RoomResponse);
        else setConnectionLost(true);
      } catch {
        if (!stopped) setConnectionLost(true);
      } finally {
        running = false;
        if (!stopped) {
          if (again) {
            again = false;
            void load();
          } else if (document.visibilityState === 'visible') {
            timer = setTimeout(load, pollDelay(latest.current, changedAt.current));
          }
        }
      }
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') void load();
      else clearTimeout(timer);
    };
    poll.current = load;
    changedAt.current = Date.now();
    void load();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
    };
  }, [accept, apply, code]);

  const refresh = useCallback(() => poll.current(), []);
  const clock = useCallback(() => Date.now() + clockOffset.current, []);

  return { state, connectionLost, accept, refresh, clock };
}
