/**
 * A random value for joining a room, made before the first try. If the answer gets lost, the next
 * try sends it again and the server recognises this phone, see `joinRoom`. Kept for the tab, so a
 * reload works too.
 */
const keyOf = (code: string) => `duel-claim-${code}`;
const memory = new Map<string, string>();

function stored(code: string): string | null {
  try {
    return sessionStorage.getItem(keyOf(code)) ?? memory.get(code) ?? null;
  } catch {
    return memory.get(code) ?? null;
  }
}

export function hasClaim(code: string): boolean {
  return stored(code) !== null;
}

export function readClaim(code: string): string {
  const old = stored(code);
  if (old) return old;
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const claim = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  memory.set(code, claim);
  try {
    sessionStorage.setItem(keyOf(code), claim);
  } catch {
    // Without storage only a reload loses it.
  }
  return claim;
}

export function dropClaim(code: string) {
  memory.delete(code);
  try {
    sessionStorage.removeItem(keyOf(code));
  } catch {
    // Nothing was stored then.
  }
}
