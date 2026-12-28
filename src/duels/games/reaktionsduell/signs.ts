/** Signs differ in shape, colour and word, so nobody needs to tell colours apart. */
export const SIGNS = ['star', 'heart', 'moon', 'leaf', 'drop', 'flame'] as const;
export type Sign = (typeof SIGNS)[number];

/** How long a wrong sign stays, in ms. */
export const DECOY_MS = 700;

export interface Decoy {
  /** ms after the wait began. */
  at: number;
  sign: Sign;
}
