import { type RefObject, useEffect, useRef } from 'react';

import { useSound } from '../sound';
import { usePlayback } from '../use-animation';
import { type Knock, knock } from './sound';

/** Time to look at the end of a shot before the turn goes on. */
const HOLD_MS = 650;
const RETRY_MS = 1200;

/**
 * Replays a shot and then settles it. Engines of shot games keep the outcome apart (`settled` is
 * false) until the board has shown it, so that turn, score and result never run ahead of the ball.
 */
export function useShot({
  shotId,
  duration,
  knocks,
  settled,
  isActive,
  sending,
  onSettle,
}: {
  shotId: number;
  duration: number;
  /** In the order of time. */
  knocks: readonly Knock[];
  settled: boolean;
  isActive: boolean;
  sending: boolean;
  onSettle: () => void;
}): { playing: boolean; skip: () => void; time: RefObject<number> } {
  const time = useRef(0);
  const sound = useSound();
  const { playing, skip } = usePlayback({
    playKey: shotId,
    duration,
    onFrame: (now) => {
      const before = now < time.current ? -1 : time.current;
      time.current = now;
      if (now - before > 0.25) return;
      let left = 3;
      for (const k of knocks) {
        if (k.time <= before || k.time > now || left === 0) continue;
        knock(sound, k.kind, k.strength);
        left--;
      }
    },
    onDone: () => {
      time.current = 0;
    },
  });

  const latest = useRef(onSettle);
  useEffect(() => {
    latest.current = onSettle;
  });
  const due = !settled && isActive && !playing && !sending;
  useEffect(() => {
    if (!due) return;
    let timer = setTimeout(function send() {
      latest.current();
      timer = setTimeout(send, RETRY_MS);
    }, HOLD_MS);
    return () => clearTimeout(timer);
  }, [due]);

  return { playing, skip, time };
}
