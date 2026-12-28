/**
 * Playing on two phones needs the table `duel_rooms`. As long as this is false, every online entry
 * point is hidden and the server refuses rooms without touching the database. Set it to true once
 * the migration has run in production. NEXT_PUBLIC_DUELS_ONLINE=1 switches it on for tests.
 */
const LIVE: boolean = false;

export const ONLINE_ENABLED = LIVE || process.env.NEXT_PUBLIC_DUELS_ONLINE === '1';

/** A sentence about playing on two phones, to append to a text. Empty while that is off. */
export const onlineText = (text: string) => (ONLINE_ENABLED ? ` ${text}` : '');

/** The same for entries of a list: `...onlineOnly({ title, text })`. */
export const onlineOnly = <T>(...items: T[]): T[] => (ONLINE_ENABLED ? items : []);
