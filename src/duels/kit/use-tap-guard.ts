import { useEffect, useState } from 'react';

const GUARD_MS = 400;

/**
 * False for a moment after a new screen appeared under the finger, so a double tap does not choose
 * something there. Give the component a `key` per question.
 */
export function useTapGuard(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), GUARD_MS);
    return () => clearTimeout(timer);
  }, []);
  return ready;
}
