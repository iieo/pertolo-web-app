/** Letters of the word games. The language belongs to the game, not to the phone. */

export type WordLanguage = 'de' | 'en';

/** Right letter in the right place, in the word but elsewhere, or not (or not that often) in it. */
export type Mark = 'right' | 'elsewhere' | 'absent';

export const KEY_ROWS: Record<WordLanguage, readonly string[]> = {
  de: ['QWERTZUIOPÜ', 'ASDFGHJKLÖÄ', 'YXCVBNM'],
  en: ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'],
};

export function isLetter(char: string, language: WordLanguage): boolean {
  return char.length === 1 && KEY_ROWS[language].some((row) => row.includes(char));
}

/**
 * Upper case with the letters of the keyboard only: ß becomes SS, other accents are dropped. In
 * German Ä, Ö and Ü stay letters of their own. Signs that are no letters stay as they are.
 */
export function foldLetters(text: string, language: WordLanguage): string {
  return [...text.normalize('NFC').replace(/ß/g, 'ss').toUpperCase()]
    .map((char) =>
      language === 'de' && 'ÄÖÜ'.includes(char)
        ? char
        : char.normalize('NFD').replace(/\p{Mn}/gu, ''),
    )
    .join('');
}
