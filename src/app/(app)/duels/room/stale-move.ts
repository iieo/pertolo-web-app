/** What the kit says when a move does not fit. Games have their own keys for everything else. */
const NO_LONGER_FITS = ['NOT_YOUR_TURN', 'INVALID_MOVE', 'GAME_OVER'];

/**
 * True when a refused move only came too late: the phone showed an older room, and something has
 * happened there since. Then the current room is the answer, not an error.
 */
export function cameTooLate(shown: number, current: number, error: string): boolean {
  return shown < current && NO_LONGER_FITS.includes(error);
}
