import { useEffect, useLayoutEffect, useRef } from 'react';

import type { PlayProps } from './define';

/**
 * For games that keep their world outside of React. The kit calls `read` when it has to save: pause,
 * quit, reload, app in the background. Return plain JSON that fits the schema of the run.
 */
export function useSnapshot<Run>(
  { registerSnapshot }: Pick<PlayProps<never, Run>, 'registerSnapshot'>,
  read: () => Run,
): void {
  const latest = useRef(read);
  useEffect(() => {
    latest.current = read;
  });
  useEffect(() => {
    registerSnapshot(() => latest.current());
    return () => registerSnapshot(null);
  }, [registerSnapshot]);
}

/**
 * Saves when the game goes away without a word, for example with the back button inside the app. A
 * layout effect, because those are cleaned up before `useSnapshot` takes its reader away.
 */
export function useSaveOnLeave(save: () => void): void {
  const latest = useRef(save);
  useLayoutEffect(() => {
    latest.current = save;
  });
  useLayoutEffect(() => () => latest.current(), []);
}
