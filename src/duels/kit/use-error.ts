import { useCallback, useEffect, useState } from 'react';

const SHOW_MS = 3500;

/** A short message that goes away by itself. */
export function useError() {
  const [error, setError] = useState<{ text: string } | null>(null);
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(null), SHOW_MS);
    return () => clearTimeout(timer);
  }, [error]);
  const showError = useCallback((text: string) => setError({ text }), []);
  const clearError = useCallback(() => setError(null), []);
  return { error, showError, clearError };
}

/**
 * The next tap that does something puts the normal status line back. Screen readers keep the message
 * until its time is over, otherwise it would be cut off in the middle of the sentence. `error` is a
 * new value for every message, or null in between.
 */
export function useErrorLine(error: { text: string } | string | null) {
  const [seen, setSeen] = useState<typeof error>(null);
  if (seen !== null && error === null) setSeen(null);
  const text = typeof error === 'object' ? (error?.text ?? null) : error;
  return {
    /** Instead of the status line, null once it has been seen. */
    visible: seen === error ? null : text,
    /** Read out instead of the status line while it is not null. */
    spoken: text,
    /** For the click in the capture phase, so a message this very click causes comes after it. */
    onTap: (e: React.MouseEvent) => {
      const control = (e.target as Element).closest('button, a, input, [role="button"]');
      if (control && control.getAttribute('aria-disabled') !== 'true') setSeen(error);
    },
  };
}
