/**
 * Logs what failed without the values. Database errors carry the whole query with its parameters,
 * and those contain the tokens and the state of a running game.
 */
export function logWerewolfError(where: string, error: unknown) {
  const cause = error instanceof Error && error.cause instanceof Error ? error.cause : error;
  const text =
    cause instanceof Error ? `${cause.name}: ${cause.message.split('\n')[0]?.slice(0, 200)}` : '';
  console.error(`[werewolf] ${where} failed`, text);
}
