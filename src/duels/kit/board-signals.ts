import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';

/** A scene that got stuck must not keep the result back for good. */
const HOLD_LIMIT_MS = 8000;

export interface Signals {
  hold: (limit: number | null) => () => void;
  speak: (text: string | null) => void;
}

const nothing = () => {};

/** The hosts put it around the board. */
export const BoardSignals = createContext<Signals>({ hold: () => nothing, speak: nothing });

/**
 * For boards: as long as `busy`, the names, scores, status line and result around the board stay as
 * they were before the last move. Usually `useHold(playing)` with `playing` from `usePlayback`.
 * `busy` has to be true in the first render with the new view. `limit` null holds without an end.
 */
export function useHold(busy: boolean, limit: number | null = HOLD_LIMIT_MS): void {
  const { hold } = useContext(BoardSignals);
  useLayoutEffect(() => (busy ? hold(limit) : undefined), [busy, hold, limit]);
}

/**
 * For boards: what screen readers hear instead of the status line while it is not null, for example
 * where a wall would stand. The visible line stays, and there is still only one live region.
 */
export function useSpoken(text: string | null): void {
  const { speak } = useContext(BoardSignals);
  useEffect(() => speak(text), [speak, text]);
  useEffect(() => () => speak(null), [speak]);
}

/** For the hosts. `shown` is what belongs around the board, `key` changes with every move. */
export function useBoardSignals<T>(
  now: T,
  key: unknown,
): { shown: T; spoken: string | null; signals: Signals } {
  const [state, setState] = useState({ key, value: now, before: now, holds: 0 });
  const [spoken, speak] = useState<string | null>(null);

  let current = state;
  if (state.key !== key) {
    const before = state.holds > 0 ? state.before : state.value;
    current = { ...state, key, value: now, before };
    setState(current);
  }

  const hold = useCallback((limit: number | null) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let open = true;
    setState((old) => ({ ...old, holds: old.holds + 1 }));
    const release = () => {
      if (!open) return;
      open = false;
      clearTimeout(timer);
      setState((old) => {
        const holds = old.holds - 1;
        return { ...old, holds, before: holds > 0 ? old.before : old.value };
      });
    };
    if (limit !== null) timer = setTimeout(release, limit);
    return release;
  }, []);
  const signals = useMemo(() => ({ hold, speak }), [hold]);

  return { shown: current.holds > 0 ? current.before : now, spoken, signals };
}
