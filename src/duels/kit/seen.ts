import { drawIds, MAX_SEEN, readAvoid } from './draw';

/**
 * Remembers on this phone which content already came up, so the next games bring something new.
 * Lists under the slug of a game also reach `setup` of its engine: on one phone directly, on two
 * phones from the person who opened the room.
 */
const keyOf = (key: string) => `duels-seen-${key}`;

export function readSeen(key: string): number[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(keyOf(key)) ?? '[]');
    return readAvoid(Array.isArray(list) ? list.slice(-MAX_SEEN) : list);
  } catch {
    return [];
  }
}

export function addSeen(key: string, ids: readonly number[]) {
  const old = readSeen(key).filter((id) => !ids.includes(id));
  try {
    localStorage.setItem(keyOf(key), JSON.stringify([...old, ...ids].slice(-MAX_SEEN)));
  } catch {
    // Without storage content may come up again. That is fine.
  }
}

/** The seen ids for a move, oldest first. */
export function avoidList(key: string, among?: (id: number) => boolean): number[] {
  const seen = readSeen(key);
  return among ? seen.filter(among) : seen;
}

/** Suggestions a board draws itself, as places in a list. Marks them as seen right away. */
export function drawIdeas(key: string, total: number, count: number): number[] {
  const all = Array.from({ length: total }, (_, id) => id);
  const ids = drawIds(Math.random, all, count, readSeen(key));
  addSeen(key, ids);
  return ids;
}
