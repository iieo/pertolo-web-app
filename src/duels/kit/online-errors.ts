/** Thrown action calls are connection problems, or a page that is older than the server. */
export function errorKeyOrNetwork(error: unknown): string {
  const isOnline = typeof navigator === 'undefined' || navigator.onLine;
  if (isOnline && error instanceof Error && /server action/i.test(error.message)) {
    return 'OUTDATED';
  }
  return 'NETWORK';
}
