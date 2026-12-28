import { useState } from 'react';

import { useHold } from './board-signals';

/**
 * Both look at a solution before the game goes on. On one phone one tap is enough. On two phones the
 * other person may already have tapped, so the solution stays here until it was closed here.
 *
 * `solution` is the number of the last solved round, `showing` says the engine is still showing it,
 * `busy` that this person already did something in the round after it.
 */
export function useReview({
  mode,
  solution,
  showing,
  busy,
  onNext,
}: {
  mode: 'local' | 'online';
  solution: number | null;
  showing: boolean;
  busy: boolean;
  onNext: (round: number) => void;
}): { open: boolean; close: () => void } {
  const [closed, setClosed] = useState(() =>
    solution === null ? -1 : showing || !busy ? solution - 1 : solution,
  );
  const open = solution !== null && (showing || (mode === 'online' && !busy && solution > closed));
  // The other person is already one round ahead. Status and scores wait for this person too.
  useHold(open && !showing, null);
  return {
    open,
    close: () => {
      if (solution === null) return;
      setClosed(solution);
      if (showing) onNext(solution);
    },
  };
}
