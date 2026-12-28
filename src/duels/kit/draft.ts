import type { DuelSlug } from '../catalog';

/**
 * Text that was typed but not sent yet. Kept for this tab only, so it survives a reload. One draft
 * per game. `place` says whose and which text it is, any other place never gets it.
 */
const keyOf = (slug: DuelSlug) => `duel-draft-${slug}`;

export type DraftPlace = readonly (string | number)[];

const idOf = (place: DraftPlace) => JSON.stringify([location.pathname, ...place]);

interface Draft {
  id: string;
  texts: string[];
}

function load(slug: DuelSlug): Draft | null {
  const draft = JSON.parse(sessionStorage.getItem(keyOf(slug)) ?? 'null') as Partial<Draft> | null;
  if (typeof draft?.id !== 'string' || !Array.isArray(draft.texts)) return null;
  if (!draft.texts.every((text) => typeof text === 'string')) return null;
  return draft as Draft;
}

export function readDraft(slug: DuelSlug, place: DraftPlace, maxLength: number): string[] {
  try {
    const draft = load(slug);
    if (draft?.id !== idOf(place)) return [];
    return draft.texts.map((text) => text.slice(0, maxLength));
  } catch {
    return [];
  }
}

export function saveDraft(slug: DuelSlug, place: DraftPlace, texts: readonly string[]) {
  try {
    sessionStorage.setItem(keyOf(slug), JSON.stringify({ id: idOf(place), texts }));
  } catch {
    // Without storage only a reload loses it.
  }
}

/** Deletes the draft of a game. With `keep` only if it belongs to another place. */
export function dropDraft(slug: DuelSlug, keep: DraftPlace | null = null) {
  try {
    if (keep && load(slug)?.id === idOf(keep)) return;
    sessionStorage.removeItem(keyOf(slug));
  } catch {
    // Nothing was stored then.
  }
}
