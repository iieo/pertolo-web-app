import { type Word, WORDS } from './words';

const ARTICLE = /^(der|die|das|den|dem|ein|eine|einen|the|a|an)\s+/;

function plain(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

/** Spellings to compare: umlauts as ae, oe, ue and without their dots. */
function spellings(text: string): string[] {
  const lower = text.normalize('NFC').toLowerCase().trim().replace(ARTICLE, '').replace(/ß/g, 'ss');
  const long = lower.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');
  return [...new Set([plain(long), plain(lower)])].filter((form) => form !== '');
}

/** Typing errors between two words; two swapped neighbours count as one. Stops above `limit`. */
export function distance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      let cost = Math.min(
        last[j]! + 1,
        row[j - 1]! + 1,
        last[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        cost = Math.min(cost, before[j - 2]! + 1);
      }
      row.push(cost);
    }
    before = last;
    last = row;
  }
  return last[b.length]!;
}

const formsOf = ({ de, en, also }: Word): string[] => [de, en, ...also].flatMap(spellings);
const FORMS = WORDS.map(formsOf);

const typosFor = (length: number) => (length >= 8 ? 2 : length >= 5 ? 1 : 0);

/**
 * Whether a typed guess means the word. Case, umlauts, articles, spaces and small typing errors do
 * not matter, but a guess that is another word of the list is wrong ("Nase" for "Hase").
 */
export function isMatch(guess: string, word: number): boolean {
  const target = FORMS[word];
  if (!target) return false;
  const typed = spellings(guess);
  if (typed.some((form) => target.includes(form))) return true;
  if (typed.some((form) => FORMS.some((forms) => forms.includes(form)))) return false;
  return typed.some((form) =>
    target.some((right) => {
      const limit = typosFor(right.length);
      return limit > 0 && form[0] === right[0] && distance(form, right, limit) <= limit;
    }),
  );
}
