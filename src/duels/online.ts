/**
 * Playing on two phones needs the tables `duel_rooms` and `duel_limits`. False hides every online
 * entry point, and the server refuses rooms without touching the database.
 */
const LIVE: boolean = true;

export const ONLINE_ENABLED = LIVE || process.env.NEXT_PUBLIC_DUELS_ONLINE === '1';

/** A sentence about playing on two phones, to append to a text. Empty while that is off. */
export const onlineText = (text: string) => (ONLINE_ENABLED ? ` ${text}` : '');

/** The same for entries of a list: `...onlineOnly({ title, text })`. */
export const onlineOnly = <T>(...items: T[]): T[] => (ONLINE_ENABLED ? items : []);
