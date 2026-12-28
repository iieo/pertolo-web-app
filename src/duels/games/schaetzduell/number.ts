import type { Locale } from '../../types';

export const MAX_GUESS = 999_999_999_999;

/**
 * Reads "1.250", "1 250", "3,5" (German) and "1,250", "3.5" (English). A mark that cannot be a
 * thousands mark of the language counts as the decimal mark, so "3.5" also works in German.
 */
export function parseNumber(text: string, locale: Locale): number | null {
  const clean = text.replace(/[\s'’\u00a0\u202f]/g, '');
  if (clean === '') return null;
  const [thousands, decimal] = locale === 'de' ? ['.', ','] : [',', '.'];
  const grouped = new RegExp(`^\\d{1,3}(\\${thousands}\\d{3})+(\\${decimal}\\d*)?$`);
  let plain = clean;
  if (grouped.test(clean)) plain = clean.replaceAll(thousands!, '');
  plain = plain.replace(/[.,]/, '.');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(plain)) return null;
  const value = Math.round(Number(plain) * 100) / 100;
  return Number.isFinite(value) && value <= MAX_GUESS ? value : null;
}

export function formatNumber(value: number, locale: Locale, isYear = false): string {
  return new Intl.NumberFormat(locale === 'de' ? 'de-DE' : 'en-GB', {
    useGrouping: !isYear,
    maximumFractionDigits: 2,
  }).format(value);
}
